import {useState} from 'react'
import {Badge,Button,Card} from '../../../components/ui'

export function MasterCard({title,items,table,onAdd}){
 const [v,setV]=useState(''),[err,setErr]=useState('')
 const singular=title.toLowerCase().slice(0,-1)
 const go=async e=>{
  e.preventDefault()
  if(!v.trim()){setErr(`Please enter a ${singular} name`);return}
  const r=await onAdd(table,v.trim())
  r?setErr(r):(setV(''),setErr(''))
 }
 return <Card className="setup-card">
  <div className="setup-head">
   <h3>{title}</h3>
   <span className="setup-count">{items.length} {items.length===1?'item':'items'}</span>
  </div>
  <div className="setup-list">
   {items.length
    ?<div className="fus">{items.map(i=><Badge key={i.id} t={i.name}/>)}</div>
    :<p className="mu setup-empty">No items yet</p>}
  </div>
  <form className="setup-form" noValidate onSubmit={go}>
   <label htmlFor={`setup_${table}`}>Add new {singular}</label>
   <div className="setup-row">
    <input id={`setup_${table}`} placeholder={`Enter ${singular} name`} value={v} onChange={e=>{setV(e.target.value);if(err)setErr('')}} aria-invalid={!!err}/>
    <Button type="submit" variant="primary" size="md" className="setup-add">Add</Button>
   </div>
   {err&&<p className="ferr" role="alert">{err}</p>}
  </form>
 </Card>
}
