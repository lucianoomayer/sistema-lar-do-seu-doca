// Testes de integracao da PoC 02 (API + MySQL) - criterios de aceite do Quadro 8
import request from 'supertest';
import { app } from '../../app';
import { prisma } from '../../repositories/prisma/cliente';
import { popular } from '../../../prisma/seed';

beforeEach(() => popular(prisma));
afterAll(() => prisma.$disconnect());

const loteId = async (numero: string) =>
  (await prisma.lote.findFirstOrThrow({ where: { numero } })).id;

describe('PoC 02 - Saída com indicação FEFO, autorização e ressuprimento', () => {
  test('sugere e baixa o lote com validade mais próxima (RN13, RN18)', async () => {
    const r = await request(app).post('/api/saidas').send({ itemId: 1, setorId: 1, quantidade: 5 });
    expect(r.status).toBe(201);
    expect(r.body.loteId).toBe(await loteId('DIP-2402'));
    expect(r.body.divergenciaFEFO).toBe(false);
    const lote = await prisma.lote.findUniqueOrThrow({ where: { id: r.body.loteId } });
    expect(lote.saldo).toBe(10);
  });

  test('Cozinha não consegue retirar medicamento (RN20)', async () => {
    const r = await request(app).post('/api/saidas').send({ itemId: 1, setorId: 2, quantidade: 1 });
    expect(r.status).toBe(403);
    expect(r.body.regra).toBe('RN20');
  });

  test('lote vencido não pode ser dispensado (RN16)', async () => {
    const r = await request(app)
      .post('/api/saidas')
      .send({
        itemId: 1,
        setorId: 1,
        quantidade: 1,
        loteId: await loteId('DIP-2401'),
        justificativa: 'teste',
      });
    expect(r.status).toBe(422);
    expect(r.body.regra).toBe('RN16');
  });

  test('exige justificativa quando o lote escolhido difere do prioritário (RN18)', async () => {
    const outro = await loteId('DIP-2403');
    const sem = await request(app)
      .post('/api/saidas')
      .send({ itemId: 1, setorId: 1, quantidade: 1, loteId: outro });
    expect(sem.status).toBe(422);
    expect(sem.body.regra).toBe('RN18');
    const com = await request(app).post('/api/saidas').send({
      itemId: 1,
      setorId: 1,
      quantidade: 1,
      loteId: outro,
      justificativa: 'Embalagem do lote prioritário danificada',
    });
    expect(com.status).toBe(201);
    expect(com.body.divergenciaFEFO).toBe(true);
    const mov = await prisma.movimentacao.findUniqueOrThrow({
      where: { id: com.body.movimentacaoId },
    });
    expect(mov.justificativa).toContain('danificada');
  });

  test('saldo nunca fica negativo (RN12)', async () => {
    const r = await request(app)
      .post('/api/saidas')
      .send({ itemId: 1, setorId: 1, quantidade: 999 });
    expect(r.status).toBe(422);
    const lote = await prisma.lote.findFirstOrThrow({ where: { numero: 'DIP-2402' } });
    expect(lote.saldo).toBe(15);
    expect(await prisma.movimentacao.count()).toBe(0); // transacao desfeita
  });

  test('registra alerta quando saldo <= estoque mínimo (RN17)', async () => {
    // Dieta enteral: saldo 14, minimo 10 -> retirar 4 deixa saldo 10
    const r = await request(app).post('/api/saidas').send({ itemId: 2, setorId: 2, quantidade: 4 });
    expect(r.status).toBe(201);
    expect(r.body.saldoRestanteItem).toBe(10);
    expect(r.body.alertaRessuprimento).toBe(true);
    expect(await prisma.alerta.count({ where: { itemId: 2 } })).toBe(1);
  });
});
