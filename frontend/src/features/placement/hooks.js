import {useCallback} from 'react'
import {useApp} from '../../app/AppProviders'
import * as placementsService from '../../services/placements'

export function usePlacement(){
 const {cands,centers,courses,profile,loading,error,reload,toast,softDeleteWithUndo}=useApp()

 const save=useCallback(async(candidateId,payload)=>{
  const res=await placementsService.create({candidate_id:candidateId,...payload},profile)
  if(res.error)return res.error
  await reload()
  toast('Saved successfully ✓')
  return null
 },[profile,reload,toast])

 const remove=useCallback(async candidate=>{
  if(!candidate.placement)return {error:'No placement record'}
  return softDeleteWithUndo('placement',candidate.placement.id,candidate.name,()=>placementsService.remove(candidate.placement.id,profile))
 },[profile,softDeleteWithUndo])

 return {data:cands,centers,courses,profile,loading,error,reload,save,remove}
}
