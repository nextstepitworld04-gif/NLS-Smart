import {useCallback} from 'react'
import {useApp} from '../../app/AppProviders'
import * as deletedService from '../../services/deleted'
import * as educationService from '../../services/education'
import * as mastersService from '../../services/masters'
import * as usersService from '../../services/users'

export function useSetup(){
 const {
  cands,batches,centers,courses,funders,users,activity,deletedRecords,
  profile,loading,error,reload,toast,softDeleteWithUndo
 }=useApp()

 const saveMaster=useCallback(async(table,payload,existingId)=>{
  const res=existingId
   ?await mastersService.update(existingId,payload,table,profile)
   :await mastersService.create(payload,table,profile)
  if(res.error)return res.error
  await reload()
  toast('Saved successfully ✓')
  return null
 },[profile,reload,toast])

 const removeMaster=useCallback(async(table,item)=>{
  const singular=table.slice(0,-1)
  return softDeleteWithUndo(singular,item.id,item.name,()=>mastersService.remove(item.id,table,profile))
 },[profile,softDeleteWithUndo])

 const setMasterInactive=useCallback(async(table,item)=>{
  const res=await mastersService.update(item.id,{status:'Inactive'},table,profile)
  if(res.error)return res.error
  await reload()
  toast(`${item.name} set to Inactive`)
  return null
 },[profile,reload,toast])

 const saveUser=useCallback(async(payload,existingId)=>{
  const res=existingId
   ?await usersService.update(existingId,payload,profile)
   :await usersService.create(payload,profile)
  if(res.error)return res.error
  await reload()
  toast('Saved successfully ✓')
  return null
 },[profile,reload,toast])

 const removeUser=useCallback(async u=>{
  return softDeleteWithUndo('user',u.id,u.full_name,()=>usersService.remove(u.id,profile))
 },[profile,softDeleteWithUndo])

 const restoreItem=useCallback(async item=>{
  const res=item.record_type==='education_student'
   ?await educationService.restore(item.id,profile)
   :await deletedService.restoreDeletedRecord(item.record_type,item.id)
  if(res.error){toast(res.error,{tone:'er'});return}
  await reload()
  toast(`Restored ${item.name}`)
 },[profile,reload,toast])

 const purgeItem=useCallback(async item=>{
  const res=item.record_type==='education_student'
   ?await educationService.purge(item.id,profile)
   :await deletedService.purgeDeletedRecord(item.record_type,item.id)
  if(res.error){toast(res.error,{tone:'er'});return}
  await reload()
  toast(`Permanently deleted ${item.name}`)
 },[profile,reload,toast])

 // Keep legacy signature `save(table, name)` working if called directly
 const save=useCallback((table,name)=>saveMaster(table,{name}),[saveMaster])

 return {
  data:{centers,courses,funders,users,activity,deletedRecords,cands,batches},
  profile,loading,error,reload,save,
  saveMaster,removeMaster,setMasterInactive,
  saveUser,removeUser,restoreItem,purgeItem
 }
}
