"use client";

import { useState } from "react";
import { DownloadRounded } from "@mui/icons-material";
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, Stack, Typography } from "@mui/material";

export function QrCodeDialog({ qrCode, shortUrl, slug }: { qrCode: string; shortUrl: string; slug: string }) {
  const [open, setOpen] = useState(false);
  const titleId = `qr-title-${slug}`;

  return (
    <>
      <IconButton
        onClick={() => setOpen(true)}
        aria-label={`Abrir QR Code de ${shortUrl}`}
        sx={{ p: 0, borderRadius: 2 }}
      >
        <Box
          component="img"
          src={qrCode}
          alt={`QR Code de ${shortUrl}`}
          sx={{ width: 108, height: 108, borderRadius: 2, border: "1px solid", borderColor: "divider" }}
        />
      </IconButton>

      <Dialog open={open} onClose={() => setOpen(false)} aria-labelledby={titleId} maxWidth="xs" fullWidth>
        <DialogTitle id={titleId}>{`QR Code de ${shortUrl}`}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ alignItems: "center", pt: 1 }}>
            <Box
              component="img"
              src={qrCode}
              alt={`QR Code ampliado de ${shortUrl}`}
              sx={{ width: "100%", maxWidth: 320, height: "auto", imageRendering: "pixelated" }}
            />
            <Typography color="text.secondary" sx={{ overflowWrap: "anywhere", textAlign: "center" }}>
              {shortUrl}
            </Typography>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Fechar</Button>
          <Button
            component="a"
            href={qrCode}
            download={`${slug}-qrcode.png`}
            variant="contained"
            startIcon={<DownloadRounded />}
          >
            Baixar QR Code
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
