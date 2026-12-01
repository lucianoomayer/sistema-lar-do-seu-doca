// Testes de integracao da PoC 01 (API + MySQL) - criterios de aceite do Quadro 8
// Requer o MySQL do docker-compose em execucao: npm run test:integracao
import request from 'supertest';
import { app } from '../../app';
import { prisma } from '../../repositories/prisma/cliente';
import { popular } from '../../../prisma/seed';

const emDias = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

beforeEach(() => popular(prisma));
afterAll(() => prisma.$disconnect());

describe('PoC 01 - Entrada com lote, validade e ordenação FEFO', () => {
  test('rejeita entrada de medicamento sem lote/validade (RN10)', async () => {
    const r = await request(app)
      .post('/api/entradas')
      .send({ itemId: 1, origem: 'DOACAO', documento: 'Termo 20', quantidade: 10 });
    expect(r.status).toBe(422);
    expect(r.body.regra).toBe('RN10');
  });

  test('rejeita entrada sem documento de origem (RN04)', async () => {
    const r = await request(app)
      .post('/api/entradas')
      .send({ itemId: 3, origem: 'DOACAO', quantidade: 10 });
    expect(r.status).toBe(422);
    expect(r.body.regra).toBe('RN04');
  });

  test('registra entrada e atualiza saldo do lote e movimentação na mesma transação', async () => {
    const r = await request(app)
      .post('/api/entradas')
      .send({
        itemId: 1,
        origem: 'COMPRA_DIRETA',
        documento: 'NF 9999',
        quantidade: 40,
        lote: 'DIP-NOVO',
        validade: emDias(60),
      });
    expect(r.status).toBe(201);
    const lote = await prisma.lote.findUniqueOrThrow({ where: { id: r.body.id } });
    expect(lote.saldo).toBe(40);
    const mov = await prisma.movimentacao.findMany({ where: { loteId: lote.id } });
    expect(mov).toHaveLength(1);
    expect(mov[0].tipo).toBe('ENTRADA');
  });

  test('consulta retorna lotes do vencimento mais próximo ao mais distante, em menos de 2 s (RN13, RNF05)', async () => {
    const inicio = Date.now();
    const r = await request(app).get('/api/itens/1/lotes');
    expect(Date.now() - inicio).toBeLessThan(2000);
    expect(r.status).toBe(200);
    const validades = r.body.map((l: { validade: string }) => new Date(l.validade).getTime());
    expect(validades).toEqual([...validades].sort((a, b) => a - b));
    expect(r.body.map((l: { numero: string }) => l.numero)).toEqual(['DIP-2402', 'DIP-2403']); // vencido fora
  });
});
