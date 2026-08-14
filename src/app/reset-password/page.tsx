import { Link, Paper, Stack, Typography } from "@mui/material";
import { ResetPasswordForm } from "./reset-password-form";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = "" } = await searchParams;

  return (
    <Stack sx={{ minHeight: "100vh", alignItems: "center", justifyContent: "center", p: 3 }}>
      <Paper variant="outlined" sx={{ width: "100%", maxWidth: 480, p: { xs: 3, sm: 5 } }}>
        <Stack spacing={3}>
          <Stack spacing={1}>
            <Typography color="primary" sx={{ fontWeight: 900 }}>vati.links</Typography>
            <Typography component="h1" variant="h4" sx={{ fontWeight: 800 }}>Crie uma nova senha</Typography>
            <Typography color="text.secondary">O link pode ser usado somente uma vez.</Typography>
          </Stack>
          <ResetPasswordForm token={token} />
          <Link href="/login" sx={{ textAlign: "center" }}>Voltar para o login</Link>
        </Stack>
      </Paper>
    </Stack>
  );
}
