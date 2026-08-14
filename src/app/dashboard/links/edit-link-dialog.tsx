"use client";

import { useRef, useState } from "react";
import { EditRounded } from "@mui/icons-material";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from "@mui/material";
import { updateLinkAction } from "../actions";

type EditLinkDialogProps = {
  link: {
    id: string;
    title: string | null;
    destinationUrl: string;
    slug: string;
    expiresAt: Date | null;
  };
};

function toLocalDateTime(value: Date | null) {
  if (!value) return "";
  const local = new Date(value.getTime() - value.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

export function EditLinkDialog({ link }: EditLinkDialogProps) {
  const [open, setOpen] = useState(false);
  const expiresAtRef = useRef<HTMLInputElement>(null);
  const expiresAtIsoRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <Button type="button" startIcon={<EditRounded />} onClick={() => setOpen(true)}>
        Editar link
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <Stack
          component="form"
          action={updateLinkAction}
          onSubmit={() => {
            if (expiresAtIsoRef.current) {
              expiresAtIsoRef.current.value = expiresAtRef.current?.value
                ? new Date(expiresAtRef.current.value).toISOString()
                : "";
            }
          }}
        >
          <DialogTitle>Editar link</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <input type="hidden" name="id" value={link.id} />
              <TextField name="title" label="Editar título" defaultValue={link.title ?? ""} />
              <TextField
                name="destinationUrl"
                label="Editar URL de destino"
                defaultValue={link.destinationUrl}
                type="url"
                required
              />
              <TextField name="slug" label="Editar slug" defaultValue={link.slug} required />
              <TextField
                inputRef={expiresAtRef}
                name="expiresAtLocal"
                label="Editar data de expiração"
                type="datetime-local"
                defaultValue={toLocalDateTime(link.expiresAt)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
              <input ref={expiresAtIsoRef} type="hidden" name="expiresAt" />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button type="button" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="contained">Salvar alterações</Button>
          </DialogActions>
        </Stack>
      </Dialog>
    </>
  );
}
