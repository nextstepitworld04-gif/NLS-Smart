export const PHONE_RE=/^[0-9]{10}$/
export const AADHAR_RE=/^[0-9]{12}$/
export const PAN_RE=/^[A-Z]{5}[0-9]{4}[A-Z]$/
export const PINCODE_RE=/^[0-9]{6}$/
export const EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const DATE_RE=/^\d{4}-\d{2}-\d{2}$/
export const MASKED_AADHAR_RE=/^(?:[Xx*]{4}[\s-]?[Xx*]{4}[\s-]?\d{4}|[Xx*]{4,}\d{4})$/
export const MASKED_PAN_RE=/^[Xx*]{6}[A-Za-z0-9]{4}$/

export function isMaskedAadhar(v){
 const s=String(v??'').trim()
 return Boolean(s&&MASKED_AADHAR_RE.test(s))
}

export function isMaskedPan(v){
 const s=String(v??'').trim()
 return Boolean(s&&MASKED_PAN_RE.test(s))
}

export function digitsOnly(v){
 return String(v??'').replace(/\D/g,'')
}

export function sanitizeText(v){
 if(v===undefined||v===null)return v
 return String(v).replace(/[\u0000-\u001F\u007F]/g,' ').replace(/\s+/g,' ').trim()
}

export function safeUrl(value){
 const raw=sanitizeText(value)
 if(!raw)return null
 try{
  const parsed=new URL(raw)
  if(parsed.protocol==='http:'||parsed.protocol==='https:')return parsed.href
  return null
 }catch{
  return null
 }
}

export function maskAadhar(value,show=false){
 const raw=sanitizeText(value)
 if(!raw)return '–'
 if(show)return raw
 const digits=digitsOnly(raw)
 if(!digits)return '–'
 return `XXXX XXXX ${digits.slice(-4)}`
}

export function maskPan(value,show=false){
 const raw=sanitizeText(value)
 if(!raw)return '–'
 if(show||raw.length<=4)return raw
 return `XXXXXX${raw.slice(-4)}`
}

export function isValidPhone(v){return PHONE_RE.test(sanitizeText(v||''))}
export function isValidAadhar(v){return AADHAR_RE.test(sanitizeText(v||''))}
export function isValidPan(v){return PAN_RE.test(sanitizeText(v||''))}
export function isValidPincode(v){return PINCODE_RE.test(sanitizeText(v||''))}
export function isValidEmail(v){return EMAIL_RE.test(sanitizeText(v||''))}

export function isValidDateString(v){
 const s=sanitizeText(v||'')
 if(!DATE_RE.test(s))return false
 const dt=new Date(`${s}T00:00:00Z`)
 return !Number.isNaN(dt.getTime())&&dt.toISOString().slice(0,10)===s
}

export function isValidMark(v){
 if(v===''||v==null)return true
 const n=Number(v)
 return !Number.isNaN(n)&&n>=0&&n<=150
}

export function validateField(f,val){
 const v=sanitizeText(val??'')
 if(f.req&&!v)return `${f.l} is required`
 if(!v)return ''
 if(f.maxLen!=null&&v.length>f.maxLen)return `${f.l} cannot exceed ${f.maxLen} characters`
 if(f.k==='evidence_link'&&!safeUrl(v))return 'Enter a valid http:// or https:// URL'
 if(f.p&&!new RegExp(`^(?:${f.p})$`).test(v))return f.hint||`Enter a valid ${f.l.toLowerCase()}`
 if(f.t==='email'&&!isValidEmail(v))return 'Enter a valid email address'
 if(f.t==='date'&&!isValidDateString(v))return `Enter a valid ${f.l.toLowerCase()}`
 if(f.t==='number'){
  const num=Number(v)
  if(Number.isNaN(num)||num<0||(f.max!=null&&num>f.max))return f.max!=null?`Enter a value between 0 and ${f.max}`:'Enter a valid non-negative number'
 }
 return ''
}

const EDU_SKILL_FIELDS=[
 'reading','writing','speaking','confidence','understanding','critical_thinking'
]

