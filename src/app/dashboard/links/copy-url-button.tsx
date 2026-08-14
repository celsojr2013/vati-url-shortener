"use client";

import { useState } from "react";
import { CheckRounded, ContentCopyRounded } from "@mui/icons-material";
import { Button } from "@mui/material";

export function CopyUrlButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  function copyWithFallback() {
    const textarea = document.createElement("textarea");
    textarea.value = url;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const succeeded = document.execCommand("copy");
    textarea.remove();
    return succeeded;
  }

  async function copyUrl() {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard API indisponível");
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2_000);
    } catch {
      const succeeded = copyWithFallback();
      setCopied(succeeded);
      if (succeeded) window.setTimeout(() => setCopied(false), 2_000);
    }
  }

  return (
    <Button
      type="button"
      onClick={copyUrl}
      startIcon={copied ? <CheckRounded /> : <ContentCopyRounded />}
      aria-live="polite"
    >
      {copied ? "Copiado" : "Copiar URL"}
    </Button>
  );
}
