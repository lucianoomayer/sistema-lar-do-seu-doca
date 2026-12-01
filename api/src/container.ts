// Composicao das dependencias (injecao de dependencia manual).
import { transacaoPrisma } from './repositories/prisma/cliente';
import {
  alertaRepository,
  itemRepository,
  loteRepository,
  movimentacaoRepository,
  setorRepository,
} from './repositories/prisma/repositorios';
import { AlertaService } from './services/AlertaService';
import { EntradaService } from './services/EntradaService';
import { SaidaService } from './services/SaidaService';

export const entradaService = new EntradaService(
  itemRepository,
  loteRepository,
  movimentacaoRepository,
  transacaoPrisma,
);

export const saidaService = new SaidaService(
  itemRepository,
  loteRepository,
  setorRepository,
  movimentacaoRepository,
  new AlertaService(alertaRepository),
  transacaoPrisma,
);
