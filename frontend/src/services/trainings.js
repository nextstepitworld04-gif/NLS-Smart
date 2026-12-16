import {validateServicePayload} from '../utils/validators'
import {apiRequest} from './apiClient'

export async function list(){
 return apiRequest('/trainings')
}

export async function get(id){
 return apiRequest(`/trainings/${encodeURIComponent(id)}`)
}

export async function create(payload){
 const {data,error}=validateServicePayload('training',payload,{isUpdate:false})
 if(error)return {data:null,error}
 return apiRequest('/trainings',{method:'POST',body:data})
}

export async function update(id,payload){
 const {data,error}=validateServicePayload('training',payload,{isUpdate:true})
 if(error)return {data:null,error}
 return apiRequest(`/trainings/${encodeURIComponent(id)}`,{method:'PATCH',body:data})
}

export async function remove(id){
 return apiRequest(`/trainings/${encodeURIComponent(id)}`,{method:'DELETE'})
}

export async function restore(id){
 return apiRequest(`/trainings/${encodeURIComponent(id)}/restore`,{method:'POST'})
}
