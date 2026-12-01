// api/src/domain/regras.ts
// Validacoes das regras de negocio da entrada e da saida - funcoes puras.

export type TipoInsumo = 'MEDICAMENTO' | 'PERECIVEL' | 'ALTO_GIRO' | 'GERAL';
export type OrigemTipo = 'COMPRA_DIRETA' | 'SUBVENCAO' | 'DOACAO';

export interface EntradaDTO {
  quantidade: number;
  documento?: string;
  lote?: string;
  validade?: Date;
}

export class RegraNegocioError extends Error {
  constructor(
    public codigo: string,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = 'RegraNegocioError';
  }
}

// RN12, RN04, RN10 - validacao da entrada antes de qualquer gravacao (fail fast)
export function validarEntrada(e: EntradaDTO, tipo: TipoInsumo): void {
  if (!(e.quantidade > 0))
    throw new RegraNegocioError('RN12', 'Quantidade deve ser maior que zero');
  if (!e.documento)
    throw new RegraNegocioError('RN04', 'Entrada deve estar vinculada ao documento da origem');
  if ((tipo === 'MEDICAMENTO' || tipo === 'PERECIVEL') && (!e.lote || !e.validade))
    throw new RegraNegocioError('RN10', 'Lote e validade são obrigatórios');
}

// RN20 - setor so retira os tipos de insumo para os quais esta autorizado
export function podeRetirar(setor: { tiposPermitidos: TipoInsumo[] }, tipo: TipoInsumo): boolean {
  return setor.tiposPermitidos.includes(tipo);
}

// RN17 - alerta de ressuprimento
export function atingiuEstoqueMinimo(saldoTotal: number, minimo: number): boolean {
  return saldoTotal <= minimo;
}