export const ALLOWED_FIELDS={
 candidate:[
  'center_id','mobilization_date','name','phone','whatsapp',
  'category','qualification','location','remarks','interest_type',
  'course_interest','source','referred_by','interested_join','remark2'
 ],
 enrollment:[
  'candidate_id','enrollment_no','funder_id','gender','address',
  'location','phone','whatsapp','email','aadhar','pan',
  'qualification','specialization','dob','annual_income','guardian_occupation'
 ],
 training:[
  'candidate_id','batch_id','status','drop_reason',
  'pre_marks','mid_marks','post_marks','certificate'
 ],
 batch:[
  'batch_no','course_id','center_id','trainer_id','start_date','end_date','status'
 ],
 placement:[
  'candidate_id','status','company','designation','joining_date','salary',
  'fu1_date','fu1_remarks','fu2_date','fu2_remarks','fu3_date','fu3_remarks',
  'evidence_proof','evidence_link'
 ],
 centers:[
  'name','code','address','city','district','state','pincode',
  'phone','email','center_head_id','status'
 ],
 courses:['name','code','duration','description','status'],
 funders:['name','contact_person','phone','email','status'],
 user:['full_name','role','center_id','status','email','phone'],
 education:[
  'center_id','school_no','gr_no','application_date','class_selected',
  'student_name','gender','date_of_birth','birth_certificate_available',
  'place_of_birth','caste_category','religion','religion_other',
  'aadhaar_id_type','aadhaar_number','disability_category',
  'disability_certificate_available','present_address','permanent_address',
  'state','district','pincode','contact_no','alternate_contact_no',
  'mother_name','mother_occupation','mother_occupation_other',
  'father_name','father_occupation','father_occupation_other',
  'number_of_siblings','siblings_going_to_school','family_monthly_income',
  'pre_total_marks','pre_obtained_marks','pre_reading','pre_writing',
  'pre_speaking','pre_confidence','pre_understanding','pre_critical_thinking',
  'pre_teacher_remarks','post_total_marks','post_obtained_marks',
  'post_reading','post_writing','post_speaking','post_confidence',
  'post_understanding','post_critical_thinking','post_teacher_remarks',
  'overall_performance_remarks',
  'guardian_consent_given','guardian_consent_date','consent_recorded_by'
 ]
}

const MAX_LENGTHS={
 default:120,
 id:64,
 name:100,
 full_name:100,
 student_name:80,
 school_no:20,
 gr_no:20,
 code:30,
 batch_no:30,
 address:250,
 present_address:250,
 permanent_address:250,
 remarks:500,
 remark2:500,
 drop_reason:500,
 fu1_remarks:500,
 fu2_remarks:500,
 fu3_remarks:500,
 pre_teacher_remarks:500,
 post_teacher_remarks:500,
 overall_performance_remarks:1000,
 description:1000,
 evidence_link:500,
 email:120,
 consent_recorded_by:100
}

function getMaxLen(k){
 if(MAX_LENGTHS[k]!=null)return MAX_LENGTHS[k]
 if(k.endsWith('_id'))return MAX_LENGTHS.id
 return MAX_LENGTHS.default
}

