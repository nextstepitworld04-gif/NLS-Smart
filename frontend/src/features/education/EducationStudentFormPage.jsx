import {useCallback,useEffect,useMemo,useState} from 'react'
import {Link,Navigate,useNavigate,useParams} from 'react-router-dom'
import {useApp} from '../../app/AppProviders'
import {Badge,Button,Card,ConfirmDialog,EmptyState,Icon,Page,SkeletonRows} from '../../components/ui'
import {canEditEducation} from '../../config/roles'
import * as educationService from '../../services/education'
import {todayISO} from '../../utils/dates'
import {calculateAge} from '../../utils/calculations'
import {computeEducationStats,EDUCATION_SKILLS,SKILL_LEVELS} from '../../utils/education'
import {ALLOWED_FIELDS,isMaskedAadhar} from '../../utils/validators'
import {
 AADHAAR_TYPE_OPTIONS,CASTE_OPTIONS,CLASS_OPTIONS,DISABILITY_OPTIONS,
 FATHER_OCCUPATION_OPTIONS,FORM_STEPS,GENDER_OPTIONS,INDIAN_STATES,
 MAHARASHTRA_DISTRICTS,MOTHER_OCCUPATION_OPTIONS,RELIGION_OPTIONS
} from './constants'
import {PassportPhotoField} from './PassportPhotoField'
import {formatSpacedDigits,validateStep} from './validation'

function emptyValues(profile,nextSr){
 return {
  sr_no:nextSr,
  center_id:profile.center_id||'',
  school_no:'',
  gr_no:'',
  application_date:todayISO(),
  class_selected:'',
  student_name:'',
  gender:'',
  date_of_birth:'',
  birth_certificate_available:'Yes',
  place_of_birth:'',
  caste_category:'General',
  religion:'Hindu',
  religion_other:'',
  aadhaar_id_type:'Aadhaar No',
  aadhaar_number:'',
  disability_category:'None',
  disability_certificate_available:'',
  present_address:'',
  same_as_present:false,
  permanent_address:'',
  state:'Maharashtra',
  district:'Pune',
  pincode:'',
  contact_no:'',
  alternate_contact_no:'',
  mother_name:'',
  mother_occupation:'Homemaker',
  mother_occupation_other:'',
  father_name:'',
  father_occupation:'Farmer',
  father_occupation_other:'',
  number_of_siblings:0,
  siblings_going_to_school:'No',
  family_monthly_income:'',
  pre_total_marks:'',
  pre_obtained_marks:'',
  pre_reading:'',
  pre_writing:'',
  pre_speaking:'',
  pre_confidence:'',
  pre_understanding:'',
  pre_critical_thinking:'',
  pre_teacher_remarks:'',
  post_total_marks:'',
  post_obtained_marks:'',
  post_reading:'',
  post_writing:'',
  post_speaking:'',
  post_confidence:'',
  post_understanding:'',
  post_critical_thinking:'',
  post_teacher_remarks:'',
  overall_performance_remarks:'',
  guardian_consent_given:false,
  guardian_consent_date:todayISO(),
  consent_recorded_by:profile?.full_name||''
 }
}

function normalizeForForm(rec,profile){
 const idType=rec.aadhaar_id_type==='Aadhaar'?'Aadhaar No':(rec.aadhaar_id_type||'Aadhaar No')
 const maxDigits=idType==='Enrolment No'?28:12
 const merged={
  ...emptyValues(profile,rec.sr_no),
  ...rec,
  aadhaar_id_type:idType,
  aadhaar_number:idType==='Not available'?'':(isMaskedAadhar(rec.aadhaar_number)?rec.aadhaar_number:formatSpacedDigits(rec.aadhaar_number||'',maxDigits)),
  religion:rec.religion==='Islam'?'Muslim':(rec.religion||'Hindu'),
  same_as_present:!!rec.present_address&&rec.present_address===rec.permanent_address,
  number_of_siblings:rec.number_of_siblings??0,
  family_monthly_income:rec.family_monthly_income??'',
  pre_total_marks:rec.pre_total_marks??'',
  pre_obtained_marks:rec.pre_obtained_marks??'',
  post_total_marks:rec.post_total_marks??'',
  post_obtained_marks:rec.post_obtained_marks??'',
  guardian_consent_given:!!rec.guardian_consent_given,
  guardian_consent_date:rec.guardian_consent_date||todayISO(),
  consent_recorded_by:rec.consent_recorded_by||''
 }
 EDUCATION_SKILLS.forEach(([k])=>{
  merged[`pre_${k}`]=rec[`pre_${k}`]??''
  merged[`post_${k}`]=rec[`post_${k}`]??''
 })
 return merged
}

function SegmentedYesNo({value,onChange,disabled=false,ariaLabel}){
 return <div className="seg edu-yn" role="group" aria-label={ariaLabel}>
  {['Yes','No'].map(opt=><button
   key={opt}
   type="button"
   disabled={disabled}
   className={value===opt?'on':''}
   onClick={()=>onChange(opt)}
  >{opt}</button>)}
 </div>
}

