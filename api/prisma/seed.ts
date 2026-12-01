// Dados de demonstracao para a defesa das PoCs.
// As validades sao relativas a data de hoje para que o cenario FEFO funcione em qualquer dia.
import { PrismaClient } from '@prisma/client';
import { criarPrismaClient } from '../src/repositories/prisma/cliente';

const dias = (n: number) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + n);
  return d;
};

export async function popular(prisma: PrismaClient) {
  await prisma.alerta.deleteMany();
  await prisma.movimentacao.deleteMany();
  await prisma.lote.deleteMany();
  await prisma.item.deleteMany();
  await prisma.setor.deleteMany();
  for (const tabela of ['Alerta', 'Movimentacao', 'Lote', 'Item', 'Setor'])
    await prisma.$executeRawUnsafe(`ALTER TABLE \`${tabela}\` AUTO_INCREMENT = 1`);

  await prisma.setor.createMany({
    data: [
      {
        id: 1,
        nome: 'Enfermagem',
        centroCusto: 'CC-01 Saúde',
        tiposPermitidos: ['MEDICAMENTO', 'PERECIVEL', 'ALTO_GIRO', 'GERAL'],
      },
      {
        id: 2,
        nome: 'Cozinha',
        centroCusto: 'CC-02 Nutrição',
        tiposPermitidos: ['PERECIVEL', 'GERAL'],
      },
      {
        id: 3,
        nome: 'Higiene e Limpeza',
        centroCusto: 'CC-03 Serviços',
        tiposPermitidos: ['ALTO_GIRO', 'GERAL'],
      },
    ],
  });

  await prisma.item.createMany({
    data: [
      {
        id: 1,
        nome: 'Dipirona 500 mg (comprimido)',
        categoria: 'Medicamentos',
        tipo: 'MEDICAMENTO',
        estoqueMinimo: 20,
      },
      {
        id: 2,
        nome: 'Dieta enteral 1 L',
        categoria: 'Dietas especiais',
        tipo: 'PERECIVEL',
        estoqueMinimo: 10,
      },
      {
        id: 3,
        nome: 'Fralda geriátrica G',
        categoria: 'Higiene',
        tipo: 'ALTO_GIRO',
        estoqueMinimo: 50,
      },
      { id: 4, nome: 'Sabão em pó 1 kg', categoria: 'Limpeza', tipo: 'GERAL', estoqueMinimo: 5 },
    ],
  });

  await prisma.lote.createMany({
    data: [
      // Dipirona: um lote vencido (nunca sugerido), um proximo do vencimento (prioritario) e um mais distante
      {
        itemId: 1,
        numero: 'DIP-2401',
        validade: dias(-10),
        saldo: 8,
        origem: 'DOACAO',
        documento: 'Termo de doação 015/2026',
      },
      {
        itemId: 1,
        numero: 'DIP-2402',
        validade: dias(20),
        saldo: 15,
        origem: 'SUBVENCAO',
        documento: 'Termo de subvenção 03/2026',
      },
      {
        itemId: 1,
        numero: 'DIP-2403',
        validade: dias(120),
        saldo: 30,
        origem: 'COMPRA_DIRETA',
        documento: 'NF 004512',
      },
      // Dieta enteral: saldo perto do minimo para demonstrar o alerta de ressuprimento
      {
        itemId: 2,
        numero: 'DIE-0901',
        validade: dias(15),
        saldo: 6,
        origem: 'COMPRA_DIRETA',
        documento: 'NF 004498',
      },
      {
        itemId: 2,
        numero: 'DIE-0902',
        validade: dias(45),
        saldo: 8,
        origem: 'DOACAO',
        documento: 'Termo de doação 016/2026',
      },
      // Fralda e sabao: sem lote/validade obrigatorios
      {
        itemId: 3,
        numero: null,
        validade: null,
        saldo: 120,
        origem: 'DOACAO',
        documento: 'Termo de doação 014/2026',
      },
      {
        itemId: 4,
        numero: null,
        validade: null,
        saldo: 12,
        origem: 'COMPRA_DIRETA',
        documento: 'NF 004470',
      },
    ],
  });
}

if (require.main === module) {
  const prisma = criarPrismaClient();
  popular(prisma)
    .then(() => console.log('Seed concluido: 3 setores, 4 itens e 7 lotes.'))
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}
