// api/src/services/SaidaService.ts  (UC02 - Registrar Saida de Insumo / Dispensacao - PoC 02)
import { estaVencido, lotePrioritario } from '../domain/fefo';
import { podeRetirar, RegraNegocioError } from '../domain/regras';
import {
  ItemRepository,
  LoteRepository,
  MovimentacaoRepository,
  SetorRepository,
  Transacao,
} from '../repositories/interfaces';
import { AlertaService } from './AlertaService';
import { NaoEncontradoError } from './EntradaService';

export interface SaidaDTO {
  itemId: number;
  setorId: number;
  quantidade: number;
  loteId?: number; // opcional: se omitido, usa o lote prioritario FEFO
  justificativa?: string; // obrigatoria quando o lote escolhido difere do prioritario
}

export interface ResultadoSaida {
  movimentacaoId: number;
  loteId: number;
  lotePrioritarioId: number;
  divergenciaFEFO: boolean;
  saldoRestanteItem: number;
  alertaRessuprimento: boolean;
}

export class SaidaService {
  constructor(
    private itens: ItemRepository,
    private lotes: LoteRepository,
    private setores: SetorRepository,
    private movimentacoes: MovimentacaoRepository,
    private alertas: AlertaService,
    private transacao: Transacao,
  ) {}

  async registrar(dto: SaidaDTO, usuarioId: number): Promise<ResultadoSaida> {
    const [item, setor] = await Promise.all([
      this.itens.buscarPorId(dto.itemId),
      this.setores.buscarPorId(dto.setorId),
    ]);
    if (!item) throw new NaoEncontradoError('Item não encontrado');
    if (!setor) throw new NaoEncontradoError('Setor não encontrado');

    // 1. autorizacao setor x tipo de insumo (RN19, RN20)
    if (!podeRetirar(setor, item.tipo))
      throw new RegraNegocioError(
        'RN20',
        `O setor ${setor.nome} não está autorizado a retirar ${item.tipo}`,
      );
    if (!(dto.quantidade > 0))
      throw new RegraNegocioError('RN12', 'Quantidade deve ser maior que zero');

    return this.transacao.executar(async () => {
      // 2. indicacao do lote FEFO e alerta de divergencia (RN13, RN18)
      const lotes = await this.lotes.listarPorItem(item.id);
      const prioritario = lotePrioritario(lotes);
      if (!prioritario)
        throw new RegraNegocioError(
          'RN13',
          'Não há lote disponível (com saldo e dentro da validade)',
        );

      const escolhido = dto.loteId ? lotes.find((l) => l.id === dto.loteId) : prioritario;
      if (!escolhido) throw new NaoEncontradoError('Lote não encontrado para este item');
      if (estaVencido(escolhido))
        throw new RegraNegocioError('RN16', 'Lote vencido não pode ser dispensado');
      if (escolhido.bloqueado) throw new RegraNegocioError('RN16', 'Lote bloqueado');

      const divergencia = escolhido.id !== prioritario.id;
      if (divergencia && !dto.justificativa?.trim())
        throw new RegraNegocioError(
          'RN18',
          `Lote escolhido difere do prioritário FEFO (lote ${prioritario.id}). Informe uma justificativa.`,
        );

      // 3. baixa do saldo em transacao - o saldo nunca fica negativo (RN12, RNF03)
      const baixou = await this.lotes.baixarSaldo(escolhido.id, dto.quantidade);
      if (!baixou)
        throw new RegraNegocioError(
          'RN12',
          `Saldo insuficiente no lote (disponível: ${escolhido.saldo})`,
        );

      const mov = await this.movimentacoes.registrar({
        tipo: 'SAIDA',
        loteId: escolhido.id,
        quantidade: dto.quantidade,
        setorId: setor.id,
        usuarioId,
        justificativa: divergencia ? dto.justificativa!.trim() : null,
      });

      // 4. alerta de ressuprimento (RN17) - saldo total considera apenas lotes utilizaveis
      const saldoRestante = (await this.lotes.listarPorItem(item.id))
        .filter((l) => !l.bloqueado && !estaVencido(l))
        .reduce((soma, l) => soma + l.saldo, 0);
      const alerta = await this.alertas.verificarRessuprimento(item, saldoRestante);

      return {
        movimentacaoId: mov.id,
        loteId: escolhido.id,
        lotePrioritarioId: prioritario.id,
        divergenciaFEFO: divergencia,
        saldoRestanteItem: saldoRestante,
        alertaRessuprimento: alerta,
      };
    });
  }
}
