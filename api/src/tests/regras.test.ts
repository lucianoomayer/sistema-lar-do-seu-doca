// api/src/tests/regras.test.ts
import {
  validarEntrada,
  podeRetirar,
  atingiuEstoqueMinimo,
  RegraNegocioError,
} from '../domain/regras';

describe('Entrada de insumo', () => {
  test('TU05 - rejeita medicamento sem lote e validade (RN10)', () => {
    expect(() => validarEntrada({ quantidade: 10, documento: 'NF 123' }, 'MEDICAMENTO')).toThrow(
      RegraNegocioError,
    );
  });
  test('TU06 - aceita material geral sem lote e validade', () => {
    expect(() => validarEntrada({ quantidade: 10, documento: 'Termo 7' }, 'GERAL')).not.toThrow();
  });
  test('TU07 - rejeita entrada sem documento de origem (RN04)', () => {
    expect(() => validarEntrada({ quantidade: 10 }, 'ALTO_GIRO')).toThrow('documento');
  });
});

describe('Saída de insumo', () => {
  test('TU08 - cozinha não pode retirar medicamento (RN20)', () => {
    expect(podeRetirar({ tiposPermitidos: ['PERECIVEL', 'GERAL'] }, 'MEDICAMENTO')).toBe(false);
  });
  test('TU09 - enfermagem pode retirar medicamento (RN20)', () => {
    expect(podeRetirar({ tiposPermitidos: ['MEDICAMENTO'] }, 'MEDICAMENTO')).toBe(true);
  });
  test('TU10 - gera alerta quando saldo <= estoque mínimo (RN17)', () => {
    expect(atingiuEstoqueMinimo(5, 5)).toBe(true);
    expect(atingiuEstoqueMinimo(6, 5)).toBe(false);
  });
});
