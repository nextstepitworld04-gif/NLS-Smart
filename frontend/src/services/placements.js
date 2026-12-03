import {apiRequest} from './apiClient'

export async function list(){
 return apiRequest('/placements')
}

export async function get(id){
 return apiRequest(`/placements/${encodeURIComponent(id)}`)
}

export async function create(payload){
 return apiRequest('/placements',{method:'POST',body:payload})
}

export async function update(id,payload){
 return apiRequest(`/placements/${encodeURIComponent(id)}`,{method:'PATCH',body:payload})
}

export async function remove(id){
 return apiRequest(`/placements/${encodeURIComponent(id)}`,{method:'DELETE'})
}

export async function restore(id){
 return apiRequest(`/placements/${encodeURIComponent(id)}/restore`,{method:'POST'})
}
