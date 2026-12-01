// Rotas de consulta: itens, lotes em ordem FEFO, setores, alertas e movimentacoes
import { Router } from 'express';
import { entradaService } from '../container';
import * as consultas from '../repositories/prisma/consultas';
import { inteiro } from './erros';

export const consultasRouter = Router();

consultasRouter.get('/itens', async (_req, res, next) => {
  try {
    res.json(await consultas.listarItensComSaldo());
  } catch (e) {
    next(e);
  }
});

// PoC 01 - lotes disponiveis do vencimento mais proximo ao mais distante (RN13)
consultasRouter.get('/itens/:id/lotes', async (req, res, next) => {
  try {
    const id = inteiro(req.params.id, 'id');
    if (req.query.todos === 'true') return res.json(await consultas.listarTodosLotesDoItem(id));
    res.json(await entradaService.lotesEmOrdemFEFO(id));
  } catch (e) {
    next(e);
  }
});

consultasRouter.get('/setores', async (_req, res, next) => {
  try {
    res.json(await consultas.listarSetores());
  } catch (e) {
    next(e);
  }
});

consultasRouter.get('/alertas', async (_req, res, next) => {
  try {
    res.json(await consultas.listarAlertas());
  } catch (e) {
    next(e);
  }
});

consultasRouter.get('/movimentacoes', async (_req, res, next) => {
  try {
    res.json(await consultas.listarMovimentacoes());
  } catch (e) {
    next(e);
  }
});
