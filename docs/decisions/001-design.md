# Keep editing separate from reading

**Status** · Existing design, documented from the repository. This entry describes the current implementation without attributing intent to an earlier author.

## Context

Readers browse Turkish books, read them in the browser and download EPUB files. Editors work in a separate browser application that accepts PDF and EPUB input. A reader should be able to open a published title without a Python installation.

## Current approach

`studio/main.tsx` starts the editor. `studio/pdf-layout.ts` handles page layout and `studio/epub.ts` handles the book format.

## Consequences

The editor can use PDF and OCR dependencies without making the reader load the same tools. A combined build must still verify both entry points and the file formats between them.

[Architecture](../ARCHITECTURE.md)
