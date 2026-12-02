'use client';
// Estoque e lotes: saldos por produto, lote e validade + alertas e movimentações registradas
import { useEffect, useState } from 'react';
import {
  Alerta,
  api,
  carregarEstoque,
  formatarData,
  formatarDataHora,
  Item,
  LoteDoItem,
  Movimentacao,
  ROTULO_ORIGEM,
  statusLote,
} from '@/lib/api';

type Status = 'bloqueado' | 'prioritario' | 'minimo' | 'ok' | 'esgotado';

const SELO: Record<Status, { texto: string; classe: string }> = {
  bloqueado: { texto: 'Bloqueado', classe: 'erro' },
  prioritario: { texto: 'Prioritário', classe: 'aviso' },
  minimo: { texto: 'Mínimo', classe: 'erro' },
  ok: { texto: 'OK', classe: 'ok' },
  esgotado: { texto: 'Esgotado', classe: '' },
};

const FILTROS: { valor: Status | 'todos'; rotulo: string }[] = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'prioritario', rotulo: 'Prioritário' },
  { valor: 'bloqueado', rotulo: 'Bloqueado' },
  { valor: 'minimo', rotulo: 'Abaixo do mínimo' },
];

interface Linha {
  chave: string;
  item: Item;
  lote: LoteDoItem | null;
  status: Status;
}

function status(item: Item, lote: LoteDoItem | null): Status {
  if (lote && lote.saldo === 0) return 'esgotado';
  const s = lote ? statusLote(lote) : 'ok';
  if (s !== 'ok') return s;
  return item.abaixoDoMinimo ? 'minimo' : 'ok';
}

