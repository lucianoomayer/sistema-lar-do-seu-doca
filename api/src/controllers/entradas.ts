// POST /api/entradas - PoC 01
import { Router } from 'express';
import { entradaService } from '../container';
import { OrigemTipo } from '../domain/regras';
import { dataOpcional, inteiro, textoOpcional, usuarioDaRequisicao } from './erros';

export const entradasRouter = Router();

entradasRouter.post('/', async (req, res, next) => {
  try {
    const b = req.body ?? {};
    const lote = await entradaService.registrar(
      {
        itemId: inteiro(b.itemId, 'itemId'),
        origem: b.origem as OrigemTipo,
        documento: textoOpcional(b.documento),
        quantidade: inteiro(b.quantidade, 'quantidade'),
        lote: textoOpcional(b.lote),
        validade: dataOpcional(b.validade, 'validade'),
      },
      usuarioDaRequisicao(req),
    );
    res.status(201).json(lote);
  } catch (e) {
    next(e);
  }
});
