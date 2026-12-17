import {standard} from './edition'
import {openDB, type DBSchema} from 'idb'
import type {Book, Project} from './editor'
import {readEpub} from './epub'

export const genres = ['Roman', 'Öykü', 'Şiir', 'Deneme', 'Anı', 'Tiyatro', 'Diğer']
type Summary = Pick<Project,'id'|'title'|'author'|'total'|'rev'> & {updated:string}
type Version = {doc:Book; updated:string}
interface Library extends DBSchema {
  projects: {key:string; value:Summary}
  drafts: {key:string; value:Book}
  sources: {key:string; value:File|string[][]}
  history: {key:[string, number]; value:Version}
}
const db = openDB<Library>('acikkitaplik-editor', 1, {
  upgrade(d){ for(const name of ['projects','drafts','sources','history'] as const)d.createObjectStore(name) }
})
const missing = 'Proje bulunamadı. Aynı tarayıcı profilini kullandığınızdan emin olun.'
export async function listProjects(){
  return (await (await db).getAll('projects')).sort((a,b)=>b.updated.localeCompare(a.updated))
}
export async function openProject(id:string):Promise<Project>{
  const tx=(await db).transaction(['projects','sources','drafts'])
  const [meta,source,doc]=await Promise.all([
    tx.objectStore('projects').get(id),tx.objectStore('sources').get(id),tx.objectStore('drafts').get(id)
  ])
  if(!meta || !source || !doc) throw Error(missing)
  return {...meta,doc,...(Array.isArray(source)?{original:source}:{pdf:source})}
}
export async function createProject(data:FormData, progress:(s:string)=>void){
  const file=data.get('file'), title=String(data.get('title')??'').trim(), author=String(data.get('author')??'').trim()
  if(!(file instanceof File)||!title||!author)throw Error('Dosya, kitap adı ve yazar gerekli.')
  if(file.size>100*1024*1024)throw Error('Dosya sınırı 100 MB.')
  const id=crypto.randomUUID()
  const epub=/\.epub$/i.test(file.name)
  const pages=epub ? await readEpub(file) : await (await import('./pdf')).readPdf(file,data.has('force'),progress)
  const original=epub?pages.map(p=>p.blocks.map(b=>b.text)):file
  if(epub){
    const [heading,byline]=pages[0].blocks
    if(heading.kind==='chapter' && heading.text===title){
      heading.omit=true
      if(byline?.kind==='body' && byline.text===author)byline.omit=true
    }
  }
  const doc:Book={title,author,genre:'Roman',source:'',rights:{},pages,
    layout:{...standard}}
  const tx=(await db).transaction(['projects','drafts','sources'],'readwrite')
  await Promise.all([
    tx.objectStore('projects').add({id,title,author,total:pages.length,rev:0,updated:new Date().toISOString()},id),
    tx.objectStore('drafts').add(doc,id),
    tx.objectStore('sources').add(original,id),
    tx.done
  ])
  return id
}
export async function saveProject(id:string,rev:number,doc:Book){
  const tx=(await db).transaction(['projects','drafts','history'],'readwrite')
  const projects=tx.objectStore('projects'), drafts=tx.objectStore('drafts'), history=tx.objectStore('history')
  const meta=await projects.get(id)
  if(!meta)throw Error(missing)
  if(meta.rev!==rev)throw Error('Başka bir sekme bu kitabı değiştirdi. Sayfayı yenileyin.')
  const previous=await drafts.get(id)
  if(!previous)throw Error(missing)
  await Promise.all([
    history.put({doc:previous,updated:meta.updated},[id,rev]),
    rev>20?history.delete([id,rev-20]):undefined,
    drafts.put(doc,id),
    projects.put({...meta,rev:rev+1,title:doc.title,author:doc.author,updated:new Date().toISOString()},id),
    tx.done
  ])
  return rev+1
}
const range=(id:string)=>IDBKeyRange.bound([id,0],[id,Number.MAX_SAFE_INTEGER])
export async function versions(id:string){
  const h=(await db).transaction('history').store
  const items=[]
  for(let c=await h.openCursor(range(id),'prev');c;c=await c.continue()){
    items.push({rev:c.key[1],updated:c.value.updated,title:c.value.doc.title})
  }
  return items
}
export async function restoreVersion(id:string,rev:number){
  const snapshot=await (await db).get('history',[id,rev])
  if(!snapshot)throw Error('Bu kayıt artık bulunamıyor.')
  return snapshot.doc
}
export async function removeProject(id:string){
  const tx=(await db).transaction(['projects','sources','drafts','history'],'readwrite')
  await Promise.all([tx.objectStore('projects').delete(id),tx.objectStore('sources').delete(id),
    tx.objectStore('drafts').delete(id),tx.objectStore('history').delete(range(id)),tx.done])
}
