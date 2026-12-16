import {HashRouter,Link,NavLink,Route,Routes,useNavigate} from 'react-router-dom'
import {lazy,Suspense,useEffect,useState} from 'react'
import {useApp} from './AppProviders'
import {BRAND} from '../config/brand'
import {canAccessEducation,EDUCATION_NAV,NAV,ROLE_LABEL} from '../config/roles'
import {useDebounce} from '../hooks/useDebounce'
import * as educationService from '../services/education'
import {getCandidateStage} from '../utils/format'
import {Avatar,BrandLogo,DemoBanner,Icon,PageLoader,ToastList} from '../components/ui'
import {RequireAuth,useAuth} from '../features/auth'
import {InactivityModal} from '../features/auth/InactivityModal'
import {AppRoutes,EducationRoutes} from './routes'

const LandingPage=lazy(()=>import('../pages/landing/LandingPage'))
const SignInPage=lazy(()=>import('../features/auth/SignInPage'))
const SelectRolePage=lazy(()=>import('../features/auth/SelectRolePage'))
const CandidateDrawer=lazy(()=>import('../features/candidates/CandidateDrawer'))
const TermsPage=lazy(()=>import('../pages/public/TermsPage'))
const PrivacyPage=lazy(()=>import('../pages/public/PrivacyPage'))
const DataProtectionPage=lazy(()=>import('../pages/public/DataProtectionPage'))
const CookiesPage=lazy(()=>import('../pages/public/CookiesPage'))
const ContactPage=lazy(()=>import('../pages/public/ContactPage'))
const AboutPage=lazy(()=>import('../pages/public/AboutPage'))
const NotFoundPage=lazy(()=>import('../pages/public/NotFoundPage'))

