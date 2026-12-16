export const MAX_FATURA_BYTES = 15 * 1024 * 1024;
export const MAX_FATURA_PAGINAS = 10;

export function isFaturaPdf(file: Pick<File, 'type' | 'name'>): boolean {
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
}

export function validarFatura(file: Pick<File, 'type' | 'name' | 'size'>): void {
  if (!isFaturaPdf(file) && !file.type.startsWith('image/')) {
    throw new Error('Selecione uma imagem ou um ficheiro PDF.');
  }
  if (file.size > MAX_FATURA_BYTES) throw new Error('A fatura deve ter no máximo 15 MB.');
}

/** Render locally: the existing OCR receives JPEGs, including scanned PDF pages. */
export async function* imagensFatura(file: File): AsyncGenerator<string> {
  validarFatura(file);
  if (!isFaturaPdf(file)) {
    yield await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1]);
      reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
      reader.readAsDataURL(file);
    });
    return;
  }
  const pdfjs = await import('pdfjs-dist');
  const { default: workerUrl } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false });
  try {
    const pdf = await loadingTask.promise;
    if (pdf.numPages > MAX_FATURA_PAGINAS) {
      throw new Error('O PDF deve ter no máximo 10 páginas. Divida-o em ficheiros mais pequenos.');
    }
    for (let index = 1; index <= pdf.numPages; index++) {
      const page = await pdf.getPage(index);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(2, 2200 / Math.max(base.width, base.height)) });
      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      try {
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Não foi possível preparar o PDF para leitura.');
        await page.render({ canvasContext: context, viewport, background: '#ffffff' }).promise;
        yield canvas.toDataURL('image/jpeg', 0.92).split(',')[1];
      } finally {
        canvas.width = canvas.height = 0;
        page.cleanup();
      }
    }
  } catch (error) {
    if (error instanceof Error && error.name === 'PasswordException') {
      throw new Error('Este PDF está protegido por palavra-passe. Envie uma cópia sem proteção.');
    }
    throw error;
  } finally {
    await loadingTask.destroy();
  }
}

export type ResultadoFatura = {
  items: any[];
  numero_fatura?: string | null;
  data_fatura?: string | null;
  fornecedor_nome?: string | null;
};

/** Fail the whole scan if a page fails: never silently import a partial invoice. */
export async function lerPaginasFatura(
  images: AsyncIterable<string>,
  scan: (image: string) => Promise<ResultadoFatura>,
): Promise<ResultadoFatura> {
  const result: ResultadoFatura = { items: [] };
  for await (const image of images) {
    const page = await scan(image);
    if (!page || !Array.isArray(page.items)) throw new Error('Não foi possível ler todos os artigos da fatura.');
    result.items.push(...page.items);
    result.numero_fatura ||= page.numero_fatura;
    result.data_fatura ||= page.data_fatura;
    result.fornecedor_nome ||= page.fornecedor_nome;
  }
  return result;
}