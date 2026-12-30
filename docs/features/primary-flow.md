# From scanned page to reader

## Acceptance scenario

Choose a short sample with a footnote. Import it in the editor, compare the text order with the page image and review the metadata. Export the edition, open it through the reader and follow the note in both directions. Compare the downloaded EPUB with the reviewed edition.

## Expected behavior

Reading order, headings and note links must survive export. A successful OCR pass does not establish that the transcription is accurate. Compare columns and footers manually on a representative page.

## Investigate a failure

Compare the generated editor directory with the relative base in `package.json`. Check cached assets against `studio/sw.js` in a clean browser profile before clearing any working data.

[Project checks](../TESTING.md)
