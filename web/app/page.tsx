'use client';
// Painel: indicadores, ações rápidas, alertas do dia e últimas movimentações (dados reais da API)
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  api,
  carregarEstoque,
  diasParaVencer,
  formatarData,
  formatarDataHora,
  formatarNumero,
  Item,
  LoteDoItem,
  Movimentacao,
  ROTULO_ORIGEM,
  statusLote,
} from '@/lib/api';

const SELO_MOV: Record<Movimentacao['tipo'], { texto: string; classe: string }> = {
  ENTRADA: { texto: 'Entrada', classe: 'ok' },
  SAIDA: { texto: 'Saída', classe: 'info' },
  DESCARTE: { texto: 'Descarte', classe: 'erro' },
  RECUSA: { texto: 'Recusa', classe: 'aviso' },
};

export default function Painel() {
  const [itens, setItens] = useState<Item[]>([]);
  const [lotes, setLotes] = useState<LoteDoItem[]>([]);
  const [movs, setMovs] = useState<Movimentacao[]>([]);
  const [erro, setErro] = useState('');

  useEffect(() => {
    Promise.all([
      carregarEstoque().then(({ itens, lotes }) => {
        setItens(itens);
        setLotes(lotes);
      }),
      api<Movimentacao[]>('/api/movimentacoes').then(setMovs),
    ]).catch((e) => setErro(e.message));
  }, []);

  const comSaldo = lotes.filter((l) => l.saldo > 0);
  const bloqueados = comSaldo.filter((l) => statusLote(l) === 'bloqueado');
  const prioritarios = comSaldo
    .filter((l) => statusLote(l) === 'prioritario')
    .sort((a, b) => (a.validade ?? '').localeCompare(b.validade ?? ''));
  const abaixoMinimo = itens.filter((i) => i.abaixoDoMinimo);
  const totalUnidades = itens.reduce((s, i) => s + i.saldo, 0);
  const totalAlertas = bloqueados.length + prioritarios.length + abaixoMinimo.length;

  return (
    <>
      {erro && (
        <p className="mensagem erro" style={{ marginTop: 0, marginBottom: 24 }}>
          {erro}
        </p>
      )}

      <div className="indicadores">
        <div className="card indicador">
          <div className="rotulo">Itens em estoque</div>
          <div className="valor">{formatarNumero(totalUnidades)}</div>
          <div className="nota">em {itens.length} produtos</div>
        </div>
        <div className="card indicador">
          <div className="rotulo">Lotes vencendo ≤ 10 dias</div>
          <div className="valor aviso">{prioritarios.length}</div>
          <div className="nota">prioritários (FEFO)</div>
        </div>
        <div className="card indicador">
          <div className="rotulo">Lotes vencidos / bloqueados</div>
          <div className="valor erro">{bloqueados.length}</div>
          <div className="nota">aguardando descarte</div>
        </div>
        <div className="card indicador">
          <div className="rotulo">Abaixo do estoque mínimo</div>
          <div className="valor erro">{abaixoMinimo.length}</div>
          <div className="nota">ressuprimento pendente</div>
        </div>
      </div>

      <div className="card acoes-rapidas">
        <div className="secao">Ações rápidas</div>
        <div className="linha">
          <Link href="/entradas/nova" className="botao">
            + Registrar entrada
          </Link>
          <Link href="/saidas/nova" className="botao secundario">
            − Registrar saída
          </Link>
          <Link href="/estoque" className="botao secundario">
            Consultar estoque
          </Link>
          <a href="#alertas" className="botao secundario">
            Ver alertas ({totalAlertas})
          </a>
        </div>
      </div>

      <div className="painel-colunas">
        <div className="card" id="alertas">
          <div className="secao">Alertas do dia</div>
          {totalAlertas === 0 && <p className="vazio">Nenhum alerta no momento.</p>}
          <div className="alertas">
            {bloqueados.map((l) => (
              <div key={`b${l.id}`} className="alerta erro">
                <strong>Vencido · bloqueado para retirada</strong>
                {l.item.nome} · Lote {l.numero ?? `#${l.id}`} · venceu em {formatarData(l.validade)}{' '}
                · {l.saldo} un
              </div>
            ))}
            {prioritarios.map((l) => (
              <div key={`p${l.id}`} className="alerta aviso">
                <strong>
                  Vence em {diasParaVencer(l.validade)} dias · consumir primeiro (FEFO)
                </strong>
                {l.item.nome} · Lote {l.numero ?? `#${l.id}`} · validade {formatarData(l.validade)}{' '}
                · {l.saldo} un
              </div>
            ))}
            {abaixoMinimo.map((i) => (
              <div key={`m${i.id}`} className="alerta erro">
                <strong>Estoque mínimo atingido</strong>
                {i.nome} · saldo {i.saldo} · mínimo {i.estoqueMinimo}
              </div>
            ))}
          </div>
          <Link href="/estoque" className="link-mais">
            Ver estoque e lotes →
          </Link>
        </div>

        <div className="card">
          <div className="secao">Últimas movimentações</div>
          {movs.length === 0 && <p className="vazio">Nenhuma movimentação registrada.</p>}
          <div className="movs">
            {movs.slice(0, 6).map((m) => {
              const selo = SELO_MOV[m.tipo];
              return (
                <div key={m.id} className="mov">
                  <div>
                    <span className={`selo ${selo.classe}`}>{selo.texto}</span>
                  </div>
                  <div>
                    <div className="titulo">
                      {m.lote.item.nome} · {m.quantidade} un
                    </div>
                    <div className="detalhe">
                      {m.setor?.nome ?? ROTULO_ORIGEM[m.lote.origem] ?? m.lote.origem} ·{' '}
                      {formatarDataHora(m.criadaEm)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
