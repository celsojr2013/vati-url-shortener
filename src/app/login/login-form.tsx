"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Alert, Button, Stack, TextField } from "@mui/material";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);
  const hydrated = useSyncExternalStore(() => () => undefined, () => true, () => false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(false);
    setPending(true);

    const form = new FormData(event.currentTarget);
    const result = await signIn("credentials", {
      email: form.get("email"),
      password: form.get("password"),
      redirect: false,
    });

    if (result?.error) {
      setError(true);
      setPending(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <Stack component="form" method="post" spacing={2.25} onSubmit={handleSubmit}>
      {error && <Alert severity="error">E-mail ou senha inválidos.</Alert>}
      <TextField label="E-mail" name="email" type="email" autoComplete="email" required fullWidth />
      <TextField label="Senha" name="password" type="password" autoComplete="current-password" required fullWidth />
      <Button type="submit" variant="contained" size="large" disabled={!hydrated || pending}>
        {pending ? "Entrando…" : "Entrar"}
      </Button>
    </Stack>
  );
}
