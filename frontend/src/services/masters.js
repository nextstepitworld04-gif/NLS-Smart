import {cleanObject} from '../utils/format'
import {isValidEmail,isValidPhone,isValidPincode} from '../utils/validators'
import {generateId,logActivity,readDb,restoreDeletedRecord,writeDb} from './mockDb'

const ALLOWED=new Set(['centers','courses','funders','trainers'])
const TYPE_MAP={centers:'center',courses:'course',funders:'funder',trainers:'trainer'}

function validateMaster(clean,table,db,excludeId=null){
 const name=String(clean.name||clean.full_name||'').trim()
 if(!name)return 'Name is required.'
 const dupName=db[table].some(x=>!x.deleted_at&&x.id!==excludeId&&x.name?.toLowerCase()===name.toLowerCase())
 if(dupName)return `"${name}" already exists.`
 if((table==='centers'||table==='courses')&&clean.code){
  const code=String(clean.code).trim().toUpperCase()
  const dupCode=db[table].some(x=>!x.deleted_at&&x.id!==excludeId&&x.code?.toUpperCase()===code)
  if(dupCode)return `Code "${code}" already exists.`
 }
 if(table==='centers'){
  if(!String(clean.address||'').trim())return 'Address is required.'
  if(clean.pincode&&!isValidPincode(clean.pincode))return 'Pincode must be 6 digits.'
 }
 if(clean.phone&&!isValidPhone(clean.phone))return 'Phone must be 10 digits.'
 if(clean.email&&!isValidEmail(clean.email))return 'Enter a valid email address.'
 return null
}

export async function list(filters={}){
 const db=readDb()
 const act=arr=>(arr||[]).filter(r=>!r.deleted_at)
 if(filters.table&&ALLOWED.has(filters.table)){
  return {data:act(db[filters.table]),error:null}
 }
 return {
  data:{centers:act(db.centers),courses:act(db.courses),funders:act(db.funders),trainers:act(db.trainers)},
  error:null
 }
}

export async function get(id,table='centers'){
 if(!ALLOWED.has(table))return {data:null,error:'Invalid master table.'}
 const db=readDb()
 const found=db[table].find(x=>x.id===id&&!x.deleted_at)||null
 return {data:found,error:found?null:'Record not found.'}
}

export async function create(payload,table='centers',user=null){
 if(!ALLOWED.has(table))return {data:null,error:'Invalid master table.'}
 const clean=cleanObject(payload)
 if(clean.code)clean.code=String(clean.code).trim().toUpperCase()
 const db=readDb()
 const err=validateMaster(clean,table,db)
 if(err)return {data:null,error:err}
 const rec={id:generateId(),status:'Active',created_at:new Date().toISOString(),...clean}
 db[table].unshift(rec)
 logActivity(db,{user,action:'create',record_type:TYPE_MAP[table],record_id:rec.id,record_name:rec.name||rec.full_name,details:`Created ${TYPE_MAP[table]}`})
 writeDb(db)
 return {data:rec,error:null}
}

export async function update(id,payload,table='centers',user=null){
 if(!ALLOWED.has(table))return {data:null,error:'Invalid master table.'}
 const clean=cleanObject(payload)
 if(clean.code)clean.code=String(clean.code).trim().toUpperCase()
 const db=readDb()
 const idx=db[table].findIndex(x=>x.id===id&&!x.deleted_at)
 if(idx<0)return {data:null,error:'Record not found.'}
 const merged={...db[table][idx],...clean,id}
 const err=validateMaster(merged,table,db,id)
 if(err)return {data:null,error:err}
 db[table][idx]=merged
 logActivity(db,{user,action:'edit',record_type:TYPE_MAP[table],record_id:id,record_name:merged.name||merged.full_name,details:`Updated ${TYPE_MAP[table]} (${merged.status||'Active'})`})
 writeDb(db)
 return {data:merged,error:null}
}

export async function remove(id,table='centers',user=null){
 if(!ALLOWED.has(table))return {data:null,error:'Invalid master table.'}
 const db=readDb()
 const idx=db[table].findIndex(x=>x.id===id&&!x.deleted_at)
 if(idx<0)return {data:null,error:'Record not found.'}
 const item=db[table][idx]
 if(table==='centers'){
  const cCnt=db.candidates.filter(c=>!c.deleted_at&&c.center_id===id).length
  const bCnt=db.batches.filter(b=>!b.deleted_at&&b.center_id===id).length
  const uCnt=(db.users||[]).filter(u=>!u.deleted_at&&u.center_id===id).length
  if(cCnt>0||bCnt>0||uCnt>0){
   return {data:null,blocked:true,error:`This center has ${cCnt} candidates, ${bCnt} batches and ${uCnt} users. Set it to Inactive instead.`}
  }
 }
 if(table==='courses'){
  const bCnt=db.batches.filter(b=>!b.deleted_at&&b.course_id===id).length
  const cCnt=db.candidates.filter(c=>!c.deleted_at&&c.course_interest===item.name).length
  if(bCnt>0||cCnt>0){
   return {data:null,blocked:true,error:`This course has ${cCnt} candidates and ${bCnt} batches. Set it to Inactive instead.`}
  }
 }
 if(table==='funders'){
  const eCnt=db.enrollments.filter(e=>!e.deleted_at&&e.funder_id===id).length
  if(eCnt>0){
   return {data:null,blocked:true,error:`This funder has ${eCnt} enrollments. Set it to Inactive instead.`}
  }
 }
 db[table][idx]={...item,deleted_at:new Date().toISOString(),deleted_by:user?.full_name||'Admin User'}
 logActivity(db,{user,action:'delete',record_type:TYPE_MAP[table],record_id:id,record_name:item.name||item.full_name,details:`Deleted ${TYPE_MAP[table]}`})
 writeDb(db)
 return {data:{id,name:item.name||item.full_name},error:null}
}

export async function restore(id,table='centers',user=null){
 return restoreDeletedRecord(TYPE_MAP[table],id,user)
}
