# Deployment and release checks

`.github/workflows/pages.yml` builds the static site for GitHub Pages on pushes to the configured publishing branches. Validate the reader root and the editor subpath together before merging a publication change.

## Before release

Run the [project checks](TESTING.md) on the intended revision. Record the previously deployed revision and the result of the following check.

Choose a short sample with a footnote. Import it in the editor, compare the text order with the page image and review the metadata. Export the edition, open it through the reader and follow the note in both directions. Compare the downloaded EPUB with the reviewed edition.

## Recovery

If this check fails, pause rollout. Assess data and client compatibility before reverting any artifact. Follow [the diagnostic steps](TROUBLESHOOTING.md) and verify the same scenario after recovery.
