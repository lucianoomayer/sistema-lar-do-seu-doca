import type { Metadata } from 'next';
import { Estrutura } from '@/components/Estrutura';
import './globals.css';

export const metadata: Metadata = {
  title: 'Lar do Seu Doca – Controle de Estoque',
  description: 'Provas de Conceito 01 e 02 – Time Cobol – ES1 UNIVALI',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap"
        />
      </head>
      <body>
        <Estrutura>{children}</Estrutura>
      </body>
    </html>
  );
}
