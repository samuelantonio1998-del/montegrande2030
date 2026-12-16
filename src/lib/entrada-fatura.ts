/**
 * Regras de registo das linhas de uma fatura no inventário.
 *
 * - Uma linha sem produto associado (opção "Criar novo") cria SEMPRE um produto novo:
 *   nunca é juntada a um artigo existente por código, nome ou semelhança.
 * - Linhas iguais marcadas "Criar novo" na mesma fatura partilham o mesmo produto novo.
 * - O stock e o custo médio acumulam linha a linha dentro da mesma confirmação.
 */
export type Saldo = { stock_atual: number; custo_medio: number };

export type Destino =
  | { tipo: 'existente'; produtoId: string }
  | { tipo: 'novo'; chave: string };

const normalizar = (s: string | null | undefined) =>
  (s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();

export function destinoDaLinha(linha: { produto_id?: string | null; nome: string; sku?: string | null }): Destino {
  if (linha.produto_id) return { tipo: 'existente', produtoId: linha.produto_id };
  return { tipo: 'novo', chave: `${normalizar(linha.sku)}|${normalizar(linha.nome)}` };
}

/** Custo por unidade depois do desconto da linha. */
export function custoEfetivo(linha: { quantidade: number; custo_unitario: number; desconto?: number | null }): number {
  const desconto = linha.desconto || 0;
  return linha.quantidade > 0
    ? (linha.custo_unitario * linha.quantidade - desconto) / linha.quantidade
    : linha.custo_unitario;
}

/** Soma uma entrada ao saldo: stock a 2 casas decimais, custo médio a 4. */
export function somarEntrada(saldo: Saldo, quantidade: number, custo: number): Saldo {
  const stock = parseFloat((saldo.stock_atual + quantidade).toFixed(2));
  const total = saldo.custo_medio * saldo.stock_atual + custo * quantidade;
  return {
    stock_atual: stock,
    custo_medio: parseFloat((stock > 0 ? total / stock : custo).toFixed(4)),
  };
}