export function validateServicePayload(recordType,payload,{isUpdate=false,isDraft=false}={}){
 if(!payload||typeof payload!=='object'||Array.isArray(payload)){
  return {data:null,error:'Invalid request data.'}
 }
 const allowed=ALLOWED_FIELDS[recordType]
 if(!allowed){
  return {data:null,error:'Unsupported record type.'}
 }

 const allowedSet=new Set(allowed)
 const extraKeys=Object.keys(payload).filter(k=>!allowedSet.has(k))
 if(extraKeys.length){
  return {data:null,error:'Unexpected fields are not allowed.'}
 }

 const sanitized={}
 for(const k of Object.keys(payload)){
  const val=payload[k]
  if(typeof val==='string'){
   const clean=sanitizeText(val)
   const maxLen=getMaxLen(k)
   if(clean.length>maxLen){
    return {data:null,error:`Field ${k} exceeds maximum length of ${maxLen} characters.`}
   }
   sanitized[k]=clean
  }else{
   sanitized[k]=val
  }
 }

 const today=new Date().toISOString().slice(0,10)
 const has=(k)=>sanitized[k]!==undefined&&sanitized[k]!==null&&sanitized[k]!==''

 if(recordType==='candidate'){
  if(!isUpdate){
   if(!has('name'))return {data:null,error:'Candidate Name is required.'}
   if(!has('phone'))return {data:null,error:'Contact No. is required.'}
   if(!has('mobilization_date'))return {data:null,error:'Mobilization Date is required.'}
  }
  if(has('phone')&&!isValidPhone(sanitized.phone))return {data:null,error:'Enter a 10-digit phone number'}
  if(has('whatsapp')&&!isValidPhone(sanitized.whatsapp))return {data:null,error:'Enter a 10-digit phone number'}
  if(has('mobilization_date')&&!isValidDateString(sanitized.mobilization_date))return {data:null,error:'Enter a valid mobilization date.'}
 }else if(recordType==='enrollment'){
  if(!isUpdate){
   if(!has('candidate_id'))return {data:null,error:'Candidate is required.'}
   if(!has('dob'))return {data:null,error:'Date of Birth is required.'}
   if(!has('aadhar'))return {data:null,error:'Aadhar No. is required.'}
   if(!has('address'))return {data:null,error:'Address is required.'}
  }
  if(has('dob')){
   if(!isValidDateString(sanitized.dob)||sanitized.dob>today)return {data:null,error:'Enter a valid Date of Birth.'}
  }
  if(has('aadhar')&&!(isUpdate&&isMaskedAadhar(sanitized.aadhar))&&!isValidAadhar(sanitized.aadhar))return {data:null,error:'Enter a 12-digit Aadhar number'}
  if(has('pan')&&!(isUpdate&&isMaskedPan(sanitized.pan))&&!isValidPan(sanitized.pan))return {data:null,error:'Format: ABCDE1234F'}
  if(has('phone')&&!isValidPhone(sanitized.phone))return {data:null,error:'Enter a 10-digit phone number'}
  if(has('whatsapp')&&!isValidPhone(sanitized.whatsapp))return {data:null,error:'Enter a 10-digit phone number'}
  if(has('email')&&!isValidEmail(sanitized.email))return {data:null,error:'Enter a valid email address'}
  if(has('annual_income')&&(Number.isNaN(Number(sanitized.annual_income))||Number(sanitized.annual_income)<0)){
   return {data:null,error:'Enter a valid non-negative number'}
  }
 }else if(recordType==='training'){
  if(!isUpdate&&!has('candidate_id'))return {data:null,error:'Candidate is required.'}
  for(const mk of ['pre_marks','mid_marks','post_marks']){
   if(has(mk)&&!isValidMark(sanitized[mk]))return {data:null,error:'Enter a value between 0 and 150'}
  }
  if(sanitized.status==='Dropped'&&!has('drop_reason')){
   return {data:null,error:'Please enter a reason when status is Dropped'}
  }
 }else if(recordType==='batch'){
  if(!isUpdate){
   if(!has('batch_no'))return {data:null,error:'Batch No is required.'}
   if(!has('course_id'))return {data:null,error:'Course is required.'}
   if(!has('start_date'))return {data:null,error:'Start Date is required.'}
   if(!has('end_date'))return {data:null,error:'End Date is required.'}
  }
  if(has('start_date')&&!isValidDateString(sanitized.start_date))return {data:null,error:'Enter a valid Start Date.'}
  if(has('end_date')&&!isValidDateString(sanitized.end_date))return {data:null,error:'Enter a valid End Date.'}
  if(has('start_date')&&has('end_date')&&sanitized.end_date<sanitized.start_date){
   return {data:null,error:'End Date must be on or after Start Date'}
  }
 }else if(recordType==='placement'){
  if(!isUpdate&&!has('candidate_id'))return {data:null,error:'Candidate is required.'}
  if(has('salary')&&(Number.isNaN(Number(sanitized.salary))||Number(sanitized.salary)<0)){
   return {data:null,error:'Enter a valid non-negative number'}
  }
  for(const dk of ['joining_date','fu1_date','fu2_date','fu3_date']){
   if(has(dk)&&!isValidDateString(sanitized[dk]))return {data:null,error:`Enter a valid ${dk.replace('_',' ')}.`}
  }
  if(has('evidence_link')){
   const normalized=safeUrl(sanitized.evidence_link)
   if(!normalized)return {data:null,error:'Enter a valid http:// or https:// URL'}
   sanitized.evidence_link=normalized
  }
 }else if(recordType==='centers'){
  if(!isUpdate){
   if(!has('name'))return {data:null,error:'Center Name is required.'}
   if(!has('code'))return {data:null,error:'Short Code is required.'}
   if(!has('address'))return {data:null,error:'Address is required.'}
  }
  if(has('pincode')&&!isValidPincode(sanitized.pincode))return {data:null,error:'Enter a 6-digit pincode'}
  if(has('phone')&&!isValidPhone(sanitized.phone))return {data:null,error:'Enter a 10-digit phone number'}
  if(has('email')&&!isValidEmail(sanitized.email))return {data:null,error:'Enter a valid email address'}
 }else if(recordType==='courses'){
  if(!isUpdate&&!has('name'))return {data:null,error:'Course Name is required.'}
  if(has('duration')&&(Number.isNaN(Number(sanitized.duration))||Number(sanitized.duration)<0)){
   return {data:null,error:'Enter a valid non-negative number'}
  }
 }else if(recordType==='funders'){
  if(!isUpdate&&!has('name'))return {data:null,error:'Funder Name is required.'}
  if(has('phone')&&!isValidPhone(sanitized.phone))return {data:null,error:'Enter a 10-digit phone number'}
  if(has('email')&&!isValidEmail(sanitized.email))return {data:null,error:'Enter a valid email address'}
 }else if(recordType==='user'){
  if(!isUpdate){
   if(!has('full_name'))return {data:null,error:'Full Name is required.'}
   if(!has('role'))return {data:null,error:'Role is required.'}
  }
  if(has('role')&&!['admin','head','trainer','placement'].includes(sanitized.role)){
   return {data:null,error:'Invalid role selected.'}
  }
  if(has('phone')&&!isValidPhone(sanitized.phone))return {data:null,error:'Enter a 10-digit phone number'}
  if(has('email')&&!isValidEmail(sanitized.email))return {data:null,error:'Enter a valid email address'}
 }else if(recordType==='education'){
  if(has('school_no')&&!/^[A-Za-z0-9-]+$/.test(sanitized.school_no))return {data:null,error:'Use letters and digits only (max 20 characters).'}
  if(has('gr_no')&&!/^[A-Za-z0-9-]+$/.test(sanitized.gr_no))return {data:null,error:'Use letters and digits only (max 20 characters).'}
  if(has('student_name')&&!/^[A-Za-z ]+$/.test(sanitized.student_name))return {data:null,error:'Use letters and spaces only (max 80 characters).'}
  if(has('application_date')&&(!isValidDateString(sanitized.application_date)||sanitized.application_date>today)){
   return {data:null,error:'Application Date cannot be in the future.'}
  }
  if(has('date_of_birth')&&(!isValidDateString(sanitized.date_of_birth)||sanitized.date_of_birth>today)){
   return {data:null,error:'Date of Birth cannot be in the future.'}
  }
  if(has('pincode')&&!/^[1-9]\d{5}$/.test(sanitized.pincode))return {data:null,error:'Pincode must be 6 digits and cannot start with 0.'}
  if(has('contact_no')&&!/^[6-9]\d{9}$/.test(digitsOnly(sanitized.contact_no))){
   return {data:null,error:'Enter a 10-digit mobile number starting with 6 to 9.'}
  }
  if(has('alternate_contact_no')&&!/^[6-9]\d{9}$/.test(digitsOnly(sanitized.alternate_contact_no))){
   return {data:null,error:'Alternate Contact No must be a 10-digit number starting with 6 to 9.'}
  }
  if(has('aadhaar_number')){
   if(!(isUpdate&&isMaskedAadhar(sanitized.aadhaar_number))){
    const d=digitsOnly(sanitized.aadhaar_number)
    const idType=sanitized.aadhaar_id_type||'Aadhaar No'
    if(idType==='Enrolment No'&&(d.length<14||d.length>28)){
     return {data:null,error:'Enrolment No must be 14 to 28 digits.'}
    }
    if(idType==='Aadhaar No'&&d.length!==12){
     return {data:null,error:'Enter a valid 12-digit Aadhaar number.'}
    }
    sanitized.aadhaar_number=d
   }
  }
  if(has('number_of_siblings')){
   const sib=Number(sanitized.number_of_siblings)
   if(!Number.isInteger(sib)||sib<0||sib>15)return {data:null,error:'Number of siblings must be a whole number between 0 and 15.'}
  }
  if(has('family_monthly_income')){
   const inc=Number(sanitized.family_monthly_income)
   if(!Number.isInteger(inc)||inc<0)return {data:null,error:'Income must be a whole number (0 or more).'}
  }
  for(const prefix of ['pre','post']){
   const totKey=`${prefix}_total_marks`
   const obtKey=`${prefix}_obtained_marks`
   if(has(totKey)&&(Number.isNaN(Number(sanitized[totKey]))||Number(sanitized[totKey])<=0)){
    return {data:null,error:'Total marks must be greater than 0.'}
   }
   if(has(obtKey)){
    const obt=Number(sanitized[obtKey])
    if(Number.isNaN(obt)||obt<0)return {data:null,error:'Obtained marks must be 0 or more.'}
    if(has(totKey)&&obt>Number(sanitized[totKey])){
     return {data:null,error:`Obtained marks cannot exceed total marks (${sanitized[totKey]}).`}
    }
   }
   for(const sk of EDU_SKILL_FIELDS){
    const key=`${prefix}_${sk}`
    if(has(key)){
     const lvl=Number(sanitized[key])
     if(!Number.isInteger(lvl)||lvl<1||lvl>5)return {data:null,error:'Skill rating must be between 1 and 5.'}
    }
   }
  }
  if(!isDraft&&!isUpdate&&!has('student_name')){
   return {data:null,error:'Student Name is required.'}
  }
  if(sanitized.guardian_consent_given!==undefined&&typeof sanitized.guardian_consent_given!=='boolean'){
   return {data:null,error:'Invalid guardian consent value.'}
  }
  if(has('guardian_consent_date')&&(!isValidDateString(sanitized.guardian_consent_date)||sanitized.guardian_consent_date>today)){
   return {data:null,error:'Guardian consent date cannot be in the future.'}
  }
  if(!isDraft&&!isUpdate&&sanitized.guardian_consent_given!==true){
   return {data:null,error:'Guardian consent confirmation is required.'}
  }
 }

 return {data:sanitized,error:null}
}
