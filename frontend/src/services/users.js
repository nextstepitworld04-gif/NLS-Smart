import {validateServicePayload} from '../utils/validators'
import {apiRequest} from './apiClient'

export async function list(){
 return apiRequest('/users')
}

export async function listTrainers(){
 return apiRequest('/users/trainers')
}

export async function get(id){
 return apiRequest(`/users/${encodeURIComponent(id)}`)
}

export async function create(payload){
 const {data,error}=validateServicePayload('user',payload,{isUpdate:false})
 if(error)return {data:null,error}
 return apiRequest('/users',{method:'POST',body:data})
}

export async function update(id,payload){
 const {data,error}=validateServicePayload('user',payload,{isUpdate:true})
 if(error)return {data:null,error}
 return apiRequest(`/users/${encodeURIComponent(id)}`,{method:'PATCH',body:data})
}

export async function remove(id){
 return apiRequest(`/users/${encodeURIComponent(id)}`,{method:'DELETE'})
}

export async function restore(id){
 return apiRequest(`/users/${encodeURIComponent(id)}/restore`,{method:'POST'})
}
