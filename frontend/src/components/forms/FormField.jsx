export function FormField({field:f,defaultValue,error,onClearError,onDirty}){
 const o=f.o?.map(x=>typeof x==='object'?x:{v:x,l:x})
 const handleChange=()=>{
  onClearError(f.k)
  onDirty?.()
 }
 return <div className={'field'+(f.full?' full':'')}>
  <label htmlFor={'f_'+f.k}>{f.l}{f.req&&<span className="req" aria-hidden="true"> *</span>}</label>
  {o?<select id={'f_'+f.k} name={f.k} defaultValue={defaultValue??''} disabled={f.ro} aria-invalid={!!error} onChange={handleChange}>
    <option value="">Select...</option>
    {o.map(x=><option key={x.v} value={x.v}>{x.l}</option>)}
   </select>
   :<input id={'f_'+f.k} name={f.k} type={f.t||'text'} defaultValue={defaultValue??''} disabled={f.ro} required={f.req} min={f.t==='number'&&f.max!=null?0:undefined} max={f.max} inputMode={f.t==='number'||f.t==='tel'?'numeric':undefined} placeholder={f.ph||''} aria-invalid={!!error} onChange={handleChange}/>}
  {error&&<p className="ferr" role="alert">{error}</p>}
 </div>
}
