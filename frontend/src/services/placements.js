import {validateServicePayload} from '../utils/validators'
import {apiRequest} from './apiClient'

export async function list(){
 return apiRequest('/placements')
}

export async function get(id){
 return apiRequest(`/placements/${encodeURIComponent(id)}`)
}

export async function create(payload){
 const {data,error}=validateServicePayload('placement',payload,{isUpdate:false})
 if(error)return {data:null,error}
 return apiRequest('/placements',{method:'POST',body:data})
}

export async function update(id,payload){
 const {data,error}=validateServicePayload('placement',payload,{isUpdate:true})
 if(error)return {data:null,error}
 return apiRequest(`/placements/${encodeURIComponent(id)}`,{method:'PATCH',body:data})
}

export async function remove(id){
 return apiRequest(`/placements/${encodeURIComponent(id)}`,{method:'DELETE'})
}

export async function restore(id){
 return apiRequest(`/placements/${encodeURIComponent(id)}/restore`,{method:'POST'})
}
