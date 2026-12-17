import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { strFromU8, unzipSync } from 'fflate'

const root = process.argv[2] || 'dist'
const index = readFileSync(root + '/index.html', 'utf8')
assert.doesNotMatch(index, /(?:src|href)="\//, 'Root-relative URL')
const books = root + '/books/'
const catalog = JSON.parse(readFileSync(books + 'catalog.json', 'utf8'))
assert.ok(Array.isArray(catalog))
const expected = ['catalog.json']
const ids = new Set()
// Check editorial labels, leaving ordinary uses of these words in the work intact.
function checkBookCredits(text, file) {
  assert.doesNotMatch(text, /<dc:(?:source|publisher)\b/iu, file)
  assert.doesNotMatch(text, /<meta\b[^>]*\bname=["'](?:dc\.)?(?:source|publisher|isbn)["']/iu, file)
  const visible = text.replace(/<[^>]*>/g, ' ').replace(/&(?:nbsp|#160|#xa0);/gi, ' ').replace(/\s+/gu, ' ')
  assert.doesNotMatch(visible, /(?:referans bask[ıi]|kaynak bask[ıi]|yay[ıi]nevi|yay[ıi]nc[ıi]|ISBN(?:-1[03])?)\s*:/iu, file)
  assert.doesNotMatch(visible, /(?:bu (?:metin|kitap|eser)|metnin kaynağ[ıi])\s*[:–-]?\s*https?:\/\//iu, file)
}
for (const book of catalog) {
  const {id, rev} = book
  assert.ok(!book.editions?.length, 'Keep edition records in the editor: ' + id)
  for (const key of Object.keys(book)) {
    assert.doesNotMatch(key, /^(?:source(?:Url|Edition|Note)?|publisher|isbn(?:10|13)?|referenceEdition|pdf(?:Url)?)$/i, id)
  }
  checkBookCredits(JSON.stringify(book), id)
  assert.match(id, /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/)
  assert.ok(!ids.has(id), 'Duplicate book ' + id)
  ids.add(id)
  assert.ok(Number.isSafeInteger(rev) && rev >= 0)
  for (const ext of ['html', 'epub']) {
    const file = id + '-' + rev + '.' + ext
    expected.push(file)
    const info = statSync(books + file)
    assert.ok(info.isFile() && info.size > 0, file)
    if (ext === 'html') {
      checkBookCredits(readFileSync(books + file, 'utf8'), file)
    } else {
      const entries = unzipSync(readFileSync(books + file), {
        filter: ({name}) => /\.(?:xhtml|html|opf|ncx)$/i.test(name)
      })
      for (const [name, bytes] of Object.entries(entries)) {
        checkBookCredits(strFromU8(bytes), file + '/' + name)
      }
    }
  }
}
assert.deepEqual(readdirSync(books).sort(), expected.sort(), 'Catalog and book files differ')
console.log(catalog.length + ' books verified.')

const editor = root + '/editor/'
const editorPage = readFileSync(editor + 'index.html', 'utf8')
assert.doesNotMatch(editorPage, /(?:src|href)="\//, 'Root-relative editor URL')
const serviceWorker = readFileSync(editor + 'sw.js', 'utf8')
const cached = JSON.parse(serviceWorker.match(/FILES=(\[.*\])/)[1])
for(const file of ['index.html','manifest.webmanifest','sample.pdf','ocr/worker.min.js',
  'ocr/tesseract-core-lstm.wasm.js','ocr/tur.traineddata.gz']){
  assert.ok(cached.includes(file), 'Missing offline file '+file)
}
for(const file of cached)assert.ok(statSync(editor + file).isFile(),file)
console.log('Offline editor assets verified.')
