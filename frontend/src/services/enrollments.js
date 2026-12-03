import {apiRequest} from './apiClient'

export async function list(){
 return apiRequest('/enrollments')
}

export async function get(id){
 return apiRequest(`/enrollments/${encodeURIComponent(id)}`)
}

export async function findDuplicate({aadhar,excludeCandidateId}={}){
 if(!aadhar)return {data:null,error:null}
 return apiRequest('/enrollments/duplicate',{params:{aadhar,excludeCandidateId}})
}

export async function create(payload){
 return apiRequest('/enrollments',{method:'POST',body:payload})
}

export async function update(id,payload){
 return apiRequest(`/enrollments/${encodeURIComponent(id)}`,{method:'PATCH',body:payload})
}

export async function remove(id){
 return apiRequest(`/enrollments/${encodeURIComponent(id)}`,{method:'DELETE'})
}

export async function restore(id){
 return apiRequest(`/enrollments/${encodeURIComponent(id)}/restore`,{method:'POST'})
}
