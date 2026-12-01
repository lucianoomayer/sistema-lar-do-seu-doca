import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Lar do Seu Doca – Controle de Estoque',
  description: 'Provas de Conceito 01 e 02 – Time Cobol – ES1 UNIVALI',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <header>
          <div className="conteudo">
            <strong>Lar do Seu Doca · Estoque</strong>
            <Link href="/entradas/nova">Nova Entrada</Link>
            <Link href="/saidas/nova">Nova Saída</Link>
            <Link href="/estoque">Estoque</Link>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
