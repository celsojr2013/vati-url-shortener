"use client";

import { createTheme } from "@mui/material/styles";

export const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#6558E8", dark: "#493CC7" },
    background: { default: "#F7F7FA", paper: "#FFFFFF" },
    text: { primary: "#17171F", secondary: "#656575" },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    h1: { fontSize: "clamp(3rem, 7vw, 5.8rem)", lineHeight: 0.98, fontWeight: 800, letterSpacing: "-0.065em" },
    h5: { lineHeight: 1.5 },
    button: { textTransform: "none", fontWeight: 700 },
  },
  components: {
    MuiButton: { styleOverrides: { root: { borderRadius: 12, paddingInline: 22 }, sizeLarge: { minHeight: 52 } } },
    MuiChip: { styleOverrides: { root: { borderRadius: 8 } } },
  },
});
