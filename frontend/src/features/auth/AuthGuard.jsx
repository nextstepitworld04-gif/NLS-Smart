import {useEffect} from 'react'
import {Navigate,useLocation} from 'react-router-dom'
import {useApp} from '../../app/AppProviders'
import {canAccessEducation} from '../../config/roles'
import {useAuth} from './AuthProvider'

export function RequireAuth({programme='skill',children}){
 const {isAuthenticated,userProfile,authLoading}=useAuth()
 const {toast}=useApp()
 const location=useLocation()

 const role=userProfile?.role
 const eduBlocked=Boolean(isAuthenticated&&programme==='education'&&!canAccessEducation(role))

 useEffect(()=>{
  if(eduBlocked){
   toast('Education is available for Admin and Center Head only')
  }
 },[eduBlocked,toast])

 if(authLoading){
  return <div className="auth-page"><main className="auth-main"><p className="mu">Loading session…</p></main></div>
 }

 if(!isAuthenticated||!userProfile){
  const q=new URLSearchParams({programme,next:location.pathname})
  return <Navigate to={`/signin?${q.toString()}`} replace/>
 }

 if(eduBlocked){
  return <Navigate to="/app" replace/>
 }

 return children
}
