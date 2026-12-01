import Link from 'next/link';

export default function Inicio() {
  return (
    <>
      <h1>Controle de Estoque – Provas de Conceito</h1>
      <p className="subtitulo">Projeto de Extensão ES1 · UNIVALI · Time Cobol</p>
      <div className="links">
        <Link href="/entradas/nova">
          <div className="card">
            <h3>PoC 01 · Nova Entrada</h3>
            <p className="dica">
              UC01 – Entrada vinculada à origem, com lote, validade e ordenação FEFO.
            </p>
          </div>
        </Link>
        <Link href="/saidas/nova">
          <div className="card">
            <h3>PoC 02 · Nova Saída</h3>
            <p className="dica">
              UC02 – Dispensação com indicação FEFO, autorização por setor e alerta de
              ressuprimento.
            </p>
          </div>
        </Link>
        <Link href="/estoque">
          <div className="card">
            <h3>Estoque</h3>
            <p className="dica">Saldo por item, lotes, movimentações e alertas registrados.</p>
          </div>
        </Link>
      </div>
    </>
  );
}
