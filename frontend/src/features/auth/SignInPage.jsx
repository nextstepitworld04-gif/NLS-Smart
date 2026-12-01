import {useEffect} from 'react'
import {Link,useNavigate,useSearchParams} from 'react-router-dom'
import {useApp} from '../../app/AppProviders'
import {BrandLogo,Card,Icon} from '../../components/ui'
import {EDUCATION_ROLES,ROLE_LABEL} from '../../config/roles'
import {useAuth} from './AuthProvider'

function isValidRoleForProgramme(role,programme){
 if(!role||!ROLE_LABEL[role])return false
 if(programme==='education')return EDUCATION_ROLES.includes(role)
 return true
}

export default function SignInPage(){
 const [params]=useSearchParams()
 const nav=useNavigate()
 const {session,signInWithGoogle}=useAuth()
 const {setRole,theme,toggleTheme}=useApp()

 const programme=params.get('programme')==='education'?'education':'skill'
 const roleParam=params.get('role')
 const nextParam=params.get('next')

 const continueAfterAuth=()=>{
  if(isValidRoleForProgramme(roleParam,programme)){
   setRole(roleParam)
   const target=nextParam||(programme==='education'?'/education':'/app')
   nav(target,{replace:true})
   return
  }
  const q=new URLSearchParams({programme})
  if(nextParam)q.set('next',nextParam)
  nav(`/select-role?${q.toString()}`,{replace:true})
 }

 useEffect(()=>{
  if(session&&isValidRoleForProgramme(roleParam,programme)){
   continueAfterAuth()
  }
 },[session])

 const handleGoogle=async()=>{
  await signInWithGoogle()
  continueAfterAuth()
 }

 return <div className="auth-page" data-role="admin" data-theme={theme}>
  <header className="lnav">
   <Link to="/" className="logo"><BrandLogo className="lnav-logo"/></Link>
   <div className="lnav-acts">
    <button type="button" className="icon" onClick={toggleTheme} aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'}><Icon name={theme==='dark'?'sun':'moon'} size={18}/></button>
    <Link to="/" className="btn ghost">Back to home</Link>
   </div>
  </header>

  <main className="auth-main">
   <Card className="auth-card">
    <div className="auth-logo"><BrandLogo height={48}/></div>
    <h1>Sign in to continue</h1>
    <p className="mu">{programme==='education'?'Education Programme':'Skill Development Programme'}</p>
    <button type="button" className="google-btn" onClick={handleGoogle}>
     <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/>
      <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/>
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/>
     </svg>
     <span>Continue with Google</span>
    </button>
    <p className="mu auth-note">Demo mode: no real Google account is used. Google sign-in will be enabled when the backend is connected.</p>
   </Card>
  </main>
 </div>
}
