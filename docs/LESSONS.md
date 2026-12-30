# Engineering lessons

## From scanned page to reader

Use a page with a known reading order to distinguish extraction problems from rendering problems. An identical error in the exported text points back to extraction.

## Apply it during investigation

Compare the generated editor directory with the relative base in `package.json`. Check cached assets against `studio/sw.js` in a clean browser profile before clearing any working data.

[Verification plan](TESTING.md)
