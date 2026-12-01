import {canAccessEducation,canEditEducation} from '../config/roles'
import {computeEducationStats,hydrateEducationStudent} from '../utils/education'
import {cleanObject} from '../utils/format'
import {generateId,logActivity,readDb,writeDb} from './mockDb'

export const EDU_STORAGE_KEY='navjeevan_edu_students_v1'
export const EDU_PHOTO_KEY='navjeevan_edu_photos_v1'

function createSeedStudents(){
 const now=new Date()
 const curYm=now.toISOString().slice(0,7)
 const prev=new Date(now.getFullYear(),now.getMonth()-1,10).toISOString().slice(0,7)
 const prev2=new Date(now.getFullYear(),now.getMonth()-2,10).toISOString().slice(0,7)

 const base={
  religion_other:'',
  disability_category:'None',
  disability_certificate_available:'No',
  mother_occupation_other:'',
  father_occupation_other:'',
  alternate_contact_no:'',
  deleted_at:null,
  deleted_by:null
 }

 const rows=[
  {
   id:'edu1',sr_no:1,center_id:'c1',school_no:'SCH-PUN-01',gr_no:'GR-2026-101',application_date:`${curYm}-01`,
   class_selected:'Class 8',student_name:'Aarav Shinde',gender:'Male',date_of_birth:'2013-05-14',
   birth_certificate_available:'Yes',place_of_birth:'Pune',caste_category:'OBC',religion:'Hindu',
   aadhaar_id_type:'Aadhaar',aadhaar_number:'542188901234',present_address:'Lane 4, Shivajinagar, Pune',
   permanent_address:'Lane 4, Shivajinagar, Pune',state:'Maharashtra',district:'Pune',pincode:'411005',
   contact_no:'9823011001',alternate_contact_no:'9823011099',
   mother_name:'Sunita Shinde',mother_occupation:'Tailor',father_name:'Ramesh Shinde',father_occupation:'Driver',
   number_of_siblings:2,siblings_going_to_school:'Yes',family_monthly_income:14500,
   pre_total_marks:100,pre_obtained_marks:52,pre_reading:2,pre_writing:2,pre_speaking:3,pre_confidence:2,pre_understanding:3,pre_critical_thinking:2,
   pre_teacher_remarks:'Reads slowly but participates well in oral Q&A.',
   post_total_marks:100,post_obtained_marks:81,post_reading:4,post_writing:4,post_speaking:4,post_confidence:4,post_understanding:4,post_critical_thinking:4,
   post_teacher_remarks:'Strong improvement in reading fluency and sentence structure.',
   overall_performance_remarks:'Consistent attendance and steady academic growth across the term.',
   created_by:'Meera Joshi',created_at:`${curYm}-01T10:00:00`,updated_at:`${curYm}-01T10:00:00`
  },
  {
   id:'edu2',sr_no:2,center_id:'c1',school_no:'SCH-PUN-01',gr_no:'GR-2026-102',application_date:`${prev}-18`,
   class_selected:'Class 7',student_name:'Ananya Kamble',gender:'Female',date_of_birth:'2014-08-22',
   birth_certificate_available:'Yes',place_of_birth:'Pune',caste_category:'SC',religion:'Buddhist',
   aadhaar_id_type:'Aadhaar',aadhaar_number:'678912345678',present_address:'Bibwewadi, Pune',
   permanent_address:'Bibwewadi, Pune',state:'Maharashtra',district:'Pune',pincode:'411037',
   contact_no:'9823011002',mother_name:'Kavita Kamble',mother_occupation:'Domestic Helper',
   father_name:'Vilas Kamble',father_occupation:'Factory Worker',
   number_of_siblings:1,siblings_going_to_school:'Yes',family_monthly_income:12000,
   pre_total_marks:100,pre_obtained_marks:61,pre_reading:3,pre_writing:3,pre_speaking:2,pre_confidence:2,pre_understanding:3,pre_critical_thinking:3,
   pre_teacher_remarks:'Understands math concepts quickly; hesitant to speak in class.',
   post_total_marks:100,post_obtained_marks:88,post_reading:5,post_writing:4,post_speaking:4,post_confidence:5,post_understanding:5,post_critical_thinking:4,
   post_teacher_remarks:'Now leads group reading sessions confidently.',
   overall_performance_remarks:'Top performer in Class 7 assessments this cycle.',
   created_by:'Meera Joshi',created_at:`${prev}-18T11:30:00`,updated_at:`${curYm}-01T09:15:00`
  },
  {
   id:'edu3',sr_no:3,center_id:'c1',school_no:'SCH-PUN-02',gr_no:'GR-2026-103',application_date:`${prev}-24`,
   class_selected:'Class 6',student_name:'Zoya Shaikh',gender:'Female',date_of_birth:'2015-02-11',
   birth_certificate_available:'Yes',place_of_birth:'Pune',caste_category:'General',religion:'Islam',
   aadhaar_id_type:'Aadhaar',aadhaar_number:'781234569012',present_address:'Kondhwa Khurd, Pune',
   permanent_address:'Kondhwa Khurd, Pune',state:'Maharashtra',district:'Pune',pincode:'411048',
   contact_no:'9823011003',mother_name:'Nazma Shaikh',mother_occupation:'Homemaker',
   father_name:'Imtiyaz Shaikh',father_occupation:'Electrician',
   number_of_siblings:3,siblings_going_to_school:'Yes',family_monthly_income:16000,
   pre_total_marks:100,pre_obtained_marks:44,pre_reading:2,pre_writing:2,pre_speaking:2,pre_confidence:2,pre_understanding:2,pre_critical_thinking:2,
   pre_teacher_remarks:'Needs extra writing practice and vocabulary support.',
   post_total_marks:null,post_obtained_marks:null,post_reading:null,post_writing:null,post_speaking:null,post_confidence:null,post_understanding:null,post_critical_thinking:null,
   post_teacher_remarks:'',overall_performance_remarks:'',
   created_by:'Meera Joshi',created_at:`${prev}-24T09:45:00`,updated_at:`${prev}-24T09:45:00`
  },
  {
   id:'edu4',sr_no:4,center_id:'c1',school_no:'SCH-PUN-02',gr_no:'GR-2026-104',application_date:`${prev2}-14`,
   class_selected:'Class 9',student_name:'Rohan Jadhav',gender:'Male',date_of_birth:'2012-11-03',
   birth_certificate_available:'Yes',place_of_birth:'Baramati',caste_category:'OBC',religion:'Hindu',
   aadhaar_id_type:'Aadhaar',aadhaar_number:'891234567890',present_address:'Katraj, Pune',
   permanent_address:'Baramati, Pune',state:'Maharashtra',district:'Pune',pincode:'411046',
   contact_no:'9823011004',mother_name:'Lata Jadhav',mother_occupation:'Farmer',
   father_name:'Santosh Jadhav',father_occupation:'Farmer',
   number_of_siblings:2,siblings_going_to_school:'Yes',family_monthly_income:11000,
   pre_total_marks:100,pre_obtained_marks:49,pre_reading:3,pre_writing:2,pre_speaking:3,pre_confidence:3,pre_understanding:2,pre_critical_thinking:2,
   pre_teacher_remarks:'Good comprehension when examples are local.',
   post_total_marks:100,post_obtained_marks:73,post_reading:4,post_writing:3,post_speaking:4,post_confidence:4,post_understanding:4,post_critical_thinking:4,
   post_teacher_remarks:'Marked gain in written answers and critical thinking.',
   overall_performance_remarks:'Ready for Class 10 bridge module.',
   created_by:'Meera Joshi',created_at:`${prev2}-14T14:20:00`,updated_at:`${prev}-28T16:10:00`
  },
  {
   id:'edu5',sr_no:5,center_id:'c1',school_no:'SCH-PUN-01',gr_no:'GR-2026-105',application_date:`${curYm}-01`,
   class_selected:'Class 5',student_name:'Tanvi Pawar',gender:'Female',date_of_birth:'2016-01-19',
   birth_certificate_available:'Yes',place_of_birth:'Pune',caste_category:'ST',religion:'Hindu',
   aadhaar_id_type:'Aadhaar',aadhaar_number:'901234561122',present_address:'Hadapsar, Pune',
   permanent_address:'Hadapsar, Pune',state:'Maharashtra',district:'Pune',pincode:'411028',
   contact_no:'9823011005',mother_name:'Manisha Pawar',mother_occupation:'Vendor',
   father_name:'Dipak Pawar',father_occupation:'Daily Wage',
   number_of_siblings:1,siblings_going_to_school:'Yes',family_monthly_income:9500,
   pre_total_marks:100,pre_obtained_marks:56,pre_reading:3,pre_writing:2,pre_speaking:3,pre_confidence:3,pre_understanding:3,pre_critical_thinking:2,
   pre_teacher_remarks:'Curious learner; asks thoughtful questions.',
   post_total_marks:null,post_obtained_marks:null,post_reading:null,post_writing:null,post_speaking:null,post_confidence:null,post_understanding:null,post_critical_thinking:null,
   post_teacher_remarks:'',overall_performance_remarks:'',
   created_by:'Meera Joshi',created_at:`${curYm}-01T11:00:00`,updated_at:`${curYm}-01T11:00:00`
  },
  {
   id:'edu6',sr_no:6,center_id:'c1',school_no:'SCH-PUN-03',gr_no:'GR-2026-106',application_date:`${curYm}-01`,
   class_selected:'Class 7',student_name:'Sahil Waghmare',gender:'Male',date_of_birth:'2014-04-07',
   birth_certificate_available:'No',place_of_birth:'Pune',caste_category:'SC',religion:'Hindu',
   aadhaar_id_type:'Not available',aadhaar_number:'',present_address:'Yerawada, Pune',
   permanent_address:'',state:'Maharashtra',district:'Pune',pincode:'411006',
   contact_no:'9823011006',mother_name:'',mother_occupation:'',father_name:'',father_occupation:'',
   number_of_siblings:null,siblings_going_to_school:'No',family_monthly_income:null,
   pre_total_marks:null,pre_obtained_marks:null,pre_reading:null,pre_writing:null,pre_speaking:null,pre_confidence:null,pre_understanding:null,pre_critical_thinking:null,
   pre_teacher_remarks:'',post_total_marks:null,post_obtained_marks:null,post_reading:null,post_writing:null,post_speaking:null,post_confidence:null,post_understanding:null,post_critical_thinking:null,
   post_teacher_remarks:'',overall_performance_remarks:'',
   created_by:'Meera Joshi',created_at:`${curYm}-01T12:15:00`,updated_at:`${curYm}-01T12:15:00`
  },
  {
   id:'edu7',sr_no:1,center_id:'c2',school_no:'SCH-NSK-01',gr_no:'GR-2026-201',application_date:`${prev2}-19`,
   class_selected:'Class 8',student_name:'Pratiksha Sonawane',gender:'Female',date_of_birth:'2013-09-29',
   birth_certificate_available:'Yes',place_of_birth:'Nashik',caste_category:'OBC',religion:'Hindu',
   aadhaar_id_type:'Aadhaar',aadhaar_number:'445566778899',present_address:'Panchavati, Nashik',
   permanent_address:'Panchavati, Nashik',state:'Maharashtra',district:'Nashik',pincode:'422003',
   contact_no:'9823022001',mother_name:'Vandana Sonawane',mother_occupation:'Anganwadi Helper',
   father_name:'Kishor Sonawane',father_occupation:'Carpenter',
   number_of_siblings:1,siblings_going_to_school:'Yes',family_monthly_income:15000,
   pre_total_marks:100,pre_obtained_marks:58,pre_reading:3,pre_writing:3,pre_speaking:2,pre_confidence:3,pre_understanding:3,pre_critical_thinking:3,
   pre_teacher_remarks:'Strong written work; working on spoken English confidence.',
   post_total_marks:100,post_obtained_marks:84,post_reading:4,post_writing:5,post_speaking:4,post_confidence:4,post_understanding:5,post_critical_thinking:4,
   post_teacher_remarks:'Delivered morning assembly summary clearly.',
   overall_performance_remarks:'Excellent overall progress across comprehension and expression.',
   created_by:'Prakash Sawant',created_at:`${prev2}-19T10:30:00`,updated_at:`${prev}-29T15:00:00`
  },
  {
   id:'edu8',sr_no:2,center_id:'c2',school_no:'SCH-NSK-01',gr_no:'GR-2026-202',application_date:`${prev}-09`,
   class_selected:'Class 6',student_name:'Omkar More',gender:'Male',date_of_birth:'2015-07-16',
   birth_certificate_available:'Yes',place_of_birth:'Nashik',caste_category:'General',religion:'Hindu',
   aadhaar_id_type:'Aadhaar',aadhaar_number:'334455667788',present_address:'Satpur Colony, Nashik',
   permanent_address:'Satpur Colony, Nashik',state:'Maharashtra',district:'Nashik',pincode:'422007',
   contact_no:'9823022002',mother_name:'Meena More',mother_occupation:'Homemaker',
   father_name:'Nitin More',father_occupation:'Mechanic',
   number_of_siblings:2,siblings_going_to_school:'Yes',family_monthly_income:13500,
   pre_total_marks:100,pre_obtained_marks:38,pre_reading:1,pre_writing:2,pre_speaking:2,pre_confidence:2,pre_understanding:2,pre_critical_thinking:1,
   pre_teacher_remarks:'Started with foundational reading gaps.',
   post_total_marks:100,post_obtained_marks:66,post_reading:3,post_writing:3,post_speaking:3,post_confidence:3,post_understanding:4,post_critical_thinking:3,
   post_teacher_remarks:'Now reads short stories independently.',
   overall_performance_remarks:'28-point jump highlights effectiveness of remedial phonics sessions.',
   created_by:'Prakash Sawant',created_at:`${prev}-09T09:15:00`,updated_at:`${curYm}-01T08:40:00`
  },
  {
   id:'edu9',sr_no:3,center_id:'c2',school_no:'SCH-NSK-02',gr_no:'GR-2026-203',application_date:`${prev}-21`,
   class_selected:'Class 10',student_name:'NandiniAhirrao'.replace('NandiniAhirrao','Nandini Ahirrao'),gender:'Female',date_of_birth:'2011-12-05',
   birth_certificate_available:'Yes',place_of_birth:'Igatpuri',caste_category:'ST',religion:'Hindu',
   aadhaar_id_type:'Aadhaar',aadhaar_number:'223344556677',present_address:'Cidco, Nashik',
   permanent_address:'Igatpuri, Nashik',state:'Maharashtra',district:'Nashik',pincode:'422009',
   contact_no:'9823022003',mother_name:'Rekha Ahirrao',mother_occupation:'Craft Artisan',
   father_name:'Ganesh Ahirrao',father_occupation:'Security Guard',
   number_of_siblings:2,siblings_going_to_school:'Yes',family_monthly_income:14000,
   pre_total_marks:100,pre_obtained_marks:67,pre_reading:3,pre_writing:3,pre_speaking:3,pre_confidence:3,pre_understanding:4,pre_critical_thinking:3,
   pre_teacher_remarks:'Dedicated student preparing for board exams.',
   post_total_marks:100,post_obtained_marks:91,post_reading:5,post_writing:5,post_speaking:4,post_confidence:5,post_understanding:5,post_critical_thinking:5,
   post_teacher_remarks:'Outstanding analytical writing and reasoning.',
   overall_performance_remarks:'Model student; mentors younger learners twice a week.',
   created_by:'Prakash Sawant',created_at:`${prev}-21T11:10:00`,updated_at:`${curYm}-01T09:30:00`
  },
  {
   id:'edu10',sr_no:4,center_id:'c2',school_no:'SCH-NSK-02',gr_no:'GR-2026-204',application_date:`${curYm}-01`,
   class_selected:'Class 7',student_name:'Faizan Ansari',gender:'Male',date_of_birth:'2014-03-27',
   birth_certificate_available:'Yes',place_of_birth:'Malegaon',caste_category:'OBC',religion:'Islam',
   aadhaar_id_type:'Aadhaar',aadhaar_number:'112233445566',present_address:'Dwarka, Nashik',
   permanent_address:'Malegaon, Nashik',state:'Maharashtra',district:'Nashik',pincode:'422011',
   contact_no:'9823022004',mother_name:'Shabana Ansari',mother_occupation:'Weaver',
   father_name:'Salim Ansari',father_occupation:'Shop Assistant',
   number_of_siblings:3,siblings_going_to_school:'Yes',family_monthly_income:15500,
   pre_total_marks:100,pre_obtained_marks:51,pre_reading:2,pre_writing:3,pre_speaking:2,pre_confidence:2,pre_understanding:3,pre_critical_thinking:2,
   pre_teacher_remarks:'Attentive in science experiments.',
   post_total_marks:null,post_obtained_marks:null,post_reading:null,post_writing:null,post_speaking:null,post_confidence:null,post_understanding:null,post_critical_thinking:null,
   post_teacher_remarks:'',overall_performance_remarks:'',
   created_by:'Prakash Sawant',created_at:`${curYm}-01T10:05:00`,updated_at:`${curYm}-01T10:05:00`
  },
  {
   id:'edu11',sr_no:5,center_id:'c2',school_no:'SCH-NSK-01',gr_no:'GR-2026-205',application_date:`${prev}-27`,
   class_selected:'Class 5',student_name:'Komal Deshmukh',gender:'Female',date_of_birth:'2016-06-12',
   birth_certificate_available:'Yes',place_of_birth:'Nashik',caste_category:'General',religion:'Hindu',
   aadhaar_id_type:'Aadhaar',aadhaar_number:'998877665544',present_address:'Gangapur Road, Nashik',
   permanent_address:'Gangapur Road, Nashik',state:'Maharashtra',district:'Nashik',pincode:'422013',
   contact_no:'9823022005',mother_name:'Pallavi Deshmukh',mother_occupation:'Nurse Aide',
   father_name:'Sanjay Deshmukh',father_occupation:'Delivery Executive',
   number_of_siblings:1,siblings_going_to_school:'Yes',family_monthly_income:17000,
   pre_total_marks:100,pre_obtained_marks:59,pre_reading:3,pre_writing:3,pre_speaking:3,pre_confidence:2,pre_understanding:3,pre_critical_thinking:3,
   pre_teacher_remarks:'Cheerful and punctual; improving handwriting speed.',
   post_total_marks:null,post_obtained_marks:null,post_reading:null,post_writing:null,post_speaking:null,post_confidence:null,post_understanding:null,post_critical_thinking:null,
   post_teacher_remarks:'',overall_performance_remarks:'',
   created_by:'Prakash Sawant',created_at:`${prev}-27T13:20:00`,updated_at:`${prev}-27T13:20:00`
  },
  {
   id:'edu12',sr_no:6,center_id:'c2',school_no:'SCH-NSK-03',gr_no:'GR-2026-206',application_date:`${prev}-30`,
   class_selected:'Class 8',student_name:'Tejas Bhosale',gender:'Male',date_of_birth:'2013-10-08',
   birth_certificate_available:'Yes',place_of_birth:'Nashik',caste_category:'OBC',religion:'Hindu',
   aadhaar_id_type:'Aadhaar',aadhaar_number:'665544332211',present_address:'',
   permanent_address:'Adgaon, Nashik',state:'Maharashtra',district:'Nashik',pincode:'422003',
   contact_no:'9823022006',mother_name:'',mother_occupation:'',father_name:'Dnyaneshwar Bhosale',father_occupation:'Auto Driver',
   number_of_siblings:null,siblings_going_to_school:'Yes',family_monthly_income:null,
   pre_total_marks:null,pre_obtained_marks:null,pre_reading:null,pre_writing:null,pre_speaking:null,pre_confidence:null,pre_understanding:null,pre_critical_thinking:null,
   pre_teacher_remarks:'',post_total_marks:null,post_obtained_marks:null,post_reading:null,post_writing:null,post_speaking:null,post_confidence:null,post_understanding:null,post_critical_thinking:null,
   post_teacher_remarks:'',overall_performance_remarks:'',
   created_by:'Prakash Sawant',created_at:`${prev}-30T15:40:00`,updated_at:`${prev}-30T15:40:00`
  }
 ]

 return {
  students:rows.map(r=>({...base,...r})),
  next_sr_by_center:{c1:7,c2:7}
 }
}

