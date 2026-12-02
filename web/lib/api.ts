// Cliente HTTP simples para a API (Node.js/Express)
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3333';

export type TipoInsumo = 'MEDICAMENTO' | 'PERECIVEL' | 'ALTO_GIRO' | 'GERAL';

export interface Item {
  id: number;
  nome: string;
  categoria: string;
  tipo: TipoInsumo;
  estoqueMinimo: number;
  saldo: number;
  abaixoDoMinimo: boolean;
}

export interface Lote {
  id: number;
  numero: string | null;
  validade: string | null;
  saldo: number;
  origem: string;
  documento: string;
  bloqueado: boolean;
}

export interface Setor {
  id: number;
  nome: string;
  centroCusto: string;
  tiposPermitidos: TipoInsumo[];
}

export class ApiError extends Error {
  constructor(
    message: string,
    public regra?: string,
  ) {
    super(message);
  }
}

export async function api<T>(caminho: string, init?: RequestInit): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`${API_URL}${caminho}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(`Não foi possível conectar à API em ${API_URL}. Ela está rodando?`);
  }
  const corpo = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(corpo.erro ?? `Erro ${r.status}`, corpo.regra);
  return corpo as T;
}

export const formatarData = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'UTC' }) : '—';

export const diasParaVencer = (iso: string | null) =>
  iso ? Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000) : null;

export const ROTULO_TIPO: Record<TipoInsumo, string> = {
  MEDICAMENTO: 'Medicamento',
  PERECIVEL: 'Perecível',
  ALTO_GIRO: 'Alto giro',
  GERAL: 'Geral',
};

export const ROTULO_ORIGEM: Record<string, string> = {
  COMPRA_DIRETA: 'Compra direta',
  SUBVENCAO: 'Subvenção',
  DOACAO: 'Doação',
};

// ---- Apoio ao visual (painel, estoque e menu lateral) ----

export const estaVencido = (l: Pick<Lote, 'validade'>) =>
  !!l.validade && new Date(l.validade).getTime() < Date.now();

// Mesmo critério das telas do protótipo: bloqueado/vencido, prioritário (vence em até 10 dias) ou OK
export type StatusLote = 'bloqueado' | 'prioritario' | 'ok';
export const DIAS_PRIORITARIO = 10;

export function statusLote(l: Lote): StatusLote {
  if (l.bloqueado || estaVencido(l)) return 'bloqueado';
  const dias = diasParaVencer(l.validade);
  return dias !== null && dias <= DIAS_PRIORITARIO ? 'prioritario' : 'ok';
}

export interface LoteDoItem extends Lote {
  item: Item;
}

export interface Movimentacao {
  id: number;
  tipo: 'ENTRADA' | 'SAIDA' | 'RECUSA' | 'DESCARTE';
  quantidade: number;
  justificativa: string | null;
  criadaEm: string;
  lote: {
    id: number;
    numero: string | null;
    origem: string;
    documento: string;
    item: { nome: string };
  };
  setor: { nome: string } | null;
}

export interface Alerta {
  id: number;
  mensagem: string;
  criadoEm: string;
}

// Itens com saldo + todos os lotes (inclusive vencidos), para o painel e a tela de estoque
export async function carregarEstoque(): Promise<{ itens: Item[]; lotes: LoteDoItem[] }> {
  const itens = await api<Item[]>('/api/itens');
  const porItem = await Promise.all(
    itens.map((item) =>
      api<Lote[]>(`/api/itens/${item.id}/lotes?todos=true`).then((ls) =>
        ls.map((l) => ({ ...l, item })),
      ),
    ),
  );
  return { itens, lotes: porItem.flat() };
}

// Lotes que ainda têm saldo e pedem atenção (vencidos ou vencendo em até 10 dias)
export const lotesEmAlerta = (lotes: LoteDoItem[]) =>
  lotes.filter((l) => l.saldo > 0 && statusLote(l) !== 'ok');

export const formatarDataHora = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

export const formatarNumero = (n: number) => n.toLocaleString('pt-BR');
