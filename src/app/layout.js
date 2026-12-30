import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import AuthProvider from "./components/AuthProvider";
import ThemeProvider from "./components/ThemeProvider";
import { ThemeInitScript } from "./components/ThemeInitScript";
import AppToaster from "./components/AppToaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  metadataBase: new URL("https://helpflow.vercel.app"),
  title: "HelpFlow - Service Desk Multi-Tenant",
  description:
    "Chamados internos, triagem, SLA e isolamento por empresa em uma interface clara e minimalista.",
  openGraph: {
    title: "HelpFlow - Service Desk Multi-Tenant",
    description:
      "Chamados internos, triagem, SLA e isolamento por empresa em uma interface clara e minimalista.",
    url: "/",
    siteName: "HelpFlow",
    locale: "pt_BR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "HelpFlow - Service Desk Multi-Tenant",
    description:
      "Chamados internos, triagem, SLA e isolamento por empresa em uma interface clara e minimalista.",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }) {
  // Ler o cookie do tema durante o SSR. Isso garante que o HTML já sai
  // do servidor com a classe correta (<html class="light">), eliminando
  // 100% de qualquer flash (FOUC) visual.
  const cookieStore = await cookies();
  const themeCookie = cookieStore.get("helpflow-theme")?.value;
  const initialTheme = themeCookie === "dark" ? "dark" : "light";
  const htmlClassName = initialTheme === "dark" ? "dark" : "light";

  return (
    // suppressHydrationWarning é mantido como salvaguarda caso o script
    // de fallback (ThemeInitScript) precise ajustar a classe no primeiro acesso.
    <html lang="pt-BR" className={htmlClassName} suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        // suppressHydrationWarning também no <body>: algumas extensões de
        // navegador (ex.: ColorZilla adiciona cz-shortcut-listen="true") injetam
        // atributos no <body> antes da hidratação. Isso gera warning em modo dev;
        // em produção é inofensivo e não existe. O atributo é apenas ignorado.
        suppressHydrationWarning
      >
        {/* Script inline de sincronização do tema antes da hidratação.
            Mantido dentro de <body> para evitar erro de aninhamento do React 19
            (<script> como filho direto de <html>). */}
        <ThemeInitScript />
        <ThemeProvider initialTheme={initialTheme}>
          <AuthProvider>
            {children}
          </AuthProvider>
          <AppToaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