function readEduStore(){
 try{
  const raw=localStorage.getItem(EDU_STORAGE_KEY)
  if(raw){
   const parsed=JSON.parse(raw)
   if(parsed&&Array.isArray(parsed.students)){
    return {
     students:parsed.students,
     next_sr_by_center:parsed.next_sr_by_center||{}
    }
   }
  }
 }catch(e){}
 const seeded=createSeedStudents()
 writeEduStore(seeded)
 return seeded
}

function writeEduStore(store){
 try{
  localStorage.setItem(EDU_STORAGE_KEY,JSON.stringify(store))
  return true
 }catch(e){
  return false
 }
}

function readPhotoMap(){
 try{
  const raw=localStorage.getItem(EDU_PHOTO_KEY)
  return raw?(JSON.parse(raw)||{}) : {}
 }catch(e){
  return {}
 }
}

function writePhotoMap(map){
 try{
  localStorage.setItem(EDU_PHOTO_KEY,JSON.stringify(map))
  return null
 }catch(e){
  return 'Could not save the photo. Please use a smaller image.'
 }
}

function logEduActivity(user,action,student,details){
 try{
  const db=readDb()
  logActivity(db,{
   user,
   module:'Education',
   action,
   record_type:'education_student',
   record_id:student.id,
   record_name:student.student_name||student.gr_no||student.id,
   details
  })
  writeDb(db)
 }catch(e){}
}

