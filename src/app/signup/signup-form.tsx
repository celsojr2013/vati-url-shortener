"use client";

import { useActionState } from "react";
import { Alert, Button, Stack, TextField } from "@mui/material";
import { signupAction, type SignupState } from "./actions";

const initialState: SignupState = {};

export function SignupForm() {
  const [state, action, pending] = useActionState(signupAction, initialState);

  return (
    <Stack component="form" action={action} spacing={2}>
      {state.error && <Alert severity="error">{state.error}</Alert>}
      <TextField name="name" label="Nome" required autoComplete="name" />
      <TextField name="email" label="E-mail" type="email" required autoComplete="email" />
      <TextField
        name="password"
        label="Senha"
        type="password"
        required
        autoComplete="new-password"
        helperText="Use pelo menos 12 caracteres."
      />
      <TextField
        name="passwordConfirmation"
        label="Confirmar senha"
        type="password"
        required
        autoComplete="new-password"
      />
      <Button type="submit" variant="contained" size="large" disabled={pending}>
        {pending ? "Criando conta…" : "Criar minha conta"}
      </Button>
    </Stack>
  );
}
