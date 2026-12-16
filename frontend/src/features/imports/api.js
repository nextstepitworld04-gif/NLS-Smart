import {apiRequest} from '../../services/apiClient'

export async function runImportRequest(module,{rows,mode='dry_run',options={},file_name=''}){
 return apiRequest(`/imports/${encodeURIComponent(module)}`,{
  method:'POST',
  body:{rows,mode,options,file_name}
 })
}

export async function undoImportRequest(batchId){
 return apiRequest(`/imports/${encodeURIComponent(batchId)}/undo`,{
  method:'POST'
 })
}
