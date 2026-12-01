import {canDelete} from '../config/roles'
import {applyTrainingCalculations} from '../utils/calculations'
import {cleanObject} from '../utils/format'
import {isValidMark} from '../utils/validators'
import {generateId,logActivity,readDb,restoreDeletedRecord,scopeForUser,writeDb} from './mockDb'

function validateTraining(payload,candidate,enrollment,batch){
 if(!candidate)return 'Candidate not found in your scope.'
 if(!enrollment)return 'Training and batch assignment is only allowed for enrolled candidates.'
 if(payload.batch_id){
  if(!batch||batch.deleted_at)return 'Selected batch was not found.'
  if(batch.center_id!==candidate.center_id)return 'Batch must belong to the same center as the candidate.'
 }
 if(payload.status==='Dropped'&&!String(payload.drop_reason||'').trim()){
  return 'Please enter a reason when setting status to Dropped.'
 }
 if(!isValidMark(payload.pre_marks)||!isValidMark(payload.mid_marks)||!isValidMark(payload.post_marks)){
  return 'Marks must be between 0 and 150.'
 }
 return null
}

export async function list(filters={}){
 const db=readDb()
 const scoped=scopeForUser(filters.user,db)
 return {data:scoped.trainings,error:null}
}

export async function get(id,user){
 const {data}=await list({user})
 const found=data.find(t=>t.id===id||t.candidate_id===id)||null
 return {data:found,error:found?null:'Training record not found.'}
}

export async function create(payload,user){
 const clean=cleanObject(payload)
 const db=readDb()
 const scoped=scopeForUser(user,db)
 const candidate=scoped.candidates.find(c=>c.id===clean.candidate_id)
 const enrollment=db.enrollments.find(e=>e.candidate_id===clean.candidate_id&&!e.deleted_at)
 const batch=clean.batch_id?db.batches.find(b=>b.id===clean.batch_id&&!b.deleted_at):null
 const err=validateTraining(clean,candidate,enrollment,batch)
 if(err)return {data:null,error:err}
 const existingIdx=db.trainings.findIndex(t=>t.candidate_id===clean.candidate_id&&!t.deleted_at)
 if(existingIdx>=0)return update(db.trainings[existingIdx].id,clean,user)
 const rec=applyTrainingCalculations({id:generateId(),status:'Ongoing',certificate:'No',...clean})
 db.trainings.unshift(rec)
 logActivity(db,{user,action:'create',record_type:'training',record_id:rec.id,record_name:candidate.name,details:`Assigned training (${rec.status})`})
 writeDb(db)
 return {data:rec,error:null}
}

export async function update(id,payload,user){
 const clean=cleanObject(payload)
 const db=readDb()
 const scoped=scopeForUser(user,db)
 const idx=db.trainings.findIndex(t=>(t.id===id||t.candidate_id===id)&&!t.deleted_at)
 if(idx<0)return {data:null,error:'Training record not found.'}
 const existing=db.trainings[idx]
 const candidate=scoped.candidates.find(c=>c.id===existing.candidate_id)
 const enrollment=db.enrollments.find(e=>e.candidate_id===existing.candidate_id&&!e.deleted_at)
 const merged={...existing,...clean}
 const batch=merged.batch_id?db.batches.find(b=>b.id===merged.batch_id&&!b.deleted_at):null
 const err=validateTraining(merged,candidate,enrollment,batch)
 if(err)return {data:null,error:err}
 const rec=applyTrainingCalculations(merged)
 db.trainings[idx]=rec
 const transferred=clean.batch_id&&existing.batch_id&&clean.batch_id!==existing.batch_id
 logActivity(db,{user,action:'edit',record_type:'training',record_id:rec.id,record_name:candidate.name,details:transferred?`Transferred batch & updated training (${rec.status})`:`Updated training (${rec.status})`})
 writeDb(db)
 return {data:rec,error:null}
}

export async function remove(id,user){
 const db=readDb()
 const idx=db.trainings.findIndex(t=>(t.id===id||t.candidate_id===id)&&!t.deleted_at)
 if(idx<0)return {data:null,error:'Training record not found.'}
 const tr=db.trainings[idx]
 const cand=db.candidates.find(c=>c.id===tr.candidate_id)
 if(!canDelete(user?.role,'training',{...tr,center_id:cand?.center_id},user)){
  return {data:null,error:'You do not have permission to delete this training record.'}
 }
 db.trainings[idx]={...tr,deleted_at:new Date().toISOString(),deleted_by:user?.full_name||'Admin User'}
 logActivity(db,{user,action:'delete',record_type:'training',record_id:tr.id,record_name:cand?.name||tr.id,details:'Deleted training record'})
 writeDb(db)
 return {data:{id:tr.id,name:cand?.name||tr.id},error:null}
}

export async function restore(id,user){
 return restoreDeletedRecord('training',id,user)
}
