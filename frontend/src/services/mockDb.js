import {applyTrainingCalculations} from '../utils/calculations'

const STORAGE_KEY='navjeevan_ui_v2'
const THEME_KEY='nj_theme'
const pad=n=>String(n).padStart(2,'0')

export function generateId(){
 return 'id'+Math.random().toString(36).slice(2,9)
}

export function createSeedData(){
 const names=['Ravi Patil','Sneha Jadhav','Amit Shaikh','Pooja More','Kiran Gaikwad','Neha Singh','Vikas Pawar','Anita Desai','Rohan Kale','Priya Nair','Sanjay Gupta','Meena Kumari','Arjun Reddy','Divya Sharma','Imran Khan','Kavita Joshi','Nitin Deshmukh','Swati Patel']
 const comps=['Reliance Retail','Tally Solutions','DMart','Infosys BPM','Tata Croma','HDFC Support']
 const S={
  centers:[
   {id:'c1',name:'Pune Center',code:'PUN',address:'12 MG Road, Camp',city:'Pune',district:'Pune',state:'Maharashtra',pincode:'411001',phone:'9820010001',email:'pune@nlssmart.org',center_head_id:'u_head',status:'Active',created_at:'2026-04-01T09:00:00'},
   {id:'c2',name:'Nashik Center',code:'NSK',address:'45 College Road',city:'Nashik',district:'Nashik',state:'Maharashtra',pincode:'422005',phone:'9820010002',email:'nashik@nlssmart.org',center_head_id:'u_head2',status:'Active',created_at:'2026-04-05T09:00:00'}
  ],
  courses:[
   {id:'r1',name:'Retail Sales',code:'RS101',duration:240,description:'Store operations, billing, and customer service skills.',status:'Active',created_at:'2026-04-01T09:00:00'},
   {id:'r2',name:'Data Entry',code:'DE102',duration:200,description:'Computer fundamentals, typing speed, and office spreadsheets.',status:'Active',created_at:'2026-04-01T09:00:00'},
   {id:'r3',name:'Customer Care',code:'CC103',duration:180,description:'Voice communication, CRM handling, and issue resolution.',status:'Active',created_at:'2026-04-01T09:00:00'}
  ],
  funders:[
   {id:'f1',name:'CSR Foundation',contact_person:'Anand Kulkarni',phone:'9820020001',email:'grants@csrfoundation.org',status:'Active',created_at:'2026-04-01T09:00:00'},
   {id:'f2',name:'State Skill Mission',contact_person:'Rekha Deshmukh',phone:'9820020002',email:'mission@stateskill.gov.in',status:'Active',created_at:'2026-04-01T09:00:00'}
  ],
  users:[
   {id:'u_admin',full_name:'Admin User',email:'admin@nlssmart.org',phone:'9820000001',role:'admin',center_id:null,status:'Active',created_at:'2026-04-01T09:00:00'},
   {id:'u_head',full_name:'Meera Joshi',email:'meera.joshi@nlssmart.org',phone:'9820000002',role:'head',center_id:'c1',status:'Active',created_at:'2026-04-01T09:00:00'},
   {id:'u_head2',full_name:'Prakash Sawant',email:'prakash.sawant@nlssmart.org',phone:'9820000005',role:'head',center_id:'c2',status:'Active',created_at:'2026-04-05T09:00:00'},
   {id:'t1',full_name:'Suresh Kulkarni',email:'suresh.kulkarni@nlssmart.org',phone:'9820000003',role:'trainer',center_id:'c1',status:'Active',created_at:'2026-04-01T09:00:00'},
   {id:'t2',full_name:'Anjali Rane',email:'anjali.rane@nlssmart.org',phone:'9820000004',role:'trainer',center_id:'c2',status:'Active',created_at:'2026-04-05T09:00:00'},
   {id:'u_placement',full_name:'Rahul Verma',email:'rahul.verma@nlssmart.org',phone:'9820000006',role:'placement',center_id:null,status:'Active',created_at:'2026-04-01T09:00:00'}
  ],
  trainers:[
   {id:'t1',full_name:'Suresh Kulkarni',center_id:'c1'},
   {id:'t2',full_name:'Anjali Rane',center_id:'c2'}
  ],
  batches:[
   {id:'b1',batch_no:'B1',course_id:'r1',center_id:'c1',trainer_id:'t1',start_date:'2026-08-20',end_date:'2026-10-20',status:'Completed'},
   {id:'b2',batch_no:'B2',course_id:'r2',center_id:'c2',trainer_id:'t2',start_date:'2026-08-25',end_date:'2026-10-25',status:'Running'},
   {id:'b3',batch_no:'B3',course_id:'r2',center_id:'c1',trainer_id:'t1',start_date:'2026-09-10',end_date:'2026-11-10',status:'Running'}
  ],
  candidates:[],enrollments:[],trainings:[],placements:[],
  activity:[
   {id:'act1',timestamp:'2026-11-28T10:15:00',user_id:'u_admin',user_name:'Admin User',user_role:'admin',action:'create',record_type:'batch',record_id:'b3',record_name:'Batch B3',details:'Created batch B3 for Pune Center'}
  ]
 }
 names.forEach((name,n)=>{
  const i=n+1,c2=i%3===0,center=c2?'c2':'c1',stg=i%6,k='k'+i,ph='98200'+(10100+i*37)
  const course=c2?['Data Entry','Customer Care'][i%2]:['Retail Sales','Data Entry','Customer Care'][i%3]
  S.candidates.push({
   id:k,created_at:`2026-${pad(5+Math.ceil(i/3))}-${pad(1+i)}T10:00:00`,
   center_id:center,mobilization_date:`2026-${pad(5+Math.ceil(i/3))}-${pad(1+i)}`,
   name,phone:ph,whatsapp:ph,category:['General','OBC','SC','ST'][i%4],
   qualification:['12th Pass','Graduate','10th Pass'][i%3],
   location:['Ambarnath','Ulhasnagar','Badlapur','Kalyan'][i%4],
   remarks:'',interest_type:'Training',course_interest:course,
   source:['Camp','Referral','Social Media','Walk-in'][i%4],
   referred_by:'',interested_join:stg===0?'No':'Yes',remark2:''
  })
  if(stg>=2){
   S.enrollments.push({
    id:'e'+i,candidate_id:k,enrollment_no:'NJS-2026-'+String(i).padStart(5,'0'),
    funder_id:i%2?'f1':'f2',gender:i%2?'Male':'Female',
    address:'Near station, '+['Ambarnath','Ulhasnagar','Badlapur','Kalyan'][i%4]+', Maharashtra',
    location:'Maharashtra',phone:ph,whatsapp:ph,email:name.split(' ')[0].toLowerCase()+'@mail.com',
    aadhar:'4321'+String(10000000+i*7919).slice(0,8),pan:'ABCDE'+(1000+i)+'F',
    qualification:'12th Pass',specialization:'General',dob:`${1996+i%9}-0${1+i%9}-1${i%9}`,
    annual_income:90000+i*8000,guardian_occupation:['Farmer','Driver','Shopkeeper','Labourer'][i%4]
   })
  }
  if(stg>=3){
   const done=stg>=4,m=(a,b)=>Math.min(150,a+(i*b)%70)
   S.trainings.push(applyTrainingCalculations({
    id:'t'+i,candidate_id:k,batch_id:c2?'b2':(i%2?'b1':'b3'),
    status:done?'Completed':(i%7===0?'Dropped':'Ongoing'),
    drop_reason:i%7===0&&!done?'Relocated':null,
    pre_marks:m(60,7),mid_marks:done?m(70,11):null,post_marks:done?m(75,13):null,
    certificate:done?'Yes':'No'
   }))
  }
  if(stg===5){
   S.placements.push({
    id:'p'+i,candidate_id:k,status:'Placed',company:comps[i%6],
    designation:['Sales Associate','Data Operator','Support Executive'][i%3],
    joining_date:`2026-${pad(8+i%3)}-15`,salary:12000+(i%5)*1500,
    fu1_date:'2026-10-20',fu1_remarks:'Working well',
    ...(i>10?{fu2_date:'2026-11-20',fu2_remarks:'Good feedback'}:{}),
    evidence_proof:'Offer Letter'
   })
  }
 })
 S.candidates.reverse()
 return S
}

