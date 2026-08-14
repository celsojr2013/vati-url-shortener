import { Link as MuiLink, Paper, Stack, Typography } from "@mui/material";
import { SignupForm } from "./signup-form";

export default function SignupPage() {
  return (
    <Stack sx={{ minHeight: "100vh", alignItems: "center", justifyContent: "center", p: 3 }}>
      <Paper variant="outlined" sx={{ width: "100%", maxWidth: 480, p: { xs: 3, sm: 5 } }}>
        <Stack spacing={3}>
          <Stack spacing={1}>
            <Typography color="primary" sx={{ fontWeight: 900 }}>vati.links</Typography>
            <Typography component="h1" variant="h4" sx={{ fontWeight: 800 }}>Crie sua conta</Typography>
            <Typography color="text.secondary">
              Comece a criar, acompanhar e administrar seus próprios links curtos.
            </Typography>
          </Stack>
          <SignupForm />
          <Typography variant="body2" sx={{ textAlign: "center" }}>
            Já possui uma conta? <MuiLink href="/login">Entrar</MuiLink>
          </Typography>
        </Stack>
      </Paper>
    </Stack>
  );
}
