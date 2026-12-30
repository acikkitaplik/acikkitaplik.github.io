# Product scope

Readers browse Turkish books, read them in the browser and download EPUB files. Editors work in a separate browser application that accepts PDF and EPUB input. A reader should be able to open a published title without a Python installation.

## Core journey

[From scanned page to reader](features/primary-flow.md) describes an end-to-end acceptance check.

## Boundary

The editor can use PDF and OCR dependencies without making the reader load the same tools. A combined build must still verify both entry points and the file formats between them.