function scopeStudents(students,user){
 const role=user?.role||'admin'
 if(!canAccessEducation(role))return []
 const active=students.filter(s=>!s.deleted_at)
 if(role==='admin')return active
 if(role==='head')return active.filter(s=>s.center_id===user.center_id)
 return []
}

function nextSrNoForCenter(store,centerId){
 const highest=store.students
  .filter(s=>s.center_id===centerId)
  .reduce((m,s)=>Math.max(m,Number(s.sr_no)||0),0)
 const stored=Number(store.next_sr_by_center?.[centerId])||1
 const sr=Math.max(highest+1,stored)
 store.next_sr_by_center={...(store.next_sr_by_center||{}),[centerId]:sr+1}
 return sr
}

export async function list(filters={}){
 const store=readEduStore()
 let rows=scopeStudents(store.students,filters.user).map(hydrateEducationStudent)

 if(filters.q){
  const q=String(filters.q).toLowerCase().trim()
  rows=rows.filter(s=>`${s.student_name||''} ${s.gr_no||''} ${s.school_no||''} ${s.contact_no||''}`.toLowerCase().includes(q))
 }
 if(filters.center_id)rows=rows.filter(s=>s.center_id===filters.center_id)
 if(filters.class_selected)rows=rows.filter(s=>s.class_selected===filters.class_selected)
 if(filters.gender)rows=rows.filter(s=>s.gender===filters.gender)
 if(filters.status)rows=rows.filter(s=>s.status===filters.status)
 if(filters.date_from)rows=rows.filter(s=>(s.application_date||'')>=filters.date_from)
 if(filters.date_to)rows=rows.filter(s=>(s.application_date||'')<=filters.date_to)

 rows.sort((a,b)=>String(b.updated_at||b.created_at||'').localeCompare(String(a.updated_at||a.created_at||'')))
 return {data:rows,error:null}
}

