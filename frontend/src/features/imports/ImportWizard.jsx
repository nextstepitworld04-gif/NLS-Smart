import {useCallback,useEffect,useMemo,useRef,useState} from 'react'
import {useNavigate} from 'react-router-dom'
import {useApp} from '../../app/AppProviders'
import {Button,ConfirmDialog,Icon} from '../../components/ui'
import {useDialogAccessibility} from '../../components/ui/Modal'
import {exportCSV} from '../../utils/csv'
import {runImportRequest,undoImportRequest} from './api'
import {ColumnMapper} from './ColumnMapper'
import {getImportConfig} from './configs'
import {ImportResultView} from './ImportResultView'
import {buildMappedObject,validatePreviewRows} from './normalizer'
import {autoMapColumns,parseImportFile} from './parser'
import {PreviewTable} from './PreviewTable'

const STEPS=['Upload','Map columns','Preview & validate','Import & result']
const CHUNK_SIZE=100

export function ImportWizard({module,open,onClose}){
 const modalRef=useRef(null)
 const fileInputRef=useRef(null)
 const nav=useNavigate()
 const {profile,role,centers,courses,funders,users,cands,batches,reload,toast}=useApp()

 const [step,setStep]=useState(1)
 const [dragging,setDragging]=useState(false)
 const [parseError,setParseError]=useState('')
 const [guideOpen,setGuideOpen]=useState(false)
 const [fileName,setFileName]=useState('')
 const [headers,setHeaders]=useState([])
 const [rawRows,setRawRows]=useState([])
 const [mapping,setMapping]=useState([])
 const [options,setOptions]=useState({
  centerId:'',
  duplicateMode:'skip',
  skipInvalid:true,
  guardianConsentConfirmed:false,
  googleSignInConfirmed:false
 })
 const [showOnlyErrors,setShowOnlyErrors]=useState(false)
 const [educationStudents,setEducationStudents]=useState([])

 const [importPhase,setImportPhase]=useState('idle')
 const [progress,setProgress]=useState(0)
 const [resultTotals,setResultTotals]=useState(null)
 const [failedRows,setFailedRows]=useState([])
 const [batchId,setBatchId]=useState(null)
 const [importErr,setImportErr]=useState('')
 const [undone,setUndone]=useState(false)
 const [undoing,setUndoing]=useState(false)
 const [confirmUndo,setConfirmUndo]=useState(false)

 const resetState=useCallback(()=>{
  setStep(1)
  setDragging(false)
  setParseError('')
  setGuideOpen(false)
  setFileName('')
  setHeaders([])
  setRawRows([])
  setMapping([])
  setOptions({
   centerId:'',
   duplicateMode:'skip',
   skipInvalid:true,
   guardianConsentConfirmed:false,
   googleSignInConfirmed:false
  })
  setShowOnlyErrors(false)
  setEducationStudents([])
  setImportPhase('idle')
  setProgress(0)
  setResultTotals(null)
  setFailedRows([])
  setBatchId(null)
  setImportErr('')
  setUndone(false)
  setUndoing(false)
  setConfirmUndo(false)
 },[])

 const handleClose=useCallback(()=>{
  if(importPhase==='dry_run'||importPhase==='committing')return
  resetState()
  onClose?.()
 },[importPhase,onClose,resetState])

 useDialogAccessibility(modalRef,handleClose)

 useEffect(()=>{
  if(!open)return
  resetState()
  if(module==='education'){
   import('../../services/education').then(mod=>{
    mod.list().then(res=>{
     if(res?.data)setEducationStudents(res.data)
    })
   })
  }
  return ()=>{resetState()}
 },[open,module,resetState])

 const config=useMemo(()=>getImportConfig(module,{role,centers,courses,funders,users}),[module,role,centers,courses,funders,users])

 const previewRows=useMemo(()=>{
  if(!config||!rawRows.length||step<3)return []
  return validatePreviewRows({
   module,
   config,
   rawRows,
   mapping,
   options,
   context:{cands,batches,centers,funders,users,courses,educationStudents,role,profile}
  })
 },[config,module,rawRows,mapping,options,step,cands,batches,centers,funders,users,courses,educationStudents,role,profile])

 if(!open||!config)return null

 const handleFile=async file=>{
  if(!file)return
  setParseError('')
  try{
   const parsed=await parseImportFile(file,{maxRows:config.maxRows})
   setFileName(parsed.fileName)
   setHeaders(parsed.headers)
   setRawRows(parsed.rows)
   setMapping(autoMapColumns(parsed.headers,config.fields))
   setStep(2)
  }catch(err){
   setParseError(err?.message||'Could not read the selected file.')
  }
 }

 const handleDownloadTemplate=()=>{
  const row={}
  for(const f of config.fields){
   row[f.k]=config.sampleRow?.[f.k]??''
  }
  exportCSV(`${module}_import_template`,[row])
 }

 const mappedSet=new Set(mapping.filter(Boolean))
 const missingRequired=config.fields.filter(f=>f.req&&!mappedSet.has(f.k))
 const canProceedStep2=headers.length>0&&missingRequired.length===0

 const actionableRows=previewRows.filter(r=>r.status==='valid'||r.status==='warning')
 const errorCount=previewRows.filter(r=>r.status==='error').length
 const confirmationOk=!config.confirmationKey||!!options[config.confirmationKey]
 const canStartImport=actionableRows.length>0&&(options.skipInvalid!==false||errorCount===0)&&confirmationOk

 const runCommit=async()=>{
  setStep(4)
  setImportPhase('dry_run')
  setProgress(10)
  setImportErr('')
  setResultTotals(null)
  setFailedRows([])
  setBatchId(null)
  setUndone(false)

  const payloadRows=previewRows.map(r=>buildMappedObject(rawRows[r.row-1],mapping))
  const dryRes=await runImportRequest(module,{
   rows:payloadRows,
   mode:'dry_run',
   options,
   file_name:fileName
  })

  if(dryRes.error||!dryRes.data){
   setImportPhase('done')
   setImportErr(dryRes.error||'Server validation failed.')
   return
  }

  const dryTotals=dryRes.data.totals
  const serverActionable=(dryTotals.valid||0)+(dryTotals.warnings||0)
  if(serverActionable===0){
   setImportPhase('done')
   setResultTotals({imported:0,updated:0,skipped:dryTotals.skipped||0,failed:dryTotals.failed||0})
   setFailedRows(dryRes.data.failedRows||[])
   setImportErr('No valid rows passed server validation.')
   return
  }
  if(options.skipInvalid===false&&(dryTotals.errors||0)>0){
   setImportPhase('done')
   setResultTotals({imported:0,updated:0,skipped:0,failed:dryTotals.errors||0})
   setFailedRows(dryRes.data.failedRows||[])
   setImportErr('Import stopped because some rows failed server validation.')
   return
  }

  setImportPhase('committing')
  const chunks=[]
  for(let i=0;i<payloadRows.length;i+=CHUNK_SIZE){
   chunks.push(payloadRows.slice(i,i+CHUNK_SIZE))
  }

  let curBatchId=null
  const agg={imported:0,updated:0,skipped:0,failed:0}
  const allFailed=[]

  for(let i=0;i<chunks.length;i++){
   const chunkRes=await runImportRequest(module,{
    rows:chunks[i],
    mode:'commit',
    options:{
     ...options,
     batch_id:curBatchId,
     rowOffset:i*CHUNK_SIZE,
     isLastChunk:i===chunks.length-1
    },
    file_name:fileName
   })

   if(chunkRes.error||!chunkRes.data){
    setImportErr(chunkRes.error||'A chunk failed while saving.')
    agg.failed+=chunks[i].length
   }else{
    curBatchId=chunkRes.data.batch_id||curBatchId
    const t=chunkRes.data.totals||{}
    agg.imported+=t.imported||0
    agg.updated+=t.updated||0
    agg.skipped+=t.skipped||0
    agg.failed+=t.failed||0
    if(Array.isArray(chunkRes.data.failedRows)){
     allFailed.push(...chunkRes.data.failedRows)
    }
   }
   setProgress(Math.round(((i+1)/chunks.length)*100))
  }

  setBatchId(curBatchId)
  setResultTotals(agg)
  setFailedRows(allFailed)
  setImportPhase('done')
  await reload()
 }

 const handleUndo=async()=>{
  if(!batchId)return
  setConfirmUndo(false)
  setUndoing(true)
  const res=await undoImportRequest(batchId)
  setUndoing(false)
  if(res.error){
   toast(res.error,{tone:'er'})
   return
  }
  setUndone(true)
  await reload()
  toast(`Undid import (${res.data?.undone??0} records removed)`)
 }

 const handleViewRecords=async()=>{
  const dest=config.targetRoute
  await reload()
  resetState()
  onClose?.()
  if(dest)nav(dest)
 }

 const busy=importPhase==='dry_run'||importPhase==='committing'

 return <>
  <div className="overlay modalw imp-overlay" onClick={handleClose}>
   <div ref={modalRef} className="modal imp-modal" role="dialog" aria-modal="true" aria-label={config.title} onClick={e=>e.stopPropagation()}>
    <div className="shhead">
     <div className="row">
      <div>
       <h3>{config.title}</h3>
       <p className="mu">{config.subtitle}</p>
      </div>
      <button type="button" className="icon" disabled={busy} onClick={handleClose} aria-label="Close">
       <Icon name="close" size={18}/>
      </button>
     </div>
     <div className="imp-stepper" role="list" aria-label="Import steps">
      {STEPS.map((label,idx)=>{
       const n=idx+1
       const cls=n<step?'done':n===step?'on':''
       return <div key={label} role="listitem" className={`imp-step-pill ${cls}`}>
        <i>{n<step?<Icon name="check" size={12}/>:n}</i>
        <span>{label}</span>
       </div>
      })}
     </div>
    </div>

    <div className="shbody imp-body">
     {step===1&&<div className="imp-step">
      <div className="notebox imp-privacy">
       Only import data you are authorised to collect. Do not upload files containing data of people who have not been informed.
      </div>

      <div
       className={`imp-drop${dragging?' drag':''}`}
       onDragOver={e=>{e.preventDefault();setDragging(true)}}
       onDragLeave={()=>setDragging(false)}
       onDrop={e=>{
        e.preventDefault()
        setDragging(false)
        const f=e.dataTransfer?.files?.[0]
        if(f)handleFile(f)
       }}
      >
       <Icon name="folder" size={32}/>
       <b>Drag and drop your .csv or .xlsx file here</b>
       <span className="mu">First sheet only · Max 2 MB · Max {config.maxRows} rows · Max 50 columns</span>
       <Button
        variant="primary"
        size="md"
        onClick={()=>{
         if(fileInputRef.current){fileInputRef.current.value='';fileInputRef.current.click()}
        }}
       >
        Browse file
       </Button>
       <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.xlsx"
        hidden
        onChange={e=>handleFile(e.target.files?.[0])}
       />
      </div>

      {parseError&&<div className="errbox" role="alert">
       <Icon name="alert" size={18}/>
       <span>{parseError}</span>
      </div>}

      <div className="imp-template-bar">
       <Button variant="secondary" size="md" onClick={handleDownloadTemplate}>
        <Icon name="download" size={15}/> Download template
       </Button>
       <Button variant="ghost" size="md" onClick={()=>setGuideOpen(o=>!o)} aria-expanded={guideOpen}>
        {guideOpen?'Hide field guide':'Show field guide'} ({config.fields.length} columns)
       </Button>
      </div>

      {guideOpen&&<div className="imp-guide dtable-wrap">
       <table className="stbl">
        <thead>
         <tr><th>Column Header</th><th>Label</th><th>Required</th><th>Format / Allowed Values</th></tr>
        </thead>
        <tbody>
         {config.fields.map(f=><tr key={f.k}>
          <td><code>{f.k}</code></td>
          <td>{f.l}</td>
          <td>{f.req?'Required':'Optional'}</td>
          <td><small className="mu">{f.format}</small></td>
         </tr>)}
        </tbody>
       </table>
      </div>}
     </div>}

     {step===2&&<ColumnMapper
      headers={headers}
      sampleRow={rawRows[0]}
      fields={config.fields}
      mapping={mapping}
      onChange={setMapping}
     />}

     {step===3&&<PreviewTable
      config={config}
      previewRows={previewRows}
      centers={centers}
      role={role}
      userCenterId={profile.center_id}
      options={options}
      onOptionsChange={setOptions}
      showOnlyErrors={showOnlyErrors}
      onToggleShowErrors={setShowOnlyErrors}
     />}

     {step===4&&<ImportResultView
      module={module}
      phase={importPhase}
      progress={progress}
      totals={resultTotals}
      failedRows={failedRows}
      batchId={batchId}
      undone={undone}
      undoing={undoing}
      errorMessage={importErr}
      onViewRecords={handleViewRecords}
      onUndo={()=>setConfirmUndo(true)}
     />}
    </div>

    <div className="actions">
     {step===1&&<Button variant="secondary" size="md" onClick={handleClose}>Cancel</Button>}

     {step===2&&<>
      <Button variant="secondary" size="md" onClick={()=>setStep(1)}>Back</Button>
      <Button variant="primary" size="md" disabled={!canProceedStep2} onClick={()=>setStep(3)}>Next</Button>
     </>}

     {step===3&&<>
      <Button variant="secondary" size="md" onClick={()=>setStep(2)}>Back</Button>
      <Button variant="primary" size="md" disabled={!canStartImport} onClick={runCommit}>
       Import {actionableRows.length} {actionableRows.length===1?'row':'rows'}
      </Button>
     </>}

     {step===4&&<Button variant="secondary" size="md" disabled={busy} onClick={handleClose}>
      Close
     </Button>}
    </div>
   </div>
  </div>

  {confirmUndo&&<ConfirmDialog
   title="Undo this import?"
   message="All records created by this import will be soft-deleted. Pre-existing records that were updated will not be removed."
   confirmLabel="Undo import"
   confirmVariant="danger"
   onConfirm={handleUndo}
   onCancel={()=>setConfirmUndo(false)}
  />}
 </>
}
