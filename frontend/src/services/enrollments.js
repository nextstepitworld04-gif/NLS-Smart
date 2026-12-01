import {canDelete} from '../config/roles'
import {applyEnrollmentCalculations} from '../utils/calculations'
import {cleanObject} from '../utils/format'
import {isValidAadhar,isValidPan,isValidPhone} from '../utils/validators'
import {generateId,logActivity,readDb,restoreDeletedRecord,scopeForUser,writeDb} from './mockDb'

function validateEnrollment(payload,candidate){
 if(!candidate)return 'Candidate record not found.'
 if(candidate.interested_join!=='Yes')return 'Enrollment is only allowed for candidates marked "Interested to Join = Yes".'
 if(!String(payload.address||'').trim())return 'Address is required.'
 if(!payload.dob)return 'Date of Birth is required.'
 if(!isValidAadhar(payload.aadhar))return 'Aadhar No. must be exactly 12 digits.'
 if(payload.pan&&!isValidPan(payload.pan))return 'PAN No. must match format ABCDE1234F.'
 if(payload.phone&&!isValidPhone(payload.phone))return 'Contact No. must be a 10-digit number.'
 if(payload.whatsapp&&!isValidPhone(payload.whatsapp))return 'WhatsApp No. must be a 10-digit number.'
 return null
}

export async function list(filters={}){
 const db=readDb()
 const scoped=scopeForUser(filters.user,db)
 return {data:scoped.enrollments,error:null}
}

export async function get(id,user){
 const {data}=await list({user})
 const found=data.find(e=>e.id===id||e.candidate_id===id)||null
 return {data:found,error:found?null:'Enrollment not found.'}
}

export async function findDuplicate({aadhar,excludeCandidateId}){
 if(!aadhar)return {data:null,error:null}
 const db=readDb()
 const hit=db.enrollments.find(e=>!e.deleted_at&&e.aadhar===String(aadhar).trim()&&e.candidate_id!==excludeCandidateId)
 if(!hit)return {data:null,error:null}
 const cand=db.candidates.find(c=>c.id===hit.candidate_id)
 return {data:{...hit,candidate_name:cand?.name||hit.enrollment_no},error:null}
}

export async function create(payload,user){
 const clean=cleanObject(payload)
 const db=readDb()
 const scoped=scopeForUser(user,db)
 const candidate=scoped.candidates.find(c=>c.id===clean.candidate_id)
 const err=validateEnrollment(clean,candidate)
 if(err)return {data:null,error:err}
 const existingIdx=db.enrollments.findIndex(e=>e.candidate_id===clean.candidate_id&&!e.deleted_at)
 if(existingIdx>=0)return update(db.enrollments[existingIdx].id,clean,user)
 const rec=applyEnrollmentCalculations({id:generateId(),...clean},db.enrollments.length)
 db.enrollments.unshift(rec)
 logActivity(db,{user,action:'create',record_type:'enrollment',record_id:rec.id,record_name:candidate.name,details:`Enrolled (${rec.enrollment_no})`})
 writeDb(db)
 return {data:rec,error:null}
}

export async function update(id,payload,user){
 const clean=cleanObject(payload)
 const db=readDb()
 const scoped=scopeForUser(user,db)
 const idx=db.enrollments.findIndex(e=>(e.id===id||e.candidate_id===id)&&!e.deleted_at)
 if(idx<0)return {data:null,error:'Enrollment not found.'}
 const existing=db.enrollments[idx]
 const candidate=scoped.candidates.find(c=>c.id===existing.candidate_id)
 const merged={...existing,...clean}
 const err=validateEnrollment(merged,candidate)
 if(err)return {data:null,error:err}
 const rec=applyEnrollmentCalculations(merged,db.enrollments.length)
 db.enrollments[idx]=rec
 logActivity(db,{user,action:'edit',record_type:'enrollment',record_id:rec.id,record_name:candidate.name,details:`Updated enrollment (${rec.enrollment_no})`})
 writeDb(db)
 return {data:rec,error:null}
}

export async function remove(id,user){
 const db=readDb()
 const idx=db.enrollments.findIndex(e=>(e.id===id||e.candidate_id===id)&&!e.deleted_at)
 if(idx<0)return {data:null,error:'Enrollment not found.'}
 const enr=db.enrollments[idx]
 const cand=db.candidates.find(c=>c.id===enr.candidate_id)
 if(!canDelete(user?.role,'enrollment',{...enr,center_id:cand?.center_id},user)){
  return {data:null,error:'You do not have permission to delete this enrollment.'}
 }
 db.enrollments[idx]={...enr,deleted_at:new Date().toISOString(),deleted_by:user?.full_name||'Admin User'}
 logActivity(db,{user,action:'delete',record_type:'enrollment',record_id:enr.id,record_name:cand?.name||enr.enrollment_no,details:'Deleted enrollment record'})
 writeDb(db)
 return {data:{id:enr.id,name:cand?.name||enr.enrollment_no},error:null}
}

export async function restore(id,user){
 return restoreDeletedRecord('enrollment',id,user)
}
