import {Badge,Button,Icon} from '../../components/ui'
import {exportCSV} from '../../utils/csv'

const STATUS_TONE={
 valid:'ok',
 warning:'wa',
 duplicate:'bl',
 error:'er'
}

const STATUS_LABEL={
 valid:'Valid',
 warning:'Warning',
 duplicate:'Duplicate',
 error:'Error'
}

export function PreviewTable({
 config,
 previewRows,
 centers=[],
 role,
 userCenterId,
 options,
 onOptionsChange,
 showOnlyErrors,
 onToggleShowErrors
}){
 const validCount=previewRows.filter(r=>r.status==='valid').length
 const warningCount=previewRows.filter(r=>r.status==='warning').length
 const errorCount=previewRows.filter(r=>r.status==='error').length
 const duplicateCount=previewRows.filter(r=>r.status==='duplicate').length

 const filtered=showOnlyErrors?previewRows.filter(r=>r.status==='error'):previewRows
 const visibleRows=filtered.slice(0,200)
 const previewCols=config.fields.slice(0,4)
 const activeCenters=centers.filter(c=>c.status!=='Inactive')
 const headCenterName=centers.find(c=>c.id===userCenterId)?.name||'Your Center'

 const handleDownloadErrors=()=>{
  const errRows=previewRows
   .filter(r=>r.status==='error')
   .map(r=>({
    row:r.row,
    errors:r.errors.join('; '),
    ...r.payload
   }))
  exportCSV(`${config.module}_import_errors`,errRows)
 }

 return <div className="imp-step">
  <div className="imp-opts-card">
   <div className="imp-opts-grid">
    {config.requireCenterSelectForAdmin&&(role==='admin'
     ?<label className="field">
       <span>Center (if Center Code column is empty)</span>
       <select value={options.centerId||''} onChange={e=>onOptionsChange({...options,centerId:e.target.value})}>
        <option value="">Use Center Code column from file</option>
        {activeCenters.map(c=><option key={c.id} value={c.id}>{c.name} ({c.code||'–'})</option>)}
       </select>
      </label>
     :<div className="field">
       <span>Center scope</span>
       <input value={headCenterName} disabled readOnly/>
      </div>)}

    <label className="field">
     <span>Duplicate handling</span>
     <select
      value={options.duplicateMode||'skip'}
      onChange={e=>onOptionsChange({...options,duplicateMode:e.target.value})}
     >
      <option value="skip">Skip duplicates (default)</option>
      {config.allowUpdate&&<option value="update">Update existing records</option>}
     </select>
    </label>

    <div className="field imp-checks">
     <label className="edu-check-row">
      <input
       type="checkbox"
       checked={options.skipInvalid!==false}
       onChange={e=>onOptionsChange({...options,skipInvalid:e.target.checked})}
      />
      <span>Import valid rows only</span>
     </label>
    </div>
   </div>

   {config.confirmationKey&&<label className="edu-check-row imp-confirm-check">
    <input
     type="checkbox"
     checked={!!options[config.confirmationKey]}
     onChange={e=>onOptionsChange({...options,[config.confirmationKey]:e.target.checked})}
    />
    <span>{config.confirmationText} <span className="req">*</span></span>
   </label>}
  </div>

  <div className="imp-summary-bar">
   <div className="imp-chips">
    <Badge t={`Valid: ${validCount}`} tone="ok"/>
    <Badge t={`Warnings: ${warningCount}`} tone="wa"/>
    <Badge t={`Errors: ${errorCount}`} tone="er"/>
    <Badge t={`Duplicates: ${duplicateCount}`} tone="bl"/>
   </div>
   <div className="imp-summary-acts">
    <label className="edu-check-row">
     <input type="checkbox" checked={showOnlyErrors} onChange={e=>onToggleShowErrors(e.target.checked)}/>
     <span>Show only errors</span>
    </label>
    {errorCount>0&&<Button variant="secondary" size="sm" onClick={handleDownloadErrors}>
     <Icon name="download" size={14}/> Download error report
    </Button>}
   </div>
  </div>

  {previewRows.length>200&&<p className="mu">Showing the first 200 of {filtered.length} rows.</p>}

  <div className="dtable-wrap imp-prev-wrap">
   <table className="dtbl imp-prev-tbl">
    <thead>
     <tr>
      <th style={{width:'64px'}}>Row</th>
      <th style={{width:'110px'}}>Status</th>
      {previewCols.map(f=><th key={f.k}>{f.l}</th>)}
      <th>Messages</th>
     </tr>
    </thead>
    <tbody>
     {visibleRows.length===0?<tr>
      <td colSpan={previewCols.length+3} className="mu" style={{textAlign:'center',padding:'20px'}}>No rows match the current filter.</td>
     </tr>:visibleRows.map(r=><tr key={r.row}>
      <td>#{r.row}</td>
      <td><Badge t={STATUS_LABEL[r.status]||r.status} tone={STATUS_TONE[r.status]||'bl'}/></td>
      {previewCols.map(f=><td key={f.k}><span className="cell-trunc">{r.payload[f.k]||'–'}</span></td>)}
      <td>
       {r.errors.length>0&&<span className="edu-err">{r.errors.join(' ')}</span>}
       {!r.errors.length&&r.warnings.length>0&&<span className="edu-warn">{r.warnings.join(' ')}</span>}
       {!r.errors.length&&!r.warnings.length&&<span className="mu">Ready</span>}
      </td>
     </tr>)}
    </tbody>
   </table>
  </div>

  <div className="mcards">
   {visibleRows.map(r=><div className="mcard" key={r.row}>
    <div className="row"><b>Row #{r.row}</b><Badge t={STATUS_LABEL[r.status]||r.status} tone={STATUS_TONE[r.status]||'bl'}/></div>
    <small className="mu">{previewCols.map(f=>`${f.l}: ${r.payload[f.k]||'–'}`).join(' · ')}</small>
    {r.errors.length>0&&<small className="edu-err">{r.errors.join(' ')}</small>}
    {!r.errors.length&&r.warnings.length>0&&<small className="edu-warn">{r.warnings.join(' ')}</small>}
   </div>)}
  </div>
 </div>
}
