import {useEffect,useRef} from 'react'
import {Icon} from './Icon'

const FOCUSABLE='button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

export function useDialogAccessibility(ref,onClose){
 useEffect(()=>{
  const prev=document.activeElement
  const el=ref.current
  if(el){
   const first=el.querySelector(FOCUSABLE)
   if(first)first.focus()
  }
  const onKey=e=>{
   if(e.key==='Escape'){e.stopPropagation();onClose?.();return}
   if(e.key==='Tab'&&el){
    const nodes=[...el.querySelectorAll(FOCUSABLE)]
    if(!nodes.length)return
    const first=nodes[0],last=nodes[nodes.length-1]
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
   }
  }
  document.addEventListener('keydown',onKey)
  return ()=>{
   document.removeEventListener('keydown',onKey)
   if(prev&&typeof prev.focus==='function')prev.focus()
  }
 },[ref,onClose])
}

export function Modal({title,onClose,children,footer}){
 const ref=useRef(null)
 useDialogAccessibility(ref,onClose)
 return <div className="overlay modalw" onClick={onClose}>
  <div ref={ref} className="modal" onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-label={title}>
   <div className="shhead"><div className="row"><h3>{title}</h3><button type="button" className="icon" onClick={onClose} aria-label="Close"><Icon name="close" size={18}/></button></div></div>
   <div className="shbody">{children}</div>
   {footer&&<div className="actions">{footer}</div>}
  </div>
 </div>
}
