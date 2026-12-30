# Testing

Run the relevant checks from the repository root with local dependencies installed. Each line runs independently. These are verification instructions, not a record of a successful build.

```sh
npm ci
npm run build
npm run check:site
```

## Acceptance check

Choose a short sample with a footnote. Import it in the editor, compare the text order with the page image and review the metadata. Export the edition, open it through the reader and follow the note in both directions. Compare the downloaded EPUB with the reviewed edition.

## Failure analysis

[Editor assets return 404 after a refresh](TROUBLESHOOTING.md)
