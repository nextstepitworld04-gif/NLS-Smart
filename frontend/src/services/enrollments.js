import {digitsOnly,validateServicePayload} from '../utils/validators'
import {apiRequest} from './apiClient'

export async function list(){
 return apiRequest('/enrollments')
}

export async function get(id){
 return apiRequest(`/enrollments/${encodeURIComponent(id)}`)
}

export async function getSensitive(id){
 return apiRequest(`/enrollments/${encodeURIComponent(id)}/sensitive`)
}

export async function findDuplicate({aadhar,excludeCandidateId}={}){
 const cleanAadhar=digitsOnly(aadhar)
 if(!cleanAadhar)return {data:null,error:null}
 return apiRequest('/enrollments/duplicate',{method:'POST',body:{aadhar:cleanAadhar,excludeCandidateId}})
}

export async function create(payload){
 const {data,error}=validateServicePayload('enrollment',payload,{isUpdate:false})
 if(error)return {data:null,error}
 return apiRequest('/enrollments',{method:'POST',body:data})
}

export async function update(id,payload){
 const {data,error}=validateServicePayload('enrollment',payload,{isUpdate:true})
 if(error)return {data:null,error}
 return apiRequest(`/enrollments/${encodeURIComponent(id)}`,{method:'PATCH',body:data})
}

export async function remove(id){
 return apiRequest(`/enrollments/${encodeURIComponent(id)}`,{method:'DELETE'})
}

export async function restore(id){
 return apiRequest(`/enrollments/${encodeURIComponent(id)}/restore`,{method:'POST'})
}