export async function get(id,user){
 if(!canAccessEducation(user?.role))return {data:null,error:'Not found'}
 const store=readEduStore()
 const scoped=scopeStudents(store.students,user)
 const found=scoped.find(s=>s.id===id)
 if(!found)return {data:null,error:'Not found'}
 return {data:hydrateEducationStudent(found),error:null}
}

export async function create(payload,user,options={}){
 if(!canEditEducation(user?.role))return {data:null,error:'Only the Center Head can add or edit students.'}
 const clean=cleanObject(payload)
 if(!options.draft&&!clean.student_name)return {data:null,error:'Student name is required.'}
 const centerId=user?.center_id||clean.center_id
 if(!centerId)return {data:null,error:'Center is required.'}

 const store=readEduStore()
 const sr_no=nextSrNoForCenter(store,centerId)
 const now=new Date().toISOString()
 const rec={
  ...clean,
  id:generateId(),
  sr_no,
  center_id:centerId,
  created_by:user?.full_name||'Center Head',
  created_at:now,
  updated_at:now,
  deleted_at:null,
  deleted_by:null
 }
 store.students.unshift(rec)
 if(!writeEduStore(store))return {data:null,error:'Could not save student record to storage.'}
 logEduActivity(user,'create',rec,options.draft?`Saved education draft (${rec.student_name||rec.gr_no||'Draft'})`:`Added education student (${rec.class_selected||'Unassigned'})`)
 return {data:hydrateEducationStudent(rec),error:null}
}

