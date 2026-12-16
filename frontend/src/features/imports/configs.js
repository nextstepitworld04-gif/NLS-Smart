import {YES_NO} from '../../config/constants'
import {ROLE_LABEL} from '../../config/roles'
import {EDUCATION_SKILLS,SKILL_LEVELS} from '../../utils/education'
import {
 AADHAAR_TYPE_OPTIONS,CASTE_OPTIONS,CLASS_OPTIONS,DISABILITY_OPTIONS,
 FATHER_OCCUPATION_OPTIONS,GENDER_OPTIONS,INDIAN_STATES,
 MOTHER_OCCUPATION_OPTIONS,RELIGION_OPTIONS
} from '../education/constants'
import {getEnrollmentSections} from '../enrollment/fields'
import {getMobilizationSections} from '../mobilization/fields'
import {getPlacementSections} from '../placement/fields'
import {getCenterSections,getCourseSections,getFunderSections,getUserSections} from '../setup/fields'
import {getTrainingSections} from '../training/fields'

const ALIASES={
 name:['Candidate Name','Full Name','Name'],
 full_name:['Full Name','Name','User Name'],
 student_name:['Student Name','Name'],
 phone:['Contact No.','Contact No','Mobile','Phone','Phone No'],
 whatsapp:['WhatsApp / Call No.','WhatsApp No.','WhatsApp'],
 contact_no:['Contact No','Phone','Mobile','Parent Phone'],
 alternate_contact_no:['Alternate Contact No','Alt Phone'],
 enrollment_no:['Enrollment No','Enrollment No.','Enrollment Number'],
 batch_no:['Batch No','Batch','Batch Number'],
 center_code:['Center Code','Centre Code','Center','Centre'],
 funder:['Funder Name','Funder'],
 dob:['Date of Birth','DOB'],
 date_of_birth:['Date of Birth','DOB'],
 aadhar:['Aadhar No.','Aadhaar','Aadhaar No','Aadhar'],
 aadhaar_number:['Aadhaar Number','Aadhaar No','Aadhar'],
 pan:['PAN No.','PAN'],
 gr_no:['GR No','GR Number'],
 school_no:['School No','School Number'],
 mobilization_date:['Mobilization Date','Date'],
 application_date:['Application Date'],
 joining_date:['Joining Date'],
 email:['E-mail ID','Email','Google Email'],
 course_interest:['Interested in Which Course?','Course','Course Interest'],
 interested_join:['Interested to Join?','Interested'],
 interest_type:['Interested in Job/Training','Interest Type'],
 evidence_link:['Evidence Link','Proof Link']
}

function normalizeOpts(opts){
 if(!opts)return null
 return opts.map(o=>typeof o==='object'?String(o.l??o.v):String(o))
}

function flattenFormSections(sections,overrides={}){
 const out=[]
 for(const sec of sections){
  for(const f of sec.fields){
   if(f.ro&&!overrides[f.k])continue
   const ov=overrides[f.k]||{}
   if(ov.skip)continue
   const key=ov.k||f.k
   const options=ov.options!==undefined?ov.options:normalizeOpts(f.o)
   out.push({
    k:key,
    l:ov.l||f.l,
    t:ov.t||f.t||'text',
    req:ov.req!==undefined?ov.req:!!f.req,
    p:ov.p!==undefined?ov.p:f.p,
    hint:ov.hint||f.hint,
    max:ov.max!==undefined?ov.max:f.max,
    options,
    format:ov.format||(options?`One of: ${options.join(', ')}`:ov.t==='date'||f.t==='date'?'DD-MM-YYYY or YYYY-MM-DD':f.t==='tel'?'10 digits':f.t==='number'?'Number':f.t==='email'?'Email':'Text'),
    aliases:ALIASES[key]||[ov.l||f.l]
   })
  }
 }
 return out
}

