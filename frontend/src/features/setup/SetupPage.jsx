import {useState} from 'react'
import {DataTable} from '../../components/data'
import {FormSheet} from '../../components/forms'
import {Badge,Button,ConfirmDialog,Icon,Page} from '../../components/ui'
import {ACTIVITY_ACTIONS,ENTITY_STATUSES} from '../../config/constants'
import {canDelete,canImport,ROLE_LABEL} from '../../config/roles'
import {ImportWizard} from '../imports'
import {formatDate,todayISO} from '../../utils/dates'
import {
 getActivityColumns,getCenterColumns,getCourseColumns,
 getDeletedColumns,getFunderColumns,getUserColumns
} from './columns'
import {
 getCenterSections,getCourseSections,getFunderSections,getUserSections
} from './fields'
import {useSetup} from './hooks'

const TABS=[
 ['centers','Centers'],
 ['courses','Courses'],
 ['funders','Funders'],
 ['users','Users and roles'],
 ['deleted','Deleted records'],
 ['activity','Activity']
]

export default function SetupPage(){
 const {
  data:{centers,courses,funders,users,activity,deletedRecords,cands,batches},
  profile,loading,error,reload,
  saveMaster,removeMaster,setMasterInactive,
  saveUser,removeUser,restoreItem,purgeItem
 }=useSetup()

 const [tab,setTab]=useState('centers')
 const [q,setQ]=useState(''),[statusF,setStatusF]=useState('')
 const [actUserF,setActUserF]=useState(''),[actTypeF,setActTypeF]=useState('')
 const [ed,setEd]=useState(null)
 const [delPrompt,setDelPrompt]=useState(null)
 const [purgePrompt,setPurgePrompt]=useState(null)
 const [impOpen,setImpOpen]=useState(false)

 const switchTab=t=>{setTab(t);setQ('');setStatusF('');setActUserF('');setActTypeF('')}

 const filterBy=(arr,textFn)=>arr.filter(x=>{
  if(q&&!textFn(x).toLowerCase().includes(q.toLowerCase()))return false
  if(statusF&&(x.status||'Active')!==statusF)return false
  return true
 })

 const centerRows=filterBy(centers,c=>`${c.name} ${c.code||''} ${c.city||''}`)
 const courseRows=filterBy(courses,c=>`${c.name} ${c.code||''}`)
 const funderRows=filterBy(funders,f=>`${f.name} ${f.contact_person||''}`)
 const userRows=filterBy(users,u=>`${u.full_name} ${u.email||''} ${u.phone||''}`)
 const deletedRows=deletedRecords.filter(r=>!q||`${r.name} ${r.record_type} ${r.deleted_by}`.toLowerCase().includes(q.toLowerCase()))
 const activityRows=activity.filter(a=>{
  if(q&&!`${a.user_name} ${a.record_name} ${a.details}`.toLowerCase().includes(q.toLowerCase()))return false
  if(actUserF&&a.user_name!==actUserF)return false
  if(actTypeF&&a.action!==actTypeF)return false
  return true
 })

 const tryDeleteMaster=async(table,item)=>{
  const res=await removeMaster(table,item)
  if(res?.error){
   setDelPrompt({table,item,blocked:!!res.blocked,error:res.error})
   return
  }
  setDelPrompt(null)
 }

 const openDeleteMaster=(table,item)=>{
  setDelPrompt({table,item,blocked:false,error:null})
 }

 const centerCols=getCenterColumns({users,cands,batches,onEdit:c=>setEd({type:'centers',values:{...c,created_at:formatDate(c.created_at)}}),onDelete:c=>openDeleteMaster('centers',c)})
 const courseCols=getCourseColumns({cands,batches,onEdit:c=>setEd({type:'courses',values:c}),onDelete:c=>openDeleteMaster('courses',c)})
 const funderCols=getFunderColumns({cands,onEdit:f=>setEd({type:'funders',values:f}),onDelete:f=>openDeleteMaster('funders',f)})
 const userCols=getUserColumns({centers,currentUser:profile,onEdit:u=>setEd({type:'users',values:u}),onDelete:u=>setDelPrompt({table:'users',item:u,blocked:false,error:null})})
 const deletedCols=getDeletedColumns({onRestore:restoreItem,onPurge:setPurgePrompt})
 const activityCols=getActivityColumns()

 const statusFilter=[{key:'status',label:'Status',value:statusF,onChange:setStatusF,options:ENTITY_STATUSES}]
 const activityUsers=[...new Set(activity.map(a=>a.user_name).filter(Boolean))]
 const activityFilters=[
  {key:'user',label:'User',value:actUserF,onChange:setActUserF,options:activityUsers},
  {key:'action',label:'Action',value:actTypeF,onChange:setActTypeF,options:ACTIVITY_ACTIONS}
 ]

 const primaryAdd=tab==='centers'
  ?<Button variant="primary" size="md" onClick={()=>setEd({type:'centers',values:{status:'Active',created_at:formatDate(todayISO())}})}><Icon name="plus" size={15}/> Add center</Button>
  :tab==='courses'
  ?<Button variant="primary" size="md" onClick={()=>setEd({type:'courses',values:{status:'Active'}})}><Icon name="plus" size={15}/> Add course</Button>
  :tab==='funders'
  ?<Button variant="primary" size="md" onClick={()=>setEd({type:'funders',values:{status:'Active'}})}><Icon name="plus" size={15}/> Add funder</Button>
  :tab==='users'
  ?<Button variant="primary" size="md" onClick={()=>setEd({type:'users',values:{status:'Active',role:'head'}})}><Icon name="plus" size={15}/> Add user</Button>
  :null

 const addAction=(primaryAdd||canImport(profile.role,tab))?<div className="acts">
  {canImport(profile.role,tab)&&<Button variant="secondary" size="md" onClick={()=>setImpOpen(true)}><Icon name="upload" size={15}/> Import</Button>}
  {primaryAdd}
 </div>:null

 return <Page
  title="Setup & Administration"
  sub="Manage centers, courses, funders, user roles, deleted records, and system activity"
  actions={addAction}
 >
  <div className="setup-tabs" role="tablist" aria-label="Setup sections">
   {TABS.map(([k,l])=><button
    key={k}
    type="button"
    role="tab"
    aria-selected={tab===k}
    className={'stab'+(tab===k?' on':'')}
    onClick={()=>switchTab(k)}
   >
    <span>{l}</span>
    {k==='deleted'&&deletedRecords.length>0&&<span className="stab-cnt">{deletedRecords.length}</span>}
   </button>)}
  </div>

  {tab==='centers'&&<DataTable
   columns={centerCols} rows={centerRows} q={q} setQ={setQ} searchPlaceholder="Search centers by name, code or city"
   filters={statusFilter} hasActiveFilters={!!(q||statusF)} onClearFilters={()=>{setQ('');setStatusF('')}}
   loading={loading} error={error} onRetry={reload} emptyText="No centers match your filters."
   renderMobileCard={c=><div className="mcard" key={c.id}>
    <div className="row"><b>{c.name} ({c.code||'–'})</b><Badge t={c.status||'Active'} tone={c.status==='Inactive'?'er':'ok'}/></div>
    <div className="row">
     <small className="mu">{c.city||'–'} · {c.phone||'–'}</small>
     <div className="act-cell">
      <Button variant="secondary" size="sm" className="btn-act" onClick={()=>setEd({type:'centers',values:{...c,created_at:formatDate(c.created_at)}})}>Edit</Button>
      <Button variant="ghost" size="sm" className="btn-del-ic" onClick={()=>openDeleteMaster('centers',c)} aria-label={`Delete ${c.name}`}><Icon name="trash" size={15}/></Button>
     </div>
    </div>
   </div>}
  />}

  {tab==='courses'&&<DataTable
   columns={courseCols} rows={courseRows} q={q} setQ={setQ} searchPlaceholder="Search courses"
   filters={statusFilter} hasActiveFilters={!!(q||statusF)} onClearFilters={()=>{setQ('');setStatusF('')}}
   loading={loading} error={error} onRetry={reload} emptyText="No courses match your filters."
   renderMobileCard={c=><div className="mcard" key={c.id}>
    <div className="row"><b>{c.name} ({c.code||'–'})</b><Badge t={c.status||'Active'} tone={c.status==='Inactive'?'er':'ok'}/></div>
    <div className="row">
     <small className="mu">{c.duration?`${c.duration} hrs`:'–'}</small>
     <div className="act-cell">
      <Button variant="secondary" size="sm" className="btn-act" onClick={()=>setEd({type:'courses',values:c})}>Edit</Button>
      <Button variant="ghost" size="sm" className="btn-del-ic" onClick={()=>openDeleteMaster('courses',c)} aria-label={`Delete ${c.name}`}><Icon name="trash" size={15}/></Button>
     </div>
    </div>
   </div>}
  />}

  {tab==='funders'&&<DataTable
   columns={funderCols} rows={funderRows} q={q} setQ={setQ} searchPlaceholder="Search funders"
   filters={statusFilter} hasActiveFilters={!!(q||statusF)} onClearFilters={()=>{setQ('');setStatusF('')}}
   loading={loading} error={error} onRetry={reload} emptyText="No funders match your filters."
   renderMobileCard={f=><div className="mcard" key={f.id}>
    <div className="row"><b>{f.name}</b><Badge t={f.status||'Active'} tone={f.status==='Inactive'?'er':'ok'}/></div>
    <div className="row">
     <small className="mu">{f.contact_person||'–'} · {f.phone||'–'}</small>
     <div className="act-cell">
      <Button variant="secondary" size="sm" className="btn-act" onClick={()=>setEd({type:'funders',values:f})}>Edit</Button>
      <Button variant="ghost" size="sm" className="btn-del-ic" onClick={()=>openDeleteMaster('funders',f)} aria-label={`Delete ${f.name}`}><Icon name="trash" size={15}/></Button>
     </div>
    </div>
   </div>}
  />}

  {tab==='users'&&<>
   <DataTable
    columns={userCols} rows={userRows} q={q} setQ={setQ} searchPlaceholder="Search users"
    filters={statusFilter} hasActiveFilters={!!(q||statusF)} onClearFilters={()=>{setQ('');setStatusF('')}}
    loading={loading} error={error} onRetry={reload} emptyText="No users match your filters."
    renderMobileCard={u=><div className="mcard" key={u.id}>
     <div className="row"><b>{u.full_name}</b><Badge t={ROLE_LABEL[u.role]||u.role} tone="bl"/></div>
     <div className="row">
      <small className="mu">{u.email||'–'} · {u.status||'Active'}</small>
      <div className="act-cell">
       <Button variant="secondary" size="sm" className="btn-act" onClick={()=>setEd({type:'users',values:u})}>Edit</Button>
       {canDelete(profile.role,'user',u,profile)&&<Button variant="ghost" size="sm" className="btn-del-ic" onClick={()=>setDelPrompt({table:'users',item:u,blocked:false,error:null})} aria-label={`Delete ${u.full_name}`}><Icon name="trash" size={15}/></Button>}
      </div>
     </div>
    </div>}
   />
   <p className="note setup-note">Add a user's Google email here to grant them role-based access on Google sign-in.</p>
  </>}

  {tab==='deleted'&&<DataTable
   columns={deletedCols} rows={deletedRows} rowKey={r=>r.key}
   q={q} setQ={setQ} searchPlaceholder="Search deleted records"
   loading={loading} error={error} onRetry={reload} emptyText="No deleted records. Soft-deleted items appear here."
   renderMobileCard={r=><div className="mcard" key={r.key}>
    <div className="row"><b>{r.name}</b><Badge t={r.type_label||r.record_type} tone="bl"/></div>
    <div className="row"><small className="mu">Deleted by {r.deleted_by} on {formatDate(r.deleted_at)}</small></div>
    <div className="act-cell">
     <Button variant="secondary" size="sm" onClick={()=>restoreItem(r)}>Restore</Button>
     <Button variant="danger" size="sm" onClick={()=>setPurgePrompt(r)}>Delete permanently</Button>
    </div>
   </div>}
  />}

  {tab==='activity'&&<DataTable
   columns={activityCols} rows={activityRows}
   q={q} setQ={setQ} searchPlaceholder="Search activity log"
   filters={activityFilters} hasActiveFilters={!!(q||actUserF||actTypeF)} onClearFilters={()=>{setQ('');setActUserF('');setActTypeF('')}}
   loading={loading} error={error} onRetry={reload} emptyText="No activity events recorded yet."
   renderMobileCard={a=><div className="mcard" key={a.id}>
    <div className="row"><b>{a.user_name}</b><Badge t={a.action} tone={a.action==='delete'||a.action==='purge'?'er':a.action==='restore'?'ok':'bl'}/></div>
    <small className="mu">{a.module||'Skill Development'} · {a.record_type}: {a.record_name} · {formatDate(a.timestamp)}</small>
   </div>}
  />}

  {ed?.type==='centers'&&<FormSheet
   title={ed.values.id?`Edit center · ${ed.values.name}`:'Add center'}
   sections={getCenterSections({users})}
   values={ed.values}
   onSave={d=>saveMaster('centers',d,ed.values.id)}
   onClose={()=>setEd(null)}
  />}

  {ed?.type==='courses'&&<FormSheet
   title={ed.values.id?`Edit course · ${ed.values.name}`:'Add course'}
   sections={getCourseSections()}
   values={ed.values}
   onSave={d=>saveMaster('courses',d,ed.values.id)}
   onClose={()=>setEd(null)}
  />}

  {ed?.type==='funders'&&<FormSheet
   title={ed.values.id?`Edit funder · ${ed.values.name}`:'Add funder'}
   sections={getFunderSections()}
   values={ed.values}
   onSave={d=>saveMaster('funders',d,ed.values.id)}
   onClose={()=>setEd(null)}
  />}

  {ed?.type==='users'&&<FormSheet
   title={ed.values.id?`Edit user · ${ed.values.full_name}`:'Add user'}
   sections={getUserSections({centers})}
   values={ed.values}
   validate={d=>(d.role==='head'||d.role==='trainer')&&!d.center_id?{center_id:'Center is required for Center Head and Trainer'}:null}
   onSave={d=>saveUser(d,ed.values.id)}
   onClose={()=>setEd(null)}
  />}

  {delPrompt&&<ConfirmDialog
   title={`Delete ${delPrompt.item.name||delPrompt.item.full_name}?`}
   message={delPrompt.error||'This record will be moved to Deleted records and hidden from active workflows.'}
   confirmLabel={delPrompt.blocked?undefined:'Delete'}
   secondaryLabel={delPrompt.blocked?'Set inactive':undefined}
   onSecondary={delPrompt.blocked?async()=>{await setMasterInactive(delPrompt.table,delPrompt.item);setDelPrompt(null)}:undefined}
   onConfirm={delPrompt.blocked?undefined:async()=>{
    if(delPrompt.table==='users'){
     const r=await removeUser(delPrompt.item)
     if(r?.error){setDelPrompt({...delPrompt,blocked:true,error:r.error});return}
     setDelPrompt(null)
    }else{
     await tryDeleteMaster(delPrompt.table,delPrompt.item)
    }
   }}
   onCancel={()=>setDelPrompt(null)}
  />}

  {purgePrompt&&<ConfirmDialog
   title={`Permanently delete ${purgePrompt.name}?`}
   message="This action cannot be undone. The record will be permanently erased from storage."
   confirmLabel="Delete permanently"
   onConfirm={async()=>{await purgeItem(purgePrompt);setPurgePrompt(null)}}
   onCancel={()=>setPurgePrompt(null)}
  />}

  <ImportWizard module={tab} open={impOpen&&canImport(profile.role,tab)} onClose={()=>setImpOpen(false)}/>
 </Page>
}
