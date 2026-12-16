import {useCallback} from 'react'
import {useApp} from '../../app/AppProviders'
import * as enrollmentsService from '../../services/enrollments'
import {maskAadhar} from '../../utils/validators'

export function useEnrollment(){
 const {cands,funders,courses,centers,profile,loading,error,reload,toast,softDeleteWithUndo}=useApp()

 const save=useCallback(async(candidateId,payload)=>{
  const res=await enrollmentsService.create({candidate_id:candidateId,...payload},profile)
  if(res.error)return res.error
  await reload()
  toast('Saved successfully ✓')
  return null
 },[profile,reload,toast])

 const remove=useCallback(async candidate=>{
  if(!candidate.enrollment)return {error:'No enrollment record'}
  return softDeleteWithUndo('enrollment',candidate.enrollment.id,candidate.name,()=>enrollmentsService.remove(candidate.enrollment.id,profile))
 },[profile,softDeleteWithUndo])

 const checkDuplicate=useCallback(async(payload,candidateId)=>{
  const {data}=await enrollmentsService.findDuplicate({aadhar:payload.aadhar,excludeCandidateId:candidateId})
  if(data?.otherCenter)return data.message
  if(data)return `${data.candidate_name} already uses Aadhar number (${maskAadhar(payload.aadhar,false)}).`
  return null
 },[])

 return {data:cands,funders,courses,centers,profile,loading,error,reload,save,remove,checkDuplicate}
}
