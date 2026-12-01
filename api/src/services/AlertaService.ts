// RN17 - registro do alerta de ressuprimento
import { atingiuEstoqueMinimo } from '../domain/regras';
import { AlertaRepository, Item } from '../repositories/interfaces';

export class AlertaService {
  constructor(private alertas: AlertaRepository) {}

  /** Registra o alerta se o saldo atingiu o minimo. Retorna true quando o alerta foi gerado. */
  async verificarRessuprimento(item: Item, saldoTotal: number): Promise<boolean> {
    if (!atingiuEstoqueMinimo(saldoTotal, item.estoqueMinimo)) return false;
    await this.alertas.registrar({
      itemId: item.id,
      saldoAtual: saldoTotal,
      minimo: item.estoqueMinimo,
      mensagem: `Ressuprimento necessário: ${item.nome} com saldo ${saldoTotal} (mínimo ${item.estoqueMinimo})`,
    });
    return true;
  }
}
