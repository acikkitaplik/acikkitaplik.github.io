# Data and publishing formats

Treat the original document, the working edition and the published book as separate artifacts. Preserve a backup of the working edition before clearing site storage. Validate exported files independently of the browser that created them.

## Compatibility check

A change to line grouping can move a note into the body even when a build succeeds. Extend `tests/pdf-layout.test.mjs` with a two-column page and a footnote. Compare the order in the editor and in a reopened export.

[Verification steps](TESTING.md)
