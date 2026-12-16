import {useCallback} from 'react'
import {useApp} from '../../app/AppProviders'
import * as candidatesService from '../../services/candidates'

export function useMobilization(){
 const {cands,courses,centers,profile,loading,error,reload,toast,openProfile,softDeleteWithUndo}=useApp()

 const save=useCallback(async(payload,existingId)=>{
  const res=existingId
   ?await candidatesService.update(existingId,payload,profile)
   :await candidatesService.create({...payload,center_id:payload.center_id||profile.center_id},profile)
  if(res.error)return res.error
  await reload()
  toast('Saved successfully ✓')
  return null
 },[profile,reload,toast])

 const remove=useCallback(async candidate=>{
  return softDeleteWithUndo('candidate',candidate.id,candidate.name,()=>candidatesService.remove(candidate.id,profile))
 },[profile,softDeleteWithUndo])

 const checkDuplicate=useCallback(async(payload,existingId)=>{
  const {data}=await candidatesService.findDuplicate({phone:payload.phone,excludeId:existingId})
  if(data?.otherCenter)return data.message
  if(data)return `${data.name} already uses contact number ${payload.phone}.`
  return null
 },[])

 return {data:cands,courses,centers,profile,loading,error,reload,save,remove,checkDuplicate,openProfile}
}
