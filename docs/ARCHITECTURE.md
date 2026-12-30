# Architecture

## Entry points

`src/main.tsx` starts the reader. `src/reader.tsx` presents the text and `src/details.tsx` presents the edition.

## Processing

`studio/main.tsx` starts the editor. `studio/pdf-layout.ts` handles page layout and `studio/epub.ts` handles the book format.

## Supporting components

`app/publication.py` and `app/storage.py` belong to the Python publishing tools. `scripts/check-site.mjs` checks the generated site.

## Design constraint

[Keep editing separate from reading](decisions/001-design.md)

## Source map

- `src/reader.tsx`
- `studio/pdf-layout.ts`
- `studio/epub.ts`
- `app/publication.py`
- `tests/pdf-layout.test.mjs`
- `scripts/check-site.mjs`
- `.github/workflows/pages.yml`
