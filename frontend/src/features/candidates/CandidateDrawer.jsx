import {useEffect,useState} from 'react'
import {useApp} from '../../app/AppProviders'
import {FormSheet} from '../../components/forms'
import {Avatar,Badge,Button,ConfirmDialog,Drawer,FollowUpChips,Icon} from '../../components/ui'
import {canAction,canDelete,PERMISSIONS} from '../../config/roles'
import * as candidatesService from '../../services/candidates'
import * as enrollmentsService from '../../services/enrollments'
import * as placementsService from '../../services/placements'
import * as trainingsService from '../../services/trainings'
import {calculateAge,calculateAgeCategory,calculateGrade} from '../../utils/calculations'
import {formatDate} from '../../utils/dates'
import {getCandidateStage} from '../../utils/format'
import {digitsOnly,maskAadhar,maskPan,safeUrl} from '../../utils/validators'
import {getEnrollmentSections} from '../enrollment/fields'
import {getMobilizationSections} from '../mobilization/fields'
import {getPlacementSections} from '../placement/fields'
import {getTrainingSections} from '../training/fields'
import {JourneyTimeline} from './components/JourneyTimeline'
import {useCandidateProfile} from './hooks'

const KV=({a})=><div className="kv">{a.map(([k,v])=><div key={k}><small>{k}</small><b>{v||'–'}</b></div>)}</div>

