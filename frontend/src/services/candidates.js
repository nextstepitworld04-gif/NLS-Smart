import {digitsOnly,validateServicePayload} from '../utils/validators'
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
 const cleanPhone=digitsOnly(phone)
 if(!cleanPhone)return {data:null,error:null}
 return apiRequest('/candidates/duplicate',{method:'POST',body:{phone:cleanPhone,excludeId}})
}

export async function create(payload){
 const {data,error}=validateServicePayload('candidate',payload,{isUpdate:false})
 if(error)return {data:null,error}
 return apiRequest('/candidates',{method:'POST',body:data})
}

export async function update(id,payload){
 const {data,error}=validateServicePayload('candidate',payload,{isUpdate:true})
 if(error)return {data:null,error}
 return apiRequest(`/candidates/${encodeURIComponent(id)}`,{method:'PATCH',body:data})
}

export async function remove(id){
 return apiRequest(`/candidates/${encodeURIComponent(id)}`,{method:'DELETE'})
}

export async function restore(id){
 return apiRequest(`/candidates/${encodeURIComponent(id)}/restore`,{method:'POST'})
}