export default function Estoque() {
  const [itens, setItens] = useState<Item[]>([]);
  const [lotes, setLotes] = useState<LoteDoItem[]>([]);
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [movs, setMovs] = useState<Movimentacao[]>([]);
  const [erro, setErro] = useState('');
  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('');
  const [origem, setOrigem] = useState('');
  const [filtro, setFiltro] = useState<Status | 'todos'>('todos');

  useEffect(() => {
    Promise.all([
      carregarEstoque().then(({ itens, lotes }) => {
        setItens(itens);
        setLotes(lotes);
      }),
      api<Alerta[]>('/api/alertas').then(setAlertas),
      api<Movimentacao[]>('/api/movimentacoes').then(setMovs),
    ]).catch((e) => setErro(e.message));
  }, []);

  // Uma linha por lote; produto sem lote aparece uma vez com "—"
  const linhas: Linha[] = itens.flatMap((item): Linha[] => {
    const doItem = lotes.filter((l) => l.item.id === item.id);
    if (doItem.length === 0)
      return [{ chave: `i${item.id}`, item, lote: null, status: status(item, null) }];
    return doItem.map((l) => ({ chave: `l${l.id}`, item, lote: l, status: status(item, l) }));
  });

  const categorias = Array.from(new Set(itens.map((i) => i.categoria))).sort();
  const visiveis = linhas.filter(
    (l) =>
      l.item.nome.toLowerCase().includes(busca.toLowerCase()) &&
      (!categoria || l.item.categoria === categoria) &&
      (!origem || l.lote?.origem === origem) &&
      (filtro === 'todos' || (filtro === 'minimo' ? l.item.abaixoDoMinimo : l.status === filtro)),
  );

  function exportarCSV() {
    const cab = [
      'Produto',
      'Categoria',
      'Lote',
      'Validade',
      'Saldo',
      'Mínimo',
      'Origem',
      'Documento',
      'Status',
    ];
    const corpo = visiveis.map((l) => [
      l.item.nome,
      l.item.categoria,
      l.lote?.numero ?? '',
      l.lote ? formatarData(l.lote.validade) : '',
      l.lote ? l.lote.saldo : 0,
      l.item.estoqueMinimo,
      l.lote ? (ROTULO_ORIGEM[l.lote.origem] ?? l.lote.origem) : '',
      l.lote?.documento ?? '',
      SELO[l.status].texto,
    ]);
    const csv = [cab, ...corpo]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';'))
      .join('\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'estoque-e-lotes.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      {erro && (
        <p className="mensagem erro" style={{ marginTop: 0, marginBottom: 16 }}>
          {erro}
        </p>
      )}

      <div className="card filtros">
        <input
          placeholder="Filtrar por produto…"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
        <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          <option value="">Categoria: Todas</option>
          {categorias.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select value={origem} onChange={(e) => setOrigem(e.target.value)}>
          <option value="">Origem: Todas</option>
          {Object.entries(ROTULO_ORIGEM).map(([v, r]) => (
            <option key={v} value={v}>
              {r}
            </option>
          ))}
        </select>
        <div className="chips">
          {FILTROS.map((f) => (
            <button
              key={f.valor}
              type="button"
              className={`chip ${filtro === f.valor ? 'ativo' : ''}`}
              onClick={() => setFiltro(f.valor)}
            >
              {f.rotulo}
            </button>
          ))}
        </div>
      </div>

      <div className="tabela tabela-rolagem">
        <table>
          <thead>
            <tr>
              <th>Produto</th>
              <th>Categoria</th>
              <th>Lote</th>
              <th>Validade</th>
              <th>Saldo</th>
              <th>Mínimo</th>
              <th>Origem</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {visiveis.map(({ chave, item, lote, status }) => (
              <tr key={chave}>
                <td>{item.nome}</td>
                <td>{item.categoria}</td>
                <td>{lote?.numero ?? '—'}</td>
                <td>{lote ? formatarData(lote.validade) : '—'}</td>
                <td>{lote ? lote.saldo : 0} un</td>
                <td>{item.estoqueMinimo}</td>
                <td>
                  {lote ? `${ROTULO_ORIGEM[lote.origem] ?? lote.origem} · ${lote.documento}` : '—'}
                </td>
                <td>
                  <span className={`selo ${SELO[status].classe}`}>{SELO[status].texto}</span>
                </td>
              </tr>
            ))}
            {visiveis.length === 0 && (
              <tr>
                <td colSpan={8} className="vazio">
                  Nenhum lote encontrado com esses filtros.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="legenda">
        <b>Legenda:</b>
        <span className="selo ok">OK</span>
        <span className="selo aviso">Prioritário · vence em ≤ 10 dias (FEFO)</span>
        <span className="selo erro">Bloqueado · vencido, aguardando descarte</span>
        <span className="selo erro">Mínimo · saldo ≤ estoque mínimo</span>
      </div>
      <div className="rodape-tabela">
        <span>
          Mostrando {visiveis.length} de {linhas.length} lotes
        </span>
        <button type="button" className="secundario" onClick={exportarCSV}>
          Exportar CSV
        </button>
      </div>

      <div className="painel-colunas" style={{ marginTop: 24 }}>
        <div className="card">
          <div className="secao">Últimas movimentações</div>
          {movs.length === 0 ? (
            <p className="vazio">Nenhuma movimentação registrada.</p>
          ) : (
            <div className="tabela tabela-rolagem">
              <table>
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Tipo</th>
                    <th>Item</th>
                    <th>Lote</th>
                    <th>Qtd.</th>
                    <th>Setor</th>
                    <th>Justificativa</th>
                  </tr>
                </thead>
                <tbody>
                  {movs.map((m) => (
                    <tr key={m.id}>
                      <td>{formatarDataHora(m.criadaEm)}</td>
                      <td>{m.tipo}</td>
                      <td>{m.lote.item.nome}</td>
                      <td>{m.lote.numero ?? `#${m.lote.id}`}</td>
                      <td>{m.quantidade}</td>
                      <td>{m.setor?.nome ?? '—'}</td>
                      <td>{m.justificativa ?? ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="secao">Alertas de ressuprimento</div>
          {alertas.length === 0 && <p className="vazio">Nenhum alerta registrado.</p>}
          <div className="alertas">
            {alertas.map((a) => (
              <div key={a.id} className="alerta erro">
                <strong>{formatarDataHora(a.criadoEm)}</strong>
                {a.mensagem}
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