function buildEducationFields(){
 const fields=[
  {k:'school_no',l:'School No',t:'text',req:false,format:'Letters/digits, max 20',aliases:ALIASES.school_no},
  {k:'gr_no',l:'GR No',t:'text',req:false,format:'Letters/digits, max 20',aliases:ALIASES.gr_no},
  {k:'application_date',l:'Application Date',t:'date',req:false,format:'DD-MM-YYYY or YYYY-MM-DD',aliases:ALIASES.application_date},
  {k:'class_selected',l:'Class Selected',t:'text',req:false,options:CLASS_OPTIONS,format:`One of: ${CLASS_OPTIONS.join(', ')}`,aliases:['Class','Class Selected']},
  {k:'student_name',l:'Student Name',t:'text',req:true,format:'Letters and spaces (max 80)',aliases:ALIASES.student_name},
  {k:'gender',l:'Gender',t:'text',req:false,options:GENDER_OPTIONS,format:`One of: ${GENDER_OPTIONS.join(', ')}`,aliases:['Gender']},
  {k:'date_of_birth',l:'Date of Birth',t:'date',req:false,format:'DD-MM-YYYY or YYYY-MM-DD (age 2-25)',aliases:ALIASES.date_of_birth},
  {k:'birth_certificate_available',l:'Birth Certificate Available',t:'text',req:false,options:YES_NO,format:'Yes or No',aliases:['Birth Certificate Available']},
  {k:'place_of_birth',l:'Place of Birth',t:'text',req:false,format:'Text',aliases:['Place of Birth']},
  {k:'caste_category',l:'Caste Category',t:'text',req:false,options:CASTE_OPTIONS,format:`One of: ${CASTE_OPTIONS.join(', ')}`,aliases:['Caste Category']},
  {k:'religion',l:'Religion',t:'text',req:false,options:RELIGION_OPTIONS,format:`One of: ${RELIGION_OPTIONS.join(', ')}`,aliases:['Religion']},
  {k:'religion_other',l:'Specify Religion',t:'text',req:false,format:'Text',aliases:['Specify Religion']},
  {k:'aadhaar_id_type',l:'Aadhaar Status',t:'text',req:false,options:AADHAAR_TYPE_OPTIONS,format:`One of: ${AADHAAR_TYPE_OPTIONS.join(', ')}`,aliases:['Aadhaar Status']},
  {k:'aadhaar_number',l:'Aadhaar Number',t:'text',req:false,format:'12 digits (or 14-28 for Enrolment No)',aliases:ALIASES.aadhaar_number},
  {k:'disability_category',l:'Disability Category',t:'text',req:false,options:DISABILITY_OPTIONS,format:`One of: ${DISABILITY_OPTIONS.join(', ')}`,aliases:['Disability Category']},
  {k:'disability_certificate_available',l:'Disability Certificate Available',t:'text',req:false,options:YES_NO,format:'Yes or No',aliases:['Disability Certificate Available']},
  {k:'present_address',l:'Present Address',t:'text',req:false,format:'Text (max 250)',aliases:['Present Address']},
  {k:'permanent_address',l:'Permanent Address',t:'text',req:false,format:'Text (max 250)',aliases:['Permanent Address']},
  {k:'state',l:'State',t:'text',req:false,options:INDIAN_STATES,format:'Indian State name',aliases:['State']},
  {k:'district',l:'District',t:'text',req:false,format:'District name',aliases:['District']},
  {k:'pincode',l:'Pincode',t:'tel',req:false,format:'6 digits (cannot start with 0)',aliases:['Pincode']},
  {k:'contact_no',l:'Contact No',t:'tel',req:false,format:'10 digits starting with 6-9',aliases:ALIASES.contact_no},
  {k:'alternate_contact_no',l:'Alternate Contact No',t:'tel',req:false,format:'10 digits starting with 6-9',aliases:ALIASES.alternate_contact_no},
  {k:'mother_name',l:'Mother Name',t:'text',req:false,format:'Text',aliases:['Mother Name']},
  {k:'mother_occupation',l:'Mother Occupation',t:'text',req:false,options:MOTHER_OCCUPATION_OPTIONS,format:`One of: ${MOTHER_OCCUPATION_OPTIONS.join(', ')}`,aliases:['Mother Occupation']},
  {k:'mother_occupation_other',l:'Specify Mother Occupation',t:'text',req:false,format:'Text',aliases:['Specify Mother Occupation']},
  {k:'father_name',l:'Father Name',t:'text',req:false,format:'Text',aliases:['Father Name']},
  {k:'father_occupation',l:'Father Occupation',t:'text',req:false,options:FATHER_OCCUPATION_OPTIONS,format:`One of: ${FATHER_OCCUPATION_OPTIONS.join(', ')}`,aliases:['Father Occupation']},
  {k:'father_occupation_other',l:'Specify Father Occupation',t:'text',req:false,format:'Text',aliases:['Specify Father Occupation']},
  {k:'number_of_siblings',l:'No of Siblings',t:'number',req:false,max:15,format:'Whole number 0-15',aliases:['No of Siblings']},
  {k:'siblings_going_to_school',l:'Siblings Going to School',t:'text',req:false,options:YES_NO,format:'Yes or No',aliases:['Siblings Going to School']},
  {k:'family_monthly_income',l:'Total Family Monthly Income',t:'number',req:false,format:'Whole number >= 0',aliases:['Total Family Monthly Income']},
  {k:'pre_total_marks',l:'Pre-Test Marks Total',t:'number',req:false,format:'Number > 0',aliases:['Pre-Test Marks Total']},
  {k:'pre_obtained_marks',l:'Pre-Test Marks Obtained',t:'number',req:false,format:'Number 0..total',aliases:['Pre-Test Marks Obtained']}
 ]
 for(const [sk,label] of EDUCATION_SKILLS){
  fields.push({k:`pre_${sk}`,l:`Pre ${label} (1-5)`,t:'number',req:false,max:5,format:`Integer 1-5 (${SKILL_LEVELS.map(x=>x.l).join(', ')})`,aliases:[`Pre ${label}`,`pre_${sk}`]})
 }
 fields.push({k:'pre_teacher_remarks',l:'Pre-Test Teacher Remarks',t:'text',req:false,format:'Text (max 500)',aliases:['Pre-Test Teacher Remarks']})
 fields.push({k:'post_total_marks',l:'Post-Test Marks Total',t:'number',req:false,format:'Number > 0',aliases:['Post-Test Marks Total']})
 fields.push({k:'post_obtained_marks',l:'Post-Test Marks Obtained',t:'number',req:false,format:'Number 0..total',aliases:['Post-Test Marks Obtained']})
 for(const [sk,label] of EDUCATION_SKILLS){
  fields.push({k:`post_${sk}`,l:`Post ${label} (1-5)`,t:'number',req:false,max:5,format:'Integer 1-5',aliases:[`Post ${label}`,`post_${sk}`]})
 }
 fields.push({k:'post_teacher_remarks',l:'Post-Test Teacher Remarks',t:'text',req:false,format:'Text (max 500)',aliases:['Post-Test Teacher Remarks']})
 fields.push({k:'overall_performance_remarks',l:'Overall Performance Remarks',t:'text',req:false,format:'Text (max 1000)',aliases:['Overall Performance Remarks']})
 return fields
}