export async function update(id,payload,user,options={}){
 if(!canEditEducation(user?.role))return {data:null,error:'Only the Center Head can add or edit students.'}
 const clean=cleanObject(payload)
 const store=readEduStore()
 const idx=store.students.findIndex(s=>s.id===id&&!s.deleted_at)
 if(idx<0)return {data:null,error:'Not found'}
 const cur=store.students[idx]
 if(user?.role==='head'&&cur.center_id!==user.center_id)return {data:null,error:'Not found'}

 const next={
  ...cur,
  ...clean,
  id:cur.id,
  sr_no:cur.sr_no,
  center_id:cur.center_id,
  created_by:cur.created_by,
  created_at:cur.created_at,
  updated_at:new Date().toISOString()
 }
 store.students[idx]=next
 if(!writeEduStore(store))return {data:null,error:'Could not update student record.'}
 logEduActivity(user,'edit',next,options.draft?`Saved draft (${next.student_name||next.gr_no||'Draft'})`:`Updated education student (${computeEducationStats(next).status})`)
 return {data:hydrateEducationStudent(next),error:null}
}

export function previewNextSrNo(centerId){
 if(!centerId)return 1
 const store=readEduStore()
 const highest=store.students
  .filter(s=>s.center_id===centerId)
  .reduce((m,s)=>Math.max(m,Number(s.sr_no)||0),0)
 const stored=Number(store.next_sr_by_center?.[centerId])||1
 return Math.max(highest+1,stored)
}

