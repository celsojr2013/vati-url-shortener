import { Link, Paper, Stack, Typography } from "@mui/material";
import { ForgotPasswordForm } from "./forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <Stack sx={{ minHeight: "100vh", alignItems: "center", justifyContent: "center", p: 3 }}>
      <Paper variant="outlined" sx={{ width: "100%", maxWidth: 480, p: { xs: 3, sm: 5 } }}>
        <Stack spacing={3}>
          <Stack spacing={1}>
            <Typography color="primary" sx={{ fontWeight: 900 }}>vati.links</Typography>
            <Typography component="h1" variant="h4" sx={{ fontWeight: 800 }}>Redefina sua senha</Typography>
            <Typography color="text.secondary">
              Informe seu e-mail. Se houver uma conta ativa, enviaremos um link válido por 30 minutos.
            </Typography>
          </Stack>
          <ForgotPasswordForm />
          <Link href="/login" sx={{ textAlign: "center" }}>Voltar para o login</Link>
        </Stack>
      </Paper>
    </Stack>
  );
}
