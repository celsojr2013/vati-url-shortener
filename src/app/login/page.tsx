import { LinkRounded } from "@mui/icons-material";
import { Alert, Box, Button, Container, Paper, Stack, Typography } from "@mui/material";
import { LoginForm } from "./login-form";

export default async function LoginPage({ searchParams }: { searchParams?: Promise<{ pendingApproval?: string }> } = {}) {
  const params: { pendingApproval?: string } = searchParams ? await searchParams : {};
  const { pendingApproval } = params;
  return (
    <Box component="main" className="login-shell">
      <Container maxWidth="sm">
        <Paper className="login-card" elevation={0}>
          <Stack spacing={3.5}>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
              <Box className="login-logo"><LinkRounded /></Box>
              <Typography variant="h6" sx={{ fontWeight: 800 }}>vati<span className="brand-dot">.</span>links</Typography>
            </Stack>
            <Box>
              <Typography component="h1" variant="h3" sx={{ fontWeight: 800, letterSpacing: "-0.04em" }}>Acesse sua conta</Typography>
              <Typography color="text.secondary" sx={{ mt: 1 }}>Gerencie links curtos e acompanhe seus resultados.</Typography>
            </Box>
            {pendingApproval === "1" && (
              <Alert severity="info">
                Sua conta foi criada e aguarda aprovação do administrador. Você poderá entrar após a ativação.
              </Alert>
            )}
            <LoginForm />
            <Stack direction={{ xs: "column", sm: "row" }} spacing={1} sx={{ justifyContent: "center" }}>
              <Button href="/signup" variant="outlined">Criar nova conta</Button>
              <Button href="/forgot-password" color="inherit">Esqueci minha senha</Button>
            </Stack>
            <Button href="/" color="inherit" sx={{ color: "text.secondary", fontSize: 14 }}>Voltar para o início</Button>
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
}