export async function findDuplicates({center_id,gr_no,aadhaar_number,excludeId}={}){
 const store=readEduStore()
 const active=store.students.filter(s=>!s.deleted_at&&s.id!==excludeId)
 const normGr=String(gr_no||'').trim().toLowerCase()
 const normAa=String(aadhaar_number||'').replace(/\D/g,'')
 const grMatch=normGr
  ?active.find(s=>s.center_id===center_id&&String(s.gr_no||'').trim().toLowerCase()===normGr)||null
  :null
 const aadhaarMatch=normAa
  ?active.find(s=>String(s.aadhaar_number||'').replace(/\D/g,'')===normAa)||null
  :null
 return {data:{grMatch,aadhaarMatch},error:null}
}

export async function remove(id,user){
 if(!canEditEducation(user?.role))return {data:null,error:'Only the Center Head can delete students.'}
 const store=readEduStore()
 const idx=store.students.findIndex(s=>s.id===id&&!s.deleted_at)
 if(idx<0)return {data:null,error:'Not found'}
 const cur=store.students[idx]
 if(user?.role==='head'&&cur.center_id!==user.center_id)return {data:null,error:'Not found'}

 const now=new Date().toISOString()
 store.students[idx]={...cur,deleted_at:now,deleted_by:user?.full_name||'Center Head'}
 if(!writeEduStore(store))return {data:null,error:'Could not delete student record.'}
 logEduActivity(user,'delete',cur,`Deleted education student ${cur.student_name}`)
 return {data:cur,error:null}
}

