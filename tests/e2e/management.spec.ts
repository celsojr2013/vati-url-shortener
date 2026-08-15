import { randomBytes } from "node:crypto";
import argon2 from "argon2";
import { expect, test } from "@playwright/test";
import { db } from "../../src/lib/db";

test.describe.configure({ mode: "serial" });

const runId = randomBytes(6).toString("hex");
const adminEmail = `e2e-admin-${runId}@vati.rocks`;
const managedEmail = `e2e-user-${runId}@vati.rocks`;
const publicEmail = `e2e-public-${runId}@vati.rocks`;
const adminPassword = randomBytes(24).toString("base64url");
const publicPassword = randomBytes(24).toString("base64url");
const newPublicPassword = randomBytes(24).toString("base64url");
const slug = `e2e-${runId}`;

test.beforeAll(async () => {
  await db.user.create({
    data: {
      name: "Admin E2E",
      email: adminEmail,
      passwordHash: await argon2.hash(adminPassword, { type: argon2.argon2id }),
      role: "ADMIN",
    },
  });
});

test.afterAll(async () => {
  const users = await db.user.findMany({
    where: { email: { in: [adminEmail, managedEmail, publicEmail] } },
    select: { id: true },
  });
  const ownerIds = users.map((user) => user.id);
  const links = await db.shortLink.findMany({ where: { ownerId: { in: ownerIds } }, select: { id: true } });
  const apiKeys = await db.apiKey.findMany({ where: { userId: { in: ownerIds } }, select: { id: true } });
  await db.apiAuditLog.deleteMany({ where: { apiKeyId: { in: apiKeys.map((key) => key.id) } } });
  await db.apiIdempotencyRecord.deleteMany({ where: { apiKeyId: { in: apiKeys.map((key) => key.id) } } });
  await db.apiKey.deleteMany({ where: { userId: { in: ownerIds } } });
  await db.clickEvent.deleteMany({ where: { shortLinkId: { in: links.map((link) => link.id) } } });
  await db.shortLink.deleteMany({ where: { ownerId: { in: ownerIds } } });
  await db.passwordResetToken.deleteMany({ where: { userId: { in: ownerIds } } });
  await db.user.deleteMany({ where: { id: { in: ownerIds } } });
  await db.$disconnect();
});