export default function EducationStudentFormPage({mode='create'}){
 const {id}=useParams()
 const nav=useNavigate()
 const {profile,role,centers,reload,toast}=useApp()
 const allowed=canEditEducation(role)

 const [step,setStep]=useState(1)
 const [values,setValues]=useState(()=>emptyValues(profile,educationService.previewNextSrNo(profile.center_id)))
 const [photo,setPhoto]=useState(null)
 const [photoChanged,setPhotoChanged]=useState(false)
 const [recordId,setRecordId]=useState(mode==='edit'?id:null)
 const [errors,setErrors]=useState({})
 const [loading,setLoading]=useState(mode==='edit')
 const [notFound,setNotFound]=useState(false)
 const [dirty,setDirty]=useState(false)
 const [draftNote,setDraftNote]=useState('')
 const [saving,setSaving]=useState(false)
 const [grWarn,setGrWarn]=useState(null)
 const [dupPrompt,setDupPrompt]=useState(null)
 const [leaveTarget,setLeaveTarget]=useState(null)

 useEffect(()=>{
  if(!allowed)toast('Only the Center Head can add or edit students')
 },[allowed,toast])

 useEffect(()=>{
  if(!allowed||mode!=='create'||!profile.center_id)return
  let alive=true
  educationService.getNextSrNo(profile.center_id).then(sr=>{
   if(!alive)return
   setValues(prev=>({...prev,sr_no:sr}))
  })
  return ()=>{alive=false}
 },[allowed,mode,profile.center_id])

 useEffect(()=>{
  if(!allowed||mode!=='edit'||!id)return
  let alive=true
  setLoading(true)
  Promise.all([educationService.get(id,profile),educationService.getPhoto(id),educationService.getSensitive(id)]).then(([res,ph,sens])=>{
   if(!alive)return
   if(res.error||!res.data){
    setNotFound(true)
   }else{
    const merged=sens?.data?{...res.data,aadhaar_id_type:sens.data.aadhaar_id_type||res.data.aadhaar_id_type,aadhaar_number:sens.data.aadhaar_number??res.data.aadhaar_number}:res.data
    setValues(normalizeForForm(merged,profile))
    setPhoto(ph.data||null)
    setRecordId(res.data.id)
    setNotFound(false)
    setDirty(false)
   }
   setLoading(false)
  })
  return ()=>{alive=false}
 },[allowed,mode,id,profile])

 useEffect(()=>{
  if(!dirty)return
  const onBeforeUnload=e=>{
   e.preventDefault()
   e.returnValue=''
  }
  const onDocClick=e=>{
   const a=e.target.closest('a[href]')
   if(!a)return
   const href=a.getAttribute('href')
   if(!href||href.startsWith('http')||a.target==='_blank')return
   e.preventDefault()
   e.stopPropagation()
   setLeaveTarget(href.replace(/^#/,''))
  }
  window.addEventListener('beforeunload',onBeforeUnload)
  document.addEventListener('click',onDocClick,true)
  return ()=>{
   window.removeEventListener('beforeunload',onBeforeUnload)
   document.removeEventListener('click',onDocClick,true)
  }
 },[dirty])

 useEffect(()=>{
  const gr=String(values.gr_no||'').trim()
  if(!gr){setGrWarn(null);return}
  educationService.findDuplicates({center_id:values.center_id||profile.center_id,gr_no:gr,excludeId:recordId}).then(res=>{
   setGrWarn(res.data?.grMatch||null)
  })
 },[values.gr_no,values.center_id,profile.center_id,recordId])

 if(!allowed)return <Navigate to="/education/students" replace/>

 const centerName=centers.find(c=>c.id===(values.center_id||profile.center_id))?.name||'Your Center'

 const setField=(k,val)=>{
  setDirty(true)
  setErrors(prev=>{
   if(!prev[k])return prev
   const next={...prev}
   delete next[k]
   return next
  })
  setValues(prev=>{
   const next={...prev,[k]:val}
   if(k==='present_address'&&prev.same_as_present){
    next.permanent_address=val
   }
   if(k==='same_as_present'&&val){
    next.permanent_address=prev.present_address
   }
   if(k==='state'){
    next.district=val==='Maharashtra'?(MAHARASHTRA_DISTRICTS.includes(prev.district)?prev.district:'Pune'):''
   }
   if(k==='disability_category'&&val==='None'){
    next.disability_certificate_available=''
   }
   if(k==='aadhaar_id_type'){
    if(val==='Not available')next.aadhaar_number=''
    else next.aadhaar_number=formatSpacedDigits(prev.aadhaar_number,val==='Enrolment No'?28:12)
   }
   if(k==='number_of_siblings'&&Number(val)===0){
    next.siblings_going_to_school='No'
   }
   return next
  })
 }

 const buildPayload=()=>{
  const allowed={}
  for(const k of ALLOWED_FIELDS.education){
   if(Object.prototype.hasOwnProperty.call(values,k))allowed[k]=values[k]
  }
  const rawId=allowed.aadhaar_number
  const digits=String(rawId||'').replace(/\D/g,'')
  return {
   ...allowed,
   center_id:allowed.center_id||profile.center_id,
   aadhaar_number:allowed.aadhaar_id_type==='Not available'?'':(isMaskedAadhar(rawId)?rawId:digits),
   number_of_siblings:allowed.number_of_siblings===''?null:Number(allowed.number_of_siblings),
   family_monthly_income:allowed.family_monthly_income===''?null:Number(allowed.family_monthly_income),
   pre_total_marks:allowed.pre_total_marks===''?null:Number(allowed.pre_total_marks),
   pre_obtained_marks:allowed.pre_obtained_marks===''?null:Number(allowed.pre_obtained_marks),
   post_total_marks:allowed.post_total_marks===''?null:Number(allowed.post_total_marks),
   post_obtained_marks:allowed.post_obtained_marks===''?null:Number(allowed.post_obtained_marks),
   guardian_consent_given:Boolean(allowed.guardian_consent_given),
   guardian_consent_date:allowed.guardian_consent_given?(allowed.guardian_consent_date||todayISO()):null,
   consent_recorded_by:allowed.guardian_consent_given?(allowed.consent_recorded_by||profile.full_name||'Center Head'):null
  }
 }

 const persistRecord=useCallback(async({draft})=>{
  const payload=buildPayload()
  const res=recordId
   ?await educationService.update(recordId,payload,profile,{draft})
   :await educationService.create(payload,profile,{draft})
  if(res.error)return {data:null,error:res.error}
  const saved=res.data
  setRecordId(saved.id)
  if(photoChanged){
   const phRes=await educationService.setPhoto(saved.id,photo)
   if(phRes.error)return {data:saved,error:phRes.error,photoFailed:true}
   setPhotoChanged(false)
  }
  await reload()
  return {data:saved,error:null}
 },[recordId,profile,photo,photoChanged,values,reload])

 const autoSaveAndMove=async nextStep=>{
  if(nextStep===step)return
  if(nextStep>step){
   const stepErrs=validateStep(step,values)
   if(Object.keys(stepErrs).length){
    setErrors(stepErrs)
    return
   }
  }
  if(dirty){
   const res=await persistRecord({draft:true})
   if(!res.error){
    setDirty(false)
    setDraftNote('Draft auto-saved')
   }
  }
  setErrors({})
  setStep(nextStep)
 }

 const handleSaveDraft=async()=>{
  setSaving(true)
  const res=await persistRecord({draft:true})
  setSaving(false)
  if(res.error){
   toast(res.error,{tone:'er'})
   return
  }
  setDirty(false)
  setDraftNote('Draft saved')
  toast('Draft saved ✓')
 }

 const executeSubmit=async()=>{
  setSaving(true)
  const res=await persistRecord({draft:false})
  setSaving(false)
  if(res.error){
   toast(res.error,{tone:'er'})
   return
  }
  setDirty(false)
  toast(mode==='edit'?'Student updated ✓':'Student added ✓')
  nav(`/education/students/${res.data.id}`)
 }

 const handleSubmit=async()=>{
  const e1=validateStep(1,values)
  const e2=validateStep(2,values)
  const e3=validateStep(3,values)
  const e4=validateStep(4,values)
  const photoErr=photo?{}:{photo:'Please add a passport size photo'}

  const firstBadStep=
   (Object.keys(e1).length||photoErr.photo)?1
   :Object.keys(e2).length?2
   :Object.keys(e3).length?3
   :Object.keys(e4).length?4
   :0

  if(firstBadStep){
   setStep(firstBadStep)
   setErrors(firstBadStep===1?{...e1,...photoErr}:firstBadStep===2?e2:firstBadStep===3?e3:e4)
   return
  }

  const dupRes=await educationService.findDuplicates({
   center_id:values.center_id||profile.center_id,
   gr_no:values.gr_no,
   aadhaar_number:values.aadhaar_id_type==='Not available'?'':values.aadhaar_number,
   excludeId:recordId
  })
  const {grMatch,aadhaarMatch}=dupRes.data||{}
  if(grMatch||aadhaarMatch){
   setDupPrompt({grMatch,aadhaarMatch})
   return
  }
  await executeSubmit()
 }

 if(loading){
  return <Page title={mode==='edit'?'Edit Student':'Add Student'} sub="Loading form"><SkeletonRows rows={5}/></Page>
 }

 if(notFound){
  return <Page title="Not found" sub="Student record not found in your center." actions={<Button variant="secondary" size="md" onClick={()=>nav('/education/students')}>Back to Students</Button>}>
   <Card><EmptyState t="Not found" actionLabel="Back to Students" onAction={()=>nav('/education/students')}/></Card>
  </Page>
 }

 const calc=computeEducationStats(values)
 const dobAge=calculateAge(values.date_of_birth)
 const reqOk=(stepNum)=>Object.keys(validateStep(stepNum,values)).length===0&&(stepNum!==1||!!photo)
 const skillsImprovedCount=EDUCATION_SKILLS.filter(([k])=>(calc.skill_changes?.[k]||0)>0).length
 const totalDiffWarn=values.pre_total_marks&&values.post_total_marks&&Number(values.pre_total_marks)!==Number(values.post_total_marks)
 const today=todayISO()
 const yearlyIncome=values.family_monthly_income!==''&&!Number.isNaN(Number(values.family_monthly_income))&&Number(values.family_monthly_income)>=0
  ?Number(values.family_monthly_income)*12
  :null

 const stepMeta=FORM_STEPS[step-1]

 return <Page
  title={mode==='edit'?`Edit Student · ${values.student_name||'Draft'}`:'Add Student'}
  sub={`${centerName} · Sr. No ${values.sr_no}`}
  actions={<>
   {draftNote&&<span className="mu">{draftNote}</span>}
   <Button variant="secondary" size="md" onClick={()=>{
    if(dirty)setLeaveTarget('/education/students')
    else nav('/education/students')
   }}>Back to Students</Button>
  </>}
 >
  <Card className="edu-stepper-card">
   <div className="edu-stepper" role="tablist" aria-label="Student form steps">
    {FORM_STEPS.map(s=>{
     const done=reqOk(s.key)&&s.key<step
     const isCur=s.key===step
     return <button
      key={s.key}
      type="button"
      role="tab"
      aria-selected={isCur}
      className={`edu-step-btn${isCur?' on':''}${done?' done':''}`}
      onClick={()=>autoSaveAndMove(s.key)}
     >
      <span className="edu-step-num">{done?<Icon name="check" size={14}/>:s.key}</span>
      <span className="edu-step-txt"><b>Step {s.key}</b><small>{s.title}</small></span>
     </button>
    })}
   </div>
   <div className="edu-prog-bar" aria-hidden="true">
    <i style={{width:`${(step/FORM_STEPS.length)*100}%`}}/>
   </div>
   <div className="edu-step-head">
    <h3>Step {step}: {stepMeta.title}</h3>
    <p className="mu">{stepMeta.helper}</p>
   </div>
  </Card>

  <Card className="edu-form-card">
   {step===1&&<div className="grid">
    <PassportPhotoField
     value={photo}
     error={errors.photo}
     onChange={next=>{
      setPhoto(next)
      setPhotoChanged(true)
      setDirty(true)
      setErrors(p=>{const n={...p};delete n.photo;return n})
     }}
    />

    <div className="field">
     <label htmlFor="edu-sr">Sr. No (Auto)</label>
     <input id="edu-sr" value={values.sr_no} disabled readOnly/>
    </div>
    <div className="field">
     <label htmlFor="edu-center">Centre Name</label>
     <input id="edu-center" value={centerName} disabled readOnly/>
    </div>

    <div className="field">
     <label htmlFor="edu-school">School No <span className="req">*</span></label>
     <input
      id="edu-school"
      maxLength={20}
      value={values.school_no}
      aria-invalid={!!errors.school_no}
      onChange={e=>setField('school_no',e.target.value.toUpperCase())}
      placeholder="e.g. SCH01"
     />
     {errors.school_no&&<small className="edu-err">{errors.school_no}</small>}
    </div>

    <div className="field">
     <label htmlFor="edu-gr">GR No <span className="req">*</span></label>
     <input
      id="edu-gr"
      maxLength={20}
      value={values.gr_no}
      aria-invalid={!!errors.gr_no}
      onChange={e=>setField('gr_no',e.target.value.toUpperCase())}
      placeholder="e.g. GR2026101"
     />
     {errors.gr_no&&<small className="edu-err">{errors.gr_no}</small>}
     {grWarn&&<small className="edu-warn">GR No already exists in this center for {grWarn.student_name || grWarn.id}.</small>}
    </div>

    <div className="field">
     <label htmlFor="edu-app-date">Application Date <span className="req">*</span></label>
     <input
      id="edu-app-date"
      type="date"
      max={today}
      value={values.application_date}
      aria-invalid={!!errors.application_date}
      onChange={e=>setField('application_date',e.target.value)}
     />
     {errors.application_date&&<small className="edu-err">{errors.application_date}</small>}
    </div>

    <div className="field">
     <label htmlFor="edu-class">Class Selected <span className="req">*</span></label>
     <select
      id="edu-class"
      value={values.class_selected}
      aria-invalid={!!errors.class_selected}
      onChange={e=>setField('class_selected',e.target.value)}
     >
      <option value="">Select class</option>
      {CLASS_OPTIONS.map(c=><option key={c} value={c}>{c}</option>)}
     </select>
     {errors.class_selected&&<small className="edu-err">{errors.class_selected}</small>}
    </div>

    <div className="field">
     <label htmlFor="edu-name">Student Name <span className="req">*</span></label>
     <input
      id="edu-name"
      maxLength={80}
      value={values.student_name}
      aria-invalid={!!errors.student_name}
      onChange={e=>setField('student_name',e.target.value)}
      placeholder="Full name"
     />
     {errors.student_name&&<small className="edu-err">{errors.student_name}</small>}
    </div>

    <div className="field">
     <label htmlFor="edu-gender">Gender <span className="req">*</span></label>
     <select
      id="edu-gender"
      value={values.gender}
      aria-invalid={!!errors.gender}
      onChange={e=>setField('gender',e.target.value)}
     >
      <option value="">Select gender</option>
      {GENDER_OPTIONS.map(g=><option key={g} value={g}>{g}</option>)}
     </select>
     {errors.gender&&<small className="edu-err">{errors.gender}</small>}
    </div>

    <div className="field">
     <label htmlFor="edu-dob">Date of Birth <span className="req">*</span></label>
     <div className="edu-dob-row">
      <input
       id="edu-dob"
       type="date"
       max={today}
       value={values.date_of_birth}
       aria-invalid={!!errors.date_of_birth}
       onChange={e=>setField('date_of_birth',e.target.value)}
      />
      <span className="edu-age-chip">{dobAge!=null?`${dobAge} yrs`:'Age –'}</span>
     </div>
     {errors.date_of_birth&&<small className="edu-err">{errors.date_of_birth}</small>}
    </div>

    <div className="field">
     <label>Birth Certificate Available</label>
     <SegmentedYesNo
      value={values.birth_certificate_available}
      onChange={v=>setField('birth_certificate_available',v)}
      ariaLabel="Birth certificate available"
     />
    </div>

    <div className="field">
     <label htmlFor="edu-pob">Place of Birth</label>
     <input id="edu-pob" value={values.place_of_birth} onChange={e=>setField('place_of_birth',e.target.value)} placeholder="City or village"/>
    </div>

    <div className="field">
     <label htmlFor="edu-caste">Caste Category</label>
     <select id="edu-caste" value={values.caste_category} onChange={e=>setField('caste_category',e.target.value)}>
      {CASTE_OPTIONS.map(c=><option key={c} value={c}>{c}</option>)}
     </select>
    </div>

    <div className="field">
     <label htmlFor="edu-rel">Religion</label>
     <select id="edu-rel" value={values.religion} onChange={e=>setField('religion',e.target.value)}>
      {RELIGION_OPTIONS.map(r=><option key={r} value={r}>{r}</option>)}
     </select>
    </div>

    {values.religion==='Other'&&<div className="field">
     <label htmlFor="edu-rel-oth">Specify Religion <span className="req">*</span></label>
     <input
      id="edu-rel-oth"
      value={values.religion_other}
      aria-invalid={!!errors.religion_other}
      onChange={e=>setField('religion_other',e.target.value)}
     />
     {errors.religion_other&&<small className="edu-err">{errors.religion_other}</small>}
    </div>}

    <div className="field">
     <label htmlFor="edu-id-type">Aadhaar Status</label>
     <select id="edu-id-type" value={values.aadhaar_id_type} onChange={e=>setField('aadhaar_id_type',e.target.value)}>
      {AADHAAR_TYPE_OPTIONS.map(t=><option key={t} value={t}>{t}</option>)}
     </select>
    </div>

    {values.aadhaar_id_type!=='Not available'&&<div className="field">
     <label htmlFor="edu-id-num">{values.aadhaar_id_type} <span className="req">*</span></label>
     <input
      id="edu-id-num"
      inputMode="numeric"
      value={values.aadhaar_number}
      aria-invalid={!!errors.aadhaar_number}
      onChange={e=>{
       const maxLen=values.aadhaar_id_type==='Enrolment No'?28:12
       setField('aadhaar_number',formatSpacedDigits(e.target.value,maxLen))
      }}
      placeholder={values.aadhaar_id_type==='Enrolment No'?'14 to 28 digits':'1234 5678 9012'}
     />
     {errors.aadhaar_number&&<small className="edu-err">{errors.aadhaar_number}</small>}
    </div>}

    <div className="field">
     <label htmlFor="edu-dis">Disability Category</label>
     <select id="edu-dis" value={values.disability_category} onChange={e=>setField('disability_category',e.target.value)}>
      {DISABILITY_OPTIONS.map(d=><option key={d} value={d}>{d}</option>)}
     </select>
    </div>

    {values.disability_category!=='None'&&<div className="field">
     <label>Disability Certificate Available <span className="req">*</span></label>
     <SegmentedYesNo
      value={values.disability_certificate_available}
      onChange={v=>setField('disability_certificate_available',v)}
      ariaLabel="Disability certificate available"
     />
     {errors.disability_certificate_available&&<small className="edu-err">{errors.disability_certificate_available}</small>}
    </div>}
   </div>}

   {step===2&&<div className="grid">
    <div className="field full">
     <label htmlFor="edu-pres-addr">Present Address <span className="req">*</span></label>
     <textarea
      id="edu-pres-addr"
      rows={3}
      maxLength={250}
      value={values.present_address}
      aria-invalid={!!errors.present_address}
      onChange={e=>setField('present_address',e.target.value)}
     />
     <div className="edu-cnt-row">
      {errors.present_address?<small className="edu-err">{errors.present_address}</small>:<span/>}
      <small className="mu">{(values.present_address||'').length} / 250</small>
     </div>
    </div>

    <div className="field full">
     <label className="edu-check-row">
      <input
       type="checkbox"
       checked={!!values.same_as_present}
       onChange={e=>setField('same_as_present',e.target.checked)}
      />
      <span>Permanent address is same as present</span>
     </label>
    </div>

    <div className="field full">
     <label htmlFor="edu-perm-addr">Permanent Address <span className="req">*</span></label>
     <textarea
      id="edu-perm-addr"
      rows={3}
      maxLength={250}
      disabled={!!values.same_as_present}
      value={values.permanent_address}
      aria-invalid={!!errors.permanent_address}
      onChange={e=>setField('permanent_address',e.target.value)}
     />
     <div className="edu-cnt-row">
      {errors.permanent_address?<small className="edu-err">{errors.permanent_address}</small>:<span/>}
      <small className="mu">{(values.permanent_address||'').length} / 250</small>
     </div>
    </div>

    <div className="field">
     <label htmlFor="edu-state">State</label>
     <select id="edu-state" value={values.state} onChange={e=>setField('state',e.target.value)}>
      {INDIAN_STATES.map(s=><option key={s} value={s}>{s}</option>)}
     </select>
    </div>

    <div className="field">
     <label htmlFor="edu-district">District</label>
     {values.state==='Maharashtra'
      ?<select id="edu-district" value={values.district} onChange={e=>setField('district',e.target.value)}>
        <option value="">Select district</option>
        {MAHARASHTRA_DISTRICTS.map(d=><option key={d} value={d}>{d}</option>)}
       </select>
      :<input id="edu-district" value={values.district} onChange={e=>setField('district',e.target.value)} placeholder="District name"/>}
    </div>

    <div className="field">
     <label htmlFor="edu-pin">Pincode</label>
     <input
      id="edu-pin"
      inputMode="numeric"
      maxLength={6}
      value={values.pincode}
      aria-invalid={!!errors.pincode}
      onChange={e=>setField('pincode',e.target.value.replace(/\D/g,'').slice(0,6))}
      placeholder="6 digits"
     />
     {errors.pincode&&<small className="edu-err">{errors.pincode}</small>}
    </div>

    <div className="field">
     <label htmlFor="edu-contact">Contact No <span className="req">*</span></label>
     <div className="edu-pref-inp">
      <span className="edu-pref">+91</span>
      <input
       id="edu-contact"
       inputMode="numeric"
       maxLength={10}
       value={values.contact_no}
       aria-invalid={!!errors.contact_no}
       onChange={e=>setField('contact_no',e.target.value.replace(/\D/g,'').slice(0,10))}
       placeholder="10 digits"
      />
     </div>
     {errors.contact_no&&<small className="edu-err">{errors.contact_no}</small>}
    </div>

    <div className="field">
     <label htmlFor="edu-alt-contact">Alternate Contact No</label>
     <div className="edu-pref-inp">
      <span className="edu-pref">+91</span>
      <input
       id="edu-alt-contact"
       inputMode="numeric"
       maxLength={10}
       value={values.alternate_contact_no}
       aria-invalid={!!errors.alternate_contact_no}
       onChange={e=>setField('alternate_contact_no',e.target.value.replace(/\D/g,'').slice(0,10))}
       placeholder="Optional 10 digits"
      />
     </div>
     {errors.alternate_contact_no&&<small className="edu-err">{errors.alternate_contact_no}</small>}
    </div>

    <div className="field">
     <label htmlFor="edu-mname">Mother Name</label>
     <input id="edu-mname" value={values.mother_name} onChange={e=>setField('mother_name',e.target.value)}/>
    </div>

    <div className="field">
     <label htmlFor="edu-mocc">Mother Occupation</label>
     <select id="edu-mocc" value={values.mother_occupation} onChange={e=>setField('mother_occupation',e.target.value)}>
      <option value="">Select occupation</option>
      {MOTHER_OCCUPATION_OPTIONS.map(o=><option key={o} value={o}>{o}</option>)}
     </select>
    </div>

    {values.mother_occupation==='Other'&&<div className="field">
     <label htmlFor="edu-mocc-oth">Specify Mother Occupation <span className="req">*</span></label>
     <input
      id="edu-mocc-oth"
      value={values.mother_occupation_other}
      aria-invalid={!!errors.mother_occupation_other}
      onChange={e=>setField('mother_occupation_other',e.target.value)}
     />
     {errors.mother_occupation_other&&<small className="edu-err">{errors.mother_occupation_other}</small>}
    </div>}

    <div className="field">
     <label htmlFor="edu-fname">Father Name</label>
     <input id="edu-fname" value={values.father_name} onChange={e=>setField('father_name',e.target.value)}/>
    </div>

    <div className="field">
     <label htmlFor="edu-focc">Father Occupation</label>
     <select id="edu-focc" value={values.father_occupation} onChange={e=>setField('father_occupation',e.target.value)}>
      <option value="">Select occupation</option>
      {FATHER_OCCUPATION_OPTIONS.map(o=><option key={o} value={o}>{o}</option>)}
     </select>
    </div>

    {values.father_occupation==='Other'&&<div className="field">
     <label htmlFor="edu-focc-oth">Specify Father Occupation <span className="req">*</span></label>
     <input
      id="edu-focc-oth"
      value={values.father_occupation_other}
      aria-invalid={!!errors.father_occupation_other}
      onChange={e=>setField('father_occupation_other',e.target.value)}
     />
     {errors.father_occupation_other&&<small className="edu-err">{errors.father_occupation_other}</small>}
    </div>}

    <div className="field">
     <label htmlFor="edu-sib">No of Siblings</label>
     <input
      id="edu-sib"
      type="number"
      min={0}
      max={15}
      step={1}
      value={values.number_of_siblings}
      aria-invalid={!!errors.number_of_siblings}
      onChange={e=>setField('number_of_siblings',e.target.value)}
     />
     {errors.number_of_siblings&&<small className="edu-err">{errors.number_of_siblings}</small>}
    </div>

    <div className="field">
     <label>Siblings Going to School</label>
     <SegmentedYesNo
      value={values.siblings_going_to_school}
      disabled={Number(values.number_of_siblings)===0}
      onChange={v=>setField('siblings_going_to_school',v)}
      ariaLabel="Siblings going to school"
     />
    </div>

    <div className="field">
     <label htmlFor="edu-inc">Total Family Monthly Income</label>
     <div className="edu-pref-inp">
      <span className="edu-pref">Rs</span>
      <input
       id="edu-inc"
       type="number"
       min={0}
       step={1}
       value={values.family_monthly_income}
       aria-invalid={!!errors.family_monthly_income}
       onChange={e=>setField('family_monthly_income',e.target.value)}
       placeholder="0"
      />
     </div>
     {errors.family_monthly_income
      ?<small className="edu-err">{errors.family_monthly_income}</small>
      :yearlyIncome!=null&&<small className="mu">Yearly income: Rs {yearlyIncome.toLocaleString('en-IN')}</small>}
    </div>
   </div>}

   {(step===3||step===4)&&(()=>{
    const p=step===3?'pre':'post'
    const label=step===3?'Pre-Test':'Post-Test'
    const pct=step===3?calc.pre_percentage:calc.post_percentage
    const grade=step===3?calc.pre_grade:calc.post_grade
    const marksEntered=String(values[`${p}_total_marks`]??'').trim()!==''||String(values[`${p}_obtained_marks`]??'').trim()!==''

    return <div className="edu-assess-wrap">
     {step===4&&totalDiffWarn&&<div className="notebox edu-warn-box">
      Note: Post-test total marks ({values.post_total_marks}) differ from Pre-test total marks ({values.pre_total_marks}). Percentage change adjusts automatically.
     </div>}

     <div className="grid">
      <div className="field">
       <label htmlFor={`edu-${p}-tot`}>{label} Marks Total</label>
       <input
        id={`edu-${p}-tot`}
        type="number"
        min={1}
        value={values[`${p}_total_marks`]}
        aria-invalid={!!errors[`${p}_total_marks`]}
        onChange={e=>setField(`${p}_total_marks`,e.target.value)}
        placeholder="e.g. 100"
       />
       {errors[`${p}_total_marks`]&&<small className="edu-err">{errors[`${p}_total_marks`]}</small>}
      </div>

      <div className="field">
       <label htmlFor={`edu-${p}-obt`}>{label} Marks Obtained</label>
       <input
        id={`edu-${p}-obt`}
        type="number"
        min={0}
        step="0.1"
        value={values[`${p}_obtained_marks`]}
        aria-invalid={!!errors[`${p}_obtained_marks`]}
        onChange={e=>setField(`${p}_obtained_marks`,e.target.value)}
        placeholder="e.g. 74.5"
       />
       {errors[`${p}_obtained_marks`]&&<small className="edu-err">{errors[`${p}_obtained_marks`]}</small>}
      </div>

      <div className="field full">
       <div className="edu-auto-chips">
        <div className="edu-auto-chip">
         <small>Percentage (Auto)</small>
         <b>{pct!=null?`${pct}%`:'–'}</b>
        </div>
        <div className="edu-auto-chip">
         <small>Grade (Auto)</small>
         <b>{grade}</b>
        </div>
       </div>
      </div>
     </div>

     <div className="edu-skills-sec">
      <h4>Levels of Improvement {marksEntered&&<span className="req">*</span>}</h4>
      <div className="edu-skill-rows">
       {EDUCATION_SKILLS.map(([k,skLabel])=>{
        const fKey=`${p}_${k}`
        const displayLabel=skLabel==='Understanding'?'Understanding Skills':skLabel
        return <div className="edu-skill-row" key={fKey}>
         <label htmlFor={`edu-${fKey}`}>{displayLabel} {marksEntered&&<span className="req">*</span>}</label>
         <div className="edu-skill-sel">
          <select
           id={`edu-${fKey}`}
           value={values[fKey]}
           aria-invalid={!!errors[fKey]}
           onChange={e=>setField(fKey,e.target.value===''?'':Number(e.target.value))}
          >
           <option value="">Select level</option>
           {SKILL_LEVELS.map(l=><option key={l.v} value={l.v}>{l.l}</option>)}
          </select>
          {errors[fKey]&&<small className="edu-err">{errors[fKey]}</small>}
         </div>
        </div>
       })}
      </div>
     </div>

     <div className="grid">
      <div className="field full">
       <label htmlFor={`edu-${p}-rem`}>{label} Teacher Remarks</label>
       <textarea
        id={`edu-${p}-rem`}
        rows={3}
        maxLength={500}
        value={values[`${p}_teacher_remarks`]}
        aria-invalid={!!errors[`${p}_teacher_remarks`]}
        onChange={e=>setField(`${p}_teacher_remarks`,e.target.value)}
       />
       <div className="edu-cnt-row">
        {errors[`${p}_teacher_remarks`]?<small className="edu-err">{errors[`${p}_teacher_remarks`]}</small>:<span/>}
        <small className="mu">{(values[`${p}_teacher_remarks`]||'').length} / 500</small>
       </div>
      </div>

      {step===4&&<>
       <div className="field full">
        <label htmlFor="edu-overall-rem">Overall Performance Remarks</label>
        <textarea
         id="edu-overall-rem"
         rows={4}
         maxLength={1000}
         value={values.overall_performance_remarks}
         aria-invalid={!!errors.overall_performance_remarks}
         onChange={e=>setField('overall_performance_remarks',e.target.value)}
        />
        <div className="edu-cnt-row">
         {errors.overall_performance_remarks?<small className="edu-err">{errors.overall_performance_remarks}</small>:<span/>}
         <small className="mu">{(values.overall_performance_remarks||'').length} / 1000</small>
        </div>
       </div>

       <div className="field full">
        <div className="edu-summary-box">
         <div className="row card-head">
          <h4>Progress summary</h4>
          {calc.improvement!=null&&<Badge t={`${calc.improvement>0?'+':''}${calc.improvement}%`} tone={calc.improvement>=0?'ok':'er'}/>}
         </div>
         <div className="edu-sum-grid">
          <div>
           <small className="mu">Percentage change</small>
           <b>{calc.improvement!=null?`${calc.improvement>0?'+':''}${calc.improvement}%`:'–'}</b>
          </div>
          <div>
           <small className="mu">Grade change</small>
           <b>{calc.pre_grade} → {calc.post_grade}</b>
          </div>
          <div>
           <small className="mu">Skills improved</small>
           <b>{skillsImprovedCount} / {EDUCATION_SKILLS.length}</b>
          </div>
         </div>
        </div>
       </div>

       <div className="field full">
        <div className="edu-consent-box">
         <div className="row card-head">
          <h4>Guardian consent <span className="req">*</span></h4>
          <Link to="/legal/data-protection" target="_blank" rel="noopener noreferrer" className="link-tx">Read Data Protection Notice</Link>
         </div>
         <label className="edu-check-row">
          <input
           type="checkbox"
           checked={!!values.guardian_consent_given}
           aria-invalid={!!errors.guardian_consent_given}
           onChange={e=>{
            const ok=e.target.checked
            setField('guardian_consent_given',ok)
            if(ok&&!values.guardian_consent_date)setField('guardian_consent_date',today)
            if(ok&&!values.consent_recorded_by)setField('consent_recorded_by',profile.full_name||'Center Head')
           }}
          />
          <span>I confirm the parent or guardian has been informed about the data recorded and has given consent <span className="req">*</span></span>
         </label>
         {errors.guardian_consent_given&&<small className="edu-err">{errors.guardian_consent_given}</small>}
         <div className="grid" style={{marginTop:10}}>
          <div className="field">
           <label htmlFor="edu-consent-date">Consent Date <span className="req">*</span></label>
           <input
            id="edu-consent-date"
            type="date"
            max={today}
            value={values.guardian_consent_date||today}
            aria-invalid={!!errors.guardian_consent_date}
            onChange={e=>setField('guardian_consent_date',e.target.value)}
           />
           {errors.guardian_consent_date&&<small className="edu-err">{errors.guardian_consent_date}</small>}
          </div>
          <div className="field">
           <label htmlFor="edu-consent-by">Recorded By</label>
           <input
            id="edu-consent-by"
            value={values.consent_recorded_by||profile.full_name||'Center Head'}
            disabled
            readOnly
           />
          </div>
         </div>
        </div>
       </div>
      </>}
     </div>
    </div>
   })()}
  </Card>

  <div className="edu-form-footer">
   <Button
    variant="secondary"
    size="md"
    disabled={step===1||saving}
    onClick={()=>autoSaveAndMove(Math.max(1,step-1))}
   >Back</Button>
   <div className="edu-form-fright">
    <Button variant="secondary" size="md" disabled={saving} onClick={handleSaveDraft}>Save draft</Button>
    {step<4
     ?<Button variant="primary" size="md" disabled={saving} onClick={()=>autoSaveAndMove(step+1)}>Next</Button>
     :<Button variant="primary" size="md" disabled={saving} onClick={handleSubmit}>{saving?'Saving...':'Submit'}</Button>}
   </div>
  </div>

  {dupPrompt&&<ConfirmDialog
   title="Possible duplicate student"
   message={[
    dupPrompt.grMatch&&`GR No "${values.gr_no}" already belongs to ${dupPrompt.grMatch.student_name||'another student'} in this center.`,
    dupPrompt.aadhaarMatch&&(dupPrompt.aadhaarMatch.otherCenter?dupPrompt.aadhaarMatch.message:`Aadhaar/ID number already belongs to ${dupPrompt.aadhaarMatch.student_name||'another student'}.`)
   ].filter(Boolean).join(' ')}
   detail="Do you still want to save this student record?"
   confirmLabel="Save anyway"
   confirmVariant="primary"
   cancelLabel="Cancel"
   onCancel={()=>setDupPrompt(null)}
   onConfirm={async()=>{
    setDupPrompt(null)
    await executeSubmit()
   }}
  />}

  {leaveTarget&&<ConfirmDialog
   title="Unsaved changes"
   message="You have unsaved changes on this student form."
   detail="Leave without saving?"
   confirmLabel="Leave page"
   confirmVariant="danger"
   cancelLabel="Stay"
   onCancel={()=>setLeaveTarget(null)}
   onConfirm={()=>{
    const dest=leaveTarget
    setLeaveTarget(null)
    setDirty(false)
    nav(dest)
   }}
  />}
 </Page>
}
