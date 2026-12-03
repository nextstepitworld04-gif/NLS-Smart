import {apiRequest} from './apiClient'

export async function list(filters={}){
 return apiRequest('/education',{
  params:{
   q:filters.q,
   center_id:filters.center_id,
   class_selected:filters.class_selected,
   gender:filters.gender,
   status:filters.status,
   date_from:filters.date_from,
   date_to:filters.date_to
  }
 })
}

export async function get(id){
 return apiRequest(`/education/${encodeURIComponent(id)}`)
}

export async function create(payload,_user,options={}){
 return apiRequest('/education',{
  method:'POST',
  params:{draft:options.draft?'true':undefined},
  body:payload
 })
}

export async function update(id,payload,_user,options={}){
 return apiRequest(`/education/${encodeURIComponent(id)}`,{
  method:'PATCH',
  params:{draft:options.draft?'true':undefined},
  body:payload
 })
}

export function previewNextSrNo(){
 return 1
}

export async function getNextSrNo(centerId){
 const res=await apiRequest('/education/next-sr',{params:{center_id:centerId}})
 return res.data?.sr_no||1
}

export async function findDuplicates({center_id,gr_no,aadhaar_number,excludeId}={}){
 return apiRequest('/education/duplicates',{
  params:{center_id,gr_no,aadhaar_number,excludeId}
 })
}

export async function remove(id){
 return apiRequest(`/education/${encodeURIComponent(id)}`,{method:'DELETE'})
}

export async function restore(id){
 return apiRequest(`/education/${encodeURIComponent(id)}/restore`,{method:'POST'})
}

export async function purge(id){
 return apiRequest(`/education/${encodeURIComponent(id)}/purge`,{method:'DELETE'})
}

export async function listDeleted(){
 return apiRequest('/education/deleted')
}

export async function getPhoto(studentId){
 if(!studentId)return {data:null,error:null}
 return apiRequest(`/education/${encodeURIComponent(studentId)}/photo`)
}

export async function setPhoto(studentId,imageData){
 if(!studentId)return {data:null,error:'Student ID is required.'}
 return apiRequest(`/education/${encodeURIComponent(studentId)}/photo`,{
  method:'PUT',
  body:{imageData}
 })
}

export async function resetEducationStorage(){
 return {data:null,error:null}
}
