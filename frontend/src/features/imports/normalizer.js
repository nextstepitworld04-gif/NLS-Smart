import {ROLE_LABEL} from '../../config/roles'
import {calculateAge} from '../../utils/calculations'
import {
 digitsOnly,isValidAadhar,isValidDateString,isValidEmail,
 isValidMark,isValidPan,isValidPhone,isValidPincode,safeUrl,sanitizeText
} from '../../utils/validators'

const MONTH_MAP={
 jan:'01',feb:'02',mar:'03',apr:'04',may:'05',jun:'06',
 jul:'07',aug:'08',sep:'09',oct:'10',nov:'11',dec:'12'
}

const ROLE_ALIASES={
 admin:'admin',
 administrator:'admin',
 head:'head',
 'center head':'head',
 'centre head':'head',
 trainer:'trainer',
 placement:'placement',
 'placement officer':'placement'
}

export function normalizeDateValue(val){
 if(val===undefined||val===null||val==='')return {value:'',error:''}
 if(val instanceof Date&&!Number.isNaN(val.getTime())){
  return {value:val.toISOString().slice(0,10),error:''}
 }
 if(typeof val==='number'&&Number.isFinite(val)){
  if(val<1||val>100000)return {value:'',error:'Invalid Excel date serial.'}
  const iso=new Date(Date.UTC(1899,11,30)+Math.round(val)*86400000).toISOString().slice(0,10)
  return isValidDateString(iso)?{value:iso,error:''}:{value:'',error:'Invalid date.'}
 }
 const s=sanitizeText(val)
 if(!s)return {value:'',error:''}
 if(/^\d{4,5}(\.\d+)?$/.test(s)){
  const serial=Number(s)
  if(serial>=1&&serial<=100000){
   const iso=new Date(Date.UTC(1899,11,30)+Math.round(serial)*86400000).toISOString().slice(0,10)
   if(isValidDateString(iso))return {value:iso,error:''}
  }
 }
 if(/^\d{4}-\d{2}-\d{2}$/.test(s)){
  return isValidDateString(s)?{value:s,error:''}:{value:'',error:'Invalid date.'}
 }
 let m=s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/)
 if(m){
  const iso=`${m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`
  return isValidDateString(iso)?{value:iso,error:''}:{value:'',error:'Invalid date.'}
 }
 m=s.match(/^(\d{1,2})[-\s]([A-Za-z]{3})[-\s](\d{4})$/)
 if(m){
  const mon=MONTH_MAP[m[2].toLowerCase()]
  if(mon){
   const iso=`${m[3]}-${mon}-${m[1].padStart(2,'0')}`
   if(isValidDateString(iso))return {value:iso,error:''}
  }
 }
 return {value:'',error:'Invalid date (use DD-MM-YYYY, DD/MM/YYYY, YYYY-MM-DD, or DD-MMM-YYYY).'}
}

export function normalizePhoneValue(val){
 const s=sanitizeText(val)
 if(!s)return {value:'',error:''}
 let d=digitsOnly(s)
 if(d.length===12&&d.startsWith('91'))d=d.slice(2)
 else if(d.length===11&&d.startsWith('0'))d=d.slice(1)
 if(!isValidPhone(d))return {value:'',error:'Enter a 10-digit phone number.'}
 return {value:d,error:''}
}

export function normalizeYesNoValue(val){
 const s=sanitizeText(val).toLowerCase()
 if(!s)return {value:'',error:''}
 if(['y','yes','1','true'].includes(s))return {value:'Yes',error:''}
 if(['n','no','0','false'].includes(s))return {value:'No',error:''}
 return {value:'',error:'Not in list. Allowed: Yes, No'}
}

export function normalizeDropdownValue(val,options){
 const s=sanitizeText(val)
 if(!s)return {value:'',error:''}
 const hit=options.find(opt=>opt.toLowerCase()===s.toLowerCase())
 if(!hit)return {value:'',error:`Not in list. Allowed: ${options.join(', ')}`}
 return {value:hit,error:''}
}