export async function restore(id,user){
 const store=readEduStore()
 const idx=store.students.findIndex(s=>s.id===id&&!!s.deleted_at)
 if(idx<0)return {data:null,error:'Deleted student not found.'}
 const cur=store.students[idx]
 if(user?.role==='head'&&cur.center_id!==user.center_id)return {data:null,error:'Permission denied.'}
 store.students[idx]={...cur,deleted_at:null,deleted_by:null,updated_at:new Date().toISOString()}
 if(!writeEduStore(store))return {data:null,error:'Could not restore student record.'}
 logEduActivity(user,'restore',cur,`Restored education student ${cur.student_name}`)
 return {data:hydrateEducationStudent(store.students[idx]),error:null}
}

export async function purge(id,user){
 if(user?.role!=='admin')return {data:null,error:'Only Admin can permanently delete records.'}
 const store=readEduStore()
 const cur=store.students.find(s=>s.id===id)
 if(!cur)return {data:null,error:'Record not found.'}
 store.students=store.students.filter(s=>s.id!==id)
 writeEduStore(store)
 const photos=readPhotoMap()
 if(photos[id]){
  delete photos[id]
  writePhotoMap(photos)
 }
 logEduActivity(user,'purge',cur,`Permanently deleted education student ${cur.student_name}`)
 return {data:{id},error:null}
}

