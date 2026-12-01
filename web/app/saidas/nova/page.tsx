'use client';
// Tela "Nova Saida" - PoC 02 (UC02 - Registrar Saida de Insumo / Dispensacao)
import { FormEvent, useEffect, useState } from 'react';
import { TabelaLotes } from '@/components/TabelaLotes';
import { api, ApiError, Item, Lote, ROTULO_TIPO, Setor } from '@/lib/api';

interface Resultado {
  loteId: number;
  lotePrioritarioId: number;
  divergenciaFEFO: boolean;
  saldoRestanteItem: number;
  alertaRessuprimento: boolean;
}

export default function NovaSaida() {
  const [itens, setItens] = useState<Item[]>([]);
  const [setores, setSetores] = useState<Setor[]>([]);
  const [setorId, setSetorId] = useState('');
  const [itemId, setItemId] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [lotes, setLotes] = useState<Lote[]>([]);
  const [loteId, setLoteId] = useState<number | null>(null);
  const [justificativa, setJustificativa] = useState('');
  const [msgs, setMsgs] = useState<{ tipo: 'erro' | 'sucesso' | 'aviso'; texto: string }[]>([]);
  const [enviando, setEnviando] = useState(false);

  const carregarItens = () => api<Item[]>('/api/itens').then(setItens);

  useEffect(() => {
    Promise.all([carregarItens(), api<Setor[]>('/api/setores').then(setSetores)]).catch((e) =>
      setMsgs([{ tipo: 'erro', texto: e.message }]),
    );
  }, []);

  const carregarLotes = async (id: string) => {
    const l = id ? await api<Lote[]>(`/api/itens/${id}/lotes`) : [];
    setLotes(l);
    setLoteId(l[0]?.id ?? null); // sistema sugere o lote prioritario FEFO
    setJustificativa('');
  };

  useEffect(() => {
    carregarLotes(itemId).catch(() => setLotes([]));
  }, [itemId]);

  const item = itens.find((i) => String(i.id) === itemId);
  const setor = setores.find((s) => String(s.id) === setorId);
  const prioritario = lotes[0];
  const divergente = !!prioritario && loteId !== null && loteId !== prioritario.id;
  const naoAutorizado = !!item && !!setor && !setor.tiposPermitidos.includes(item.tipo);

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
      const novas: typeof msgs = [
        {
          tipo: 'sucesso',
          texto: `Saída registrada no lote #${r.loteId}. Saldo restante do item: ${r.saldoRestanteItem}.`,
        },
      ];
      if (r.divergenciaFEFO)
        novas.push({
          tipo: 'aviso',
          texto: `Divergência FEFO registrada com justificativa (lote prioritário era o #${r.lotePrioritarioId}).`,
        });
      if (r.alertaRessuprimento)
        novas.push({
          tipo: 'aviso',
          texto: `Alerta de ressuprimento registrado: saldo ≤ estoque mínimo (${item?.estoqueMinimo}).`,
        });
      setMsgs(novas);
      setQuantidade('');
      await Promise.all([carregarLotes(itemId), carregarItens()]);
    } catch (err) {
      const ex = err as ApiError;
      setMsgs([{ tipo: 'erro', texto: `${ex.regra ? `[${ex.regra}] ` : ''}${ex.message}` }]);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <>
      <h1>Nova Saída</h1>
      <p className="subtitulo">
        PoC 02 · Dispensação com indicação FEFO, autorização por setor e alerta de ressuprimento
      </p>

      <form className="card" onSubmit={enviar}>
        <div className="grade">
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
          <div>
            <label className="obrigatorio">Item</label>
            <select value={itemId} onChange={(e) => setItemId(e.target.value)}>
              <option value="">Selecione…</option>
              {itens.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.nome} ({ROTULO_TIPO[i.tipo]})
                </option>
              ))}
            </select>
            {item && (
              <p className="dica">
                Saldo: {item.saldo} · Mínimo: {item.estoqueMinimo}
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
          <p className="mensagem aviso">
            O setor {setor?.nome} não está autorizado a retirar itens do tipo{' '}
            {ROTULO_TIPO[item!.tipo]} (RN20).
          </p>
        )}

        {item && (
          <div style={{ marginTop: 20 }}>
            <label>Lote (sugerido automaticamente pelo critério FEFO)</label>
            <TabelaLotes lotes={lotes} selecionado={loteId} aoSelecionar={setLoteId} />
          </div>
        )}

        {divergente && (
          <div className="mensagem aviso">
            <strong>Atenção:</strong> o lote escolhido não é o prioritário (#{prioritario.id}, vence
            primeiro). Informe a justificativa (RN18).
            <textarea
              rows={2}
              style={{ marginTop: 8 }}
              value={justificativa}
              onChange={(e) => setJustificativa(e.target.value)}
              placeholder="Ex.: embalagem do lote prioritário danificada"
            />
          </div>
        )}

        <div style={{ marginTop: 18 }}>
          <button disabled={enviando || !itemId || !setorId}>
            {enviando ? 'Registrando…' : 'Registrar saída'}
          </button>
        </div>
        {msgs.map((m, i) => (
          <p key={i} className={`mensagem ${m.tipo}`}>
            {m.texto}
          </p>
        ))}
      </form>
    </>
  );
}
