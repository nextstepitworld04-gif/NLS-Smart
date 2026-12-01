import {canDelete} from '../config/roles'
import {cleanObject} from '../utils/format'
import {isValidPhone} from '../utils/validators'
import {generateId,logActivity,readDb,restoreDeletedRecord,scopeForUser,writeDb} from './mockDb'

function validateCandidate(payload){
 if(!String(payload.name||'').trim())return 'Candidate Name is required.'
 if(!isValidPhone(payload.phone))return 'Contact No. must be a 10-digit number.'
 if(payload.whatsapp&&!isValidPhone(payload.whatsapp))return 'WhatsApp No. must be a 10-digit number.'
 return null
}

function hydrateCandidates(scoped){
 const enrMap=new Map(scoped.enrollments.map(e=>[e.candidate_id,e]))
 const trMap=new Map(scoped.trainings.map(t=>[t.candidate_id,t]))
 const plMap=new Map(scoped.placements.map(p=>[p.candidate_id,p]))
 return scoped.candidates.map(c=>({
  ...c,
  enrollment:enrMap.get(c.id)||null,
  training:trMap.get(c.id)||null,
  placement:plMap.get(c.id)||null
 }))
}

export async function list(filters={}){
 const db=readDb()
 const scoped=scopeForUser(filters.user,db)
 let rows=hydrateCandidates(scoped)
 if(filters.q){
  const q=filters.q.toLowerCase()
  rows=rows.filter(c=>(c.name+c.phone+(c.enrollment?.enrollment_no||'')).toLowerCase().includes(q))
 }
 if(filters.center_id)rows=rows.filter(c=>c.center_id===filters.center_id)
 return {data:rows,error:null}
}

export async function get(id,user){
 const {data}=await list({user})
 const found=data.find(c=>c.id===id)||null
 return {data:found,error:found?null:'Candidate not found.'}
}

export async function findDuplicate({phone,excludeId}){
 if(!phone)return {data:null,error:null}
 const db=readDb()
 const hit=db.candidates.find(c=>!c.deleted_at&&c.phone===String(phone).trim()&&c.id!==excludeId)||null
 return {data:hit,error:null}
}

export async function create(payload,user){
 const clean=cleanObject(payload)
 const err=validateCandidate(clean)
 if(err)return {data:null,error:err}
 const db=readDb()
 const centerId=user?.role==='head'?user.center_id:(clean.center_id||user?.center_id)
 if(!centerId)return {data:null,error:'Center is required.'}
 const center=db.centers.find(c=>c.id===centerId&&!c.deleted_at)
 if(!center||center.status==='Inactive')return {data:null,error:'Please select an Active center.'}
 const rec={id:generateId(),...clean,center_id:centerId,created_at:new Date().toISOString()}
 db.candidates.unshift(rec)
 logActivity(db,{user,action:'create',record_type:'candidate',record_id:rec.id,record_name:rec.name,details:'Added mobilization record'})
 writeDb(db)
 return {data:rec,error:null}
}

export async function update(id,payload,user){
 const clean=cleanObject(payload)
 const err=validateCandidate(clean)
 if(err)return {data:null,error:err}
 const db=readDb()
 const scoped=scopeForUser(user,db)
 if(!scoped.candidates.some(c=>c.id===id))return {data:null,error:'Candidate not found in your scope.'}
 const idx=db.candidates.findIndex(c=>c.id===id&&!c.deleted_at)
 if(idx<0)return {data:null,error:'Candidate not found.'}
 const rec={...db.candidates[idx],...clean,id}
 db.candidates[idx]=rec
 logActivity(db,{user,action:'edit',record_type:'candidate',record_id:rec.id,record_name:rec.name,details:'Updated mobilization record'})
 writeDb(db)
 return {data:rec,error:null}
}

export async function remove(id,user){
 const db=readDb()
 const idx=db.candidates.findIndex(c=>c.id===id&&!c.deleted_at)
 if(idx<0)return {data:null,error:'Candidate not found.'}
 const cand=db.candidates[idx]
 if(!canDelete(user?.role,'candidate',cand,user))return {data:null,error:'You do not have permission to delete this candidate.'}
 const now=new Date().toISOString()
 const group=generateId()
 const by=user?.full_name||'Admin User'
 db.candidates[idx]={...cand,deleted_at:now,deleted_by:by,cascade_group:group}
 const removedStages=[]
 ;[['enrollment','enrollments'],['training','trainings'],['placement','placements']].forEach(([label,table])=>{
  db[table]=db[table].map(r=>{
   if(r.candidate_id===id&&!r.deleted_at){
    removedStages.push(label)
    return {...r,deleted_at:now,deleted_by:by,cascade_group:group}
   }
   return r
  })
 })
 logActivity(db,{user,action:'delete',record_type:'candidate',record_id:id,record_name:cand.name,details:`Soft-deleted candidate${removedStages.length?` (+ ${removedStages.join(', ')})`:''}`})
 writeDb(db)
 return {data:{id,name:cand.name,removedStages},error:null}
}

export async function restore(id,user){
 return restoreDeletedRecord('candidate',id,user)
}
