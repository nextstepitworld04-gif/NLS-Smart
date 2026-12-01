import {canDelete} from '../config/roles'
import {cleanObject} from '../utils/format'
import {isValidEmail,isValidPhone} from '../utils/validators'
import {generateId,logActivity,readDb,restoreDeletedRecord,writeDb} from './mockDb'

function validateUser(clean){
 if(!String(clean.full_name||'').trim())return 'Full Name is required.'
 if(!clean.role)return 'Role is required.'
 if((clean.role==='head'||clean.role==='trainer')&&!clean.center_id){
  return 'Center is required for Center Head and Trainer.'
 }
 if(clean.phone&&!isValidPhone(clean.phone))return 'Phone must be 10 digits.'
 if(clean.email&&!isValidEmail(clean.email))return 'Enter a valid email address.'
 return null
}

function syncTrainers(db){
 db.trainers=(db.users||[])
  .filter(u=>!u.deleted_at&&u.role==='trainer'&&u.status!=='Inactive')
  .map(u=>({id:u.id,full_name:u.full_name,center_id:u.center_id}))
}

export async function list(){
 const db=readDb()
 return {data:(db.users||[]).filter(u=>!u.deleted_at),error:null}
}

export async function get(id){
 const db=readDb()
 const found=(db.users||[]).find(u=>u.id===id&&!u.deleted_at)||null
 return {data:found,error:found?null:'User not found.'}
}

export async function create(payload,actor){
 const clean=cleanObject(payload)
 const err=validateUser(clean)
 if(err)return {data:null,error:err}
 const db=readDb()
 if(clean.email&&db.users.some(u=>!u.deleted_at&&u.email?.toLowerCase()===clean.email.toLowerCase())){
  return {data:null,error:`Email "${clean.email}" already exists.`}
 }
 const rec={id:generateId(),status:'Active',created_at:new Date().toISOString(),...clean}
 db.users.unshift(rec)
 syncTrainers(db)
 logActivity(db,{user:actor,action:'create',record_type:'user',record_id:rec.id,record_name:rec.full_name,details:`Added user (${rec.role})`})
 writeDb(db)
 return {data:rec,error:null}
}

export async function update(id,payload,actor){
 const clean=cleanObject(payload)
 const db=readDb()
 const idx=(db.users||[]).findIndex(u=>u.id===id&&!u.deleted_at)
 if(idx<0)return {data:null,error:'User not found.'}
 const merged={...db.users[idx],...clean,id}
 const err=validateUser(merged)
 if(err)return {data:null,error:err}
 db.users[idx]=merged
 syncTrainers(db)
 logActivity(db,{user:actor,action:'edit',record_type:'user',record_id:id,record_name:merged.full_name,details:`Updated user (${merged.role} · ${merged.status})`})
 writeDb(db)
 return {data:merged,error:null}
}

export async function remove(id,actor){
 const db=readDb()
 const idx=(db.users||[]).findIndex(u=>u.id===id&&!u.deleted_at)
 if(idx<0)return {data:null,error:'User not found.'}
 const target=db.users[idx]
 if(!canDelete(actor?.role,'user',target,actor)){
  return {data:null,error:'You cannot delete your own active Admin account.'}
 }
 db.users[idx]={...target,deleted_at:new Date().toISOString(),deleted_by:actor?.full_name||'Admin User'}
 syncTrainers(db)
 logActivity(db,{user:actor,action:'delete',record_type:'user',record_id:id,record_name:target.full_name,details:'Deleted user'})
 writeDb(db)
 return {data:{id,name:target.full_name},error:null}
}

export async function restore(id,actor){
 return restoreDeletedRecord('user',id,actor)
}