function ensureDbShape(db){
 const seed=createSeedData()
 const out={
  centers:(db.centers||seed.centers).map(c=>({status:'Active',created_at:'2026-04-01T09:00:00',...c})),
  courses:(db.courses||seed.courses).map(c=>({status:'Active',created_at:'2026-04-01T09:00:00',...c})),
  funders:(db.funders||seed.funders).map(f=>({status:'Active',created_at:'2026-04-01T09:00:00',...f})),
  users:(db.users||seed.users).map(u=>({status:'Active',created_at:'2026-04-01T09:00:00',...u})),
  trainers:db.trainers||seed.trainers,
  batches:(db.batches||seed.batches).map(b=>({status:'Running',...b})),
  candidates:db.candidates||[],
  enrollments:db.enrollments||[],
  trainings:db.trainings||[],
  placements:db.placements||[],
  activity:db.activity||[]
 }
 return out
}

export function readDb(){
 try{
  const raw=localStorage.getItem(STORAGE_KEY)
  if(raw)return ensureDbShape(JSON.parse(raw))
 }catch(e){}
 const seeded=createSeedData()
 writeDb(seeded)
 return seeded
}

export function writeDb(db){
 try{localStorage.setItem(STORAGE_KEY,JSON.stringify(db))}catch(e){}
 return db
}

