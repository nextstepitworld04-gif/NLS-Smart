import {canDelete} from '../config/roles'
import {applyBatchCalculations} from '../utils/calculations'
import {cleanObject} from '../utils/format'
import {generateId,logActivity,readDb,restoreDeletedRecord,scopeForUser,writeDb} from './mockDb'

export async function list(filters={}){
 const db=readDb()
 const scoped=scopeForUser(filters.user,db)
 return {data:scoped.batches,error:null}
}

export async function get(id,user){
 const {data}=await list({user})
 const found=data.find(b=>b.id===id)||null
 return {data:found,error:found?null:'Batch not found.'}
}

export async function create(payload,user){
 const clean=cleanObject(payload)
 if(!String(clean.batch_no||'').trim())return {data:null,error:'Batch No is required.'}
 if(!clean.course_id)return {data:null,error:'Course is required.'}
 if(clean.start_date&&clean.end_date&&clean.end_date<clean.start_date)return {data:null,error:'End Date must be on or after Start Date.'}
 const centerId=user?.role==='head'?user.center_id:(clean.center_id||user?.center_id)
 if(!centerId)return {data:null,error:'Center is required.'}
 const db=readDb()
 const center=db.centers.find(c=>c.id===centerId&&!c.deleted_at)
 if(!center||center.status==='Inactive')return {data:null,error:'Please select an Active center.'}
 const course=db.courses.find(c=>c.id===clean.course_id&&!c.deleted_at)
 if(!course||course.status==='Inactive')return {data:null,error:'Please select an Active course.'}
 const rec=applyBatchCalculations({id:generateId(),status:'Planned',...clean,center_id:centerId})
 db.batches.unshift(rec)
 logActivity(db,{user,action:'create',record_type:'batch',record_id:rec.id,record_name:`Batch ${rec.batch_no}`,details:`Created batch (${rec.status})`})
 writeDb(db)
 return {data:rec,error:null}
}

export async function update(id,payload,user){
 const clean=cleanObject(payload)
 if(!String(clean.batch_no||'').trim())return {data:null,error:'Batch No is required.'}
 if(clean.start_date&&clean.end_date&&clean.end_date<clean.start_date)return {data:null,error:'End Date must be on or after Start Date.'}
 const db=readDb()
 const scoped=scopeForUser(user,db)
 if(!scoped.batches.some(b=>b.id===id))return {data:null,error:'Batch not found in your scope.'}
 const idx=db.batches.findIndex(b=>b.id===id&&!b.deleted_at)
 if(idx<0)return {data:null,error:'Batch not found.'}
 const rec=applyBatchCalculations({...db.batches[idx],...clean,id})
 db.batches[idx]=rec
 logActivity(db,{user,action:'edit',record_type:'batch',record_id:rec.id,record_name:`Batch ${rec.batch_no}`,details:`Updated batch (${rec.status})`})
 writeDb(db)
 return {data:rec,error:null}
}

export async function remove(id,user){
 const db=readDb()
 const idx=db.batches.findIndex(b=>b.id===id&&!b.deleted_at)
 if(idx<0)return {data:null,error:'Batch not found.'}
 const batch=db.batches[idx]
 if(!canDelete(user?.role,'batch',batch,user))return {data:null,error:'You do not have permission to delete this batch.'}
 const studentCount=db.trainings.filter(t=>!t.deleted_at&&t.batch_id===id).length
 if(studentCount>0){
  return {data:null,error:`Move or remove the ${studentCount} ${studentCount===1?'student':'students'} first.`}
 }
 db.batches[idx]={...batch,deleted_at:new Date().toISOString(),deleted_by:user?.full_name||'Admin User'}
 logActivity(db,{user,action:'delete',record_type:'batch',record_id:id,record_name:`Batch ${batch.batch_no}`,details:'Deleted batch'})
 writeDb(db)
 return {data:{id,name:`Batch ${batch.batch_no}`},error:null}
}

export async function restore(id,user){
 return restoreDeletedRecord('batch',id,user)
}
