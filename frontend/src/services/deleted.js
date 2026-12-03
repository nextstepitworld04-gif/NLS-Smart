import {apiRequest} from './apiClient'

export async function listDeletedRecords(){
 return apiRequest('/deleted')
}

export async function restoreDeletedRecord(recordType,id){
 return apiRequest(`/deleted/${encodeURIComponent(recordType)}/${encodeURIComponent(id)}/restore`,{method:'POST'})
}

export async function purgeDeletedRecord(recordType,id){
 return apiRequest(`/deleted/${encodeURIComponent(recordType)}/${encodeURIComponent(id)}`,{method:'DELETE'})
}

export async function resetDemoData(){
 return apiRequest('/admin/reset-demo',{method:'POST'})
}
