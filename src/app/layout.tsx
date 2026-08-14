import type { Metadata } from "next";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { theme } from "@/theme";
import "./globals.css";

export const metadata: Metadata = {
  title: "vati.links — Links curtos, resultados grandes",
  description: "Encurtador de URLs da Vati",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <AppRouterCacheProvider>
          <ThemeProvider theme={theme}><CssBaseline />{children}</ThemeProvider>
        </AppRouterCacheProvider>
      </body>
    </html>
  );
}
