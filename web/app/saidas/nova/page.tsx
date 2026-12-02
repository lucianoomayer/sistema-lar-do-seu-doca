'use client';
// Tela "Registrar saída" - PoC 02 (UC02 - Registrar Saída de Insumo / Dispensação)
import { FormEvent, useEffect, useState } from 'react';
import {
  api,
  ApiError,
  diasParaVencer,
  estaVencido,
  formatarData,
  Item,
  Lote,
  ROTULO_TIPO,
  Setor,
} from '@/lib/api';

interface Resultado {
  loteId: number;
  lotePrioritarioId: number;
  divergenciaFEFO: boolean;
  saldoRestanteItem: number;
  alertaRessuprimento: boolean;
}

type Msg = { tipo: 'erro' | 'sucesso' | 'aviso'; titulo: string; texto: string };

export default function NovaSaida() {
  const [itens, setItens] = useState<Item[]>([]);
  const [setores, setSetores] = useState<Setor[]>([]);
  const [setorId, setSetorId] = useState('');
  const [itemId, setItemId] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [lotes, setLotes] = useState<Lote[]>([]); // disponíveis, em ordem FEFO
  const [bloqueados, setBloqueados] = useState<Lote[]>([]); // vencidos/bloqueados com saldo (só exibição)
  const [loteId, setLoteId] = useState<number | null>(null);
  const [justificativa, setJustificativa] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [enviando, setEnviando] = useState(false);

  const carregarItens = () => api<Item[]>('/api/itens').then(setItens);

  useEffect(() => {
    Promise.all([carregarItens(), api<Setor[]>('/api/setores').then(setSetores)]).catch((e) =>
      setMsgs([{ tipo: 'erro', titulo: 'Erro de conexão', texto: e.message }]),
    );
  }, []);

  const carregarLotes = async (id: string) => {
    const [disp, todos] = id
      ? await Promise.all([
          api<Lote[]>(`/api/itens/${id}/lotes`),
          api<Lote[]>(`/api/itens/${id}/lotes?todos=true`),
        ])
      : [[], []];
    setLotes(disp);
    setBloqueados(todos.filter((l) => l.saldo > 0 && (l.bloqueado || estaVencido(l))));
    setLoteId(disp[0]?.id ?? null); // sistema sugere o lote prioritário FEFO
    setJustificativa('');
  };

  useEffect(() => {
    carregarLotes(itemId).catch(() => setLotes([]));
  }, [itemId]);

  const item = itens.find((i) => String(i.id) === itemId);
  const setor = setores.find((s) => String(s.id) === setorId);
  const prioritario = lotes[0];
  const escolhido = lotes.find((l) => l.id === loteId);
  const divergente = !!prioritario && loteId !== null && loteId !== prioritario.id;
  const naoAutorizado = !!item && !!setor && !setor.tiposPermitidos.includes(item.tipo);
  const qtd = Number(quantidade) || 0;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setMsgs([]);
    setEnviando(true);
    try {
      const r = await api<Resultado>('/api/saidas', {
        method: 'POST',
        body: JSON.stringify({
          itemId: Number(itemId),
          setorId: Number(setorId),
          quantidade: Number(quantidade),
          loteId,
          justificativa,
        }),
      });
      const novas: Msg[] = [
        {
          tipo: 'sucesso',
          titulo: 'Saída registrada com sucesso',
          texto: `Lote #${r.loteId}. Saldo restante do item: ${r.saldoRestanteItem}.`,
        },
      ];
      if (r.divergenciaFEFO)
        novas.push({
          tipo: 'aviso',
          titulo: 'Divergência FEFO registrada (RN18)',
          texto: `O lote prioritário era o #${r.lotePrioritarioId}; a justificativa ficou gravada.`,
        });
      if (r.alertaRessuprimento)
        novas.push({
          tipo: 'aviso',
          titulo: 'Alerta de ressuprimento (RN17)',
          texto: `Saldo ≤ estoque mínimo (${item?.estoqueMinimo}). A coordenação foi alertada.`,
        });
      setMsgs(novas);
      setQuantidade('');
      await Promise.all([carregarLotes(itemId), carregarItens()]);
    } catch (err) {
      const ex = err as ApiError;
      setMsgs([
        {
          tipo: 'erro',
          titulo: ex.regra ? `Regra ${ex.regra}` : 'Não foi possível registrar',
          texto: ex.message,
        },
      ]);
    } finally {
      setEnviando(false);
    }
  }

  // Prévia do saldo, como no protótipo
  let previa: Msg | null = null;
  if (item && escolhido && qtd > 0) {
    const noLote = escolhido.saldo - qtd;
    const total = item.saldo - qtd;
    const lote = escolhido.numero ?? `#${escolhido.id}`;
    if (noLote < 0)
      previa = {
        tipo: 'erro',
        titulo: `Saldo insuficiente no lote ${lote} (${escolhido.saldo} un)`,
        texto: 'A saída será recusada (RN12): o saldo nunca fica negativo.',
      };
    else
      previa = {
        tipo: total <= item.estoqueMinimo ? 'aviso' : 'sucesso',
        titulo: `Saldo após a saída: ${noLote} un no lote ${lote} · ${total} un no total`,
        texto:
          total <= item.estoqueMinimo
            ? `Estoque mínimo (${item.estoqueMinimo}) atingido: será emitido alerta de ressuprimento.`
            : `Estoque mínimo (${item.estoqueMinimo}) não atingido. Nenhum alerta de ressuprimento.`,
      };
  }

  return (
    <div className="duas-colunas">
      <form className="card" onSubmit={enviar}>
        <div className="secao">Solicitação</div>
        <div className="grade-2">
          <div>
            <label className="obrigatorio">Setor solicitante</label>
            <select value={setorId} onChange={(e) => setSetorId(e.target.value)}>
              <option value="">Selecione…</option>
              {setores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome} ({s.centroCusto})
                </option>
              ))}
            </select>
            {setor && (
              <p className="dica">
                Autorizado: {setor.tiposPermitidos.map((t) => ROTULO_TIPO[t]).join(', ')}
              </p>
            )}
          </div>
        </div>
        <div className="grade-prod" style={{ marginTop: 16 }}>
          <div>
            <label className="obrigatorio">Produto</label>
            <select value={itemId} onChange={(e) => setItemId(e.target.value)}>
              <option value="">Selecione…</option>
              {itens.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.nome}
                </option>
              ))}
            </select>
            {item && (
              <p className="dica">
                {ROTULO_TIPO[item.tipo]} · saldo {item.saldo} · mínimo {item.estoqueMinimo}
              </p>
            )}
          </div>
          <div>
            <label className="obrigatorio">Quantidade</label>
            <input
              type="number"
              min={1}
              value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)}
            />
          </div>
        </div>

        {naoAutorizado && (
          <div className="mensagem erro">
            <strong>Setor não autorizado (RN20)</strong>
            <span>
              {setor?.nome} não pode retirar itens do tipo {ROTULO_TIPO[item!.tipo]}.
            </span>
          </div>
        )}

        {item && (
          <div style={{ marginTop: 20 }}>
            <div
              className="rotulo-campo"
              style={{ fontSize: 14, color: 'var(--texto)', marginBottom: 10 }}
            >
              Lote indicado pelo sistema (FEFO · primeiro a vencer, primeiro a sair)
            </div>
            {lotes.length === 0 && bloqueados.length === 0 && (
              <p className="vazio">Nenhum lote com saldo para este produto.</p>
            )}
            <div className="lista-lotes">
              {bloqueados.map((l) => (
                <div key={l.id} className="opcao lote-opcao inativo">
                  <input type="radio" disabled />
                  <span className="lote-num">Lote {l.numero ?? `#${l.id}`}</span>
                  <span className="lote-info">
                    Venceu {formatarData(l.validade)}
                    <small>Saldo: {l.saldo}</small>
                  </span>
                  <span className="selo erro">Bloqueado · vencido</span>
                </div>
              ))}
              {lotes.map((l, i) => {
                const marcado = loteId === l.id;
                const dias = diasParaVencer(l.validade);
                return (
                  <label
                    key={l.id}
                    className={`opcao lote-opcao ${marcado ? 'marcada' : ''} ${i === 0 ? 'prioritario' : ''}`}
                  >
                    <input
                      type="radio"
                      name="lote"
                      checked={marcado}
                      onChange={() => setLoteId(l.id)}
                    />
                    <span className="lote-num" style={{ fontWeight: marcado ? 700 : 400 }}>
                      Lote {l.numero ?? `#${l.id}`}
                    </span>
                    <span className="lote-info">
                      {l.validade
                        ? `Vence ${formatarData(l.validade)}${dias !== null ? ` (${dias} dias)` : ''}`
                        : 'Sem validade'}
                      <small>
                        Saldo: {l.saldo} · {l.documento}
                      </small>
                    </span>
                    {i === 0 ? (
                      <span className="selo aviso">Prioritário · retirar este</span>
                    ) : (
                      <span className="selo ok">Disponível</span>
                    )}
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {previa && (
          <div className={`mensagem ${previa.tipo}`}>
            <strong>{previa.titulo}</strong>
            <span>{previa.texto}</span>
          </div>
        )}

        {divergente && (
          <div style={{ marginTop: 16 }}>
            <div className="mensagem aviso" style={{ marginTop: 0, marginBottom: 12 }}>
              <strong>Lote diferente do indicado pelo FEFO</strong>
              <span>
                O lote prioritário é o {prioritario.numero ?? `#${prioritario.id}`}, que vence
                primeiro. Informe a justificativa (RN18).
              </span>
            </div>
            <label className="obrigatorio">Justificativa</label>
            <textarea
              rows={2}
              value={justificativa}
              onChange={(e) => setJustificativa(e.target.value)}
              placeholder="Ex.: embalagem do lote prioritário danificada"
            />
          </div>
        )}

        {msgs.map((m, i) => (
          <div key={i} className={`mensagem ${m.tipo}`}>
            <strong>{m.titulo}</strong>
            <span>{m.texto}</span>
          </div>
        ))}

        <div className="botoes">
          <button
            type="button"
            className="secundario"
            onClick={() => {
              setSetorId('');
              setItemId('');
              setQuantidade('');
              setMsgs([]);
            }}
          >
            Cancelar
          </button>
          <button disabled={enviando || !itemId || !setorId}>
            {enviando ? 'Registrando…' : 'Confirmar retirada'}
          </button>
        </div>
      </form>

      <div className="lateral">
        <div className="card regras">
          <div className="card-titulo">Regras aplicadas</div>
          <p>RN20 · Só o setor responsável retira o item (enfermagem → medicamentos).</p>
          <p>
            RN13 · O sistema indica o lote de vencimento mais próximo (FEFO); lotes vencidos ficam
            bloqueados.
          </p>
          <p>RN18 · Retirar outro lote exige justificativa, registrada na movimentação.</p>
          <p>RN12 · O saldo nunca fica negativo.</p>
          <p>RN17 · Ao atingir o estoque mínimo, a coordenação recebe alerta de ressuprimento.</p>
        </div>
      </div>
    </div>
  );
}
