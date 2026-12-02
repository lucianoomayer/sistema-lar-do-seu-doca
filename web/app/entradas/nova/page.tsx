'use client';
// Tela "Registrar entrada" - PoC 01 (UC01 - Registrar Entrada de Insumo)
import { FormEvent, useEffect, useState } from 'react';
import {
  api,
  ApiError,
  diasParaVencer,
  formatarData,
  Item,
  Lote,
  ROTULO_ORIGEM,
  ROTULO_TIPO,
} from '@/lib/api';

const vazio = {
  itemId: '',
  origem: 'COMPRA_DIRETA',
  documento: '',
  quantidade: '',
  lote: '',
  validade: '',
};

const ORIGENS = [
  {
    valor: 'COMPRA_DIRETA',
    rotulo: 'Compra direta',
    exige: 'Exige nota fiscal',
    doc: 'Número da nota fiscal',
  },
  {
    valor: 'SUBVENCAO',
    rotulo: 'Subvenção pública',
    exige: 'Exige termo e órgão',
    doc: 'Termo de subvenção',
  },
  { valor: 'DOACAO', rotulo: 'Doação', exige: 'Exige termo de doação', doc: 'Termo de doação' },
];

export default function NovaEntrada() {
  const [itens, setItens] = useState<Item[]>([]);
  const [form, setForm] = useState(vazio);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [msg, setMsg] = useState<{
    tipo: 'erro' | 'sucesso';
    titulo: string;
    texto: string;
  } | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api<Item[]>('/api/itens')
      .then(setItens)
      .catch((e) => setMsg({ tipo: 'erro', titulo: 'Erro de conexão', texto: e.message }));
  }, []);

  const item = itens.find((i) => String(i.id) === form.itemId);
  const exigeLote = item?.tipo === 'MEDICAMENTO' || item?.tipo === 'PERECIVEL';
  const origem = ORIGENS.find((o) => o.valor === form.origem)!;

  const carregarLotes = async (itemId: string) =>
    setLotes(itemId ? await api<Lote[]>(`/api/itens/${itemId}/lotes`) : []);

  useEffect(() => {
    carregarLotes(form.itemId).catch(() => setLotes([]));
  }, [form.itemId]);

  const campo = (nome: keyof typeof vazio) => ({
    value: form[nome],
    onChange: (e: { target: { value: string } }) => setForm({ ...form, [nome]: e.target.value }),
  });

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setMsg(null);
    setEnviando(true);
    try {
      const inicio = performance.now();
      const lote = await api<Lote>('/api/entradas', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          itemId: Number(form.itemId),
          quantidade: Number(form.quantidade),
        }),
      });
      const ms = Math.round(performance.now() - inicio);
      setMsg({
        tipo: 'sucesso',
        titulo: `Entrada registrada com sucesso · ${origem.rotulo} · ${form.documento}`,
        texto: `Lote #${lote.id}${lote.numero ? ` (${lote.numero})` : ''}, saldo ${lote.saldo}. Tempo de resposta: ${ms} ms.`,
      });
      setForm({ ...vazio, itemId: form.itemId, origem: form.origem });
      await carregarLotes(form.itemId);
    } catch (err) {
      const ex = err as ApiError;
      setMsg({
        tipo: 'erro',
        titulo: ex.regra ? `Regra ${ex.regra}` : 'Não foi possível registrar',
        texto: ex.message,
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="duas-colunas">
      <form className="card" onSubmit={enviar}>
        <div className="secao">1. Origem da entrada *</div>
        <div className="grade-3">
          {ORIGENS.map((o) => (
            <label key={o.valor} className={`opcao ${form.origem === o.valor ? 'marcada' : ''}`}>
              <input
                type="radio"
                name="origem"
                checked={form.origem === o.valor}
                onChange={() => setForm({ ...form, origem: o.valor })}
              />
              <span>
                <strong>{o.rotulo}</strong>
                <small>{o.exige}</small>
              </span>
            </label>
          ))}
        </div>

        <div className="grade-2" style={{ marginTop: 20 }}>
          <div>
            <label className="obrigatorio">{origem.doc}</label>
            <input placeholder="Ex.: NF 000.004.512" {...campo('documento')} />
            <p className="dica">Upload do arquivo simulado pelo número do documento (RN04).</p>
          </div>
        </div>

        <hr className="divisor" />

        <div className="secao">2. Dados do item</div>
        <div className="grade-prod">
          <div>
            <label className="obrigatorio">Produto</label>
            <select {...campo('itemId')}>
              <option value="">Selecione…</option>
              {itens.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="obrigatorio">Quantidade</label>
            <input type="number" min={1} {...campo('quantidade')} />
          </div>
        </div>

        {item && (
          <div className={`interruptor ${exigeLote ? 'ligado' : ''}`} style={{ marginTop: 20 }}>
            <span className="trilho" />
            Medicamento ou perecível (controle sanitário ANVISA) · {ROTULO_TIPO[item.tipo]}
          </div>
        )}
        {exigeLote && (
          <div className="mensagem info">
            <strong>Lote e validade obrigatórios</strong>
            <span>
              Itens de controle sanitário só são cadastrados com lote e data de validade (RN10).
            </span>
          </div>
        )}

        <div className="grade-2" style={{ marginTop: 20 }}>
          <div>
            <label className={exigeLote ? 'obrigatorio' : ''}>Número do lote</label>
            <input placeholder="Ex.: DP2311" {...campo('lote')} />
          </div>
          <div>
            <label className={exigeLote ? 'obrigatorio' : ''}>Data de validade</label>
            <input type="date" {...campo('validade')} />
          </div>
        </div>
        <p className="dica" style={{ marginTop: 16 }}>
          Após confirmar, o sistema calcula a ordem de consumo (FEFO) considerando os lotes
          existentes.
        </p>

        {msg && (
          <div className={`mensagem ${msg.tipo}`}>
            <strong>{msg.titulo}</strong>
            <span>{msg.texto}</span>
          </div>
        )}

        <div className="botoes">
          <button
            type="button"
            className="secundario"
            onClick={() => {
              setForm(vazio);
              setMsg(null);
            }}
          >
            Limpar
          </button>
          <button disabled={enviando || !form.itemId}>
            {enviando ? 'Registrando…' : 'Confirmar entrada'}
          </button>
        </div>
      </form>

      <div className="lateral">
        <div className="card regras">
          <div className="card-titulo">Regras aplicadas</div>
          <p>RN04 · Toda entrada é vinculada a uma origem com documento obrigatório.</p>
          <p>RN10 · Medicamentos e perecíveis só entram com lote e data de validade.</p>
          <p>RN13 · Os lotes são consumidos do vencimento mais próximo ao mais distante (FEFO).</p>
        </div>

        <div className="card">
          <div className="card-titulo">Ordem de consumo (FEFO)</div>
          {!item && <p className="vazio">Selecione um produto para ver os lotes.</p>}
          {item && lotes.length === 0 && (
            <p className="vazio">Nenhum lote disponível (com saldo e dentro da validade).</p>
          )}
          <div className="lista-lotes">
            {lotes.map((l, i) => {
              const dias = diasParaVencer(l.validade);
              return (
                <div key={l.id} className="opcao" style={{ cursor: 'default', display: 'block' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontWeight: 700 }}>Lote {l.numero ?? `#${l.id}`}</strong>
                    <span className={`selo ${i === 0 ? 'ok' : 'info'}`}>{i + 1}º a consumir</span>
                  </div>
                  <small>
                    {l.saldo} un · validade {formatarData(l.validade)}
                    {dias !== null && ` (${dias} dias)`} · {ROTULO_ORIGEM[l.origem] ?? l.origem}
                  </small>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
