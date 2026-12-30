# Technical debt and risks

## Risk to evaluate

A change to line grouping can move a note into the body even when a build succeeds.

## Evidence to seek

Extend `tests/pdf-layout.test.mjs` with a two-column page and a footnote. Compare the order in the editor and in a reopened export.

Treat this as a review question. Confirm current test coverage before opening a new issue or changing the implementation.