export default function CandidateDrawer(){
 const {data:c,close,centers,funders,batches}=useCandidateProfile()
 const {courses,profile,role,reload,toast,softDeleteWithUndo}=useApp()
 const [editStage,setEditStage]=useState(null)
 const [delStage,setDelStage]=useState(null)
 const [showIds,setShowIds]=useState(false)
 const [sensitiveIds,setSensitiveIds]=useState(null)
 const [editEnrollmentValues,setEditEnrollmentValues]=useState(null)

 useEffect(()=>{
  setShowIds(false)
  setSensitiveIds(null)
  setEditEnrollmentValues(null)
 },[c?.id])

 useEffect(()=>{
  const onBeforePrint=()=>{setShowIds(false);setSensitiveIds(null)}
  window.addEventListener('beforeprint',onBeforePrint)
  return ()=>{
   window.removeEventListener('beforeprint',onBeforePrint)
   setSensitiveIds(null)
  }
 },[])

 useEffect(()=>{
  if(!showIds)return
  const timer=setTimeout(()=>{setShowIds(false);setSensitiveIds(null)},30000)
  return ()=>clearTimeout(timer)
 },[showIds])

 if(!c)return null
 const perms=PERMISSIONS[role]||{}
 const s=getCandidateStage(c),e=c.enrollment,t=c.training,p=c.placement
 const enrollmentNo=e?.enrollment_no||c.enrollment_no
 const b=batches.find(x=>x.id===t?.batch_id),placed=p?.status==='Placed',n=s[2]
 const phoneDigits=digitsOnly(c.phone)
 const waDigits=digitsOnly(c.whatsapp||c.phone)
 const safeEvidenceLink=safeUrl(p?.evidence_link)
 const events=[
  ['mobilization','Mobilized',`${formatDate(c.mobilization_date)} · ${c.source||''}`,true],
  ['enrollment',enrollmentNo?`Enrolled · ${enrollmentNo}`:'Enrollment pending',e?funders.find(f=>f.id===e.funder_id)?.name:'',Boolean(enrollmentNo)],
  ['training',t?`Batch ${b?.batch_no||'–'} · ${t.status}`:'Training pending',t?`Score ${t.total_marks}/450 · ${t.percentage}% · Grade ${calculateGrade(t.percentage)}`:'',!!t],
  ['award',t?.certificate==='Yes'?'Certificate received':'Certificate pending','',t?.certificate==='Yes'],
  ['placement',placed?`Placed at ${p.company}`:'Placement pending',placed?`${p.designation} · ₹${p.salary} · joined ${formatDate(p.joining_date)}`:'',placed],
  ...(placed?[1,2,3].map(i=>['check',`Follow-up ${i}`,p[`fu${i}_date`]?`${formatDate(p[`fu${i}_date`])} · ${p[`fu${i}_remarks`]||''}`:'Not done yet',!!p[`fu${i}_date`]]):[])
 ]

 const handleStageSave=async(stage,d)=>{
  let res
  if(stage==='mobilization')res=await candidatesService.update(c.id,d,profile)
  else if(stage==='enrollment')res=await enrollmentsService.create({candidate_id:c.id,...d},profile)
  else if(stage==='training')res=await trainingsService.create({candidate_id:c.id,...d},profile)
  else if(stage==='placement')res=await placementsService.create({candidate_id:c.id,...d},profile)
  if(res?.error)return res.error
  await reload()
  toast('Saved successfully ✓')
  return null
 }

 const handleStageDelete=async stage=>{
  if(stage==='mobilization'){
   await softDeleteWithUndo('candidate',c.id,c.name,()=>candidatesService.remove(c.id,profile))
   close()
  }else if(stage==='enrollment'&&e){
   await softDeleteWithUndo('enrollment',e.id,c.name,()=>enrollmentsService.remove(e.id,profile))
  }else if(stage==='training'&&t){
   await softDeleteWithUndo('training',t.id,c.name,()=>trainingsService.remove(t.id,profile))
  }else if(stage==='placement'&&p){
   await softDeleteWithUndo('placement',p.id,c.name,()=>placementsService.remove(p.id,profile))
  }
 }

 const handleToggleIds=async()=>{
  if(showIds){setShowIds(false);setSensitiveIds(null);return}
  if(!e?.id)return
  const res=await enrollmentsService.getSensitive(e.id)
  if(res.error){toast(res.error,{tone:'er'});return}
  setSensitiveIds(res.data||{})
  setShowIds(true)
 }

 const handleOpenEdit=async stage=>{
  if(stage==='enrollment'){
   if(e?.id){
    const res=await enrollmentsService.getSensitive(e.id)
    if(res.error){toast(res.error,{tone:'er'});return}
    setEditEnrollmentValues({...e,...(res.data||{})})
   }else{
    setEditEnrollmentValues({phone:c.phone,whatsapp:c.whatsapp,location:c.location,qualification:c.qualification})
   }
  }
  setEditStage(stage)
 }

 const SectionBar=({title,stage,record,allowEdit,allowDelete})=><div className="dsec-head">
  <h4>{title}</h4>
  <div className="act-cell">
   {allowEdit&&<Button variant="secondary" size="sm" onClick={()=>handleOpenEdit(stage)}>Edit</Button>}
   {allowDelete&&record&&<Button variant="ghost" size="sm" className="btn-del-ic" onClick={()=>setDelStage(stage)} aria-label={`Delete ${title}`} title={`Delete ${title}`}><Icon name="trash" size={14}/></Button>}
  </div>
 </div>

 return <>
  <Drawer label="Candidate profile" onClose={close}>
   <div className="phead"><Avatar name={c.name} size={56}/><div><h3>{c.name}</h3><p className="mu">{centers.find(x=>x.id===c.center_id)?.name} · {c.course_interest}</p><Badge t={s[0]} tone={s[1]}/></div></div>
   <div className="qa">
    <a className="btn" href={phoneDigits?`tel:${phoneDigits}`:undefined}><Icon name="phone" size={16}/> Call</a>
    <a className="btn ghost" target="_blank" rel="noopener noreferrer" href={waDigits?`https://wa.me/91${waDigits}`:undefined}><Icon name="message" size={16}/> WhatsApp</a>
   </div>
   <div className="stepper">{['Mobilization','Enrollment','Training','Placement'].map((l,i)=><div key={l} className={i<n?'done':i===n?'next':''}><i>{i<n?<Icon name="check" size={14}/>:i+1}</i><small>{l}</small></div>)}</div>
   <h4>Journey</h4>
   <JourneyTimeline events={events}/>
   {placed&&<><h4>Follow-up Milestones</h4><FollowUpChips placement={p}/></>}

   <SectionBar title="Mobilization" stage="mobilization" record={c} allowEdit={canAction(role,'edit','candidate')} allowDelete={canDelete(role,'candidate',c,profile)}/>
   <KV a={[['Contact',c.phone],['Category',c.category],['Education',c.qualification],['Location',c.location],['Interested in',c.interest_type],['Referred by',c.referred_by]]}/>

   {!perms.hideSensitiveIds&&<>
    <SectionBar title="Enrollment" stage="enrollment" record={e} allowEdit={c.interested_join==='Yes'&&canAction(role,e?'edit':'create','enrollment')} allowDelete={canDelete(role,'enrollment',c,profile)}/>
    {e?<>
     <KV a={[['Gender',e.gender],['DOB',formatDate(e.dob)],['Age',`${calculateAge(e.dob)} (${calculateAgeCategory(calculateAge(e.dob))})`],['Aadhar',<><span className="no-print">{maskAadhar(showIds?(sensitiveIds?.aadhar||e.aadhar):e.aadhar,showIds&&Boolean(sensitiveIds))}</span><span className="print-only">{maskAadhar(e.aadhar,false)}</span></>],['PAN',<><span className="no-print">{maskPan(showIds?(sensitiveIds?.pan||e.pan):e.pan,showIds&&Boolean(sensitiveIds))}</span><span className="print-only">{maskPan(e.pan,false)}</span></>],['Income',`₹${e.annual_income}`],['Guardian',e.guardian_occupation],['E-mail',e.email]]}/>
     {(e.aadhar||e.pan)&&<div className="no-print" style={{marginTop:8}}><Button variant="ghost" size="sm" onClick={handleToggleIds}><Icon name={showIds?'eyeOff':'eye'} size={14}/> {showIds?'Hide':'Show'} IDs</Button></div>}
    </>:<p className="mu">Not enrolled yet.</p>}
   </>}

   {(enrollmentNo||t)&&<>
    <SectionBar title="Training & Assessment" stage="training" record={t} allowEdit={canAction(role,t?'edit':'create','training')} allowDelete={canDelete(role,'training',c,profile)}/>
    {t?<div className="marks">{[['Pre',t.pre_marks],['Mid',t.mid_marks],['Post',t.post_marks]].map(([l,m])=><div key={l}><small>{l}</small><div className="mbar"><i style={{height:`${((m||0)/150)*100}%`}}/></div><b>{m??'–'}</b></div>)}<div className="big"><b>{t.percentage}%</b><small>Grade {calculateGrade(t.percentage)}</small></div></div>:<p className="mu">Not assigned to a batch yet.</p>}
   </>}

   {t?.status==='Completed'&&<>
    <SectionBar title="Placement" stage="placement" record={p} allowEdit={canAction(role,p?'edit':'create','placement')} allowDelete={canDelete(role,'placement',p,profile)}/>
    {p?<KV a={[['Status',p.status],['Company',p.company],['Designation',p.designation],['Salary',p.salary?`₹${p.salary}`:'–'],['Joining Date',formatDate(p.joining_date)],['Evidence',p.evidence_proof],...(p.evidence_link?[['Evidence Link',safeEvidenceLink?<a className="link-tx" href={safeEvidenceLink} target="_blank" rel="noopener noreferrer">{safeEvidenceLink}</a>:'Invalid URL']]:[])]}/>:<p className="mu">No placement recorded yet.</p>}
   </>}
  </Drawer>

  {editStage==='mobilization'&&<FormSheet title={`Edit mobilization · ${c.name}`} sections={getMobilizationSections({role,centers,courses,currentValues:c})} values={c} onSave={d=>handleStageSave('mobilization',d)} onClose={()=>setEditStage(null)}/>}
  {editStage==='enrollment'&&<FormSheet title={`Enrollment · ${c.name}`} sections={getEnrollmentSections({funders,currentValues:editEnrollmentValues||e||{}})} values={editEnrollmentValues||{phone:c.phone,whatsapp:c.whatsapp,location:c.location,qualification:c.qualification}} onSave={d=>handleStageSave('enrollment',d)} onClose={()=>{setEditStage(null);setEditEnrollmentValues(null)}}/>}
  {editStage==='training'&&<FormSheet title={`Training · ${c.name}`} sections={getTrainingSections({candidate:c,batches,canManageBatches:perms.canManageBatches,canEditMarks:perms.canEditMarks,canTransferBatch:perms.canTransferBatch})} values={t||{status:'Ongoing',certificate:'No'}} validate={d=>d.status==='Dropped'&&!String(d.drop_reason||'').trim()?{drop_reason:'Please enter a reason when status is Dropped'}:null} onSave={d=>handleStageSave('training',d)} onClose={()=>setEditStage(null)}/>}
  {editStage==='placement'&&<FormSheet title={`Placement · ${c.name}`} sections={getPlacementSections()} values={p||{status:'Placed'}} onSave={d=>handleStageSave('placement',d)} onClose={()=>setEditStage(null)}/>}

  {delStage&&<ConfirmDialog
   title={delStage==='mobilization'?`Delete ${c.name}?`:`Delete ${delStage} record for ${c.name}?`}
   message={delStage==='mobilization'?'This candidate and all linked stage records will be moved to Deleted records.':'This stage record will be removed while keeping earlier stages.'}
   onConfirm={async()=>{await handleStageDelete(delStage);setDelStage(null)}}
   onCancel={()=>setDelStage(null)}
  />}
 </>
}