// Demo data: clearly fake placeholders and reserved domains (example.com) used only for template sample rows.
export function getImportConfig(module,{role='admin',centers=[],courses=[],funders=[],users=[]}={}){
 const activeCenters=centers.filter(c=>c.status!=='Inactive')
 const sampleCenter=activeCenters[0]?.code||'SAMPLE'
 const sampleCourse=courses.find(c=>c.status!=='Inactive')?.name||'Retail Sales'
 const sampleFunder=funders.find(f=>f.status!=='Inactive')?.name||'Sample Foundation'

 if(module==='mobilization'){
  const sections=getMobilizationSections({role,centers,courses})
  const fields=flattenFormSections(sections,{
   center_id:{k:'center_code',l:'Center Code',req:false,options:null,format:'Center short code (for Admin if no center selected)'}
  })
  return {
   module,
   title:'Import Mobilization Candidates',
   subtitle:'Bulk import field mobilization leads from CSV or Excel.',
   targetRoute:'/app/mobilization',
   maxRows:500,
   allowUpdate:false,
   requireCenterSelectForAdmin:true,
   fields,
   sampleRow:{
    center_code:sampleCenter,
    mobilization_date:'15-08-2026',
    name:'Sample Candidate',
    phone:'9000000001',
    whatsapp:'9000000001',
    category:'General',
    qualification:'12th Pass',
    location:'Sample Area',
    interest_type:'Training',
    course_interest:sampleCourse,
    interested_join:'Yes',
    source:'Camp',
    referred_by:'Field Mobilizer',
    remarks:'Sample mobilization row',
    remark2:''
   }
  }
 }

 if(module==='enrollment'){
  const sections=getEnrollmentSections({funders})
  const fields=[
   {k:'phone',l:'Contact No. (Match Candidate)',t:'tel',req:true,p:'[0-9]{10}',format:'10-digit phone of mobilized candidate (Interested = Yes)',aliases:ALIASES.phone},
   ...flattenFormSections(sections,{
    enrollment_no:{skip:true},
    phone:{skip:true},
    funder_id:{k:'funder',l:'Funder Name',req:false}
   })
  ]
  return {
   module,
   title:'Import Enrollments',
   subtitle:'Match interested candidates by contact number and add enrollment details.',
   targetRoute:'/app/enrollment',
   maxRows:500,
   allowUpdate:true,
   fields,
   sampleRow:{
    phone:'9000000001',
    funder:sampleFunder,
    gender:'Female',
    dob:'10-05-2002',
    aadhar:'000000000001',
    pan:'ABCDE1234F',
    whatsapp:'9000000001',
    email:'sample.student@example.com',
    location:'Sample Nagar',
    address:'123 Sample Street, Sample City',
    qualification:'12th Pass',
    specialization:'Commerce',
    annual_income:'120000',
    guardian_occupation:'Self-employed'
   }
  }
 }

 if(module==='training'){
  const sections=getTrainingSections({candidate:{},batches:[],canManageBatches:true,canEditMarks:true,canTransferBatch:true})
  const fields=[
   {k:'enrollment_no',l:'Enrollment No',t:'text',req:true,format:'Existing Enrollment No (e.g. NJS-2026-00001)',aliases:ALIASES.enrollment_no},
   {k:'batch_no',l:'Batch No',t:'text',req:true,format:'Existing Batch No in candidate center',aliases:ALIASES.batch_no},
   ...flattenFormSections(sections,{batch_id:{skip:true}})
  ]
  return {
   module,
   title:'Import Training Marks',
   subtitle:'Match enrolled students by Enrollment No and Batch No to record status and marks.',
   targetRoute:'/app/training',
   maxRows:500,
   allowUpdate:true,
   fields,
   sampleRow:{
    enrollment_no:'NJS-2026-00001',
    batch_no:'B-01',
    status:'Completed',
    drop_reason:'',
    certificate:'Yes',
    pre_marks:'95',
    mid_marks:'110',
    post_marks:'125'
   }
  }
 }

 if(module==='placement'){
  const sections=getPlacementSections()
  const fields=[
   {k:'enrollment_no',l:'Enrollment No',t:'text',req:true,format:'Enrollment No of candidate with Completed training',aliases:ALIASES.enrollment_no},
   ...flattenFormSections(sections)
  ]
  return {
   module,
   title:'Import Placements',
   subtitle:'Match completed students by Enrollment No and record placement and follow-ups.',
   targetRoute:'/app/placement',
   maxRows:500,
   allowUpdate:true,
   fields,
   sampleRow:{
    enrollment_no:'NJS-2026-00001',
    status:'Placed',
    company:'Sample Retail Pvt Ltd',
    designation:'Store Associate',
    joining_date:'01-09-2026',
    salary:'14000',
    fu1_date:'01-10-2026',
    fu1_remarks:'Doing well',
    fu2_date:'',
    fu2_remarks:'',
    fu3_date:'',
    fu3_remarks:'',
    evidence_proof:'Offer Letter',
    evidence_link:'https://example.com/sample-offer.pdf'
   }
  }
 }

 if(module==='centers'){
  const sections=getCenterSections({users})
  const fields=[
   ...flattenFormSections(sections,{center_head_id:{skip:true}}),
   {k:'center_head_email',l:'Center Head Email (optional)',t:'email',req:false,format:'Optional email of existing Center Head',aliases:['Center Head Email']}
  ]
  return {
   module,
   title:'Import Centers',
   subtitle:'Create or update training center master records.',
   targetRoute:'/app/setup',
   maxRows:500,
   allowUpdate:true,
   fields,
   sampleRow:{
    name:'Sample Training Center',
    code:'SMP',
    status:'Active',
    address:'101 Sample Road',
    city:'Pune',
    district:'Pune',
    state:'Maharashtra',
    pincode:'411001',
    phone:'9000000002',
    email:'center.sample@example.com',
    center_head_email:''
   }
  }
 }

 if(module==='courses'){
  const fields=flattenFormSections(getCourseSections())
  return {
   module,
   title:'Import Courses',
   subtitle:'Create or update skill course master records.',
   targetRoute:'/app/setup',
   maxRows:500,
   allowUpdate:true,
   fields,
   sampleRow:{
    name:'Sample Retail Associate',
    code:'RET-101',
    duration:'240',
    status:'Active',
    description:'Sample foundation course in retail operations'
   }
  }
 }

 if(module==='funders'){
  const fields=flattenFormSections(getFunderSections())
  return {
   module,
   title:'Import Funders',
   subtitle:'Create or update funding partner records.',
   targetRoute:'/app/setup',
   maxRows:500,
   allowUpdate:true,
   fields,
   sampleRow:{
    name:'Sample CSR Foundation',
    contact_person:'Sample Coordinator',
    phone:'9000000003',
    email:'funder.sample@example.com',
    status:'Active'
   }
  }
 }

 if(module==='users'){
  const fields=flattenFormSections(getUserSections({centers}),{
   role:{options:[...Object.keys(ROLE_LABEL),...Object.values(ROLE_LABEL)],format:'One of: admin, head, trainer, placement'},
   center_id:{k:'center_code',l:'Center Code',req:false,options:null,format:'Center short code (required for head and trainer)'},
   email:{req:true,format:'Google email address (required for sign-in)'}
  })
  return {
   module,
   title:'Import Users & Roles',
   subtitle:'Pre-register staff accounts so they can sign in with Google.',
   targetRoute:'/app/setup',
   maxRows:100,
   allowUpdate:true,
   confirmationKey:'googleSignInConfirmed',
   confirmationText:'These people will be able to sign in with Google using these emails.',
   fields,
   sampleRow:{
    full_name:'Sample Staff Member',
    role:'trainer',
    center_code:sampleCenter,
    status:'Active',
    email:'staff.sample@example.com',
    phone:'9000000004'
   }
  }
 }

 if(module==='education'){
  const fields=buildEducationFields()
  return {
   module,
   title:'Import Education Students',
   subtitle:'Import student details, family info, and pre/post scores (no photos). Status is set automatically.',
   targetRoute:'/education/students',
   maxRows:500,
   allowUpdate:false,
   confirmationKey:'guardianConsentConfirmed',
   confirmationText:'I confirm guardian consent has been obtained for every student in this file.',
   fields,
   sampleRow:{
    school_no:'SCH01',
    gr_no:'GR2026999',
    application_date:'15-08-2026',
    class_selected:'Class 5',
    student_name:'Sample Student',
    gender:'Female',
    date_of_birth:'10-05-2015',
    birth_certificate_available:'Yes',
    place_of_birth:'Pune',
    caste_category:'General',
    religion:'Hindu',
    religion_other:'',
    aadhaar_id_type:'Aadhaar No',
    aadhaar_number:'000000000002',
    disability_category:'None',
    disability_certificate_available:'',
    present_address:'12 Sample Colony, Pune',
    permanent_address:'12 Sample Colony, Pune',
    state:'Maharashtra',
    district:'Pune',
    pincode:'411001',
    contact_no:'9000000005',
    alternate_contact_no:'',
    mother_name:'Sample Mother',
    mother_occupation:'Homemaker',
    mother_occupation_other:'',
    father_name:'Sample Father',
    father_occupation:'Farmer',
    father_occupation_other:'',
    number_of_siblings:'1',
    siblings_going_to_school:'Yes',
    family_monthly_income:'12000',
    pre_total_marks:'100',
    pre_obtained_marks:'68',
    pre_reading:'3',
    pre_writing:'3',
    pre_speaking:'3',
    pre_confidence:'3',
    pre_understanding:'3',
    pre_critical_thinking:'3',
    pre_teacher_remarks:'Sample pre-test remarks',
    post_total_marks:'',
    post_obtained_marks:'',
    post_reading:'',
    post_writing:'',
    post_speaking:'',
    post_confidence:'',
    post_understanding:'',
    post_critical_thinking:'',
    post_teacher_remarks:'',
    overall_performance_remarks:''
   }
  }
 }

 return null
}
