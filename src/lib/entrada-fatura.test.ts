import { describe, it, expect } from 'vitest';
import { custoEfetivo, destinoDaLinha, somarEntrada } from './entrada-fatura';

describe('destinoDaLinha', () => {
  it('"Criar novo" cria sempre um produto novo, mesmo com nome parecido a um existente', () => {
    const d = destinoDaLinha({ nome: 'PALOCO DESFIADO AVULSO CX 5KG - 3078', sku: '10446' });
    expect(d.tipo).toBe('novo');
  });
  it('linha associada vai para o produto escolhido', () => {
    expect(destinoDaLinha({ produto_id: 'abc', nome: 'BAC. MIGAS', sku: null })).toEqual({ tipo: 'existente', produtoId: 'abc' });
  });
  it('duas linhas iguais marcadas "Criar novo" partilham o mesmo produto novo', () => {
    const a = destinoDaLinha({ nome: 'Paloco  Desfiado', sku: '10446' });
    const b = destinoDaLinha({ nome: 'PALOCO DESFIADO', sku: '10446' });
    const c = destinoDaLinha({ nome: 'BACALHAU DESFIADO', sku: '271005' });
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });
});

describe('somarEntrada', () => {
  it('duas linhas para o mesmo produto somam as duas (50 kg + 5 + 5 = 60 kg)', () => {
    const depois1 = somarEntrada({ stock_atual: 50, custo_medio: 15.5 }, 5, 15.2);
    expect(depois1).toEqual({ stock_atual: 55, custo_medio: 15.4727 });
    const depois2 = somarEntrada(depois1, 5, 15.2);
    expect(depois2.stock_atual).toBe(60);
    expect(depois2.custo_medio).toBeCloseTo(15.45, 3);
  });
});

describe('custoEfetivo', () => {
  it('desconta o desconto da linha no custo por unidade', () => {
    expect(custoEfetivo({ quantidade: 5, custo_unitario: 7.7, desconto: 1.15 })).toBeCloseTo(7.47, 4);
  });
});
