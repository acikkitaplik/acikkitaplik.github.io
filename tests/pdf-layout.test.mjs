import {test} from 'node:test'
import assert from 'node:assert/strict'
import {classifyPages,positionedLines,textLines} from '../studio/pdf-layout.ts'

const run=(str,x,y,height=11,width=100,hasEOL=true)=>({
  str, transform:[height,0,0,height,x,y], height, width, hasEOL
})
const sheet=items=>({lines:positionedLines(items,0,540),confidence:null})

test('alternating folios and fragmented marginal text never consume the adjacent paragraph',()=>{
  const sheets=Array.from({length:6},(_,i)=>{
    const footer=i%2?[run('Kitabın Adı • '+(i+1),190,39,7)]:
      [run((i+1)+' •',55,39,7,14,false),run('Kitabın Adı',73,39,7)]
    const prose=run('Yarım kalan cümle',55,400)
    return sheet(i%2?[prose,...footer]:[...footer,prose])
  })
  for(const {blocks} of classifyPages(sheets)){
    assert.deepEqual(blocks.filter(b=>!b.omit).map(b=>b.text),['Yarım kalan cümle'])
    assert.equal(blocks.filter(b=>b.omit && b.kind==='running').length,1)
  }
})

test('a page number is removable, ordinary numbered text and one-off headings remain',()=>{
  const [page]=classifyPages([sheet([run('• 51',301,39,7),run('1923 yılı',60,480),run('İlk satır.',60,400)])])
  assert.equal(page.blocks[0].omit,true)
  assert.equal(page.blocks.slice(1).some(b=>b.omit),false)
})

test('drop cap at stream end goes to the upper adjacent line, never to a subtitle',()=>{
  for(const [letter,word] of [['S','abahtan'],['İ','stanbul'],['Ç','arşı']]){
    const [page]=classifyPages([sheet([
      run('Dibaçe',170,414),run(word+' beri',79,352),run('devam ediyor.',79,338),
      run('Son cümle.',55,90),run(letter,61,339,28,14)
    ])])
    assert.deepEqual(page.blocks.map(b=>b.text),['Dibaçe',letter+word+' beri devam ediyor.','Son cümle.'])
  }
})

test('a distant initial and ordinary standalone capitals are not relocated',()=>{
  const lines=positionedLines([run('kelime',130,352),run('A',61,339,28,14),run('B',20,70)],0,540)
  assert.deepEqual(lines.map(l=>l.text),['kelime','A','B'])
})

test('ornaments are distinct from real notes and do not swallow the next paragraph',()=>{
  for(const mark of ['***','* * *','⁂']){
    const [page]=classifyPages([{lines:textLines('Öncesi\n'+mark+'\nSonrası.\n* Gerçek dipnot.\n[1] Açıklama.'),confidence:84}])
    assert.deepEqual(page.blocks.map(b=>b.kind),['body','body','body','note','note'])
    assert.equal(page.blocks[1].text,mark)
    assert.equal(page.blocks[2].text,'Sonrası.')
  }
})

test('numbered contents entries with dot leaders are not footnotes',()=>{
  const [page]=classifyPages([{lines:textLines('İÇİNDEKİLER\nBirinci ........ 3\n12. Diyet ........ 223'),confidence:null}])
  assert.equal(page.blocks.at(-1).kind,'body')
})
