import {apiRequest} from './apiClient'

export async function list(filters={}){
 return apiRequest('/activity',{
  params:{user_id:filters.user_id,action:filters.action}
 })
}
