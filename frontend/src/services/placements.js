import {canDelete} from '../config/roles'
import {applyPlacementCalculations} from '../utils/calculations'
import {cleanObject} from '../utils/format'
import {generateId,logActivity,readDb,restoreDeletedRecord,scopeForUser,writeDb} from './mockDb'

function validatePlacement(payload,training){
 if(!training||training.status!=='Completed'){
  return 'Placement can only be recorded after Training Status is Completed.'
 }
 if(payload.salary!=null&&Number(payload.salary)<0){
  return 'Salary cannot be negative.'
 }
 return null
}

export async function list(filters={}){
 const db=readDb()
 const scoped=scopeForUser(filters.user,db)
 return {data:scoped.placements,error:null}
}

export async function get(id,user){
 const {data}=await list({user})
 const found=data.find(p=>p.id===id||p.candidate_id===id)||null
 return {data:found,error:found?null:'Placement record not found.'}
}

export async function create(payload,user){
 const clean=cleanObject(payload)
 const db=readDb()
 const scoped=scopeForUser(user,db)
 const candidate=scoped.candidates.find(c=>c.id===clean.candidate_id)
 const training=scoped.trainings.find(t=>t.candidate_id===clean.candidate_id)
 const err=validatePlacement(clean,training)
 if(err)return {data:null,error:err}
 const existingIdx=db.placements.findIndex(p=>p.candidate_id===clean.candidate_id&&!p.deleted_at)
 if(existingIdx>=0)return update(db.placements[existingIdx].id,clean,user)
 const rec=applyPlacementCalculations({id:generateId(),...clean})
 db.placements.unshift(rec)
 logActivity(db,{user,action:'create',record_type:'placement',record_id:rec.id,record_name:candidate?.name||rec.company,details:`Recorded placement (${rec.status})`})
 writeDb(db)
 return {data:rec,error:null}
}

export async function update(id,payload,user){
 const clean=cleanObject(payload)
 const db=readDb()
 const scoped=scopeForUser(user,db)
 const idx=db.placements.findIndex(p=>(p.id===id||p.candidate_id===id)&&!p.deleted_at)
 if(idx<0)return {data:null,error:'Placement record not found.'}
 const existing=db.placements[idx]
 const candidate=scoped.candidates.find(c=>c.id===existing.candidate_id)
 const training=scoped.trainings.find(t=>t.candidate_id===existing.candidate_id)
 const merged={...existing,...clean}
 const err=validatePlacement(merged,training)
 if(err)return {data:null,error:err}
 const rec=applyPlacementCalculations(merged)
 db.placements[idx]=rec
 logActivity(db,{user,action:'edit',record_type:'placement',record_id:rec.id,record_name:candidate?.name||rec.company,details:`Updated placement (${rec.status})`})
 writeDb(db)
 return {data:rec,error:null}
}

export async function remove(id,user){
 const db=readDb()
 const idx=db.placements.findIndex(p=>(p.id===id||p.candidate_id===id)&&!p.deleted_at)
 if(idx<0)return {data:null,error:'Placement record not found.'}
 const pl=db.placements[idx]
 const cand=db.candidates.find(c=>c.id===pl.candidate_id)
 if(!canDelete(user?.role,'placement',pl,user)){
  return {data:null,error:'Only Admin can delete placement records.'}
 }
 db.placements[idx]={...pl,deleted_at:new Date().toISOString(),deleted_by:user?.full_name||'Admin User'}
 logActivity(db,{user,action:'delete',record_type:'placement',record_id:pl.id,record_name:cand?.name||pl.company||'Placement',details:'Deleted placement record'})
 writeDb(db)
 return {data:{id:pl.id,name:cand?.name||pl.company||'Placement'},error:null}
}

export async function restore(id,user){
 return restoreDeletedRecord('placement',id,user)
}
