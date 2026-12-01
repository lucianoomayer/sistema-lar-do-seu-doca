// Implementacoes dos repositorios com Prisma (MySQL).
import { Lote as LotePrisma } from '@prisma/client';
import { TipoInsumo } from '../../domain/regras';
import {
  AlertaRepository,
  ItemRepository,
  LoteCompleto,
  LoteRepository,
  MovimentacaoRepository,
  SetorRepository,
} from '../interfaces';
import { db } from './cliente';

const paraLote = (l: LotePrisma): LoteCompleto => ({
  id: l.id,
  itemId: l.itemId,
  numero: l.numero,
  validade: l.validade,
  saldo: l.saldo,
  bloqueado: l.bloqueado,
  origem: l.origem,
  documento: l.documento,
});

export const itemRepository: ItemRepository = {
  buscarPorId: (id) => db().item.findUnique({ where: { id } }),
};

export const setorRepository: SetorRepository = {
  async buscarPorId(id) {
    const s = await db().setor.findUnique({ where: { id } });
    return s ? { ...s, tiposPermitidos: s.tiposPermitidos as TipoInsumo[] } : null;
  },
};

export const loteRepository: LoteRepository = {
  async listarPorItem(itemId) {
    return (await db().lote.findMany({ where: { itemId } })).map(paraLote);
  },
  async criar(dados) {
    return paraLote(await db().lote.create({ data: dados }));
  },
  async baixarSaldo(loteId, quantidade) {
    // UPDATE ... WHERE saldo >= quantidade -> o saldo nunca fica negativo (RN12)
    const r = await db().lote.updateMany({
      where: { id: loteId, saldo: { gte: quantidade } },
      data: { saldo: { decrement: quantidade } },
    });
    return r.count === 1;
  },
};

export const movimentacaoRepository: MovimentacaoRepository = {
  registrar: (dados) => db().movimentacao.create({ data: dados, select: { id: true } }),
};

export const alertaRepository: AlertaRepository = {
  registrar: (dados) => db().alerta.create({ data: dados, select: { id: true } }),
};