export function listDeleted(user){
 if(user?.role!=='admin')return {data:[],error:'Only Admin can view deleted records.'}
 const store=readEduStore()
 const items=store.students
  .filter(s=>!!s.deleted_at)
  .map(s=>({
   key:`education_student:${s.id}`,
   id:s.id,
   record_type:'education_student',
   type_label:'Education student',
   name:s.student_name||s.gr_no||s.id,
   deleted_by:s.deleted_by||'Center Head',
   deleted_at:s.deleted_at
  }))
  .sort((a,b)=>String(b.deleted_at).localeCompare(String(a.deleted_at)))
 return {data:items,error:null}
}

export async function getPhoto(studentId){
 if(!studentId)return {data:null,error:null}
 const map=readPhotoMap()
 return {data:map[studentId]||null,error:null}
}

export async function setPhoto(studentId,imageData){
 if(!studentId)return {data:null,error:'Student ID is required.'}
 const map=readPhotoMap()
 if(imageData){
  map[studentId]=imageData
 }else{
  delete map[studentId]
 }
 const err=writePhotoMap(map)
 if(err)return {data:null,error:err}
 return {data:imageData||null,error:null}
}

export function resetEducationStorage(){
 try{
  localStorage.removeItem(EDU_STORAGE_KEY)
  localStorage.removeItem(EDU_PHOTO_KEY)
 }catch(e){}
 const seeded=createSeedStudents()
 writeEduStore(seeded)
 return seeded
}