function Shell({programme='skill'}){
 const {profile,role,centers,cands,openProfile,theme,toggleTheme,todo,toasts,dismissToast,bellOpen,setBellOpen,revision}=useApp()
 const {signOut}=useAuth()
 const navTo=useNavigate()
 const isEdu=programme==='education'
 const nav=isEdu?(EDUCATION_NAV[role]||[]):(NAV[role]||[])
 const [q,setQ]=useState('')
 const [eduTodo,setEduTodo]=useState([])
 const debouncedQ=useDebounce(q,150)
 const center=centers.find(c=>c.id===profile.center_id)?.name

 useEffect(()=>{
  let alive=true
  if(!isEdu||role!=='head'){
   setEduTodo([])
   return
  }
  educationService.list({user:profile}).then(res=>{
   if(!alive)return
   const rows=res?.data||[]
   const drafts=rows.filter(s=>s.status==='Draft').length
   const pending=rows.filter(s=>s.status==='Post-test pending').length
   const items=[]
   if(drafts>0)items.push({n:drafts,t:'draft student records',to:'/education/students?status=Draft'})
   if(pending>0)items.push({n:pending,t:'students with post-test pending',to:'/education/students?status=Post-test%20pending'})
   setEduTodo(items)
  })
  return ()=>{alive=false}
 },[isEdu,role,profile,revision,bellOpen])

 const activeTodo=isEdu?eduTodo:todo
 const cnt=activeTodo.reduce((a,t)=>a+t.n,0)
 const hits=debouncedQ.length>1?cands.filter(c=>(c.name+c.phone+(c.enrollment?.enrollment_no||c.enrollment_no||'')).toLowerCase().includes(debouncedQ.toLowerCase())).slice(0,6):[]
 const links=nav.map(([p,l,i])=><NavLink key={p} to={p} end={p==='/app'||p==='/education'||p==='/education/students'}><Icon name={i} size={18}/><em>{l}</em></NavLink>)

 const handleSignOut=async()=>{await signOut();navTo('/',{replace:true})}

 return <div className="app" data-role={role} data-theme={theme}>
  <aside className="side">
   <Link to="/" className="logo side-logo"><BrandLogo height={44}/></Link>
   <div className="prog-lbl">{isEdu?'EDUCATION':'SKILL DEVELOPMENT'}</div>
   <nav className="snav" aria-label="Main navigation">{links}</nav>
   <div className="sfoot">
    <div className="me">
     <Avatar name={profile.full_name} size={36}/>
     <div className="me-info"><b>{profile.full_name}</b><small>{ROLE_LABEL[role]}{center?' · '+center:''}</small></div>
     <button type="button" className="icon btn-signout" onClick={handleSignOut} title="Sign out" aria-label="Sign out"><Icon name="logOut" size={16}/></button>
    </div>
   </div>
  </aside>
  <div className="main">
   <DemoBanner/>
   <header className="top">
    <Link to="/" className="logo-tile" aria-label="NLS Smart"><BrandLogo className="brand-logo-emblem"/></Link>
    <div className="gs">
     <div className="sbox"><Icon name="search" size={16}/><input placeholder="Search candidate, phone or enrollment no." value={q} onChange={e=>setQ(e.target.value)} aria-label="Search candidates"/></div>
     {hits.length>0&&<div className="pop">{hits.map(c=><button type="button" key={c.id} className="hit" onClick={()=>{openProfile(c.id);setQ('')}}><Avatar name={c.name} size={30}/><b>{c.name}</b><small>{getCandidateStage(c)[0]}</small></button>)}</div>}
    </div>
    <div className="hdr">
     {canAccessEducation(role)&&<div className="prog-switch" role="group" aria-label="Switch programme">
      <button type="button" className={!isEdu?'on':''} onClick={()=>{if(isEdu)navTo('/app')}}>Skill Development</button>
      <button type="button" className={isEdu?'on':''} onClick={()=>{if(!isEdu)navTo('/education')}}>Education</button>
     </div>}
     <div className="hdr-acts">
      <div className="bw">
       <button type="button" className="icon" onClick={()=>setBellOpen(!bellOpen)} aria-label="Notifications" aria-expanded={bellOpen}><Icon name="bell" size={18}/>{cnt>0&&<i className="dot">{cnt}</i>}</button>
       {bellOpen&&<div className="pop right"><h4>Needs attention</h4>{activeTodo.length?activeTodo.map(t=><Link key={t.t} to={t.to} className="hit" onClick={()=>setBellOpen(false)}><span className="todo-count">{t.n}</span><small>{t.t}</small></Link>):<p className="mu empty-pop">All caught up</p>}</div>}
      </div>
      <button type="button" className="icon" onClick={toggleTheme} aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'}><Icon name={theme==='dark'?'sun':'moon'} size={18}/></button>
      <span className="pill role-pill">{ROLE_LABEL[role]||role}</span>
      <button type="button" className="icon btn-signout-mob" onClick={handleSignOut} title="Sign out" aria-label="Sign out"><Icon name="logOut" size={16}/></button>
     </div>
    </div>
   </header>
   <main className="content">
    {isEdu?<EducationRoutes/>:<AppRoutes/>}
   </main>
   <footer className="app-foot no-print">
    <span>© {new Date().getFullYear()} {BRAND.name}</span>
    <span aria-hidden="true">·</span>
    <Link to="/legal/terms">Terms</Link>
    <span aria-hidden="true">·</span>
    <Link to="/legal/privacy">Privacy</Link>
    <span aria-hidden="true">·</span>
    <Link to="/contact">Contact</Link>
   </footer>
  </div>
  <nav className="tabs" aria-label="Mobile navigation">{links}</nav>
  <Suspense fallback={null}><CandidateDrawer/></Suspense>
  <ToastList toasts={toasts} onDismiss={dismissToast}/>
 </div>
}

function AppInactivityGuard(){
 const {isAuthenticated,signOut}=useAuth()
 const navTo=useNavigate()
 const handleSignOut=async()=>{await signOut();navTo('/',{replace:true})}
 return <InactivityModal enabled={isAuthenticated} onSignOut={handleSignOut}/>
}

export default function App(){
 return <HashRouter>
  <AppInactivityGuard/>
  <Suspense fallback={<PageLoader full label="Loading workspace..."/>}>
   <Routes>
    <Route path="/" element={<LandingPage/>}/>
    <Route path="/signin" element={<SignInPage/>}/>
    <Route path="/select-role" element={<SelectRolePage/>}/>
    <Route path="/legal/terms" element={<TermsPage/>}/>
    <Route path="/legal/privacy" element={<PrivacyPage/>}/>
    <Route path="/legal/data-protection" element={<DataProtectionPage/>}/>
    <Route path="/legal/cookies" element={<CookiesPage/>}/>
    <Route path="/contact" element={<ContactPage/>}/>
    <Route path="/about" element={<AboutPage/>}/>
    <Route path="/app/*" element={<RequireAuth programme="skill"><Shell programme="skill"/></RequireAuth>}/>
    <Route path="/education/*" element={<RequireAuth programme="education"><Shell programme="education"/></RequireAuth>}/>
    <Route path="*" element={<NotFoundPage/>}/>
   </Routes>
  </Suspense>
 </HashRouter>
}
