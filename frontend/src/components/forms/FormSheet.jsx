import {useState} from 'react'
import {validateField} from '../../utils/validators'
import {Button} from '../ui/Button'
import {ConfirmDialog} from '../ui/ConfirmDialog'
import {Sheet} from '../ui/Sheet'
import {FormSection} from './FormSection'

export function FormSheet({title,fields=[],sections,values={},onSave,onClose,onDelete,deleteLabel='Delete record',note,validate,checkDuplicate}){
 const [err,setErr]=useState('')
 const [fieldErrs,setFieldErrs]=useState({})
 const [busy,setBusy]=useState(false)
 const [dirty,setDirty]=useState(false)
 const [confirmDiscard,setConfirmDiscard]=useState(false)
 const [dupPrompt,setDupPrompt]=useState(null)

 const groups=sections?.length?sections:[{title:null,fields}]
 const allFields=groups.flatMap(g=>g.fields)

 const clearFieldErr=k=>{
  if(fieldErrs[k])setFieldErrs(prev=>{const next={...prev};delete next[k];return next})
 }

 const requestClose=()=>{
  if(dirty&&!busy){setConfirmDiscard(true);return}
  onClose()
 }

 const performSave=async d=>{
  setBusy(true)
  const r=await onSave(d)
  setBusy(false)
  if(r){setErr(r);return}
  setDirty(false)
  onClose()
 }

 const submit=async e=>{
  e.preventDefault()
  const d={}
  new FormData(e.target).forEach((v,k)=>d[k]=v)
  const errs={}
  allFields.forEach(f=>{
   if(f.ro)return
   const msg=validateField(f,d[f.k])
   if(msg)errs[f.k]=msg
  })
  if(validate){
   const custom=validate(d)
   if(custom)Object.assign(errs,custom)
  }
  if(Object.keys(errs).length){
   setFieldErrs(errs)
   setErr('Please fix the highlighted fields before saving.')
   return
  }
  setErr('')
  if(checkDuplicate){
   const dupMsg=await checkDuplicate(d)
   if(dupMsg){
    setDupPrompt({data:d,message:dupMsg})
    return
   }
  }
  await performSave(d)
 }

 return <>
  <Sheet
   title={title}
   onClose={requestClose}
   onSubmit={submit}
   footer={<div className="shfoot-row">
    <div>
     {onDelete&&<Button variant="ghost" size="md" className="btn-del-text" onClick={onDelete}>{deleteLabel}</Button>}
    </div>
    <div className="shfoot-right">
     <Button variant="secondary" size="md" onClick={requestClose}>Cancel</Button>
     <Button type="submit" variant="primary" size="md" disabled={busy}>{busy?'Saving...':'Save'}</Button>
    </div>
   </div>}
  >
   {note&&<p className="notebox">{note}</p>}
   {groups.map((g,gi)=><FormSection key={g.title||gi} title={g.title} fields={g.fields} values={values} fieldErrs={fieldErrs} onClearError={clearFieldErr} onDirty={()=>setDirty(true)}/>)}
   {err&&<p className="err" role="alert">{err}</p>}
  </Sheet>

  {confirmDiscard&&<ConfirmDialog
   title="Discard unsaved changes?"
   message="You have unsaved edits in this form. Leaving now will discard them."
   confirmLabel="Discard"
   cancelLabel="Keep editing"
   onConfirm={()=>{setConfirmDiscard(false);onClose()}}
   onCancel={()=>setConfirmDiscard(false)}
  />}

  {dupPrompt&&<ConfirmDialog
   title="Possible duplicate found"
   message={dupPrompt.message}
   detail="Do you want to continue saving this record anyway?"
   confirmLabel="Continue anyway"
   confirmVariant="primary"
   cancelLabel="Cancel"
   onConfirm={async()=>{const d=dupPrompt.data;setDupPrompt(null);await performSave(d)}}
   onCancel={()=>setDupPrompt(null)}
  />}
 </>
}
