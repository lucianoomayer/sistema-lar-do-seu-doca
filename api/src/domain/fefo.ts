// api/src/domain/fefo.ts
// Regras puras do criterio FEFO (First Expire, First Out / PVPS) - sem acesso a banco ou rede.

export interface LoteDTO {
  id: number;
  validade: Date | null;
  saldo: number;
  bloqueado: boolean;
}

// RN16 - lote vencido nao pode ser dispensado
export function estaVencido(lote: Pick<LoteDTO, 'validade'>, hoje: Date = new Date()): boolean {
  return !!(lote.validade && lote.validade < hoje);
}

// RN13 - ordena os lotes disponiveis pela validade mais proxima (FEFO)
export function ordenarFEFO(lotes: LoteDTO[], hoje: Date = new Date()): LoteDTO[] {
  return lotes
    .filter((l) => l.saldo > 0 && !l.bloqueado && !estaVencido(l, hoje))
    .sort((a, b) => (a.validade?.getTime() ?? Infinity) - (b.validade?.getTime() ?? Infinity));
}

// RN18 - lote indicado automaticamente para a saida
export function lotePrioritario(lotes: LoteDTO[], hoje: Date = new Date()): LoteDTO | null {
  return ordenarFEFO(lotes, hoje)[0] ?? null;
}
