import { BarChartRounded, LinkOffRounded, OpenInNewRounded, ToggleOnRounded } from "@mui/icons-material";
import { Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";
import QRCode from "qrcode";
import { buildShortUrl } from "@/domain/short-links";
import { requireActor } from "@/lib/current-actor";
import { db } from "@/lib/db";
import { listShortLinks } from "@/services/short-links";
import { toggleLinkAction } from "../actions";
import { CopyUrlButton } from "./copy-url-button";
import { CreateLinkForm } from "./create-link-form";
import { EditLinkDialog } from "./edit-link-dialog";
import { QrCodeDialog } from "./qr-code-dialog";

export default async function LinksPage() {
  const actor = await requireActor();
  const links = await listShortLinks(db, actor);
  const base = process.env.SHORT_URL_BASE ?? "http://localhost:3002";
  const linksWithQr = await Promise.all(
    links.map(async (link) => {
      const shortUrl = buildShortUrl(base, link.slug);
      return {
        ...link,
        shortUrl,
        qrCode: await QRCode.toDataURL(shortUrl, { width: 180, margin: 1 }),
      };
    }),
  );

  return (
    <Stack spacing={3}>
      <Box>
        <Typography component="h1" variant="h3" sx={{ fontWeight: 800 }}>Links</Typography>
        <Typography color="text.secondary">Crie e gerencie seus endereços curtos.</Typography>
      </Box>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Novo link</Typography>
        <CreateLinkForm />
      </Paper>

      <Stack spacing={1.5}>
        {linksWithQr.length === 0 && (
          <Paper variant="outlined" sx={{ p: 5, textAlign: "center" }}>
            <Typography color="text.secondary">Nenhum link criado ainda.</Typography>
          </Paper>
        )}

        {linksWithQr.map((link) => (
          <Paper key={link.id} data-testid={`link-card-${link.slug}`} variant="outlined" sx={{ p: 2.5 }}>
            <Stack
              direction={{ xs: "column", lg: "row" }}
              spacing={2}
              sx={{ justifyContent: "space-between", alignItems: { lg: "center" } }}
            >
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={2}
                sx={{ minWidth: 0, alignItems: { sm: "center" } }}
              >
                <QrCodeDialog qrCode={link.qrCode} shortUrl={link.shortUrl} slug={link.slug} />
                <Box sx={{ minWidth: 0 }}>
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                    <Typography sx={{ fontWeight: 800 }}>{link.title || link.slug}</Typography>
                    <Chip
                      size="small"
                      label={link.active ? "Ativo" : "Inativo"}
                      color={link.active ? "success" : "default"}
                    />
                  </Stack>
                  <Typography color="primary" sx={{ fontWeight: 700, overflowWrap: "anywhere" }}>
                    {link.shortUrl}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" noWrap>{link.destinationUrl}</Typography>
                  <Typography
                    variant="caption"
                    color={link.expiresAt && link.expiresAt <= new Date() ? "error" : "text.secondary"}
                    sx={{ display: "block" }}
                  >
                    {link.expiresAt ? `Expira em ${link.expiresAt.toLocaleString("pt-BR")}` : "Sem expiração"}
                  </Typography>
                  {actor.role === "ADMIN" && (
                    <Typography variant="caption">
                      Proprietário: {link.owner.name} · {link.owner.email}
                    </Typography>
                  )}
                </Box>
              </Stack>

              <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                <Chip label={`${link.clickCount.toString()} cliques`} />
                <Button
                  startIcon={<BarChartRounded />}
                  href={`/dashboard/analytics?linkId=${encodeURIComponent(link.id)}`}
                >
                  Estatísticas
                </Button>
                <CopyUrlButton url={link.shortUrl} />
                <Button startIcon={<OpenInNewRounded />} href={link.shortUrl} target="_blank">Abrir</Button>
                <EditLinkDialog link={link} />
                <form action={toggleLinkAction}>
                  <input type="hidden" name="id" value={link.id} />
                  <input type="hidden" name="active" value={String(!link.active)} />
                  <Button
                    type="submit"
                    color={link.active ? "warning" : "success"}
                    startIcon={link.active ? <LinkOffRounded /> : <ToggleOnRounded />}
                  >
                    {link.active ? "Desativar" : "Ativar"}
                  </Button>
                </form>
              </Stack>
            </Stack>
          </Paper>
        ))}
      </Stack>
    </Stack>
  );
}
