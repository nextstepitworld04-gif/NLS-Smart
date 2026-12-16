import {Link,Navigate,useNavigate,useSearchParams} from 'react-router-dom'
import {useApp} from '../../app/AppProviders'
import {BrandLogo,Button,Card,Icon,PageLoader} from '../../components/ui'
import {canAccessEducation,ROLE_LABEL} from '../../config/roles'
import {useAuth} from './AuthProvider'
import {TermsAcceptanceModal} from './TermsAcceptanceModal'

export default function SelectRolePage(){
 const [params]=useSearchParams()
 const nav=useNavigate()
 const {isAuthenticated,userProfile,authLoading,signOut}=useAuth()
 const {theme,toggleTheme}=useApp()

 const programme=params.get('programme')==='education'?'education':'skill'
 const nextParam=params.get('next')

 if(authLoading){
  return <div className="auth-page" data-role="admin" data-theme={theme}>
   <main className="auth-main"><Card className="auth-card"><PageLoader compact label="Loading workspace..."/></Card></main>
  </div>
 }

 if(!isAuthenticated||!userProfile){
  return <Navigate to={`/signin?programme=${programme}${nextParam?`&next=${encodeURIComponent(nextParam)}`:''}`} replace/>
 }

 if(!canAccessEducation(userProfile.role)){
  return <Navigate to={nextParam||'/app'} replace/>
 }

 const handleSignOut=async()=>{
  await signOut()
  nav('/',{replace:true})
 }

 return <div className="auth-page" data-role={userProfile.role} data-theme={theme}>
  <header className="lnav">
   <Link to="/" className="logo"><BrandLogo className="lnav-logo"/></Link>
   <div className="lnav-acts">
    <button type="button" className="icon" onClick={toggleTheme} aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'}><Icon name={theme==='dark'?'sun':'moon'} size={18}/></button>
    <button type="button" className="btn ghost" onClick={handleSignOut}>Sign out</button>
   </div>
  </header>

  <main className="sec">
   <div className="role-head">
    <span className="pill">{ROLE_LABEL[userProfile.role]||userProfile.role}</span>
    <h1>Welcome, {userProfile.full_name}</h1>
    <p className="sub">Choose a programme workspace to continue.</p>
   </div>

   <div className="prog-grid">
    <Card className="prog-card">
     <span className="icbox"><Icon name="training" size={18}/></span>
     <h3>Skill Development</h3>
     <p>Mobilization, enrollment, training batches, and placement tracking.</p>
     <div className="prog-foot">
      <Button variant="primary" size="md" onClick={()=>nav('/app',{replace:true})}>Enter Skill Development</Button>
     </div>
    </Card>
    <Card className="prog-card">
     <span className="icbox"><Icon name="trainer" size={18}/></span>
     <h3>Education</h3>
     <p>Student profiles, family background, and pre/post assessments.</p>
     <div className="prog-foot">
      <Button variant="primary" size="md" onClick={()=>nav('/education',{replace:true})}>Enter Education</Button>
     </div>
    </Card>
   </div>
  </main>
  <TermsAcceptanceModal/>
 </div>
}
