import { BarChartRounded, KeyRounded, LinkRounded, LogoutRounded, PeopleAltRounded } from "@mui/icons-material";
import { Box, Button, Container, Stack, Typography } from "@mui/material";
import { auth, signOut } from "@/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Stack component="header" direction={{ xs: "column", md: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { md: "center" }, mb: 4 }}>
        <Stack direction="row" spacing={3} sx={{ alignItems: "center" }}>
          <Typography variant="h6" sx={{ fontWeight: 800 }}>vati<span className="brand-dot">.</span>links</Typography>
          <Stack component="nav" direction="row" spacing={1}>
            <Button href="/dashboard/links" color="inherit" startIcon={<LinkRounded />}>Links</Button>
            <Button href="/dashboard/analytics" color="inherit" startIcon={<BarChartRounded />}>Estatísticas</Button>
            <Button href="/dashboard/api-keys" color="inherit" startIcon={<KeyRounded />}>API</Button>
            {session?.user.role === "ADMIN" && <Button href="/dashboard/users" color="inherit" startIcon={<PeopleAltRounded />}>Usuários</Button>}
          </Stack>
        </Stack>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <Box sx={{ textAlign: "right" }}><Typography variant="body2" sx={{ fontWeight: 700 }}>{session?.user.name}</Typography><Typography variant="caption" color="text.secondary">{session?.user.role}</Typography></Box>
          <form action={async () => { "use server"; await signOut({ redirectTo: "/login" }); }}><Button type="submit" color="inherit" startIcon={<LogoutRounded />}>Sair</Button></form>
        </Stack>
      </Stack>
      {children}
    </Container>
  );
}