export function resetDb(){
 try{
  localStorage.removeItem(STORAGE_KEY)
  localStorage.removeItem('navjeevan_edu_students_v1')
  localStorage.removeItem('navjeevan_edu_photos_v1')
 }catch(e){}
 const seeded=createSeedData()
 writeDb(seeded)
 return seeded
}

export function getStoredTheme(){
 try{return localStorage.getItem(THEME_KEY)||'light'}catch(e){return 'light'}
}

export function setStoredTheme(theme){
 try{localStorage.setItem(THEME_KEY,theme)}catch(e){}
}

export function logActivity(db,{user,module,action,record_type,record_id,record_name,details}){
 const entry={
  id:generateId(),
  timestamp:new Date().toISOString(),
  user_id:user?.id||'u_admin',
  user_name:user?.full_name||'Admin User',
  user_role:user?.role||'admin',
  ...(module?{module}:{}),
  action,
  record_type,
  record_id,
  record_name:record_name||record_id||'–',
  details:details||''
 }
 db.activity=[entry,...(db.activity||[])].slice(0,250)
}

const active=arr=>(arr||[]).filter(r=>!r.deleted_at)

/**
 * Single role-scoping boundary for all services.
 * Filters out soft-deleted records everywhere.
 */
export function scopeForUser(user,db=readDb()){
 const role=user?.role||'admin'
 const candidatesAll=active(db.candidates)
 const enrollmentsAll=active(db.enrollments)
 const trainingsAll=active(db.trainings)
 const placementsAll=active(db.placements)
 const batchesAll=active(db.batches)

 if(role==='admin'){
  return {
   candidates:candidatesAll,
   enrollments:enrollmentsAll,
   trainings:trainingsAll,
   placements:placementsAll,
   batches:batchesAll
  }
 }
 if(role==='head'){
  const candidates=candidatesAll.filter(c=>c.center_id===user.center_id)
  const candIds=new Set(candidates.map(c=>c.id))
  return {
   candidates,
   enrollments:enrollmentsAll.filter(e=>candIds.has(e.candidate_id)),
   trainings:trainingsAll.filter(t=>candIds.has(t.candidate_id)),
   placements:placementsAll.filter(p=>candIds.has(p.candidate_id)),
   batches:batchesAll.filter(b=>b.center_id===user.center_id)
  }
 }
 if(role==='trainer'){
  const batches=batchesAll.filter(b=>b.trainer_id===user.id)
  const batchIds=new Set(batches.map(b=>b.id))
  const trainings=trainingsAll.filter(t=>batchIds.has(t.batch_id))
  const candIds=new Set(trainings.map(t=>t.candidate_id))
  return {
   candidates:candidatesAll.filter(c=>candIds.has(c.id)),
   enrollments:enrollmentsAll.filter(e=>candIds.has(e.candidate_id)),
   trainings,
   placements:placementsAll.filter(p=>candIds.has(p.candidate_id)),
   batches
  }
 }
 if(role==='placement'){
  const completedTrainings=trainingsAll.filter(t=>t.status==='Completed')
  const candIds=new Set(completedTrainings.map(t=>t.candidate_id))
  const candidates=candidatesAll.filter(c=>candIds.has(c.id))
  return {
   candidates,
   enrollments:[],
   trainings:completedTrainings,
   placements:placementsAll.filter(p=>candIds.has(p.candidate_id)),
   batches:batchesAll
  }
 }
 return {candidates:[],enrollments:[],trainings:[],placements:[],batches:[]}
}

