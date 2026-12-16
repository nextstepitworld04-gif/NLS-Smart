import {useState} from 'react'
import {ProgressBar} from '../../components/charts'
import {DataTable} from '../../components/data'
import {FormSheet} from '../../components/forms'
import {Badge,Button,ConfirmDialog,Fab,Icon,Page,Who} from '../../components/ui'
import {TRAINING_STATUSES} from '../../config/constants'
import {canDelete,canImport,PERMISSIONS} from '../../config/roles'
import {ImportWizard} from '../imports'
import {exportCSV} from '../../utils/csv'
import {getTrainingColumns} from './columns'
import {BatchGrid} from './components/BatchGrid'
import {getBatchSections,getTrainingSections} from './fields'
import {useTraining} from './hooks'

const toneOf=s=>s==='Completed'?'ok':s==='Dropped'?'er':'wa'

export default function TrainingPage(){
 const {data:cands,batches,courses,centers,trainers,profile,loading,error,reload,save,removeTraining,saveBatch,removeBatch}=useTraining()
 const [q,setQ]=useState(''),[ed,setEd]=useState(null),[nb,setNb]=useState(null)
 const [delBatch,setDelBatch]=useState(null),[batchErr,setBatchErr]=useState(null)
 const [delTraining,setDelTraining]=useState(null)
 const [centerF,setCenterF]=useState(''),[courseF,setCourseF]=useState(''),[statusF,setStatusF]=useState('')
  const [dateFrom,setDateFrom]=useState(''),[dateTo,setDateTo]=useState('')
 const [impOpen,setImpOpen]=useState(false)

 const role=profile.role
 const perms=PERMISSIONS[role]||{}
 const {canManageBatches,canEditMarks,canTransferBatch}=perms

 const list=cands.filter(c=>{
  const enrNo=c.enrollment?.enrollment_no||c.enrollment_no
  if(!enrNo&&!c.enrollment)return false
  if(q&&!(c.name+c.phone+(enrNo||'')).toLowerCase().includes(q.toLowerCase()))return false
  if(centerF&&c.center_id!==centerF)return false
  if(courseF&&c.course_interest!==courseF)return false
  const st=c.training?.status||'Pending'
  if(statusF&&st!==statusF)return false
  if(dateFrom&&(c.mobilization_date||'')<dateFrom)return false
  if(dateTo&&(c.mobilization_date||'')>dateTo)return false
  return true
 })

 const hasFilters=!!(q||centerF||courseF||statusF||dateFrom||dateTo)
 const clearFilters=()=>{setQ('');setCenterF('');setCourseF('');setStatusF('');setDateFrom('');setDateTo('')}

 const filters=[
  ...(perms.canSeeAllCenters?[{key:'center',label:'Center',value:centerF,onChange:setCenterF,options:centers.map(c=>({v:c.id,l:c.name}))}]:[]),
  {key:'course',label:'Course',value:courseF,onChange:setCourseF,options:courses.map(c=>({v:c.name,l:c.name}))},
  {key:'status',label:'Status',value:statusF,onChange:setStatusF,options:['Pending',...TRAINING_STATUSES]}
 ]

 const batchNo=id=>batches.find(b=>b.id===id)?.batch_no
 const columns=getTrainingColumns({batchNo,role,user:profile,onAction:setEd,onDelete:setDelTraining})
 const batchSections=nb?getBatchSections({role,courses,centers,trainers,currentValues:nb}):[]

 return <Page
  title={role==='trainer'?'My Batches & Marks':'Training'}
  sub="Assign enrolled students to batches and record 3-stage assessment marks"
  actions={<>
   {perms.canExport&&<Button variant="secondary" size="md" onClick={()=>exportCSV('training',list.map(c=>({name:c.name,batch:batchNo(c.training?.batch_id),...(c.training||{})})))}><Icon name="download" size={15}/> Export CSV</Button>}
   {canImport(role,'training')&&<Button variant="secondary" size="md" onClick={()=>setImpOpen(true)}><Icon name="upload" size={15}/> Import</Button>}
   {canManageBatches&&<Button variant="primary" size="md" className="hide-sm" onClick={()=>setNb({status:'Planned'})}><Icon name="plus" size={15}/> New batch</Button>}
  </>}
 >
  <h3 className="stitle">Batches ({batches.length})</h3>
  <BatchGrid
   batches={batches} courses={courses} candidates={cands}
   role={role} user={profile} canManageBatches={canManageBatches}
   onEditBatch={setNb} onDeleteBatch={b=>{setBatchErr(null);setDelBatch(b)}}
  />

  <h3 className="stitle">Students ({list.length})</h3>
  <DataTable
   columns={columns}
   rows={list}
   q={q} setQ={setQ}
   filters={filters} dateFrom={dateFrom} setDateFrom={setDateFrom} dateTo={dateTo} setDateTo={setDateTo}
   hasActiveFilters={hasFilters} onClearFilters={clearFilters}
   loading={loading} error={error} onRetry={reload}
   emptyText="No training records match your filters."
   renderMobileCard={c=>{
    const t=c.training
    return <div className="mcard" key={c.id}>
     <div className="row"><Who c={c} sub={c.enrollment?.enrollment_no||c.enrollment_no||'–'}/>{t?<Badge t={t.status} tone={toneOf(t.status)}/>:<Badge t="Pending" tone="wa"/>}</div>
     <div className="row">
      <small className="mu">{t?`Batch ${batchNo(t.batch_id)||'—'}`:'Unassigned'}{t?` · ${t.total_marks}/450 (${t.percentage}%)`:''}</small>
      <div className="act-cell">
       <Button variant="secondary" size="sm" className="btn-act" onClick={()=>setEd(c)}>{t?'Edit':'Record'}</Button>
       {t&&canDelete(role,'training',c,profile)&&<Button variant="ghost" size="sm" className="btn-del-ic" onClick={()=>setDelTraining(c)} aria-label={`Delete training for ${c.name}`}><Icon name="trash" size={15}/></Button>}
      </div>
     </div>
     {t&&<ProgressBar value={t.percentage||0}/>}
    </div>
   }}
  />

  {canManageBatches&&<Fab onClick={()=>setNb({status:'Planned'})} label="New batch"/>}

  {nb&&<FormSheet
   title={nb.id?`Edit Batch ${nb.batch_no}`:'New batch'}
   sections={batchSections}
   values={nb}
   onSave={d=>saveBatch(d,nb.id)}
   onClose={()=>setNb(null)}
   validate={d=>d.start_date&&d.end_date&&d.end_date<d.start_date?{end_date:'End Date must be on or after Start Date'}:null}
   note="Start and end month are derived from the dates."
  />}

  {ed&&<FormSheet
   title={`Training · ${ed.name}`}
   sections={getTrainingSections({candidate:ed,batches,canManageBatches,canEditMarks,canTransferBatch})}
   values={ed.training||{status:'Ongoing',certificate:'No'}}
   validate={d=>d.status==='Dropped'&&!String(d.drop_reason||'').trim()?{drop_reason:'Please enter a reason when status is Dropped'}:null}
   note="Total (out of 450), Assessment % and Grade are calculated automatically. Admin and Center Head assign or transfer batches; Trainer enters marks."
   onSave={d=>save(ed.id,d)}
   onClose={()=>setEd(null)}
   onDelete={ed.training&&canDelete(role,'training',ed,profile)?()=>{const t=ed;setEd(null);setDelTraining(t)}:undefined}
  />}

  {delBatch&&<ConfirmDialog
   title={`Delete Batch ${delBatch.batch_no}?`}
   message={batchErr||(delBatch.studentCount>0?`Move or remove the ${delBatch.studentCount} ${delBatch.studentCount===1?'student':'students'} first.`:'This batch will be moved to Deleted records.')}
   confirmLabel={delBatch.studentCount>0||batchErr?undefined:'Delete'}
   onConfirm={delBatch.studentCount>0||batchErr?undefined:async()=>{
    const r=await removeBatch(delBatch)
    if(r?.error){setBatchErr(r.error);return}
    setDelBatch(null)
   }}
   onCancel={()=>{setDelBatch(null);setBatchErr(null)}}
  />}

  {delTraining&&<ConfirmDialog
   title={`Delete training record for ${delTraining.name}?`}
   message="The training record will be removed while keeping mobilization and enrollment records."
   onConfirm={async()=>{await removeTraining(delTraining);setDelTraining(null)}}
   onCancel={()=>setDelTraining(null)}
  />}

  <ImportWizard module="training" open={impOpen} onClose={()=>setImpOpen(false)}/>
 </Page>
}
