// api/src/services/EntradaService.ts  (UC01 - Registrar Entrada de Insumo - PoC 01)
import { estaVencido, LoteDTO, ordenarFEFO } from '../domain/fefo';
import { EntradaDTO, OrigemTipo, RegraNegocioError, validarEntrada } from '../domain/regras';
import {
  ItemRepository,
  LoteCompleto,
  LoteRepository,
  MovimentacaoRepository,
  Transacao,
} from '../repositories/interfaces';

const ORIGENS: OrigemTipo[] = ['COMPRA_DIRETA', 'SUBVENCAO', 'DOACAO'];

export interface RegistrarEntradaDTO extends EntradaDTO {
  itemId: number;
  origem: OrigemTipo;
}

export class NaoEncontradoError extends Error {}

export class EntradaService {
  constructor(
    private itens: ItemRepository,
    private lotes: LoteRepository,
    private movimentacoes: MovimentacaoRepository,
    private transacao: Transacao,
  ) {}

  async registrar(dto: RegistrarEntradaDTO, usuarioId: number): Promise<LoteCompleto> {
    const item = await this.itens.buscarPorId(dto.itemId);
    if (!item) throw new NaoEncontradoError('Item não encontrado');

    // 1. validacoes antes de qualquer gravacao (RN04, RN10, RN12) - fail fast
    if (!ORIGENS.includes(dto.origem))
      throw new RegraNegocioError('RN05', 'Origem deve ser COMPRA_DIRETA, SUBVENCAO ou DOACAO');
    validarEntrada(dto, item.tipo);
    if (dto.validade && estaVencido({ validade: dto.validade }))
      throw new RegraNegocioError('RN16', 'Não é permitido registrar entrada de lote vencido');

    // 2 e 3. cria o lote vinculado a origem/documento e registra a movimentacao na MESMA transacao (RNF03)
    return this.transacao.executar(async () => {
      const lote = await this.lotes.criar({
        itemId: item.id,
        numero: dto.lote ?? null,
        validade: dto.validade ?? null,
        saldo: dto.quantidade,
        origem: dto.origem,
        documento: dto.documento!,
      });
      await this.movimentacoes.registrar({
        tipo: 'ENTRADA',
        loteId: lote.id,
        quantidade: dto.quantidade,
        usuarioId,
      });
      return lote;
    });
  }

  /** GET /api/itens/:id/lotes - lotes disponiveis na ordem de consumo FEFO (RN13) */
  async lotesEmOrdemFEFO(itemId: number): Promise<LoteCompleto[]> {
    const item = await this.itens.buscarPorId(itemId);
    if (!item) throw new NaoEncontradoError('Item não encontrado');
    const lotes = await this.lotes.listarPorItem(itemId);
    return ordenarFEFO(lotes as LoteDTO[]) as LoteCompleto[];
  }
}
