"use client";

import { useActionState, useState } from "react";
import { Alert, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Stack, TextField, Typography } from "@mui/material";
import { createApiKeyAction, type CreateApiKeyState } from "./actions";

const initialState: CreateApiKeyState = {};

export function CreateApiKeyForm({ canUseAdminScope }: { canUseAdminScope: boolean }) {
  const [dismissedToken, setDismissedToken] = useState<string>();

  async function submit(previousState: CreateApiKeyState, formData: FormData) {
    const localExpiration = String(formData.get("expiresAtLocal") ?? "");
    formData.set("expiresAt", localExpiration ? new Date(localExpiration).toISOString() : "");
    return createApiKeyAction(previousState, formData);
  }

  const [state, action, pending] = useActionState(submit, initialState);
  const open = Boolean(state.token && state.token !== dismissedToken);

  return (
    <>
      <Stack component="form" action={action} spacing={2}>
        {state.error && <Alert severity="error">{state.error}</Alert>}
        <TextField label="Nome da chave" name="name" required slotProps={{ htmlInput: { minLength: 2, maxLength: 100 } }} />
        <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
          <FormControlLabel control={<Checkbox name="scopes" value="LINKS_READ" />} label="Ler links" />
          <FormControlLabel control={<Checkbox name="scopes" value="LINKS_WRITE" />} label="Criar e editar links" />
          {canUseAdminScope && (
            <FormControlLabel control={<Checkbox name="scopes" value="LINKS_ADMIN" />} label="Administrar links de todos" />
          )}
        </Stack>
        <TextField
          label="Expiração da chave (opcional)"
          name="expiresAtLocal"
          type="datetime-local"
          slotProps={{ inputLabel: { shrink: true } }}
        />
        <Button type="submit" variant="contained" disabled={pending} sx={{ alignSelf: "flex-start" }}>
          {pending ? "Criando…" : "Criar chave"}
        </Button>
      </Stack>

      <Dialog open={open} onClose={() => undefined} aria-labelledby="created-api-key-title" maxWidth="sm" fullWidth>
        <DialogTitle id="created-api-key-title">Chave criada</DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2 }}>
            Copie esta chave agora. Ela não poderá ser exibida novamente.
          </Alert>
          <Typography component="code" sx={{ display: "block", p: 2, bgcolor: "action.hover", overflowWrap: "anywhere" }}>
            {state.token}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button variant="contained" onClick={() => setDismissedToken(state.token)}>Entendi, fechar</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
