import {apiRequest} from './apiClient'

export async function list(filters={}){
 if(filters.table){
  return apiRequest(`/masters/${encodeURIComponent(filters.table)}`)
 }
 return apiRequest('/masters')
}

export async function get(id,table='centers'){
 return apiRequest(`/masters/${encodeURIComponent(table)}/${encodeURIComponent(id)}`)
}

export async function create(payload,table='centers'){
 return apiRequest(`/masters/${encodeURIComponent(table)}`,{method:'POST',body:payload})
}

export async function update(id,payload,table='centers'){
 return apiRequest(`/masters/${encodeURIComponent(table)}/${encodeURIComponent(id)}`,{method:'PATCH',body:payload})
}

export async function remove(id,table='centers'){
 return apiRequest(`/masters/${encodeURIComponent(table)}/${encodeURIComponent(id)}`,{method:'DELETE'})
}

export async function restore(id,table='centers'){
 return apiRequest(`/masters/${encodeURIComponent(table)}/${encodeURIComponent(id)}/restore`,{method:'POST'})
}
