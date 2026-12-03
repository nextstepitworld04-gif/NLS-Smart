import {apiRequest} from './apiClient'

export async function list(filters={}){
 return apiRequest('/candidates',{
  params:{q:filters.q,center_id:filters.center_id}
 })
}

export async function get(id){
 return apiRequest(`/candidates/${encodeURIComponent(id)}`)
}

export async function findDuplicate({phone,excludeId}={}){
 if(!phone)return {data:null,error:null}
 return apiRequest('/candidates/duplicate',{params:{phone,excludeId}})
}

export async function create(payload){
 return apiRequest('/candidates',{method:'POST',body:payload})
}

export async function update(id,payload){
 return apiRequest(`/candidates/${encodeURIComponent(id)}`,{method:'PATCH',body:payload})
}

export async function remove(id){
 return apiRequest(`/candidates/${encodeURIComponent(id)}`,{method:'DELETE'})
}

export async function restore(id){
 return apiRequest(`/candidates/${encodeURIComponent(id)}/restore`,{method:'POST'})
}
