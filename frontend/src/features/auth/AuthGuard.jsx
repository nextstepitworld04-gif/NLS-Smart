import {useEffect} from 'react'
import {Navigate,useLocation,useSearchParams} from 'react-router-dom'
import {useApp} from '../../app/AppProviders'
import {canAccessEducation,EDUCATION_ROLES,ROLE_LABEL} from '../../config/roles'
import {useAuth} from './AuthProvider'

function isValidRoleForProgramme(role,programme){
 if(!role||!ROLE_LABEL[role])return false
 if(programme==='education')return EDUCATION_ROLES.includes(role)
 return true
}

export function RequireAuth({programme='skill',children}){
 const {session}=useAuth()
 const {role,setRole,toast}=useApp()
 const location=useLocation()
 const [params]=useSearchParams()
 const roleParam=params.get('role')

 useEffect(()=>{
  if(session&&isValidRoleForProgramme(roleParam,programme)&&roleParam!==role){
   setRole(roleParam)
  }
 },[session,roleParam,programme,role,setRole])

 useEffect(()=>{
  if(session&&programme==='education'&&!canAccessEducation(role)&&!isValidRoleForProgramme(roleParam,'education')){
   toast('Education is available for Admin and Center Head only')
  }
 },[session,programme,role,roleParam,toast])

 if(!session){
  const q=new URLSearchParams({programme,next:location.pathname})
  if(roleParam&&isValidRoleForProgramme(roleParam,programme))q.set('role',roleParam)
  return <Navigate to={`/signin?${q.toString()}`} replace/>
 }

 if(programme==='education'&&!canAccessEducation(role)&&!isValidRoleForProgramme(roleParam,'education')){
  return <Navigate to="/app" replace/>
 }

 return children
}
