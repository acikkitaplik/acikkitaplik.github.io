import {createRoot} from 'react-dom/client'
import {useState,useEffect} from 'react'
import {Desk,Editor} from './editor'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/source-serif-4'
import '../src/styles.css'
import './editor.css'

function Studio(){
 const [hash,setHash]=useState(location.hash)
 useEffect(()=>{
   function change(){
     if(!window.dispatchEvent(new Event('editor-leave',{cancelable:true}))){
       window.history.replaceState(null,'',hash||'/')
       return
     }
     setHash(location.hash)
     window.scrollTo(0,0)
   }
   window.addEventListener('hashchange',change)
   return ()=>window.removeEventListener('hashchange',change)
 },[hash])
 const id=hash.match(/^#\/editor\/([a-f0-9-]{36})$/)?.[1]
 return id?<Editor key={id} id={id}/>:<Desk/>
}
createRoot(document.getElementById('root')!).render(<Studio/>)

if(import.meta.env.PROD && 'serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').catch(error=>console.warn('Çevrimdışı kullanım açılamadı.',error))
}
