// Contratos dos repositorios (DIP): os services dependem destas interfaces, nao do Prisma.
import { LoteDTO } from '../domain/fefo';
import { OrigemTipo, TipoInsumo } from '../domain/regras';

export interface Item {
  id: number;
  nome: string;
  categoria: string;
  tipo: TipoInsumo;
  estoqueMinimo: number;
  bloqueado: boolean;
}

export interface Setor {
  id: number;
  nome: string;
  centroCusto: string;
  tiposPermitidos: TipoInsumo[];
}

export interface LoteCompleto extends LoteDTO {
  itemId: number;
  numero: string | null;
  origem: OrigemTipo;
  documento: string;
}

export interface NovoLote {
  itemId: number;
  numero: string | null;
  validade: Date | null;
  saldo: number;
  origem: OrigemTipo;
  documento: string;
}

export interface NovaMovimentacao {
  tipo: 'ENTRADA' | 'SAIDA' | 'RECUSA' | 'DESCARTE';
  loteId: number;
  quantidade: number;
  setorId?: number | null;
  usuarioId: number;
  justificativa?: string | null;
}

export interface NovoAlerta {
  itemId: number;
  saldoAtual: number;
  minimo: number;
  mensagem: string;
}

export interface ItemRepository {
  buscarPorId(id: number): Promise<Item | null>;
}

export interface SetorRepository {
  buscarPorId(id: number): Promise<Setor | null>;
}

export interface LoteRepository {
  listarPorItem(itemId: number): Promise<LoteCompleto[]>;
  criar(dados: NovoLote): Promise<LoteCompleto>;
  /** Baixa atomica: so baixa se houver saldo suficiente. Retorna false caso contrario. */
  baixarSaldo(loteId: number, quantidade: number): Promise<boolean>;
}

export interface MovimentacaoRepository {
  registrar(dados: NovaMovimentacao): Promise<{ id: number }>;
}

export interface AlertaRepository {
  registrar(dados: NovoAlerta): Promise<{ id: number }>;
}

/** Executa um bloco de codigo dentro de uma transacao (RNF03). */
export interface Transacao {
  executar<T>(fn: () => Promise<T>): Promise<T>;
}