test("admin cria usuário e link pela interface", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill(adminEmail);
  await page.getByLabel("Senha").fill(adminPassword);
  const loginButton = page.getByRole("button", { name: "Entrar" });
  await expect(loginButton).toBeEnabled();
  await loginButton.click();

  await expect(page).toHaveURL(/\/dashboard(?:\/links)?$/);
  if (page.url().endsWith("/dashboard")) await page.getByRole("link", { name: "Links" }).click();
  await expect(page.getByRole("heading", { name: "Links", exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Usuários" }).click();
  await page.getByLabel("Nome").fill("Usuário E2E");
  await page.getByLabel("E-mail").fill(managedEmail);
  await page.getByLabel("Senha inicial").fill(randomBytes(24).toString("base64url"));
  await page.getByRole("button", { name: "Criar usuário" }).click();
  await expect(page.getByText(managedEmail)).toBeVisible();

  await page.getByRole("link", { name: "Links" }).click();
  await page.getByLabel("Título").fill("Link E2E");
  await page.getByLabel("URL de destino").fill("https://vati.rocks");
  await page.getByLabel("Slug personalizado (opcional)").fill(slug);
  await page.getByLabel("Data de expiração (opcional)").fill("2030-12-31T23:00");
  await page.getByRole("button", { name: "Criar link" }).click();

  const shortUrl = `http://localhost:3002/${slug}`;
  const linkCard = page.getByTestId(`link-card-${slug}`);
  await expect(linkCard.getByText(shortUrl)).toBeVisible({ timeout: 15_000 });
  await expect(linkCard.getByText(/Expira em/)).toBeVisible();
  const qrCode = linkCard.getByRole("img", { name: `QR Code de ${shortUrl}` });
  await expect(qrCode).toBeVisible();
  await qrCode.click();
  const qrDialog = page.getByRole("dialog", { name: `QR Code de ${shortUrl}` });
  await expect(qrDialog).toBeVisible();
  await expect(qrDialog.getByRole("link", { name: "Baixar QR Code" })).toHaveAttribute("download", `${slug}-qrcode.png`);
  await qrDialog.getByRole("button", { name: "Fechar" }).click();
  await linkCard.getByRole("button", { name: "Copiar URL" }).click();
  await expect(linkCard.getByRole("button", { name: "Copiado" })).toBeVisible();

  await linkCard.getByText("Editar link").click();
  await page.getByLabel("Editar título").fill("Link E2E editado");
  await page.getByLabel("Editar URL de destino").fill("https://vati.rocks/editado");
  await page.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(page.getByText("Link E2E editado")).toBeVisible();

  const response = await page.request.get(`/${slug}?utm_source=instagram&utm_campaign=e2e`, {
    maxRedirects: 0,
    headers: {
      "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) Version/17.5 Mobile Safari/604.1",
      referer: "https://www.instagram.com/campanha/post?private=value",
      "accept-language": "pt-BR,pt;q=0.9",
      "x-forwarded-for": "203.0.113.42",
      "cf-ipcountry": "BR",
      "x-geo-region": "SP",
    },
  });
  expect(response.status()).toBe(302);
  expect(response.headers().location).toBe("https://vati.rocks/editado");

  await linkCard.getByRole("link", { name: "Estatísticas" }).click();
  await expect(page.getByRole("heading", { name: "Estatísticas" })).toBeVisible();
  await expect(page.getByText("Cliques totais").locator("..")).toContainText("1");
  await expect(page.getByText("Eventos analisados").locator("..")).toContainText("1");
  await expect(page.getByText("BR")).toBeVisible();
  await expect(page.getByText("Mobile")).toBeVisible();
  await expect(page.getByText("www.instagram.com")).toBeVisible();
  await expect(page.getByText("e2e", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Links" }).click();

  await page.getByRole("link", { name: "API" }).click();
  await page.getByLabel("Nome da chave").fill("Chave E2E");
  await page.getByLabel("Ler links").check();
  await page.getByLabel("Criar e editar links").check();
  await page.getByRole("button", { name: "Criar chave" }).click();
  const tokenDialog = page.getByRole("dialog", { name: "Chave criada" });
  await expect(tokenDialog).toBeVisible();
  const tokenLocator = tokenDialog.getByText(/^lk_live_/);
  await expect(tokenLocator).toBeVisible();
  const apiToken = (await tokenLocator.textContent())!.trim();
  const apiSlug = `api-${runId}`;
  const apiHeaders = {
    authorization: `Bearer ${apiToken}`,
    "idempotency-key": `e2e-${runId}`,
  };
  const createdByApi = await page.request.post("/api/v1/links", {
    headers: apiHeaders,
    data: { destinationUrl: "https://vati.rocks/api", slug: apiSlug, title: "Link via API" },
  });
  expect(createdByApi.status()).toBe(201);
  const createdByApiBody = await createdByApi.json();
  expect(createdByApiBody.data.slug).toBe(apiSlug);
  const replayedByApi = await page.request.post("/api/v1/links", {
    headers: apiHeaders,
    data: { destinationUrl: "https://vati.rocks/api", slug: apiSlug, title: "Link via API" },
  });
  expect(replayedByApi.status()).toBe(201);
  expect(replayedByApi.headers()["idempotency-replayed"]).toBe("true");
  expect((await replayedByApi.json()).data.id).toBe(createdByApiBody.data.id);
  await tokenDialog.getByRole("button", { name: "Entendi, fechar" }).click();
  const keyRow = page.getByTestId("api-key-Chave E2E");
  await expect(keyRow).toContainText("LINKS_READ");
  await keyRow.getByRole("button", { name: "Revogar" }).click();
  await expect(keyRow).toContainText("Revogada");
  const revokedResponse = await page.request.get("/api/v1/links", {
    headers: { authorization: `Bearer ${apiToken}` },
  });
  expect(revokedResponse.status()).toBe(401);
});

test("pessoa cria conta comum e redefine a própria senha", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Nome").fill("Pessoa Pública E2E");
  await page.getByLabel("E-mail").fill(publicEmail);
  await page.locator('input[name="password"]').fill(publicPassword);
  await page.locator('input[name="passwordConfirmation"]').fill(publicPassword);
  await page.getByRole("button", { name: "Criar minha conta" }).click();
  await expect(page).toHaveURL(/\/login\?pendingApproval=1$/);
  await expect(page.getByText("Sua conta foi criada e aguarda aprovação do administrador.")).toBeVisible();

  const account = await db.user.findUniqueOrThrow({ where: { email: publicEmail } });
  expect(account.role).toBe("USER");
  expect(account.active).toBe(false);

  await page.getByLabel("E-mail").fill(publicEmail);
  await page.getByLabel("Senha").fill(publicPassword);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("E-mail ou senha inválidos.")).toBeVisible();

  await db.user.update({ where: { id: account.id }, data: { active: true } });

  await page.getByRole("link", { name: "Esqueci minha senha" }).click();
  await page.getByLabel("E-mail").fill(publicEmail);
  await page.getByRole("button", { name: "Enviar instruções" }).click();
  const resetLink = page.getByRole("link", { name: "abrir redefinição de senha" });
  await expect(resetLink).toBeVisible();
  const resetHref = await resetLink.getAttribute("href");
  expect(resetHref).toBeTruthy();
  const resetUrl = new URL(resetHref!);
  await page.goto(`${resetUrl.pathname}${resetUrl.search}`);

  await page.locator('input[name="password"]').fill(newPublicPassword);
  await page.locator('input[name="passwordConfirmation"]').fill(newPublicPassword);
  await page.getByRole("button", { name: "Redefinir senha" }).click();
  await expect(page.getByText("Senha redefinida.")).toBeVisible();
  await page.getByRole("link", { name: "Entrar com a nova senha" }).click();

  await page.getByLabel("E-mail").fill(publicEmail);
  await page.getByLabel("Senha").fill(newPublicPassword);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/dashboard(?:\/links)?$/);
});
