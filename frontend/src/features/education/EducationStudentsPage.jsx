import {useEffect,useMemo,useState} from 'react'
import {useNavigate,useSearchParams} from 'react-router-dom'
import {DataTable} from '../../components/data'
import {Avatar,Badge,Button,ConfirmDialog,Icon,Page} from '../../components/ui'
import {canEditEducation,canImport} from '../../config/roles'
import {ImportWizard} from '../imports'
import {exportCSV} from '../../utils/csv'
import {EDUCATION_CLASSES,EDUCATION_GENDERS,maskAadhaar,statusTone} from '../../utils/education'
import {getEducationColumns} from './columns'
import {useEducationStudents} from './hooks'

export default function EducationStudentsPage(){
 const nav=useNavigate()
 const [params]=useSearchParams()
 const {students,photos,centers,role,loading,error,reload,remove}=useEducationStudents()

 const [q,setQ]=useState('')
 const [centerF,setCenterF]=useState('')
 const [classF,setClassF]=useState('')
 const [genderF,setGenderF]=useState('')
 const [statusF,setStatusF]=useState(()=>params.get('status')||'')
 const [dateFrom,setDateFrom]=useState('')
 const [dateTo,setDateTo]=useState('')
 const [delTarget,setDelTarget]=useState(null)
 const [impOpen,setImpOpen]=useState(false)

 useEffect(()=>{
  const urlStatus=params.get('status')
  if(urlStatus!==null)setStatusF(urlStatus)
 },[params])

 const isHead=canEditEducation(role)
 const centerName=id=>centers.find(c=>c.id===id)?.name||'–'

 const list=useMemo(()=>students.filter(s=>{
  if(q){
   const hay=`${s.student_name||''} ${s.gr_no||''} ${s.school_no||''} ${s.contact_no||''}`.toLowerCase()
   if(!hay.includes(q.toLowerCase()))return false
  }
  if(role==='admin'&&centerF&&s.center_id!==centerF)return false
  if(classF&&s.class_selected!==classF)return false
  if(genderF&&s.gender!==genderF)return false
  if(statusF==='incomplete'){
   if(s.status==='Complete'&&s.guardian_consent_given)return false
  }else if(statusF&&s.status!==statusF){
   return false
  }
  if(dateFrom&&(s.application_date||'')<dateFrom)return false
  if(dateTo&&(s.application_date||'')>dateTo)return false
  return true
 }),[students,q,role,centerF,classF,genderF,statusF,dateFrom,dateTo])

 const hasFilters=!!(q||centerF||classF||genderF||statusF||dateFrom||dateTo)
 const clearFilters=()=>{
  setQ('')
  setCenterF('')
  setClassF('')
  setGenderF('')
  setStatusF('')
  setDateFrom('')
  setDateTo('')
 }

 const filters=[
  ...(role==='admin'?[{key:'center',label:'Center',value:centerF,onChange:setCenterF,options:centers.map(c=>({v:c.id,l:c.name}))}]:[]),
  {key:'class',label:'Class',value:classF,onChange:setClassF,options:EDUCATION_CLASSES},
  {key:'gender',label:'Gender',value:genderF,onChange:setGenderF,options:EDUCATION_GENDERS},
  {
   key:'status',
   label:'Status',
   value:statusF,
   onChange:setStatusF,
   options:[
    {v:'Complete',l:'Complete'},
    {v:'Post-test pending',l:'Post-test pending'},
    {v:'Draft',l:'Draft'},
    {v:'incomplete',l:'Incomplete (Draft / Pending)'}
   ]
  }
 ]

 const handleExport=()=>{
  const rows=list.map(({skill_changes,...rest})=>({
   ...rest,
   center_name:centerName(rest.center_id),
   aadhaar_number:maskAadhaar(rest.aadhaar_number,false)
  }))
  exportCSV('education_students',rows)
 }

 const columns=getEducationColumns({
  centerName,
  role,
  photos,
  onView:s=>nav(`/education/students/${s.id}`),
  onEdit:s=>nav(`/education/students/${s.id}/edit`),
  onDelete:setDelTarget
 })

 return <Page
  title="Students"
  sub={isHead?'Manage student profiles, family background and assessments for your center.':'View, filter and export student records across all centers.'}
  actions={<>
   <Button variant="secondary" size="md" onClick={handleExport} disabled={!list.length}><Icon name="download" size={15}/> Export</Button>
   {canImport(role,'education')&&<Button variant="secondary" size="md" onClick={()=>setImpOpen(true)}><Icon name="upload" size={15}/> Import</Button>}
   {isHead&&<Button variant="primary" size="md" onClick={()=>nav('/education/students/new')}><Icon name="plus" size={15}/> Add Student</Button>}
  </>}
 >
  <div className="edu-list-table">
   <DataTable
    columns={columns}
    rows={list}
    q={q} setQ={setQ}
    searchPlaceholder="Search name, GR no, school no or phone"
    filters={filters}
    dateFrom={dateFrom} setDateFrom={setDateFrom}
    dateTo={dateTo} setDateTo={setDateTo}
    hasActiveFilters={hasFilters}
    onClearFilters={clearFilters}
    loading={loading}
    error={error}
    onRetry={reload}
    pageSize={10}
    emptyText="No education student records match your filters."
    emptyActionLabel={isHead?'Add Student':undefined}
    onEmptyAction={isHead?()=>nav('/education/students/new'):undefined}
    renderMobileCard={s=><div className="mcard" key={s.id}>
     <div className="row">
      <div className="who" onClick={()=>nav(`/education/students/${s.id}`)}>
       {photos[s.id]?<img src={photos[s.id]} alt={s.student_name} className="edu-av-img"/>:<Avatar name={s.student_name} size={34}/>}
       <span className="who-tx"><b>{s.student_name}</b><small>{s.contact_no||'–'}</small></span>
      </div>
      <div className="edu-st-cell" style={{alignItems:'flex-end'}}>
       <Badge t={s.status} tone={statusTone(s.status)}/>
       {!s.guardian_consent_given&&<Badge t="Consent pending" tone="wa"/>}
       <small className="mu">{s.sections_completed}/4 sections</small>
      </div>
     </div>
     <div className="row">
      <small className="mu">
       {s.gr_no||'–'} / {s.school_no||'–'} · {s.class_selected||'–'} · {s.gender||'–'} {s.age!=null?`${s.age}y`:''}
       {role==='admin'?` · ${centerName(s.center_id)}`:''}
      </small>
     </div>
     <div className="row">
      <small className="mu">
       Pre {s.pre_percentage!=null?`${s.pre_percentage}%`:'–'} · Post {s.post_percentage!=null?`${s.post_percentage}%`:'–'}
       {s.improvement!=null?` · ${s.improvement>0?'+':''}${s.improvement}%`:''}
      </small>
      <div className="act-cell">
       {isHead?<>
        <Button variant="secondary" size="sm" className="btn-act" onClick={()=>nav(`/education/students/${s.id}/edit`)}>Edit</Button>
        <Button variant="ghost" size="sm" className="btn-del-ic" onClick={()=>setDelTarget(s)} aria-label={`Delete ${s.student_name}`}><Icon name="trash" size={15}/></Button>
       </>:<Button variant="secondary" size="sm" className="btn-act" onClick={()=>nav(`/education/students/${s.id}`)}>View</Button>}
      </div>
     </div>
    </div>}
   />
  </div>

  {delTarget&&<ConfirmDialog
   title="Delete student record?"
   message={`This moves ${delTarget.student_name} (${delTarget.gr_no||'No GR'}) to Deleted records.`}
   detail="You can restore it within 10 seconds using Undo, or Admin can restore it later from Setup."
   confirmLabel="Delete"
   confirmVariant="danger"
   onCancel={()=>setDelTarget(null)}
   onConfirm={async()=>{
    const target=delTarget
    setDelTarget(null)
    await remove(target)
   }}
  />}

  <ImportWizard module="education" open={impOpen} onClose={()=>setImpOpen(false)}/>
 </Page>
}
