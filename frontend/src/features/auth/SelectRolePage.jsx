import {Link,Navigate,useNavigate,useSearchParams} from 'react-router-dom'
import {useApp} from '../../app/AppProviders'
import {BrandLogo,Icon} from '../../components/ui'
import {EDUCATION_ROLES,ROLE_INFO,ROLE_LABEL} from '../../config/roles'
import {useAuth} from './AuthProvider'

export default function SelectRolePage(){
 const [params]=useSearchParams()
 const nav=useNavigate()
 const {session,signOut}=useAuth()
 const {setRole,theme,toggleTheme}=useApp()

 const programme=params.get('programme')==='education'?'education':'skill'
 const nextParam=params.get('next')

 if(!session){
  return <Navigate to={`/signin?programme=${programme}${nextParam?`&next=${encodeURIComponent(nextParam)}`:''}`} replace/>
 }

 const allowedRoles=programme==='education'?EDUCATION_ROLES:Object.keys(ROLE_LABEL)
 const otherProgramme=programme==='education'?'skill':'education'

 const chooseRole=r=>{
  setRole(r)
  const target=nextParam||(programme==='education'?'/education':'/app')
  nav(target,{replace:true})
 }

 const handleSignOut=()=>{
  signOut()
  nav('/',{replace:true})
 }

 return <div className="auth-page" data-role="admin" data-theme={theme}>
  <header className="lnav">
   <Link to="/" className="logo"><BrandLogo className="lnav-logo"/></Link>
   <div className="lnav-acts">
    <button type="button" className="icon" onClick={toggleTheme} aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'}><Icon name={theme==='dark'?'sun':'moon'} size={18}/></button>
    <Link to={`/select-role?programme=${otherProgramme}`} className="btn ghost">Switch programme</Link>
    <button type="button" className="btn ghost" onClick={handleSignOut}>Sign out</button>
   </div>
  </header>

  <main className="sec">
   <div className="role-head">
    <span className="pill">{programme==='education'?'Education Programme':'Skill Development Programme'}</span>
    <h1>Welcome, {session.name}</h1>
    <p className="sub">Select a role to enter {programme==='education'?'Education':'Skill Development'}.</p>
   </div>

   <div className="f4">
    {allowedRoles.map(r=><button type="button" key={r} data-role-card={r} className="card role" onClick={()=>chooseRole(r)}>
     <span className="icbox"><Icon name={ROLE_INFO[r][0]} size={18}/></span>
     <h3 className="role-title"><span className="role-dot" aria-hidden="true"/>{ROLE_LABEL[r]}</h3>
     <p>{ROLE_INFO[r][1]}</p>
     <span className="go">Enter as {ROLE_LABEL[r]} <Icon name="arrow" size={15}/></span>
    </button>)}
   </div>

   <div className="role-foot-links">
    <Link to={`/select-role?programme=${otherProgramme}`} className="link-tx">Switch programme</Link>
    <button type="button" className="btn-link" onClick={handleSignOut}>Sign out</button>
   </div>
  </main>
 </div>
}
