import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from '@/components/providers';
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Precifica - Calculadora de Precificação para Pequenas Empresas",
  description: "Aplicativo web completo para calcular precificação, custos, ponto de equilíbrio e lucratividade do seu negócio.",
};

export const viewport: Viewport = { themeColor: "#0B0D18" };

// Escuro é o padrão. Quem escolheu claro não vê a tela piscar escura antes de o app carregar.
const APLICAR_TEMA = `try{var t=localStorage.getItem('precifica_tema')||(localStorage.getItem('tema')==='system'?'system':'dark');if(t==='light'||(t==='system'&&!matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.remove('dark')}catch(e){}`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        <script dangerouslySetInnerHTML={{ __html: APLICAR_TEMA }} />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
