import {apiRequest} from './apiClient'

export async function list(){
 return apiRequest('/trainings')
}

export async function get(id){
 return apiRequest(`/trainings/${encodeURIComponent(id)}`)
}

export async function create(payload){
 return apiRequest('/trainings',{method:'POST',body:payload})
}

export async function update(id,payload){
 return apiRequest(`/trainings/${encodeURIComponent(id)}`,{method:'PATCH',body:payload})
}

export async function remove(id){
 return apiRequest(`/trainings/${encodeURIComponent(id)}`,{method:'DELETE'})
}

export async function restore(id){
 return apiRequest(`/trainings/${encodeURIComponent(id)}/restore`,{method:'POST'})
}
