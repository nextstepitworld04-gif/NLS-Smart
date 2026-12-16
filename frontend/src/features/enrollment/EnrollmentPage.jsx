import {useState} from 'react'
import {DataTable,Toolbar} from '../../components/data'
import {FormSheet} from '../../components/forms'
import {Badge,Button,ConfirmDialog,Icon,Page,Who} from '../../components/ui'
import {canDelete,canImport,PERMISSIONS} from '../../config/roles'
import {ImportWizard} from '../imports'
import {calculateAge,calculateAgeCategory} from '../../utils/calculations'
import {exportCSV} from '../../utils/csv'
import {formatDate} from '../../utils/dates'
import {maskAadhar,maskPan} from '../../utils/validators'
import {useApp} from '../../app/AppProviders'
import * as enrollmentsService from '../../services/enrollments'
import {getEnrolledColumns,getReadyColumns} from './columns'
import {getEnrollmentSections} from './fields'
import {useEnrollment} from './hooks'

export default function EnrollmentPage(){
 const {toast}=useApp()
 const {data:cands,funders,courses,centers,profile,loading,error,reload,save,remove,checkDuplicate}=useEnrollment()
 const [q,setQ]=useState(''),[ed,setEd]=useState(null),[delTarget,setDelTarget]=useState(null)
 const [centerF,setCenterF]=useState(''),[courseF,setCourseF]=useState(''),[statusF,setStatusF]=useState('')
  const [dateFrom,setDateFrom]=useState(''),[dateTo,setDateTo]=useState('')
 const [impOpen,setImpOpen]=useState(false)

 const role=profile.role
 const perms=PERMISSIONS[role]||{}

 const matches=c=>{
  if(q&&!(c.name+c.phone+(c.enrollment?.enrollment_no||'')).toLowerCase().includes(q.toLowerCase()))return false
  if(centerF&&c.center_id!==centerF)return false
  if(courseF&&c.course_interest!==courseF)return false
  if(dateFrom&&(c.mobilization_date||'')<dateFrom)return false
  if(dateTo&&(c.mobilization_date||'')>dateTo)return false
  return true
 }

 const ready=(statusF==='Enrolled')?[]:cands.filter(c=>c.interested_join==='Yes'&&!c.enrollment&&matches(c))
 const done=(statusF==='Pending')?[]:cands.filter(c=>c.enrollment&&matches(c))
 const centerName=id=>centers.find(c=>c.id===id)?.name||'–'
 const funderName=id=>funders.find(x=>x.id===id)?.name||'–'

 const hasFilters=!!(q||centerF||courseF||statusF||dateFrom||dateTo)
 const clearFilters=()=>{setQ('');setCenterF('');setCourseF('');setStatusF('');setDateFrom('');setDateTo('')}

 const filters=[
  ...(perms.canSeeAllCenters?[{key:'center',label:'Center',value:centerF,onChange:setCenterF,options:centers.map(c=>({v:c.id,l:c.name}))}]:[]),
  {key:'course',label:'Course',value:courseF,onChange:setCourseF,options:courses.map(c=>({v:c.name,l:c.name}))},
  {key:'status',label:'Status',value:statusF,onChange:setStatusF,options:['Pending','Enrolled']}
 ]

 const openEdit=async c=>{
  if(!c?.enrollment){
   setEd({cand:c,values:{phone:c.phone,whatsapp:c.whatsapp,location:c.location,qualification:c.qualification}})
   return
  }
  const res=await enrollmentsService.getSensitive(c.enrollment.id)
  if(res.error){toast(res.error,{tone:'er'});return}
  setEd({cand:c,values:{...c.enrollment,...(res.data||{})}})
 }

 const sections=ed?getEnrollmentSections({funders,currentValues:ed.values||{}}):[]
 const readyCols=getReadyColumns({centerName,onAction:openEdit})
 const doneCols=getEnrolledColumns({centerName,funderName,role,user:profile,onAction:openEdit,onDelete:setDelTarget})

 return <Page
  title="Enrollment"
  sub="Convert interested candidates into enrolled trainees and verify personal details"
  actions={<>
   {perms.canExport&&<Button variant="secondary" size="md" onClick={()=>exportCSV('enrollment',done.map(c=>({name:c.name,centre:centerName(c.center_id),...(c.enrollment||{}),aadhar:maskAadhar(c.enrollment?.aadhar,false),pan:maskPan(c.enrollment?.pan,false)})))}><Icon name="download" size={15}/> Export CSV</Button>}
   {canImport(role,'enrollment')&&<Button variant="secondary" size="md" onClick={()=>setImpOpen(true)}><Icon name="upload" size={15}/> Import</Button>}
  </>}
 >
  <Toolbar q={q} setQ={setQ} filters={filters} dateFrom={dateFrom} setDateFrom={setDateFrom} dateTo={dateTo} setDateTo={setDateTo} hasActiveFilters={hasFilters} onClearFilters={clearFilters}/>

  {statusF!=='Enrolled'&&<>
   <h3 className="stitle">Ready to enroll ({ready.length})</h3>
   <DataTable
    columns={readyCols}
    rows={ready}
    loading={loading} error={error} onRetry={reload}
    emptyText="No interested candidates waiting to enroll."
    renderMobileCard={c=><div className="mcard" key={c.id}>
     <div className="row"><Who c={c} sub={`${c.course_interest||'–'} · ${c.phone}`}/><Badge t="Pending" tone="wa"/></div>
     <div className="row"><small className="mu">{centerName(c.center_id)} · {formatDate(c.mobilization_date)}</small><Button variant="secondary" size="sm" className="btn-act" onClick={()=>openEdit(c)}>Record</Button></div>
    </div>}
   />
  </>}

  {statusF!=='Pending'&&<>
   <h3 className="stitle">Enrolled ({done.length})</h3>
   <DataTable
    columns={doneCols}
    rows={done}
    loading={loading} error={error} onRetry={reload}
    emptyText="No enrollments yet. Enroll an interested candidate from above."
    renderMobileCard={c=>{
     const e=c.enrollment,a=calculateAge(e.dob)
     return <div className="mcard" key={c.id}>
      <div className="row"><Who c={c} sub={e.enrollment_no}/><Badge t="Enrolled" tone="bl"/></div>
      <div className="row">
       <small className="mu">{centerName(c.center_id)} · {e.gender||'—'} · Age {a??'–'} ({calculateAgeCategory(a)})</small>
       <div className="act-cell">
        <Button variant="secondary" size="sm" className="btn-act" onClick={()=>openEdit(c)}>Edit</Button>
        {canDelete(role,'enrollment',c,profile)&&<Button variant="ghost" size="sm" className="btn-del-ic" onClick={()=>setDelTarget(c)} aria-label={`Delete enrollment for ${c.name}`}><Icon name="trash" size={15}/></Button>}
       </div>
      </div>
     </div>
    }}
   />
  </>}

  {ed&&<FormSheet
   title={`Enrollment · ${ed.cand.name} · ${centerName(ed.cand.center_id)}`}
   sections={sections}
   values={ed.values}
   note="Age and Age Category are calculated from Date of Birth. Name and contact details come from Mobilization."
   onSave={d=>save(ed.cand.id,d)}
   onClose={()=>setEd(null)}
   checkDuplicate={d=>checkDuplicate(d,ed.cand.id)}
   onDelete={ed.cand.enrollment&&canDelete(role,'enrollment',ed.cand,profile)?()=>{const t=ed.cand;setEd(null);setDelTarget(t)}:undefined}
  />}

  {delTarget&&<ConfirmDialog
   title={`Delete enrollment for ${delTarget.name}?`}
   message="The enrollment record will be removed while keeping the mobilization record."
   onConfirm={async()=>{await remove(delTarget);setDelTarget(null)}}
   onCancel={()=>setDelTarget(null)}
  />}

  <ImportWizard module="enrollment" open={impOpen} onClose={()=>setImpOpen(false)}/>
 </Page>
}
