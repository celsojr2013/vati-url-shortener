"use client";

import { AddLinkRounded } from "@mui/icons-material";
import { Button, Stack, TextField } from "@mui/material";
import { createLinkAction } from "../actions";

export function CreateLinkForm() {
  async function submit(formData: FormData) {
    const localExpiration = String(formData.get("expiresAtLocal") ?? "");
    formData.set("expiresAt", localExpiration ? new Date(localExpiration).toISOString() : "");
    await createLinkAction(formData);
  }

  return (
    <Stack
      component="form"
      action={submit}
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
        name="expiresAtLocal"
        label="Data de expiração (opcional)"
        type="datetime-local"
        size="small"
        slotProps={{ inputLabel: { shrink: true } }}
      />

      <Button type="submit" variant="contained" startIcon={<AddLinkRounded />} sx={{ whiteSpace: "nowrap" }}>
        Criar link
      </Button>
    </Stack>
  );
}
