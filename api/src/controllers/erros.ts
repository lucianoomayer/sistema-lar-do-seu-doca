import { NextFunction, Request, Response } from 'express';
import { RegraNegocioError } from '../domain/regras';
import { NaoEncontradoError } from '../services/EntradaService';

export class RequisicaoInvalidaError extends Error {}

// Converte erros de dominio em respostas HTTP
export function tratarErros(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof RegraNegocioError)
    return res
      .status(err.codigo === 'RN20' ? 403 : 422)
      .json({ erro: err.message, regra: err.codigo });
  if (err instanceof NaoEncontradoError) return res.status(404).json({ erro: err.message });
  if (err instanceof RequisicaoInvalidaError) return res.status(400).json({ erro: err.message });
  console.error(err);
  return res.status(500).json({ erro: 'Erro interno' });
}

// Usuario fixo enquanto a autenticacao esta fora do escopo das PoCs
export const usuarioDaRequisicao = (req: Request) => Number(req.header('x-usuario-id') ?? 1);

export function inteiro(valor: unknown, campo: string): number {
  const n = Number(valor);
  if (!Number.isInteger(n))
    throw new RequisicaoInvalidaError(`Campo "${campo}" deve ser um número inteiro`);
  return n;
}

export function dataOpcional(valor: unknown, campo: string): Date | undefined {
  if (valor === undefined || valor === null || valor === '') return undefined;
  const d = new Date(String(valor));
  if (isNaN(d.getTime()))
    throw new RequisicaoInvalidaError(`Campo "${campo}" deve ser uma data válida`);
  return d;
}

export const textoOpcional = (v: unknown) =>
  typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined;
