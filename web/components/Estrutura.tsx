'use client';
// Menu lateral + barra superior, como no protótipo do Figma
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { carregarEstoque, lotesEmAlerta } from '@/lib/api';

const PAGINAS: Record<string, { titulo: string; subtitulo: string }> = {
  '/': { titulo: 'Painel', subtitulo: '' },
  '/entradas/nova': {
    titulo: 'Registrar entrada',
    subtitulo: 'Processo 4.1(a) · Registro de entrada de itens',
  },
  '/saidas/nova': {
    titulo: 'Registrar saída',
    subtitulo: 'Processo 4.1(b) · Saída de itens e ressuprimento',
  },
  '/estoque': { titulo: 'Estoque e lotes', subtitulo: 'Saldos por produto, lote e validade' },
};

// Itens do protótipo que ainda não fazem parte das PoCs ficam visíveis, mas desativados
const MENU: { rotulo: string; href?: string; alertas?: boolean }[] = [
  { rotulo: 'Painel', href: '/' },
  { rotulo: 'Registrar entrada', href: '/entradas/nova' },
  { rotulo: 'Registrar saída', href: '/saidas/nova' },
  { rotulo: 'Estoque e lotes', href: '/estoque' },
  { rotulo: 'Alertas', href: '/#alertas', alertas: true },
  { rotulo: 'Prestação de contas' },
  { rotulo: 'Cadastros' },
];

const hojePorExtenso = () => {
  const s = new Date().toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export function Estrutura({ children }: { children: React.ReactNode }) {
  const caminho = usePathname();
  const [qtdAlertas, setQtdAlertas] = useState(0);
  const [data, setData] = useState('');

  useEffect(() => setData(hojePorExtenso()), []);

  // Recalcula o contador a cada troca de tela (as telas registram entradas e saídas)
  useEffect(() => {
    carregarEstoque()
      .then(({ itens, lotes }) =>
        setQtdAlertas(lotesEmAlerta(lotes).length + itens.filter((i) => i.abaixoDoMinimo).length),
      )
      .catch(() => setQtdAlertas(0));
  }, [caminho]);

  const pagina = PAGINAS[caminho] ?? { titulo: '', subtitulo: '' };
  const subtitulo = caminho === '/' ? data : pagina.subtitulo;

  return (
    <div className="app">
      <aside className="menu">
        <div className="marca">
          <div className="marca-logo">LD</div>
          <div>
            <strong>Lar do Seu Doca</strong>
            <span>Controle de Estoque</span>
          </div>
        </div>
        <nav>
          {MENU.map((m) =>
            m.href ? (
              <Link
                key={m.rotulo}
                href={m.href}
                className={`menu-item ${m.href === caminho ? 'ativo' : ''}`}
              >
                {m.rotulo}
                {m.alertas && qtdAlertas > 0 && <span className="contador">{qtdAlertas}</span>}
              </Link>
            ) : (
              <span key={m.rotulo} className="menu-item desativado" title="Fora do escopo das PoCs">
                {m.rotulo}
                <small>em breve</small>
              </span>
            ),
          )}
        </nav>
        <div className="usuario">
          <div className="avatar">O</div>
          <div>
            <strong>Operador</strong>
            <span>Demonstração · sem login</span>
          </div>
        </div>
      </aside>

      <div className="principal">
        <header className="topo">
          <div>
            <h1>{pagina.titulo}</h1>
            {subtitulo && <p>{subtitulo}</p>}
          </div>
        </header>
        <main className="conteudo">{children}</main>
      </div>
    </div>
  );
}
