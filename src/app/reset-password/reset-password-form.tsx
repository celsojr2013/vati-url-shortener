"use client";

import { useActionState } from "react";
import { Alert, Button, Link, Stack, TextField } from "@mui/material";
import { resetPasswordAction } from "./actions";

export function ResetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, {});

  if (state.success) {
    return (
      <Alert severity="success">
        Senha redefinida. <Link href="/login">Entrar com a nova senha</Link>
      </Alert>
    );
  }

  return (
    <Stack component="form" action={action} spacing={2}>
      {state.error && <Alert severity="error">{state.error}</Alert>}
      <input type="hidden" name="token" value={token} />
      <TextField
        name="password"
        label="Nova senha"
        type="password"
        required
        autoComplete="new-password"
        helperText="Use pelo menos 12 caracteres."
      />
      <TextField
        name="passwordConfirmation"
        label="Confirmar nova senha"
        type="password"
        required
        autoComplete="new-password"
      />
      <Button type="submit" variant="contained" size="large" disabled={pending || !token}>
        {pending ? "Redefinindo…" : "Redefinir senha"}
      </Button>
    </Stack>
  );
}