const DELETED_TABLES=[
 ['candidate','candidates',r=>r.name],
 ['enrollment','enrollments',(r,db)=>db.candidates.find(c=>c.id===r.candidate_id)?.name||r.enrollment_no],
 ['training','trainings',(r,db)=>db.candidates.find(c=>c.id===r.candidate_id)?.name||r.id],
 ['placement','placements',(r,db)=>db.candidates.find(c=>c.id===r.candidate_id)?.name||r.company||r.id],
 ['batch','batches',r=>`Batch ${r.batch_no}`],
 ['center','centers',r=>r.name],
 ['course','courses',r=>r.name],
 ['funder','funders',r=>r.name],
 ['user','users',r=>r.full_name]
]

export function listDeletedRecords(user){
 if(user?.role!=='admin')return {data:[],error:'Only Admin can view deleted records.'}
 const db=readDb()
 const items=[]
 DELETED_TABLES.forEach(([type,table,getName])=>{
  (db[table]||[]).filter(r=>!!r.deleted_at).forEach(r=>{
   items.push({
    key:`${type}:${r.id}`,
    id:r.id,
    record_type:type,
    table,
    name:getName(r,db)||r.id,
    deleted_by:r.deleted_by||'Admin User',
    deleted_at:r.deleted_at,
    cascade_group:r.cascade_group||null
   })
  })
 })
 items.sort((a,b)=>String(b.deleted_at).localeCompare(String(a.deleted_at)))
 return {data:items,error:null}
}

export function restoreDeletedRecord(record_type,id,user){
 const db=readDb()
 const entry=DELETED_TABLES.find(([t])=>t===record_type)
 if(!entry)return {data:null,error:'Invalid record type.'}
 const [,table,getName]=entry
 const rec=(db[table]||[]).find(r=>r.id===id)
 if(!rec)return {data:null,error:'Deleted record not found.'}
 const group=rec.cascade_group
 delete rec.deleted_at
 delete rec.deleted_by
 delete rec.cascade_group
 if(record_type==='candidate'&&group){
  ['enrollments','trainings','placements'].forEach(t=>{
   db[t].forEach(r=>{
    if(r.candidate_id===id&&r.cascade_group===group){
     delete r.deleted_at
     delete r.deleted_by
     delete r.cascade_group
    }
   })
  })
 }
 if(record_type==='user'&&rec.role==='trainer'){
  const tIdx=db.trainers.findIndex(t=>t.id===rec.id)
  if(tIdx<0)db.trainers.push({id:rec.id,full_name:rec.full_name,center_id:rec.center_id})
 }
 logActivity(db,{user,action:'restore',record_type,record_id:id,record_name:getName(rec,db),details:`Restored ${record_type}`})
 writeDb(db)
 return {data:rec,error:null}
}

export function purgeDeletedRecord(record_type,id,user){
 if(user?.role!=='admin')return {data:null,error:'Only Admin can permanently delete records.'}
 const db=readDb()
 const entry=DELETED_TABLES.find(([t])=>t===record_type)
 if(!entry)return {data:null,error:'Invalid record type.'}
 const [,table,getName]=entry
 const rec=(db[table]||[]).find(r=>r.id===id)
 if(!rec)return {data:null,error:'Record not found.'}
 const name=getName(rec,db)
 db[table]=db[table].filter(r=>r.id!==id)
 if(record_type==='candidate'){
  ['enrollments','trainings','placements'].forEach(t=>{
   db[t]=db[t].filter(r=>r.candidate_id!==id)
  })
 }
 logActivity(db,{user,action:'purge',record_type,record_id:id,record_name:name,details:`Permanently deleted ${record_type}`})
 writeDb(db)
 return {data:{id},error:null}
}
