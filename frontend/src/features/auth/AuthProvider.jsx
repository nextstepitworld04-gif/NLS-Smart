import {createContext,useCallback,useContext,useEffect,useRef,useState} from 'react'
import {apiRequest} from '../../services/apiClient'
import {isSupabaseConfigured,supabase} from '../../services/supabase'

export const AUTH_MODE='google'
const OAUTH_INTENT_KEY='nls_oauth_intent'
const INTENT_TTL_MS=15*60*1000

const AuthCtx=createContext()
export const useAuth=()=>useContext(AuthCtx)

export function saveOAuthIntent({programme='skill',next=''}={}){
 const payload=JSON.stringify({programme,next,ts:Date.now()})
 try{sessionStorage.setItem(OAUTH_INTENT_KEY,payload)}catch(e){}
 try{localStorage.setItem(OAUTH_INTENT_KEY,payload)}catch(e){}
}

export function readOAuthIntent(){
 for(const store of [
  ()=>{try{return sessionStorage.getItem(OAUTH_INTENT_KEY)}catch(e){return null}},
  ()=>{try{return localStorage.getItem(OAUTH_INTENT_KEY)}catch(e){return null}}
 ]){
  try{
   const raw=store()
   if(!raw)continue
   const parsed=JSON.parse(raw)
   if(parsed?.ts&&Date.now()-parsed.ts>INTENT_TTL_MS)continue
   return parsed
  }catch(e){}
 }
 return null
}

export function clearOAuthIntent(){
 try{sessionStorage.removeItem(OAUTH_INTENT_KEY)}catch(e){}
 try{localStorage.removeItem(OAUTH_INTENT_KEY)}catch(e){}
}

function readOAuthUrlError(){
 try{
  const q=new URLSearchParams(window.location.search)
  const h=new URLSearchParams((window.location.hash||'').split('?')[1]||'')
  return q.get('error_description')||h.get('error_description')||q.get('error')||h.get('error')||null
 }catch(e){
  return null
 }
}

export function AuthProvider({children}){
 const [session,setSession]=useState(null)
 const [userProfile,setUserProfile]=useState(null)
 const [authLoading,setAuthLoading]=useState(true)
 const [authError,setAuthError]=useState(null)
 const lastVerifiedTokenRef=useRef(null)
 const inflightProfileRef=useRef(null)
 const initializedRef=useRef(false)

 const loadProfile=useCallback(async(activeSession,{force=false}={})=>{
  if(!activeSession){
   lastVerifiedTokenRef.current=null
   inflightProfileRef.current=null
   setUserProfile(null)
   setAuthError(readOAuthUrlError())
   setAuthLoading(false)
   return
  }
  const token=activeSession.access_token
  if(!force&&lastVerifiedTokenRef.current===token){
   setAuthLoading(false)
   return
  }
  if(!force&&inflightProfileRef.current?.token===token){
   return inflightProfileRef.current.promise
  }

  setAuthLoading(true)
  setAuthError(null)
  const promise=apiRequest('/auth/me',{token}).then(res=>{
   if(res.error||!res.data?.user){
    lastVerifiedTokenRef.current=null
    setUserProfile(null)
    setAuthError(res.error||'Could not verify user role.')
   }else{
    lastVerifiedTokenRef.current=token
    setUserProfile(res.data.user)
    setAuthError(null)
   }
   setAuthLoading(false)
  }).finally(()=>{
   if(inflightProfileRef.current?.token===token){
    inflightProfileRef.current=null
   }
  })

  inflightProfileRef.current={token,promise}
  return promise
 },[])

 useEffect(()=>{
  if(!supabase){
   setAuthLoading(false)
   setAuthError('Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env.')
   return
  }

  let mounted=true
  supabase.auth.getSession().then(({data,error})=>{
   if(!mounted)return
   initializedRef.current=true
   if(error){
    setAuthError(error.message)
    setAuthLoading(false)
    return
   }
   const s=data?.session||null
   setSession(s)
   loadProfile(s)
  })

  const {data:{subscription}}=supabase.auth.onAuthStateChange((event,nextSession)=>{
   if(!mounted)return
   // Wait for getSession() (which completes any PKCE ?code= exchange) before handling null INITIAL_SESSION
   if(event==='INITIAL_SESSION'&&!initializedRef.current)return
   setSession(nextSession||null)
   loadProfile(nextSession||null)
  })

  return ()=>{
   mounted=false
   subscription?.unsubscribe()
  }
 },[loadProfile])

 const signInWithGoogle=useCallback(async({programme='skill',next=''}={})=>{
  if(!supabase){
   return {data:null,error:'Supabase is not configured. Check frontend/.env.'}
  }
  setAuthError(null)
  const targetPath=programme==='education'
   ?(next&&next.startsWith('/education')?next:'/education')
   :(next&&next.startsWith('/app')?next:'/app')
  saveOAuthIntent({programme,next:targetPath})

  const redirectTo=`${window.location.origin}${window.location.pathname}#${targetPath}`
  const {data,error}=await supabase.auth.signInWithOAuth({
   provider:'google',
   options:{
    redirectTo,
    queryParams:{prompt:'select_account'}
   }
  })
  if(error){
   setAuthError(error.message)
   return {data:null,error:error.message}
  }
  return {data,error:null}
 },[])

 const signOut=useCallback(async()=>{
  clearOAuthIntent()
  lastVerifiedTokenRef.current=null
  inflightProfileRef.current=null
  if(supabase){
   await supabase.auth.signOut()
  }
  setSession(null)
  setUserProfile(null)
  setAuthError(null)
 },[])

 const refreshProfile=useCallback(()=>loadProfile(session,{force:true}),[loadProfile,session])

 return <AuthCtx.Provider value={{
  authMode:AUTH_MODE,
  isConfigured:isSupabaseConfigured,
  session,
  userProfile,
  authLoading,
  authError,
  isAuthenticated:Boolean(session&&userProfile),
  signInWithGoogle,
  signOut,
  refreshProfile
 }}>{children}</AuthCtx.Provider>
}
