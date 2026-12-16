import {digitsOnly,sanitizeText,validateServicePayload} from '../utils/validators'
import {apiRequest} from './apiClient'

const SAFE_DATA_IMAGE_RE=/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/

export async function list(filters={}){
 return apiRequest('/education',{
  params:{
   q:filters.q,
   center_id:filters.center_id,
   class_selected:filters.class_selected,
   gender:filters.gender,
   status:filters.status,
   date_from:filters.date_from,
   date_to:filters.date_to
  }
 })
}

export async function get(id){
 return apiRequest(`/education/${encodeURIComponent(id)}`)
}

export async function getSensitive(id){
 return apiRequest(`/education/${encodeURIComponent(id)}/sensitive`)
}

export async function create(payload,_user,options={}){
 const {data,error}=validateServicePayload('education',payload,{isUpdate:false,isDraft:!!options.draft})
 if(error)return {data:null,error}
 return apiRequest('/education',{
  method:'POST',
  params:{draft:options.draft?'true':undefined},
  body:data
 })
}

export async function update(id,payload,_user,options={}){
 const {data,error}=validateServicePayload('education',payload,{isUpdate:true,isDraft:!!options.draft})
 if(error)return {data:null,error}
 return apiRequest(`/education/${encodeURIComponent(id)}`,{
  method:'PATCH',
  params:{draft:options.draft?'true':undefined},
  body:data
 })
}

export function previewNextSrNo(){
 return 1
}

export async function getNextSrNo(centerId){
 const res=await apiRequest('/education/next-sr',{params:{center_id:centerId}})
 return res.data?.sr_no||1
}

export async function findDuplicates({center_id,gr_no,aadhaar_number,excludeId}={}){
 return apiRequest('/education/duplicates',{
  method:'POST',
  body:{
   center_id,
   gr_no:sanitizeText(gr_no||''),
   aadhaar_number:digitsOnly(aadhaar_number),
   excludeId
  }
 })
}

export async function remove(id){
 return apiRequest(`/education/${encodeURIComponent(id)}`,{method:'DELETE'})
}

export async function restore(id){
 return apiRequest(`/education/${encodeURIComponent(id)}/restore`,{method:'POST'})
}

export async function purge(id){
 return apiRequest(`/education/${encodeURIComponent(id)}/purge`,{method:'DELETE'})
}

export async function listDeleted(){
 return apiRequest('/education/deleted')
}

export async function getPhoto(studentId){
 if(!studentId)return {data:null,error:null}
 return apiRequest(`/education/${encodeURIComponent(studentId)}/photo`)
}

export async function listPhotos(){
 return apiRequest('/education/photos')
}

export async function setPhoto(studentId,imageData){
 if(!studentId)return {data:null,error:'Student ID is required.'}
 if(imageData!=null&&!SAFE_DATA_IMAGE_RE.test(String(imageData))){
  return {data:null,error:'Invalid photo format. Please upload a valid JPG, PNG or WebP image.'}
 }
 return apiRequest(`/education/${encodeURIComponent(studentId)}/photo`,{
  method:'PUT',
  body:{imageData}
 })
}
