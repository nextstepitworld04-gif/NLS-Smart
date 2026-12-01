import {useCallback} from 'react'
import {useApp} from '../../app/AppProviders'
import * as batchesService from '../../services/batches'
import * as trainingsService from '../../services/trainings'

export function useTraining(){
 const {cands,batches,courses,centers,trainers,profile,loading,error,reload,toast,softDeleteWithUndo}=useApp()

 const saveBatch=useCallback(async(payload,existingId)=>{
  const res=existingId
   ?await batchesService.update(existingId,payload,profile)
   :await batchesService.create({...payload,center_id:payload.center_id||profile.center_id},profile)
  if(res.error)return res.error
  await reload()
  toast('Saved successfully ✓')
  return null
 },[profile,reload,toast])

 const removeBatch=useCallback(async batch=>{
  return softDeleteWithUndo('batch',batch.id,`Batch ${batch.batch_no}`,()=>batchesService.remove(batch.id,profile))
 },[profile,softDeleteWithUndo])

 const saveTraining=useCallback(async(candidateId,payload)=>{
  const res=await trainingsService.create({candidate_id:candidateId,...payload},profile)
  if(res.error)return res.error
  await reload()
  toast('Saved successfully ✓')
  return null
 },[profile,reload,toast])

 const removeTraining=useCallback(async candidate=>{
  if(!candidate.training)return {error:'No training record'}
  return softDeleteWithUndo('training',candidate.training.id,candidate.name,()=>trainingsService.remove(candidate.training.id,profile))
 },[profile,softDeleteWithUndo])

 return {data:cands,batches,courses,centers,trainers,profile,loading,error,reload,save:saveTraining,removeTraining,saveBatch,removeBatch}
}
