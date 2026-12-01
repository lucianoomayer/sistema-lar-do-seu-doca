// api/src/tests/fefo.test.ts
import { ordenarFEFO, lotePrioritario, LoteDTO } from '../domain/fefo';

const hoje = new Date('2026-11-24');
const lotes: LoteDTO[] = [
  { id: 1, validade: new Date('2027-03-01'), saldo: 10, bloqueado: false },
  { id: 2, validade: new Date('2026-12-05'), saldo: 5, bloqueado: false },
  { id: 3, validade: new Date('2026-11-10'), saldo: 8, bloqueado: false }, // vencido
  { id: 4, validade: new Date('2026-12-01'), saldo: 0, bloqueado: false }, // sem saldo
];

describe('FEFO (RN13)', () => {
  test('TU01 - ordena pela validade mais próxima', () => {
    expect(ordenarFEFO(lotes, hoje).map((l) => l.id)).toEqual([2, 1]);
  });
  test('TU02 - ignora lotes vencidos (RN16) e sem saldo', () => {
    const ids = ordenarFEFO(lotes, hoje).map((l) => l.id);
    expect(ids).not.toContain(3);
    expect(ids).not.toContain(4);
  });
  test('TU03 - indica o lote prioritário para a saída (RN18)', () => {
    expect(lotePrioritario(lotes, hoje)?.id).toBe(2);
  });
  test('TU04 - retorna null quando não há lote disponível', () => {
    expect(lotePrioritario([], hoje)).toBeNull();
  });
});
