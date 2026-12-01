// Consultas de apoio as telas (listas de itens, setores, alertas e lotes).
import { estaVencido } from '../../domain/fefo';
import { prisma } from './cliente';

export async function listarItensComSaldo() {
  const itens = await prisma.item.findMany({ include: { lotes: true }, orderBy: { nome: 'asc' } });
  return itens.map(({ lotes, ...item }) => {
    const saldo = lotes
      .filter((l) => !l.bloqueado && !estaVencido(l))
      .reduce((s, l) => s + l.saldo, 0);
    return { ...item, saldo, abaixoDoMinimo: saldo <= item.estoqueMinimo };
  });
}

export const listarSetores = () => prisma.setor.findMany({ orderBy: { nome: 'asc' } });

export const listarTodosLotesDoItem = (itemId: number) =>
  prisma.lote.findMany({ where: { itemId }, orderBy: [{ validade: 'asc' }] });

export const listarAlertas = () =>
  prisma.alerta.findMany({ orderBy: { criadoEm: 'desc' }, take: 20, include: { item: true } });

export const listarMovimentacoes = () =>
  prisma.movimentacao.findMany({
    orderBy: { criadaEm: 'desc' },
    take: 20,
    include: { lote: { include: { item: true } }, setor: true },
  });
