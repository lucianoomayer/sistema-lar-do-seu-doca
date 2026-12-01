'use client';
// Tela "Nova Entrada" - PoC 01 (UC01 - Registrar Entrada de Insumo)
import { FormEvent, useEffect, useState } from 'react';
import { TabelaLotes } from '@/components/TabelaLotes';
import { api, ApiError, Item, Lote, ROTULO_TIPO } from '@/lib/api';

const vazio = {
  itemId: '',
  origem: 'DOACAO',
  documento: '',
  quantidade: '',
  lote: '',
  validade: '',
};

export default function NovaEntrada() {
  const [itens, setItens] = useState<Item[]>([]);
  const [form, setForm] = useState(vazio);
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [msg, setMsg] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    api<Item[]>('/api/itens')
      .then(setItens)
      .catch((e) => setMsg({ tipo: 'erro', texto: e.message }));
  }, []);

  const item = itens.find((i) => String(i.id) === form.itemId);
  const exigeLote = item?.tipo === 'MEDICAMENTO' || item?.tipo === 'PERECIVEL';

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
        texto: `Entrada registrada: lote #${lote.id}${lote.numero ? ` (${lote.numero})` : ''}, saldo ${lote.saldo}. Tempo de resposta: ${ms} ms.`,
      });
      setForm({ ...vazio, itemId: form.itemId, origem: form.origem });
      await carregarLotes(form.itemId);
    } catch (err) {
      const ex = err as ApiError;
      setMsg({ tipo: 'erro', texto: `${ex.regra ? `[${ex.regra}] ` : ''}${ex.message}` });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <h1>Nova Entrada</h1>
      <p className="subtitulo">
        PoC 01 · Registrar entrada vinculada à origem, com lote, validade e ordenação FEFO
      </p>

      <form className="card" onSubmit={enviar}>
        <div className="grade">
          <div>
            <label className="obrigatorio">Item</label>
            <select {...campo('itemId')}>
              <option value="">Selecione…</option>
              {itens.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.nome} ({ROTULO_TIPO[i.tipo]})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="obrigatorio">Origem</label>
            <select {...campo('origem')}>
              <option value="COMPRA_DIRETA">Compra direta</option>
              <option value="SUBVENCAO">Subvenção pública</option>
              <option value="DOACAO">Doação</option>
            </select>
          </div>
          <div>
            <label className="obrigatorio">Documento da origem</label>
            <input placeholder="NF, termo de subvenção ou de doação" {...campo('documento')} />
            <p className="dica">Upload do arquivo simulado pelo número do documento.</p>
          </div>
          <div>
            <label className="obrigatorio">Quantidade</label>
            <input type="number" min={1} {...campo('quantidade')} />
          </div>
          <div>
            <label className={exigeLote ? 'obrigatorio' : ''}>Lote</label>
            <input {...campo('lote')} />
          </div>
          <div>
            <label className={exigeLote ? 'obrigatorio' : ''}>Validade</label>
            <input type="date" {...campo('validade')} />
            {exigeLote && (
              <p className="dica">Obrigatórios para medicamentos e perecíveis (RN10).</p>
            )}
          </div>
        </div>
        <div style={{ marginTop: 18 }}>
          <button disabled={enviando || !form.itemId}>
            {enviando ? 'Registrando…' : 'Registrar entrada'}
          </button>
        </div>
        {msg && <p className={`mensagem ${msg.tipo}`}>{msg.texto}</p>}
      </form>

      {item && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Lotes de {item.nome} em ordem de consumo (FEFO)</h3>
          <TabelaLotes lotes={lotes} />
        </div>
      )}
    </>
  );
}
