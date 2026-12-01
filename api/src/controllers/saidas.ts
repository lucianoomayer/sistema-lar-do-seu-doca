// POST /api/saidas - PoC 02
import { Router } from 'express';
import { saidaService } from '../container';
import { inteiro, textoOpcional, usuarioDaRequisicao } from './erros';

export const saidasRouter = Router();

saidasRouter.post('/', async (req, res, next) => {
  try {
    const b = req.body ?? {};
    const resultado = await saidaService.registrar(
      {
        itemId: inteiro(b.itemId, 'itemId'),
        setorId: inteiro(b.setorId, 'setorId'),
        quantidade: inteiro(b.quantidade, 'quantidade'),
        loteId:
          b.loteId === undefined || b.loteId === null || b.loteId === ''
            ? undefined
            : inteiro(b.loteId, 'loteId'),
        justificativa: textoOpcional(b.justificativa),
      },
      usuarioDaRequisicao(req),
    );
    res.status(201).json(resultado);
  } catch (e) {
    next(e);
  }
});