export function buildMappedObject(rawRow,mapping){
 const obj={}
 mapping.forEach((fieldKey,colIdx)=>{
  if(!fieldKey)return
  obj[fieldKey]=rawRow[colIdx]??''
 })
 return obj
}

export function validatePreviewRows({module,config,rawRows,mapping,options={},context={}}){
 const {cands=[],batches=[],centers=[],funders=[],users=[],courses=[],educationStudents=[],role='admin',profile={}}=context
 const today=new Date().toISOString().slice(0,10)
 const duplicateMode=config.allowUpdate&&options.duplicateMode==='update'?'update':'skip'

 const seenPhones=new Set()
 const seenAadhars=new Set()
 const seenEnr=new Set()
 const seenKeys=new Set()

 return rawRows.map((raw,idx)=>{
  const mapped=buildMappedObject(raw,mapping)
  const normalized={}
  const errors=[]
  const warnings=[]

  for(const f of config.fields){
   if(!Object.prototype.hasOwnProperty.call(mapped,f.k))continue
   const rawVal=mapped[f.k]

   if(f.t==='date'){
    const d=normalizeDateValue(rawVal)
    if(d.error)errors.push(`${f.l}: ${d.error}`)
    else normalized[f.k]=d.value
   }else if(f.k==='phone'||f.k==='whatsapp'||f.k==='contact_no'||f.k==='alternate_contact_no'){
    const ph=normalizePhoneValue(rawVal)
    if(ph.error)errors.push(`${f.l}: ${ph.error}`)
    else normalized[f.k]=ph.value
   }else if(f.options&&f.options.length===2&&f.options.includes('Yes')&&f.options.includes('No')){
    const yn=normalizeYesNoValue(rawVal)
    if(yn.error)errors.push(`${f.l}: ${yn.error}`)
    else normalized[f.k]=yn.value
   }else if(f.k==='role'){
    const s=sanitizeText(rawVal).toLowerCase()
    if(!s)normalized.role=''
    else if(ROLE_ALIASES[s])normalized.role=ROLE_ALIASES[s]
    else errors.push(`Role: Not in list. Allowed: ${Object.keys(ROLE_LABEL).join(', ')}`)
   }else if(f.options){
    const dd=normalizeDropdownValue(rawVal,f.options)
    if(dd.error)errors.push(`${f.l}: ${dd.error}`)
    else normalized[f.k]=dd.value
   }else if(f.t==='number'){
    const s=sanitizeText(rawVal).replace(/,/g,'')
    if(!s){normalized[f.k]='';continue}
    const num=Number(s)
    if(Number.isNaN(num)||num<0||(f.max!=null&&num>f.max)){
     errors.push(f.max!=null?`${f.l}: Enter a value between 0 and ${f.max}`:`${f.l}: Enter a valid non-negative number`)
    }else{
     normalized[f.k]=s
    }
   }else{
    normalized[f.k]=sanitizeText(rawVal)
   }

   if(f.req&&!normalized[f.k]&&!errors.some(e=>e.startsWith(f.l))){
    errors.push(`${f.l} is required`)
   }
  }

  // Module-specific rules mirroring form validators and backend rules
  if(module==='mobilization'){
   if(role==='admin'&&!normalized.center_code&&!options.centerId){
    errors.push('Center is required (select a center above or map Center Code).')
   }else if(role==='admin'&&normalized.center_code){
    const q=normalized.center_code.toLowerCase()
    const cHit=centers.find(c=>c.status!=='Inactive'&&((c.code||'').toLowerCase()===q||(c.name||'').toLowerCase()===q))
    if(!cHit)errors.push(`Center "${normalized.center_code}" not found or Inactive.`)
   }
  }else if(module==='enrollment'){
   if(normalized.dob&&normalized.dob>today)errors.push('Date of Birth cannot be in the future.')
   if(normalized.aadhar){
    const d=digitsOnly(normalized.aadhar)
    if(!isValidAadhar(d))errors.push('Enter a 12-digit Aadhar number.')
    else normalized.aadhar=d
   }
   if(normalized.pan){
    const p=normalized.pan.toUpperCase()
    if(!isValidPan(p))errors.push('PAN format must be ABCDE1234F.')
    else normalized.pan=p
   }
   if(normalized.email&&!isValidEmail(normalized.email))errors.push('Enter a valid email address.')
   if(normalized.phone){
    const cand=cands.find(c=>c.phone===normalized.phone)
    if(!cand)errors.push('No mobilized candidate found with this contact number.')
    else if(cand.interested_join!=='Yes')errors.push('Candidate is not marked Interested to Join = Yes.')
   }
  }else if(module==='training'){
   if(normalized.status==='Dropped'&&!normalized.drop_reason)errors.push('Please enter a reason when status is Dropped.')
   for(const mk of ['pre_marks','mid_marks','post_marks']){
    if(normalized[mk]&&!isValidMark(normalized[mk]))errors.push(`${mk}: Enter a value between 0 and 150.`)
   }
   const enrCand=normalized.enrollment_no?cands.find(c=>(c.enrollment?.enrollment_no||c.enrollment_no)?.toLowerCase()===normalized.enrollment_no.toLowerCase()):null
   if(normalized.enrollment_no&&!enrCand)errors.push(`Enrollment "${normalized.enrollment_no}" not found.`)
   const batch=normalized.batch_no?batches.find(b=>b.batch_no?.toLowerCase()===normalized.batch_no.toLowerCase()):null
   if(normalized.batch_no&&!batch)errors.push(`Batch "${normalized.batch_no}" not found.`)
   if(role==='trainer'&&batch&&batch.trainer_id!==profile.id){
    errors.push('You can only import training marks for your own assigned batches.')
   }
  }else if(module==='placement'){
   if(normalized.evidence_link){
    const u=safeUrl(normalized.evidence_link)
    if(!u)errors.push('Evidence Link must be a valid http:// or https:// URL.')
    else normalized.evidence_link=u
   }
   const enrCand=normalized.enrollment_no?cands.find(c=>(c.enrollment?.enrollment_no||c.enrollment_no)?.toLowerCase()===normalized.enrollment_no.toLowerCase()):null
   if(normalized.enrollment_no&&!enrCand)errors.push(`Enrollment "${normalized.enrollment_no}" not found.`)
   else if(enrCand&&enrCand.training?.status!=='Completed')errors.push('Training status must be Completed before recording placement.')
  }else if(module==='centers'){
   if(normalized.pincode&&!isValidPincode(digitsOnly(normalized.pincode)))errors.push('Pincode must be 6 digits.')
   if(normalized.email&&!isValidEmail(normalized.email))errors.push('Enter a valid email address.')
  }else if(module==='funders'){
   if(normalized.email&&!isValidEmail(normalized.email))errors.push('Enter a valid email address.')
  }else if(module==='users'){
   if(normalized.email&&!isValidEmail(normalized.email))errors.push('Enter a valid email address.')
   if((normalized.role==='head'||normalized.role==='trainer')&&!normalized.center_code){
    errors.push('Center Code is required for Center Head and Trainer.')
   }else if(normalized.center_code){
    const q=normalized.center_code.toLowerCase()
    const cHit=centers.find(c=>c.status!=='Inactive'&&((c.code||'').toLowerCase()===q||(c.name||'').toLowerCase()===q))
    if(!cHit&&(normalized.role==='head'||normalized.role==='trainer')){
     errors.push(`Active Center "${normalized.center_code}" not found.`)
    }
   }
  }else if(module==='education'){
   if(normalized.student_name&&!/^[A-Za-z ]+$/.test(normalized.student_name))errors.push('Student Name must use letters and spaces only.')
   if(normalized.school_no&&!/^[A-Za-z0-9-]+$/.test(normalized.school_no))errors.push('School No must use letters and digits only.')
   if(normalized.gr_no&&!/^[A-Za-z0-9-]+$/.test(normalized.gr_no))errors.push('GR No must use letters and digits only.')
   if(normalized.date_of_birth){
    const age=calculateAge(normalized.date_of_birth)
    if(normalized.date_of_birth>today||age==null||age<2||age>25)errors.push('Student age must be between 2 and 25 years.')
   }
   if(normalized.pincode&&!/^[1-9]\d{5}$/.test(digitsOnly(normalized.pincode)))errors.push('Pincode must be 6 digits and cannot start with 0.')
   if(normalized.contact_no&&!/^[6-9]\d{9}$/.test(normalized.contact_no))errors.push('Contact No must start with 6 to 9.')
   if(normalized.alternate_contact_no){
    if(!/^[6-9]\d{9}$/.test(normalized.alternate_contact_no))errors.push('Alternate Contact No must start with 6 to 9.')
    else if(normalized.alternate_contact_no===normalized.contact_no)errors.push('Alternate Contact No must differ from Contact No.')
   }
   if(normalized.aadhaar_number&&normalized.aadhaar_id_type!=='Not available'){
    const d=digitsOnly(normalized.aadhaar_number)
    if(normalized.aadhaar_id_type==='Enrolment No'&&(d.length<14||d.length>28))errors.push('Enrolment No must be 14 to 28 digits.')
    else if((!normalized.aadhaar_id_type||normalized.aadhaar_id_type==='Aadhaar No')&&d.length!==12)errors.push('Enter a valid 12-digit Aadhaar number.')
    else normalized.aadhaar_number=d
   }
   if(normalized.pre_total_marks&&normalized.pre_obtained_marks&&Number(normalized.pre_obtained_marks)>Number(normalized.pre_total_marks)){
    errors.push('Pre-Test obtained marks cannot exceed total marks.')
   }
   if(normalized.post_total_marks&&normalized.post_obtained_marks&&Number(normalized.post_obtained_marks)>Number(normalized.post_total_marks)){
    errors.push('Post-Test obtained marks cannot exceed total marks.')
   }
  }

  let status=errors.length?'error':'valid'
  let isDuplicate=false

  if(!errors.length){
   if(module==='mobilization'){
    const dup=seenPhones.has(normalized.phone)||cands.some(c=>c.phone===normalized.phone)
    if(dup){isDuplicate=true;status='duplicate';warnings.push('Duplicate phone number (will be skipped).')}
    seenPhones.add(normalized.phone)
   }else if(module==='enrollment'){
    const cand=cands.find(c=>c.phone===normalized.phone)
    const fileDup=seenPhones.has(normalized.phone)||seenAadhars.has(normalized.aadhar)
    const aadharOwner=cands.find(c=>c.enrollment?.aadhar===normalized.aadhar&&c.id!==cand?.id)
    if(aadharOwner){errors.push('Aadhar already belongs to a different candidate.');status='error'}
    else if(fileDup){isDuplicate=true;status='duplicate';warnings.push('Duplicate phone/Aadhar in file (will be skipped).')}
    else if(cand?.enrollment){
     isDuplicate=true
     if(duplicateMode==='update'){status='warning';warnings.push('Will update existing enrollment.')}
     else{status='duplicate';warnings.push('Already enrolled (will be skipped).')}
    }
    seenPhones.add(normalized.phone)
    seenAadhars.add(normalized.aadhar)
   }else if(module==='training'){
    const enrKey=(normalized.enrollment_no||'').toLowerCase()
    const cand=cands.find(c=>c.enrollment?.enrollment_no?.toLowerCase()===enrKey)
    if(seenEnr.has(enrKey)){isDuplicate=true;status='duplicate';warnings.push('Duplicate Enrollment No in file (will be skipped).')}
    else if(cand?.training){
     isDuplicate=true
     if(duplicateMode==='update'){status='warning';warnings.push('Will update existing training record.')}
     else{status='duplicate';warnings.push('Training record exists (will be skipped).')}
    }
    seenEnr.add(enrKey)
   }else if(module==='placement'){
    const enrKey=(normalized.enrollment_no||'').toLowerCase()
    const cand=cands.find(c=>c.enrollment?.enrollment_no?.toLowerCase()===enrKey)
    if(seenEnr.has(enrKey)){isDuplicate=true;status='duplicate';warnings.push('Duplicate Enrollment No in file (will be skipped).')}
    else if(cand?.placement){
     isDuplicate=true
     if(duplicateMode==='update'){status='warning';warnings.push('Will update existing placement record.')}
     else{status='duplicate';warnings.push('Placement record exists (will be skipped).')}
    }
    seenEnr.add(enrKey)
   }else if(module==='centers'){
    const key=(normalized.code||'').toLowerCase()
    const exists=centers.some(c=>(c.code||'').toLowerCase()===key||c.name.toLowerCase()===(normalized.name||'').toLowerCase())
    if(seenKeys.has(key)){isDuplicate=true;status='duplicate';warnings.push('Duplicate center code in file (will be skipped).')}
    else if(exists){isDuplicate=true;if(duplicateMode==='update'){status='warning';warnings.push('Will update existing center.')}else{status='duplicate';warnings.push('Center exists (will be skipped).')}}
    seenKeys.add(key)
   }else if(module==='courses'){
    const key=(normalized.name||'').toLowerCase()
    const exists=courses.some(c=>c.name.toLowerCase()===key||(normalized.code&&c.code?.toLowerCase()===normalized.code.toLowerCase()))
    if(seenKeys.has(key)){isDuplicate=true;status='duplicate';warnings.push('Duplicate course in file (will be skipped).')}
    else if(exists){isDuplicate=true;if(duplicateMode==='update'){status='warning';warnings.push('Will update existing course.')}else{status='duplicate';warnings.push('Course exists (will be skipped).')}}
    seenKeys.add(key)
   }else if(module==='funders'){
    const key=(normalized.name||'').toLowerCase()
    const exists=funders.some(f=>f.name.toLowerCase()===key)
    if(seenKeys.has(key)){isDuplicate=true;status='duplicate';warnings.push('Duplicate funder in file (will be skipped).')}
    else if(exists){isDuplicate=true;if(duplicateMode==='update'){status='warning';warnings.push('Will update existing funder.')}else{status='duplicate';warnings.push('Funder exists (will be skipped).')}}
    seenKeys.add(key)
   }else if(module==='users'){
    const key=(normalized.email||'').toLowerCase()
    const exists=users.some(u=>u.email?.toLowerCase()===key)
    if(seenKeys.has(key)){isDuplicate=true;status='duplicate';warnings.push('Duplicate email in file (will be skipped).')}
    else if(exists){isDuplicate=true;if(duplicateMode==='update'){status='warning';warnings.push('Will update existing user.')}else{status='duplicate';warnings.push('User email exists (will be skipped).')}}
    seenKeys.add(key)
   }else if(module==='education'){
    const grKey=(normalized.gr_no||'').toLowerCase()
    const aaKey=normalized.aadhaar_number||''
    const dupGr=grKey&&(seenKeys.has(`gr:${grKey}`)||educationStudents.some(s=>s.center_id===profile.center_id&&s.gr_no?.toLowerCase()===grKey))
    const dupAa=aaKey&&(seenAadhars.has(aaKey)||educationStudents.some(s=>digitsOnly(s.aadhaar_number)===aaKey))
    if(dupGr||dupAa){isDuplicate=true;status='duplicate';warnings.push('Duplicate GR No or Aadhaar (will be skipped).')}
    if(grKey)seenKeys.add(`gr:${grKey}`)
    if(aaKey)seenAadhars.add(aaKey)
    if(!errors.length&&!isDuplicate&&(!normalized.school_no||!normalized.gr_no||!normalized.class_selected||!normalized.gender||!normalized.date_of_birth||!normalized.present_address||!normalized.permanent_address||!normalized.contact_no)){
     status='warning'
     warnings.push('Incomplete mandatory details; will be saved as Draft.')
    }
   }
  }

  return {
   row:idx+1,
   status,
   isDuplicate,
   payload:normalized,
   errors,
   warnings
  }
 })
}
