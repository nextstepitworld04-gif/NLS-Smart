import {Badge} from '../../components/ui'

export function ColumnMapper({headers,sampleRow,fields,mapping,onChange}){
 const mappedSet=new Set(mapping.filter(Boolean))
 const missingRequired=fields.filter(f=>f.req&&!mappedSet.has(f.k))

 const handleSelect=(colIdx,nextKey)=>{
  const next=[...mapping]
  if(nextKey){
   for(let i=0;i<next.length;i++){
    if(i!==colIdx&&next[i]===nextKey)next[i]=''
   }
  }
  next[colIdx]=nextKey
  onChange(next)
 }

 return <div className="imp-step">
  <div className="imp-map-info">
   <p className="mu">Match each spreadsheet column to a field, or choose <b>Ignore</b> to skip it.</p>
   {missingRequired.length>0&&<div className="errbox" role="alert">
    <span>Required fields not yet mapped: {missingRequired.map(f=>f.l).join(', ')}</span>
   </div>}
  </div>

  <div className="dtable-wrap imp-map-wrap">
   <table className="dtbl imp-map-tbl">
    <thead>
     <tr>
      <th className="al-left">File Column</th>
      <th className="al-left">Sample Value</th>
      <th className="al-left">Target Field</th>
     </tr>
    </thead>
    <tbody>
     {headers.map((h,idx)=>{
      const selected=mapping[idx]||''
      const sample=sampleRow?.[idx]
      const targetField=fields.find(f=>f.k===selected)
      return <tr key={`${idx}-${h}`}>
       <td>
        <b>{h||`Column ${idx+1}`}</b>
       </td>
       <td>
        <span className="cell-trunc mu" title={String(sample??'')}>{sample!==undefined&&sample!==null&&String(sample).trim()!==''?String(sample):'–'}</span>
       </td>
       <td>
        <div className="imp-map-sel-row">
         <select
          aria-label={`Map column ${h||idx+1}`}
          value={selected}
          onChange={e=>handleSelect(idx,e.target.value)}
         >
          <option value="">Ignore</option>
          {fields.map(f=><option key={f.k} value={f.k}>
           {f.l}{f.req?' *':''}
          </option>)}
         </select>
         {targetField?.req&&<Badge t="Required" tone="wa"/>}
        </div>
       </td>
      </tr>
     })}
    </tbody>
   </table>
  </div>

  <div className="mcards">
   {headers.map((h,idx)=>{
    const selected=mapping[idx]||''
    const sample=sampleRow?.[idx]
    return <div className="mcard" key={`${idx}-${h}`}>
     <div className="row"><b>{h||`Column ${idx+1}`}</b><small className="mu">{sample!==undefined&&sample!==null&&String(sample).trim()!==''?String(sample):'Empty'}</small></div>
     <select
      aria-label={`Map column ${h||idx+1}`}
      value={selected}
      onChange={e=>handleSelect(idx,e.target.value)}
     >
      <option value="">Ignore</option>
      {fields.map(f=><option key={f.k} value={f.k}>{f.l}{f.req?' *':''}</option>)}
     </select>
    </div>
   })}
  </div>
 </div>
}
