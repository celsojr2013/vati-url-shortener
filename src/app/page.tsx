import { ArrowForwardRounded, AutoAwesomeRounded, QrCode2Rounded } from "@mui/icons-material";
import { Box, Button, Chip, Container, Paper, Stack, Typography } from "@mui/material";

const features = [
  { icon: <AutoAwesomeRounded />, title: "Curto por padrão", text: "Gere endereços memoráveis em segundos." },
  { icon: <QrCode2Rounded />, title: "QR Code integrado", text: "Compartilhe cada link também no mundo físico." },
];

export default function Home() {
  return (
    <Box component="main" className="hero-shell">
      <Container maxWidth="lg">
        <Stack component="nav" direction="row" sx={{ alignItems: "center", justifyContent: "space-between", py: 3 }}>
          <Typography variant="h6" sx={{ fontWeight: 800, letterSpacing: "-0.04em" }}>vati<span className="brand-dot">.</span>links</Typography>
          <Button href="/login" color="inherit">Entrar</Button>
        </Stack>

        <Box className="hero-grid">
          <Stack spacing={3.5} sx={{ justifyContent: "center" }}>
            <Chip label="Seu link. Sua marca." color="primary" size="small" sx={{ alignSelf: "flex-start", fontWeight: 700 }} />
            <Typography component="h1" variant="h1">Links curtos,<br /><span className="accent-text">resultados grandes.</span></Typography>
            <Typography variant="h5" color="text.secondary" sx={{ maxWidth: 620, fontWeight: 400 }}>
              Crie, personalize e acompanhe links com a simplicidade que sua equipe precisa.
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" } }}>
              <Button href="/login" variant="contained" size="large" endIcon={<ArrowForwardRounded />}>
                Acessar plataforma
              </Button>
              <Typography variant="body2" color="text.secondary">lk.vati.rocks/meulink</Typography>
            </Stack>
          </Stack>

          <Paper className="preview-card" elevation={0}>
            <Typography variant="overline" color="text.secondary">NOVO LINK</Typography>
            <Typography variant="h4" sx={{ mt: 1, fontWeight: 750 }}>Transforme uma URL</Typography>
            <Box className="fake-input" sx={{ mt: 4 }}>https://seusite.com/campanha/inverno-2026</Box>
            <Box className="short-result" sx={{ mt: 2 }}>
              <Stack spacing={0.5}>
                <Typography variant="caption" color="text.secondary">SEU LINK CURTO</Typography>
                <Typography variant="h6" sx={{ fontWeight: 750 }}>lk.vati.rocks/inverno</Typography>
              </Stack>
              <QrCode2Rounded color="primary" fontSize="large" />
            </Box>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mt: 4 }}>
              {features.map((feature) => (
                <Stack key={feature.title} direction="row" spacing={1.25} sx={{ flex: 1 }}>
                  <Box sx={{ color: "primary.main" }}>{feature.icon}</Box>
                  <Box><Typography sx={{ fontWeight: 700 }}>{feature.title}</Typography><Typography variant="body2" color="text.secondary">{feature.text}</Typography></Box>
                </Stack>
              ))}
            </Stack>
          </Paper>
        </Box>
      </Container>
    </Box>
  );
}
