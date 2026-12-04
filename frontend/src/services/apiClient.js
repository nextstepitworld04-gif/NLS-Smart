import {supabase} from './supabase'

const DEFAULT_API_BASE=import.meta.env.PROD?'/api':'http://localhost:4000/api'
const API_BASE=(import.meta.env.VITE_API_URL||DEFAULT_API_BASE).replace(/\/+$/,'')

export async function apiRequest(path,{method='GET',body,params,token}={}){
 try{
  const url=new URL(`${API_BASE}${path.startsWith('/')?path:`/${path}`}`,window.location.origin)
  if(params){
   Object.entries(params).forEach(([k,v])=>{
    if(v!==undefined&&v!==null&&v!=='')url.searchParams.set(k,String(v))
   })
  }

  const headers={}
  if(body!==undefined){
   headers['Content-Type']='application/json'
  }

  let accessToken=token||''
  if(!accessToken&&supabase){
   const {data:{session}}=await supabase.auth.getSession()
   accessToken=session?.access_token||''
  }
  if(accessToken){
   headers.Authorization=`Bearer ${accessToken}`
  }

  const res=await fetch(url.toString(),{
   method,
   headers,
   body:body!==undefined?JSON.stringify(body):undefined
  })

  const contentType=res.headers.get('content-type')||''
  let payload=null
  let parseFailed=false
  try{
   payload=await res.json()
  }catch(e){
   parseFailed=true
  }

  if(parseFailed||!contentType.includes('application/json')){
   return {
    data:null,
    error:`API returned non-JSON response (${res.status}) for ${url.pathname}. Ensure Vercel Root Directory is "." and /api routes to the backend.`,
    status:res.status
   }
  }

  if(!res.ok){
   return {
    data:null,
    error:payload?.error||`Request failed (${res.status})`,
    blocked:!!payload?.blocked,
    status:res.status
   }
  }

  return {
   data:payload?.data??null,
   error:payload?.error||null,
   status:res.status
  }
 }catch(err){
  return {
   data:null,
   error:err?.message||'Network error: could not reach the backend server.',
   status:0
  }
 }
}
