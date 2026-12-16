import { describe, expect, it } from 'vitest';
import { isFaturaPdf, lerPaginasFatura, MAX_FATURA_BYTES, validarFatura } from './fatura-documento';

describe('faturas PDF', () => {
  it('aceita PDF pelo tipo ou extensão e mantém imagens', () => {
    expect(isFaturaPdf({ name: 'fatura.PDF', type: '' })).toBe(true);
    expect(() => validarFatura({ name: 'fatura.pdf', type: 'application/pdf', size: 100 })).not.toThrow();
    expect(() => validarFatura({ name: 'foto.jpg', type: 'image/jpeg', size: 100 })).not.toThrow();
    expect(() => validarFatura({ name: 'texto.txt', type: 'text/plain', size: 100 })).toThrow();
    expect(() => validarFatura({ name: 'fatura.pdf', type: 'application/pdf', size: MAX_FATURA_BYTES + 1 })).toThrow('15 MB');
  });
  it('inclui artigos de todas as páginas, sem eliminar linhas repetidas, e preserva os metadados', async () => {
    async function* pages() { yield '1'; yield '2'; }
    const result = await lerPaginasFatura(pages(), async (image) => ({
      items: [{ nome: 'Arroz', quantidade: Number(image) }],
      numero_fatura: image === '1' ? 'FT 123' : null,
      fornecedor_nome: image === '2' ? 'Fornecedor' : null,
    }));
    expect(result.items).toEqual([{ nome: 'Arroz', quantidade: 1 }, { nome: 'Arroz', quantidade: 2 }]);
    expect(result.numero_fatura).toBe('FT 123');
    expect(result.fornecedor_nome).toBe('Fornecedor');
  });
  it('não devolve uma fatura parcial se alguma página falhar', async () => {
    async function* pages() { yield '1'; yield '2'; }
    await expect(lerPaginasFatura(pages(), async (image) => {
      if (image === '2') throw new Error('Falha na página');
      return { items: [{ nome: 'Arroz' }] };
    })).rejects.toThrow('Falha na página');
  });
});