'use client';
// Consulta de saldo, lotes, movimentacoes e alertas
import { Fragment, useEffect, useState } from 'react';
import { api, formatarData, Item, Lote, ROTULO_TIPO } from '@/lib/api';

interface Alerta {
  id: number;
  mensagem: string;
  criadoEm: string;
}
interface Mov {
  id: number;
  tipo: string;
  quantidade: number;
  justificativa: string | null;
  criadaEm: string;
  lote: { id: number; numero: string | null; item: { nome: string } };
  setor: { nome: string } | null;
}

export default function Estoque() {
  const [itens, setItens] = useState<Item[]>([]);
  const [aberto, setAberto] = useState<number | null>(null);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [movs, setMovs] = useState<Mov[]>([]);
  const [erro, setErro] = useState('');

  useEffect(() => {
    Promise.all([
      api<Item[]>('/api/itens').then(setItens),
      api<Alerta[]>('/api/alertas').then(setAlertas),
      api<Mov[]>('/api/movimentacoes').then(setMovs),
    ]).catch((e) => setErro(e.message));
  }, []);

  async function abrir(id: number) {
    if (aberto === id) return setAberto(null);
    setLotes(await api<Lote[]>(`/api/itens/${id}/lotes?todos=true`));
    setAberto(id);
  }

  const hoje = Date.now();
  return (
    <>
      <h1>Estoque</h1>
      <p className="subtitulo">
        Saldo disponível por item (exclui lotes vencidos e bloqueados). Clique em um item para ver
        todos os lotes.
      </p>
      {erro && <p className="mensagem erro">{erro}</p>}

      <div className="card tabela-rolagem">
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Tipo</th>
              <th>Saldo</th>
              <th>Mínimo</th>
              <th>Situação</th>
            </tr>
          </thead>
          <tbody>
            {itens.map((i) => (
              <Fragment key={i.id}>
                <tr className="selecionavel" onClick={() => abrir(i.id)}>
                  <td>
                    {aberto === i.id ? '▾' : '▸'} {i.nome}
                  </td>
                  <td>{ROTULO_TIPO[i.tipo]}</td>
                  <td>{i.saldo}</td>
                  <td>{i.estoqueMinimo}</td>
                  <td>
                    {i.abaixoDoMinimo ? (
                      <span className="selo alerta">Ressuprir</span>
                    ) : (
                      <span className="selo ok">OK</span>
                    )}
                  </td>
                </tr>
                {aberto === i.id && (
                  <tr>
                    <td colSpan={5}>
                      <table>
                        <thead>
                          <tr>
                            <th>Lote</th>
                            <th>Validade</th>
                            <th>Saldo</th>
                            <th>Documento</th>
                            <th />
                          </tr>
                        </thead>
                        <tbody>
                          {lotes.map((l) => (
                            <tr key={l.id}>
                              <td>
                                {l.numero ?? '—'} <span className="dica">#{l.id}</span>
                              </td>
                              <td>{formatarData(l.validade)}</td>
                              <td>{l.saldo}</td>
                              <td>{l.documento}</td>
                              <td>
                                {l.validade && new Date(l.validade).getTime() < hoje ? (
                                  <span className="selo alerta">Vencido</span>
                                ) : null}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Alertas de ressuprimento</h3>
        {alertas.length === 0 ? (
          <p className="dica">Nenhum alerta registrado.</p>
        ) : (
          <ul>
            {alertas.map((a) => (
              <li key={a.id}>
                {new Date(a.criadoEm).toLocaleString('pt-BR')} – {a.mensagem}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card tabela-rolagem">
        <h3 style={{ marginTop: 0 }}>Últimas movimentações</h3>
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
                <td>{new Date(m.criadaEm).toLocaleString('pt-BR')}</td>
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
    </>
  );
}
