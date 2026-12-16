import {useCallback,useEffect,useState} from 'react'
import {useNavigate,useParams} from 'react-router-dom'
import {useApp} from '../../app/AppProviders'
import {Avatar,Badge,Button,Card,ConfirmDialog,EmptyState,Icon,Page,SkeletonRows} from '../../components/ui'
import {canEditEducation} from '../../config/roles'
import * as educationService from '../../services/education'
import {formatDate} from '../../utils/dates'
import {EDUCATION_SKILLS,formatSkillLevel,maskAadhaar,statusTone} from '../../utils/education'
import {PHOTO_SPEC} from './photoSpec'

function YesNoBadge({value}){
 if(!value)return <span className="mu">–</span>
 const yes=String(value).toLowerCase()==='yes'
 return <Badge t={yes?'Yes':'No'} tone={yes?'ok':'bl'}/>
}

function CollapsibleSection({title,children}){
 const [open,setOpen]=useState(()=>typeof window==='undefined'||window.innerWidth>=760)
 return <Card className="edu-sec-card">
  <button type="button" className="edu-sec-toggle" onClick={()=>setOpen(o=>!o)} aria-expanded={open}>
   <h3>{title}</h3>
   <span className="mu edu-sec-chev">{open?'Hide':'Show'}</span>
  </button>
  {open&&<div className="edu-sec-body">{children}</div>}
 </Card>
}

