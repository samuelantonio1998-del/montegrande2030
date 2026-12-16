# Project rules

- Invoice PDFs are rendered locally, one page at a time, by `src/lib/fatura-documento.ts`; reuse the authenticated image OCR and reject partial results so no invoice pages are silently lost.