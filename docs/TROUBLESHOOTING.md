# Troubleshooting

## Editor assets return 404 after a refresh

Compare the generated editor directory with the relative base in `package.json`. Check cached assets against `studio/sw.js` in a clean browser profile before clearing any working data.

## What to record

Use a page with a known reading order to distinguish extraction problems from rendering problems. An identical error in the exported text points back to extraction.

[Incident records](incidents/README.md)
