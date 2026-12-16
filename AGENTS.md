# Project rules

- Invoice PDFs are rendered locally, one page at a time, by `src/lib/fatura-documento.ts`; reuse the authenticated image OCR and reject partial results so no invoice pages are silently lost.
- Invoice lines are routed and summed through `src/lib/entrada-fatura.ts`: a line with no `produto_id` ("Criar novo") always inserts a new product and is never re-matched on confirm; stock and average cost accumulate in a per-confirmation map because the `produtos` state is stale inside the loop.
