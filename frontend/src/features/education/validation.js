import {calculateAge} from '../../utils/calculations'
import {todayISO} from '../../utils/dates'
import {EDUCATION_SKILLS} from '../../utils/education'

const has=v=>v!==undefined&&v!==null&&String(v).trim()!==''
const digitsOnly=v=>String(v||'').replace(/\D/g,'')

export function formatSpacedDigits(raw,maxLen){
 const d=digitsOnly(raw).slice(0,maxLen)
 return d.replace(/(\d{4})(?=\d)/g,'$1 ')
}

export function validateStep1(v){
 const err={}
 const today=todayISO()

 if(!has(v.school_no))err.school_no='School No is required.'
 else if(!/^[A-Za-z0-9-]+$/.test(String(v.school_no).trim())||String(v.school_no).trim().length>20){
  err.school_no='Use letters and digits only (max 20 characters).'
 }

 if(!has(v.gr_no))err.gr_no='GR No is required.'
 else if(!/^[A-Za-z0-9-]+$/.test(String(v.gr_no).trim())||String(v.gr_no).trim().length>20){
  err.gr_no='Use letters and digits only (max 20 characters).'
 }

 if(!has(v.application_date))err.application_date='Application Date is required.'
 else if(v.application_date>today)err.application_date='Application Date cannot be in the future.'

 if(!has(v.class_selected))err.class_selected='Please select a class.'

 if(!has(v.student_name))err.student_name='Student Name is required.'
 else if(!/^[A-Za-z ]+$/.test(String(v.student_name).trim())||String(v.student_name).trim().length>80){
  err.student_name='Use letters and spaces only (max 80 characters).'
 }

 if(!has(v.gender))err.gender='Gender is required.'

 if(!has(v.date_of_birth))err.date_of_birth='Date of Birth is required.'
 else if(v.date_of_birth>today)err.date_of_birth='Date of Birth cannot be in the future.'
 else{
  const age=calculateAge(v.date_of_birth)
  if(age==null||age<2||age>25)err.date_of_birth='Student age must be between 2 and 25 years.'
 }

 if(v.religion==='Other'&&!has(v.religion_other)){
  err.religion_other='Please specify the religion.'
 }

 const idType=v.aadhaar_id_type||'Aadhaar No'
 const isMaskedId=/^(?:[Xx*]{4}[\s-]?[Xx*]{4}[\s-]?\d{4}|[Xx*]{4,}\d{4})$/.test(String(v.aadhaar_number||'').trim())
 if(!isMaskedId){
  if(idType==='Aadhaar No'){
   const d=digitsOnly(v.aadhaar_number)
   if(d.length!==12)err.aadhaar_number='Enter a valid 12-digit Aadhaar number.'
  }else if(idType==='Enrolment No'){
   const d=digitsOnly(v.aadhaar_number)
   if(d.length<14||d.length>28)err.aadhaar_number='Enrolment No must be 14 to 28 digits.'
  }
 }

 const dis=v.disability_category||'None'
 if(dis!=='None'&&!has(v.disability_certificate_available)){
  err.disability_certificate_available='Please specify if a disability certificate is available.'
 }

 return err
}

export function validateStep2(v){
 const err={}

 if(!has(v.present_address))err.present_address='Present Address is required.'
 else if(String(v.present_address).length>250)err.present_address='Present Address cannot exceed 250 characters.'

 if(!has(v.permanent_address))err.permanent_address='Permanent Address is required.'
 else if(String(v.permanent_address).length>250)err.permanent_address='Permanent Address cannot exceed 250 characters.'

 if(has(v.pincode)&&!/^[1-9]\d{5}$/.test(String(v.pincode).trim())){
  err.pincode='Pincode must be 6 digits and cannot start with 0.'
 }

 const cNo=digitsOnly(v.contact_no)
 if(!cNo)err.contact_no='Contact No is required.'
 else if(!/^[6-9]\d{9}$/.test(cNo))err.contact_no='Enter a 10-digit mobile number starting with 6 to 9.'

 if(has(v.alternate_contact_no)){
  const aNo=digitsOnly(v.alternate_contact_no)
  if(!/^[6-9]\d{9}$/.test(aNo))err.alternate_contact_no='Alternate Contact No must be a 10-digit number starting with 6 to 9.'
  else if(aNo===cNo)err.alternate_contact_no='Alternate Contact No must be different from Contact No.'
 }

 if(v.mother_occupation==='Other'&&!has(v.mother_occupation_other)){
  err.mother_occupation_other='Please specify mother occupation.'
 }
 if(v.father_occupation==='Other'&&!has(v.father_occupation_other)){
  err.father_occupation_other='Please specify father occupation.'
 }

 if(has(v.number_of_siblings)){
  const n=Number(v.number_of_siblings)
  if(!Number.isInteger(n)||n<0||n>15)err.number_of_siblings='Number of siblings must be a whole number between 0 and 15.'
 }

 if(has(v.family_monthly_income)){
  const inc=Number(v.family_monthly_income)
  if(!Number.isInteger(inc)||inc<0)err.family_monthly_income='Income must be a whole number (0 or more).'
 }

 return err
}

function validateAssessment(v,prefix){
 const err={}
 const totKey=`${prefix}_total_marks`
 const obtKey=`${prefix}_obtained_marks`
 const remKey=`${prefix}_teacher_remarks`
 const hasMarks=has(v[totKey])||has(v[obtKey])
 const anySkill=EDUCATION_SKILLS.some(([k])=>has(v[`${prefix}_${k}`]))

 if(hasMarks||anySkill){
  const tot=Number(v[totKey])
  if(!has(v[totKey])||Number.isNaN(tot)||tot<=0){
   err[totKey]='Total marks must be greater than 0.'
  }
  const rawObt=String(v[obtKey]??'').trim()
  const obt=Number(rawObt)
  if(!has(v[obtKey])||Number.isNaN(obt)||obt<0){
   err[obtKey]='Obtained marks must be 0 or more.'
  }else if(!/^\d+(\.\d)?$/.test(rawObt)){
   err[obtKey]='Allow at most one decimal place.'
  }else if(!Number.isNaN(tot)&&tot>0&&obt>tot){
   err[obtKey]=`Obtained marks cannot exceed total marks (${tot}).`
  }

  EDUCATION_SKILLS.forEach(([k,label])=>{
   if(!has(v[`${prefix}_${k}`])){
    err[`${prefix}_${k}`]=`Please select a rating for ${label}.`
   }
  })
 }

 if(has(v[remKey])&&String(v[remKey]).length>500){
  err[remKey]='Remarks cannot exceed 500 characters.'
 }

 return err
}

export function validateStep3(v){
 return validateAssessment(v,'pre')
}

export function validateStep4(v){
 const err=validateAssessment(v,'post')
 const today=todayISO()
 if(has(v.overall_performance_remarks)&&String(v.overall_performance_remarks).length>1000){
  err.overall_performance_remarks='Overall remarks cannot exceed 1000 characters.'
 }
 if(v.guardian_consent_given!==true){
  err.guardian_consent_given='Please confirm guardian consent has been obtained.'
 }
 if(!has(v.guardian_consent_date)){
  err.guardian_consent_date='Consent date is required.'
 }else if(v.guardian_consent_date>today){
  err.guardian_consent_date='Consent date cannot be in the future.'
 }
 return err
}

export function validateStep(step,v){
 if(step===1)return validateStep1(v)
 if(step===2)return validateStep2(v)
 if(step===3)return validateStep3(v)
 return validateStep4(v)
}
