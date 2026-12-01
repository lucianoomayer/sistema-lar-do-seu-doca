'use client';
import { diasParaVencer, formatarData, Lote, ROTULO_ORIGEM } from '@/lib/api';

interface Props {
  lotes: Lote[];
  selecionado?: number | null;
  aoSelecionar?: (id: number) => void;
}

// Lotes na ordem FEFO devolvida pela API: o primeiro e o prioritario
export function TabelaLotes({ lotes, selecionado, aoSelecionar }: Props) {
  if (lotes.length === 0)
    return <p className="dica">Nenhum lote disponível (com saldo e dentro da validade).</p>;
  return (
    <div className="tabela-rolagem">
      <table>
        <thead>
          <tr>
            {aoSelecionar && <th />}
            <th>Ordem</th>
            <th>Lote</th>
            <th>Validade</th>
            <th>Saldo</th>
            <th>Origem</th>
            <th>Documento</th>
          </tr>
        </thead>
        <tbody>
          {lotes.map((l, i) => {
            const dias = diasParaVencer(l.validade);
            return (
              <tr
                key={l.id}
                className={`${i === 0 ? 'prioritario' : ''} ${aoSelecionar ? 'selecionavel' : ''}`}
                onClick={() => aoSelecionar?.(l.id)}
              >
                {aoSelecionar && (
                  <td>
                    <input
                      type="radio"
                      name="lote"
                      checked={selecionado === l.id}
                      onChange={() => aoSelecionar(l.id)}
                      style={{ width: 'auto' }}
                    />
                  </td>
                )}
                <td>{i === 0 ? <span className="selo fefo">1º FEFO</span> : `${i + 1}º`}</td>
                <td>
                  {l.numero ?? '—'} <span className="dica">#{l.id}</span>
                </td>
                <td>
                  {formatarData(l.validade)}
                  {dias !== null && <span className="dica"> ({dias} dias)</span>}
                </td>
                <td>{l.saldo}</td>
                <td>{ROTULO_ORIGEM[l.origem] ?? l.origem}</td>
                <td>{l.documento}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