export default function EducationStudentDetailPage(){
 const {id}=useParams()
 const nav=useNavigate()
 const {profile,role,centers,revision,softDeleteWithUndo,toast}=useApp()

 const [student,setStudent]=useState(null)
 const [photo,setPhoto]=useState(null)
 const [loading,setLoading]=useState(true)
 const [notFound,setNotFound]=useState(false)
 const [showAadhaar,setShowAadhaar]=useState(false)
 const [sensitiveAadhaar,setSensitiveAadhaar]=useState(null)
 const [delOpen,setDelOpen]=useState(false)

 const canEdit=canEditEducation(role)
 const centerName=cid=>centers.find(c=>c.id===cid)?.name||'–'

 const load=useCallback(async()=>{
  if(!profile?.id){
   setStudent(null)
   setPhoto(null)
   setLoading(false)
   return
  }
  setLoading(true)
  const [res,phRes]=await Promise.all([
   educationService.get(id,profile),
   educationService.getPhoto(id)
  ])
  if(res.error||!res.data){
   setStudent(null)
   setNotFound(true)
  }else{
   setStudent(res.data)
   setNotFound(false)
   setPhoto(phRes.data||null)
  }
  setLoading(false)
 },[id,profile])

 useEffect(()=>{load()},[load,revision])

 useEffect(()=>{
  setShowAadhaar(false)
  setSensitiveAadhaar(null)
 },[id])

 useEffect(()=>{
  const onBeforePrint=()=>{setShowAadhaar(false);setSensitiveAadhaar(null)}
  window.addEventListener('beforeprint',onBeforePrint)
  return ()=>{
   window.removeEventListener('beforeprint',onBeforePrint)
   setSensitiveAadhaar(null)
  }
 },[])

 useEffect(()=>{
  if(!showAadhaar)return
  const timer=setTimeout(()=>{setShowAadhaar(false);setSensitiveAadhaar(null)},30000)
  return ()=>clearTimeout(timer)
 },[showAadhaar])

 const handleToggleAadhaar=async()=>{
  if(showAadhaar){
   setShowAadhaar(false)
   setSensitiveAadhaar(null)
   return
  }
  const res=await educationService.getSensitive(id)
  if(res.error){
   toast(res.error,{tone:'er'})
   return
  }
  setSensitiveAadhaar(res.data?.aadhaar_number||null)
  setShowAadhaar(true)
 }

 const handleDelete=async()=>{
  if(!student)return
  const target=student
  setDelOpen(false)
  const res=await softDeleteWithUndo(
   'education_student',
   target.id,
   target.student_name||'student',
   ()=>educationService.remove(target.id,profile),
   ()=>educationService.restore(target.id,profile)
  )
  if(res?.error){
   toast(res.error,{tone:'er'})
   return
  }
  nav('/education/students')
 }

 if(loading){
  return <Page title="Student Profile" sub="Loading student record"><SkeletonRows rows={5}/></Page>
 }

 if(notFound||!student){
  return <Page
   title="Not found"
   sub="This student record could not be found in your workspace."
   actions={<Button variant="secondary" size="md" onClick={()=>nav('/education/students')}>Back to Students</Button>}
  >
   <Card><EmptyState t="Not found" actionLabel="Back to Students" onAction={()=>nav('/education/students')}/></Card>
  </Page>
 }

 const religionDisplay=student.religion==='Other'&&student.religion_other
  ?`Other (${student.religion_other})`
  :(student.religion||'–')
 const motherOcc=student.mother_occupation==='Other'&&student.mother_occupation_other
  ?`Other (${student.mother_occupation_other})`
  :(student.mother_occupation||'–')
 const fatherOcc=student.father_occupation==='Other'&&student.father_occupation_other
  ?`Other (${student.father_occupation_other})`
  :(student.father_occupation||'–')

 const handleDownloadPhoto=async()=>{
  if(!photo||!student)return
  const safe=s=>String(s||'').trim().replace(/[\\/:*?"<>|]+/g,'-')
  const base=[safe(student.gr_no),safe(student.student_name)].filter(Boolean).join('-')||'student-photo'
  if(photo.startsWith('http://')||photo.startsWith('https://')){
   try{
    const resp=await fetch(photo)
    const blob=await resp.blob()
    const objUrl=URL.createObjectURL(blob)
    const a=document.createElement('a')
    a.href=objUrl
    a.download=`${base}.jpg`
    a.click()
    setTimeout(()=>URL.revokeObjectURL(objUrl),1500)
   }catch{
    toast('Could not download photo right now.',{tone:'er'})
   }
   return
  }
  const a=document.createElement('a')
  a.href=photo
  a.download=`${base}.jpg`
  a.click()
 }

 return <Page
  title={student.student_name||'Student Profile'}
  sub={`${student.class_selected||'–'} · ${centerName(student.center_id)}`}
  actions={<div className="acts no-print">
   <Button variant="secondary" size="md" onClick={()=>nav('/education/students')}>Back to Students</Button>
   {photo&&<Button variant="secondary" size="md" onClick={handleDownloadPhoto}><Icon name="download" size={15}/> Download photo</Button>}
   <Button variant="secondary" size="md" onClick={()=>window.print()}><Icon name="printer" size={15}/> Print</Button>
   {canEdit&&<>
    <Button variant="primary" size="md" onClick={()=>nav(`/education/students/${student.id}/edit`)}><Icon name="edit" size={15}/> Edit</Button>
    <Button variant="danger" size="md" onClick={()=>setDelOpen(true)}><Icon name="trash" size={15}/> Delete</Button>
   </>}
  </div>}
 >
  <Card className="edu-view-head">
   <div className="edu-portrait" style={{width:140,height:Math.round(140/PHOTO_SPEC.ratio)}}>
    {photo?<img src={photo} alt={student.student_name}/>:<Avatar name={student.student_name} size={76}/>}
   </div>
   <div className="edu-head-info">
    <div className="edu-head-top">
     <div>
      <h2>{student.student_name}</h2>
      <p className="mu">Sr. No {student.sr_no} · {centerName(student.center_id)}</p>
     </div>
     <div className="edu-st-cell" style={{alignItems:'flex-end'}}>
      <Badge t={student.status} tone={statusTone(student.status)}/>
      {!student.guardian_consent_given&&<Badge t="Consent pending" tone="wa"/>}
      <small className="mu">{student.sections_completed}/4 sections complete</small>
     </div>
    </div>
    <div className="edu-head-meta">
     <div><small>GR No.</small><b>{student.gr_no||'–'}</b></div>
     <div><small>School No.</small><b>{student.school_no||'–'}</b></div>
     <div><small>Class</small><b>{student.class_selected||'–'}</b></div>
     <div><small>Application Date</small><b>{formatDate(student.application_date)}</b></div>
    </div>
   </div>
  </Card>

  <div className="edu-sections">
   <CollapsibleSection title="1. Student Details" defaultOpen>
    <div className="kv">
     <div><small>Center</small><b>{centerName(student.center_id)}</b></div>
     <div><small>Sr. No.</small><b>{student.sr_no||'–'}</b></div>
     <div><small>Class</small><b>{student.class_selected||'–'}</b></div>
     <div><small>Application Date</small><b>{formatDate(student.application_date)}</b></div>
     <div><small>GR No.</small><b>{student.gr_no||'–'}</b></div>
     <div><small>School No.</small><b>{student.school_no||'–'}</b></div>
     <div><small>Gender</small><b>{student.gender||'–'}</b></div>
     <div><small>Date of Birth / Age</small><b>{formatDate(student.date_of_birth)} {student.age!=null?`(${student.age} yrs)`:''}</b></div>
     <div><small>Birth Certificate Available</small><div><YesNoBadge value={student.birth_certificate_available}/></div></div>
     <div><small>Place of Birth</small><b>{student.place_of_birth||'–'}</b></div>
     <div><small>Caste Category</small><b>{student.caste_category||'–'}</b></div>
     <div><small>Religion</small><b>{religionDisplay}</b></div>
     <div>
      <small>{student.aadhaar_id_type||'Aadhaar / ID'} Number</small>
      <div className="edu-id-row">
       <b className="no-print">{maskAadhaar(showAadhaar?(sensitiveAadhaar||student.aadhaar_number):student.aadhaar_number,showAadhaar&&Boolean(sensitiveAadhaar))}</b>
       <b className="print-only">{maskAadhaar(student.aadhaar_number,false)}</b>
       {student.aadhaar_number&&<Button variant="ghost" size="sm" className="no-print" onClick={handleToggleAadhaar}>
        <Icon name={showAadhaar?'eyeOff':'eye'} size={14}/> {showAadhaar?'Hide':'Show'}
       </Button>}
      </div>
     </div>
     <div><small>Disability Category</small><b>{student.disability_category||'None'}</b></div>
     <div><small>Disability Certificate Available</small><div><YesNoBadge value={student.disability_certificate_available}/></div></div>
     <div><small>Contact No.</small><b>{student.contact_no||'–'}</b></div>
     <div><small>Alternate Contact No.</small><b>{student.alternate_contact_no||'–'}</b></div>
     <div><small>State / District / Pincode</small><b>{[student.state,student.district,student.pincode].filter(Boolean).join(', ')||'–'}</b></div>
     <div><small>Present Address</small><b>{student.present_address||'–'}</b></div>
     <div><small>Permanent Address</small><b>{student.permanent_address||'–'}</b></div>
     <div>
      <small>Guardian Consent</small>
      <div>{student.guardian_consent_given
       ?<b>Obtained ({formatDate(student.guardian_consent_date)}){student.consent_recorded_by?` · ${student.consent_recorded_by}`:''}</b>
       :<Badge t="Consent pending" tone="wa"/>}</div>
     </div>
    </div>
   </CollapsibleSection>

   <CollapsibleSection title="2. Family & Background" defaultOpen>
    <div className="kv">
     <div><small>Mother's Name</small><b>{student.mother_name||'–'}</b></div>
     <div><small>Mother's Occupation</small><b>{motherOcc}</b></div>
     <div><small>Father's Name</small><b>{student.father_name||'–'}</b></div>
     <div><small>Father's Occupation</small><b>{fatherOcc}</b></div>
     <div><small>Number of Siblings</small><b>{student.number_of_siblings??'–'}</b></div>
     <div><small>Siblings Going to School</small><div><YesNoBadge value={student.siblings_going_to_school}/></div></div>
     <div><small>Family Monthly Income</small><b>{student.family_monthly_income!=null?`₹${Number(student.family_monthly_income).toLocaleString('en-IN')}`:'–'}</b></div>
    </div>
   </CollapsibleSection>

   <CollapsibleSection title="3. Pre-Test Assessment" defaultOpen>
    <div className="kv">
     <div><small>Pre-Test Marks</small><b>{student.pre_obtained_marks!=null?`${student.pre_obtained_marks} / ${student.pre_total_marks}`:'–'}</b></div>
     <div><small>Pre-Test Percentage &amp; Grade</small><b>{student.pre_percentage!=null?`${student.pre_percentage}% (Grade ${student.pre_grade})`:'–'}</b></div>
     <div style={{gridColumn:'1/-1'}}><small>Pre-Test Teacher Remarks</small><b>{student.pre_teacher_remarks||'–'}</b></div>
    </div>
   </CollapsibleSection>

   <CollapsibleSection title="4. Post-Test & Overall Progress" defaultOpen>
    <div className="kv">
     <div><small>Post-Test Marks</small><b>{student.post_obtained_marks!=null?`${student.post_obtained_marks} / ${student.post_total_marks}`:'–'}</b></div>
     <div><small>Post-Test Percentage &amp; Grade</small><b>{student.post_percentage!=null?`${student.post_percentage}% (Grade ${student.post_grade})`:'–'}</b></div>
     <div><small>Overall Improvement</small><b>{student.improvement!=null?`${student.improvement>0?'+':''}${student.improvement}%`:'–'}</b></div>
     <div><small>Updated At</small><b>{formatDate(student.updated_at)}</b></div>
     <div style={{gridColumn:'1/-1'}}><small>Post-Test Teacher Remarks</small><b>{student.post_teacher_remarks||'–'}</b></div>
     <div style={{gridColumn:'1/-1'}}><small>Overall Performance Remarks</small><b>{student.overall_performance_remarks||'–'}</b></div>
    </div>
   </CollapsibleSection>
  </div>

  <Card className="edu-comp-card">
   <div className="row card-head">
    <h3>Assessment Comparison</h3>
    {student.improvement!=null&&<Badge t={`${student.improvement>0?'+':''}${student.improvement}% change`} tone={student.improvement>=0?'ok':'er'}/>}
   </div>

   <div className="edu-comp-grid">
    <div className="edu-score-box">
     <span className="mu">Pre-test</span>
     <b>{student.pre_percentage!=null?`${student.pre_percentage}%`:'–'}</b>
     <small>{student.pre_obtained_marks!=null?`${student.pre_obtained_marks} / ${student.pre_total_marks} marks`:'Not recorded'} · Grade {student.pre_grade}</small>
    </div>
    <div className="edu-score-box">
     <span className="mu">Post-test</span>
     <b>{student.post_percentage!=null?`${student.post_percentage}%`:'–'}</b>
     <small>{student.post_obtained_marks!=null?`${student.post_obtained_marks} / ${student.post_total_marks} marks`:'Not recorded'} · Grade {student.post_grade}</small>
    </div>
   </div>

   <div className="edu-skills-wrap" style={{marginTop:16}}>
    <table className="stbl edu-skills-tbl">
     <thead>
      <tr><th>Skill</th><th>Pre-Test Level</th><th>Post-Test Level</th><th className="al-right">Change</th></tr>
     </thead>
     <tbody>
      {EDUCATION_SKILLS.map(([k,label])=>{
       const ch=student.skill_changes?.[k]
       const chText=ch==null?'–':ch>0?`↑ +${ch}`:ch<0?`↓ ${ch}`:'→ 0'
       const chCls=ch==null?'mu':ch>0?'edu-imp up':ch<0?'edu-imp down':'edu-imp flat'
       return <tr key={k}>
        <td><b>{label}</b></td>
        <td>{formatSkillLevel(student[`pre_${k}`])}</td>
        <td>{formatSkillLevel(student[`post_${k}`])}</td>
        <td className="al-right"><span className={chCls}>{chText}</span></td>
       </tr>
      })}
     </tbody>
    </table>
   </div>

   <div className="edu-remarks-grid">
    <div><small className="mu">Pre-test teacher remarks</small><p>{student.pre_teacher_remarks||'–'}</p></div>
    <div><small className="mu">Post-test teacher remarks</small><p>{student.post_teacher_remarks||'–'}</p></div>
    <div><small className="mu">Overall performance remarks</small><p>{student.overall_performance_remarks||'–'}</p></div>
   </div>
  </Card>

  {delOpen&&<ConfirmDialog
   title="Delete student record?"
   message={`This moves ${student.student_name} to Deleted records.`}
   detail="You can restore it within 10 seconds using Undo, or Admin can restore it later from Setup."
   confirmLabel="Delete"
   confirmVariant="danger"
   onCancel={()=>setDelOpen(false)}
   onConfirm={handleDelete}
  />}
 </Page>
}
