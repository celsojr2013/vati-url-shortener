import { BlockRounded, KeyRounded } from "@mui/icons-material";
import { Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";
import { requireActor } from "@/lib/current-actor";
import { db } from "@/lib/db";
import { listApiKeys } from "@/services/api-keys";
import { revokeApiKeyAction } from "./actions";
import { CreateApiKeyForm } from "./create-api-key-form";

export default async function ApiKeysPage() {
  const actor = await requireActor();
  const keys = await listApiKeys(db, actor);

  return (
    <Stack spacing={3}>
      <Box>
        <Typography component="h1" variant="h3" sx={{ fontWeight: 800 }}>API</Typography>
        <Typography color="text.secondary">Crie credenciais revogáveis para integrar seus aplicativos.</Typography>
      </Box>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 800, mb: 2 }}>Nova chave</Typography>
        <CreateApiKeyForm canUseAdminScope={actor.role === "ADMIN"} />
      </Paper>

      <Stack spacing={1.5}>
        {keys.length === 0 && (
          <Paper variant="outlined" sx={{ p: 4, textAlign: "center" }}>
            <KeyRounded color="disabled" sx={{ fontSize: 42 }} />
            <Typography color="text.secondary">Nenhuma chave criada.</Typography>
          </Paper>
        )}
        {keys.map((key) => {
          const expired = Boolean(key.expiresAt && key.expiresAt <= new Date());
          const status = key.revokedAt ? "Revogada" : expired ? "Expirada" : "Ativa";
          return (
            <Paper key={key.id} data-testid={`api-key-${key.name}`} variant="outlined" sx={{ p: 2.5 }}>
              <Stack direction={{ xs: "column", md: "row" }} spacing={2} sx={{ justifyContent: "space-between", alignItems: { md: "center" } }}>
                <Box>
                  <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
                    <Typography sx={{ fontWeight: 800 }}>{key.name}</Typography>
                    <Chip size="small" label={status} color={status === "Ativa" ? "success" : "default"} />
                  </Stack>
                  <Typography variant="body2" color="text.secondary">Prefixo: {key.prefix}</Typography>
                  <Stack direction="row" spacing={0.5} sx={{ mt: 1, flexWrap: "wrap" }}>
                    {key.scopes.map((scope) => <Chip key={scope} size="small" variant="outlined" label={scope} />)}
                  </Stack>
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
                    Último uso: {key.lastUsedAt?.toLocaleString("pt-BR") ?? "nunca"} · Expira: {key.expiresAt?.toLocaleString("pt-BR") ?? "nunca"}
                  </Typography>
                </Box>
                {!key.revokedAt && (
                  <form action={revokeApiKeyAction}>
                    <input type="hidden" name="id" value={key.id} />
                    <Button type="submit" color="warning" startIcon={<BlockRounded />}>Revogar</Button>
                  </form>
                )}
              </Stack>
            </Paper>
          );
        })}
      </Stack>
    </Stack>
  );
}
