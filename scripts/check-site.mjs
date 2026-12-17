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
const referenceLabel = /referans\s+bask[ıi]\s*:/iu
for (const book of catalog) {
  const {id, rev} = book
  assert.ok(!book.editions?.length, 'Keep edition records in the editor: ' + id)
  assert.doesNotMatch(JSON.stringify(book), referenceLabel, id)
  assert.match(id, /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/)
  assert.ok(!ids.has(id), 'Duplicate book ' + id)
  ids.add(id)
  assert.ok(Number.isSafeInteger(rev) && rev >= 0)
  for (const ext of book.pdf ? ['html', 'epub', 'pdf'] : ['html', 'epub']) {
    const file = id + '-' + rev + '.' + ext
    expected.push(file)
    const info = statSync(books + file)
    assert.ok(info.isFile() && info.size > 0, file)
    if (ext === 'pdf') {
      assert.equal(readFileSync(books + file).subarray(0, 5).toString(), '%PDF-', file)
    } else if (ext === 'html') {
      assert.doesNotMatch(readFileSync(books + file, 'utf8'), referenceLabel, file)
    } else {
      const entries = unzipSync(readFileSync(books + file), {
        filter: ({name}) => /\.(?:xhtml|html|opf)$/i.test(name)
      })
      for (const [name, bytes] of Object.entries(entries)) {
        assert.doesNotMatch(strFromU8(bytes), referenceLabel, file + '/' + name)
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
