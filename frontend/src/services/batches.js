import {validateServicePayload} from '../utils/validators'
import {apiRequest} from './apiClient'

export async function list(){
 return apiRequest('/batches')
}

export async function get(id){
 return apiRequest(`/batches/${encodeURIComponent(id)}`)
}

export async function create(payload){
 const {data,error}=validateServicePayload('batch',payload,{isUpdate:false})
 if(error)return {data:null,error}
 return apiRequest('/batches',{method:'POST',body:data})
}

export async function update(id,payload){
 const {data,error}=validateServicePayload('batch',payload,{isUpdate:true})
 if(error)return {data:null,error}
 return apiRequest(`/batches/${encodeURIComponent(id)}`,{method:'PATCH',body:data})
}

export async function remove(id){
 return apiRequest(`/batches/${encodeURIComponent(id)}`,{method:'DELETE'})
}

export async function restore(id){
 return apiRequest(`/batches/${encodeURIComponent(id)}/restore`,{method:'POST'})
}
