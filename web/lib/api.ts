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
