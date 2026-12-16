import {useCallback,useState} from 'react'

export function useToast(defaultDuration=2600){
 const [toasts,setToasts]=useState([])
 const dismiss=useCallback(id=>{
  setToasts(prev=>prev.filter(x=>x.id!==id))
 },[])
 const toast=useCallback((m,opts={})=>{
  const options=typeof opts==='string'?{tone:opts}:opts
  const duration=options.duration??(options.onAction?10000:defaultDuration)
  const id=globalThis.crypto?.randomUUID?.()||`t${Date.now().toString(36)}`
  setToasts(prev=>[...prev,{id,m,tone:options.tone||'ok',actionLabel:options.actionLabel,onAction:options.onAction}])
  setTimeout(()=>setToasts(prev=>prev.filter(x=>x.id!==id)),duration)
 },[defaultDuration])
 return {toasts,toast,dismiss}
}
