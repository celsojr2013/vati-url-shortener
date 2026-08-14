"use client";

import { useActionState } from "react";
import { Alert, Button, Link, Stack, TextField } from "@mui/material";
import { forgotPasswordAction } from "./actions";

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, {});

  return (
    <Stack component="form" action={action} spacing={2}>
      {state.submitted && (
        <Alert severity="success">
          Se existir uma conta ativa com esse e-mail, enviaremos as instruções de redefinição.
        </Alert>
      )}
      {state.developmentUrl && (
        <Alert severity="info">
          Ambiente local: <Link href={state.developmentUrl}>abrir redefinição de senha</Link>
        </Alert>
      )}
      <TextField name="email" label="E-mail" type="email" required autoComplete="email" />
      <Button type="submit" variant="contained" size="large" disabled={pending}>
        {pending ? "Solicitando…" : "Enviar instruções"}
      </Button>
    </Stack>
  );
}
