import schema from './rights.json'
import {Check,ArrowRight} from 'lucide-react'

export type Decision = {status:string; evidence:string}
export type Rights = Record<string,Decision>
const states:Record<string,string>=schema.states
const sections=Object.entries(schema.sections)
const empty:Decision={status:'pending',evidence:''}
type Edition = {author:string; title:string; source:string}
export type NoteFields = {
 note_origin?: 'unknown'|'author'|'editor'|'translator'|'library'
 note_evidence?: string
 note_verification?: (Edition & {text:string; evidence:string}) | null
}
type EditableBlock = NoteFields & {text:string,kind:string,omit:boolean}
type Pages = {blocks:EditableBlock[]}[]

export function verified(b:EditableBlock, book:Edition){
 const v=b.note_verification
 return b.note_origin==='author' && !!b.note_evidence?.trim() && !!v &&
   v.evidence===b.note_evidence && v.text===b.text && v.title===book.title && v.author===book.author && v.source===book.source
}

export function included(b:EditableBlock, book:Edition){
 return !b.omit && !!b.text.trim() && (b.kind!=='note' || verified(b,book))
}

export function assess(rights:Rights,pages:Pages,book:Edition){
 return sections.map(([key,section])=>{
   const decision=rights[key]??empty
   const related=pages.flatMap((pg,n)=>pg.blocks.filter(b=>b.kind===key&&b.text.trim()).map(b=>({n,omit:!included(b,book)})))
   const present=related.filter(b=>!b.omit)
   const absent=['absent','excluded'].includes(decision.status)
   let issue=''
   if(!section.allow.includes(decision.status))issue=decision.status==='uncertain'?'Hak durumu belirsiz.':'Karar bekliyor.'
   else if(absent&&present.length)issue='Metinde hâlâ bu türde blok var.'
   else if(decision.status==='absent'&&related.length)issue='İşaretli bloklar çıkarılmış. Kararı düzeltin.'
   else if(key==='note' && decision.status==='author' && !present.length)issue='Doğrulanmış dipnot yok.'
   else if(!absent&&!decision.evidence.trim())issue='Dayanak girin.'
   return {key,section,decision,related,present,issue}
 })
}

export function Review({items,change,jump}:{items:ReturnType<typeof assess>;change:(key:string,value:Decision)=>void;jump:(n:number)=>void}){
 return <main className="review">
 <div className="toolbar"><h2>Hak incelemesi</h2><b>{items.filter(x=>!x.issue).length} / {items.length} tamamlandı</b></div>
 <p className="muted">Her katkı için ayrı karar verin. Dayanaklar ve inceleme notları yalnızca atölyede saklanır. Metin veya kaynak değişirse kararları yeniden doğrulayın.</p>
 <div className="review-grid">{items.map(({key,section,decision,related,present,issue})=><section className="panel form" key={key}>
 <div className="toolbar"><h3>{section.label}</h3>{issue?<span className="pending">{issue}</span>:<span className="tag"><Check/> Tamam</span>}</div>
 <span className="muted">{section.hint}</span>
 {related.length>0&&<button className="btn" onClick={()=>jump((present[0]??related[0]).n)}>{present.length} blok kaldı · {related.length-present.length} çıkarıldı <ArrowRight/></button>}
 <label>Karar<select aria-label={section.label+' kararı'} value={decision.status} onChange={e=>change(key,{...decision,status:e.target.value})}>
 {['pending','uncertain',...section.allow].map(choice=><option key={choice} value={choice}>{states[choice]}</option>)}
 </select></label>
 <label>Dayanak veya inceleme notu<textarea aria-label={section.label+' dayanağı'} value={decision.evidence} maxLength={2500} rows={2} placeholder="Baskı, sayfa, izin belgesi veya kaynak bağlantısı" onChange={e=>change(key,{...decision,evidence:e.target.value})}/></label>
 </section>)}</div></main>
}
