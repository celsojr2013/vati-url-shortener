import { BarChartRounded, FilterAltRounded, PrivacyTipOutlined } from "@mui/icons-material";
import { Alert, Box, Button, Chip, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { notFound } from "next/navigation";
import { requireActor } from "@/lib/current-actor";
import { db } from "@/lib/db";
import { getClickAnalytics } from "@/services/click-analytics";
import { listShortLinks } from "@/services/short-links";

type Ranking = { label: string; count: number }[];

const deviceLabels: Record<string, string> = {
  MOBILE: "Mobile",
  DESKTOP: "Desktop",
  TABLET: "Tablet",
  BOT: "Bot",
  UNKNOWN: "Desconhecido",
};

function SummaryCard({ label, value, help }: { label: string; value: string; help: string }) {
  return (
    <Paper variant="outlined" sx={{ p: 2.5 }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="h4" sx={{ fontWeight: 800, my: 0.5 }}>{value}</Typography>
      <Typography variant="caption" color="text.secondary">{help}</Typography>
    </Paper>
  );
}

function RankingCard({ title, rows, labels = {} }: { title: string; rows: Ranking; labels?: Record<string, string> }) {
  return (
    <Paper variant="outlined" sx={{ p: 2.5 }}>
      <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>{title}</Typography>
      <Stack spacing={1.25}>
        {rows.length === 0 && <Typography color="text.secondary">Sem dados suficientes.</Typography>}
        {rows.map((row) => (
          <Stack key={row.label} direction="row" sx={{ justifyContent: "space-between", alignItems: "center" }}>
            <Typography sx={{ overflowWrap: "anywhere" }}>{labels[row.label] ?? row.label}</Typography>
            <Chip size="small" label={row.count.toLocaleString("pt-BR")} />
          </Stack>
        ))}
      </Stack>
    </Paper>
  );
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ linkId?: string }> }) {
  const actor = await requireActor();
  const links = await listShortLinks(db, actor);
  const requestedLinkId = (await searchParams).linkId;
  if (requestedLinkId && !links.some((link) => link.id === requestedLinkId)) notFound();

  const selectedLink = requestedLinkId ? links.find((link) => link.id === requestedLinkId) : null;
  const analytics = await getClickAnalytics(db, actor, { linkId: requestedLinkId });

  return (
    <Stack spacing={3}>
      <Box>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <BarChartRounded color="primary" />
          <Typography component="h1" variant="h3" sx={{ fontWeight: 800 }}>Estatísticas</Typography>
        </Stack>
        <Typography color="text.secondary">
          {selectedLink ? `Desempenho de ${selectedLink.title || selectedLink.slug}.` : "Visão consolidada dos seus links e QR Codes."}
        </Typography>
      </Box>

      <Paper component="form" variant="outlined" sx={{ p: 2.5 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ alignItems: { sm: "center" } }}>
          <TextField select name="linkId" label="Filtrar por link" defaultValue={requestedLinkId ?? ""} sx={{ minWidth: 280 }}>
            <MenuItem value="">Todos os links</MenuItem>
            {links.map((link) => <MenuItem key={link.id} value={link.id}>{link.title || link.slug}</MenuItem>)}
          </TextField>
          <Button type="submit" variant="contained" startIcon={<FilterAltRounded />}>Aplicar filtro</Button>
        </Stack>
      </Paper>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(5, 1fr)" }, gap: 2 }}>
        <SummaryCard label="Cliques totais" value={analytics.summary.totalClicks.toLocaleString("pt-BR")} help="Contador histórico do link" />
        <SummaryCard label="Eventos analisados" value={analytics.summary.analyzedClicks.toLocaleString("pt-BR")} help="Cliques com métricas disponíveis" />
        <SummaryCard label="Visitantes únicos/dia" value={analytics.summary.uniqueVisitors.toLocaleString("pt-BR")} help="Estimativa pseudonimizada" />
        <SummaryCard label="Cliques humanos" value={analytics.summary.humanClicks.toLocaleString("pt-BR")} help="Exclui bots reconhecidos" />
        <SummaryCard label="Bots e previews" value={analytics.summary.botClicks.toLocaleString("pt-BR")} help="Robôs e pré-visualizações" />
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" }, gap: 2 }}>
        <RankingCard title="Países" rows={analytics.countries} />
        <RankingCard title="Regiões" rows={analytics.regions} />
        <RankingCard title="Dispositivos" rows={analytics.devices} labels={deviceLabels} />
        <RankingCard title="Navegadores" rows={analytics.browsers} />
        <RankingCard title="Sistemas operacionais" rows={analytics.operatingSystems} />
        <RankingCard title="Origens" rows={analytics.referrers} />
        <RankingCard title="Campanhas UTM" rows={analytics.campaigns} />
      </Box>

      <Alert icon={<PrivacyTipOutlined />} severity="info">
        Analytics sem cookies: não armazenamos IP, User-Agent ou URL completa de origem. Localização é aproximada e visitantes únicos são estimados apenas por dia.
      </Alert>
    </Stack>
  );
}
