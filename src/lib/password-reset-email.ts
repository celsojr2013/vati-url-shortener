type SendResetEmailInput = { to: string; resetUrl: string };

export async function sendPasswordResetEmail(input: SendResetEmailInput) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESET_EMAIL_FROM;
  if (!apiKey || !from) throw new Error("Envio de e-mail não configurado");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [input.to],
      subject: "Redefinição de senha — vati.links",
      html: `<p>Recebemos uma solicitação para redefinir sua senha.</p><p><a href="${input.resetUrl}">Redefinir minha senha</a></p><p>Este link expira em 30 minutos e pode ser usado apenas uma vez.</p>`,
    }),
  });

  if (!response.ok) throw new Error("Não foi possível enviar o e-mail de redefinição");
}
