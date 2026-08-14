"use client";

import { useRef } from "react";
import { AddLinkRounded } from "@mui/icons-material";
import { Button, Stack, TextField } from "@mui/material";
import { createLinkAction } from "../actions";

export function CreateLinkForm() {
  const expiresAtRef = useRef<HTMLInputElement>(null);
  const expiresAtIsoRef = useRef<HTMLInputElement>(null);

  return (
    <Stack
      component="form"
      action={createLinkAction}
      onSubmit={() => {
        if (expiresAtIsoRef.current) {
          expiresAtIsoRef.current.value = expiresAtRef.current?.value
            ? new Date(expiresAtRef.current.value).toISOString()
            : "";
        }
      }}
      direction={{ xs: "column", lg: "row" }}
      spacing={2}
    >
      <TextField name="title" label="Título" size="small" />
      <TextField name="destinationUrl" label="URL de destino" type="url" required size="small" sx={{ flex: 1 }} />
      <TextField
        name="slug"
        label="Slug personalizado (opcional)"
        size="small"
        helperText="3–64 letras, números, - ou _"
      />
      <TextField
        inputRef={expiresAtRef}
        name="expiresAtLocal"
        label="Data de expiração (opcional)"
        type="datetime-local"
        size="small"
        slotProps={{ inputLabel: { shrink: true } }}
      />
      <input ref={expiresAtIsoRef} type="hidden" name="expiresAt" />
      <Button type="submit" variant="contained" startIcon={<AddLinkRounded />} sx={{ whiteSpace: "nowrap" }}>
        Criar link
      </Button>
    </Stack>
  );
}
