import {createContext,useCallback,useContext,useState} from 'react'

export const AUTH_MODE='demo' // later 'google'
const SESSION_KEY='nls_auth_session'

const AuthCtx=createContext()
export const useAuth=()=>useContext(AuthCtx)

function readSession(){
 try{
  const raw=sessionStorage.getItem(SESSION_KEY)
  return raw?JSON.parse(raw):null
 }catch(e){
  return null
 }
}

function writeSession(session){
 try{
  if(session)sessionStorage.setItem(SESSION_KEY,JSON.stringify(session))
  else sessionStorage.removeItem(SESSION_KEY)
 }catch(e){}
}

export function AuthProvider({children}){
 const [session,setSession]=useState(()=>readSession())

 const signInWithGoogle=useCallback(async()=>{
  // Backend: replace with supabase.auth.signInWithOAuth({ provider: 'google' })
  const mockSession={provider:'google',name:'Demo User',email:'demo@nlssmart.org'}
  writeSession(mockSession)
  setSession(mockSession)
  return {data:mockSession,error:null}
 },[])

 const signOut=useCallback(()=>{
  writeSession(null)
  setSession(null)
 },[])

 return <AuthCtx.Provider value={{
  authMode:AUTH_MODE,
  session,
  isAuthenticated:!!session,
  signInWithGoogle,
  signOut
 }}>{children}</AuthCtx.Provider>
}
