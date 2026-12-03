import {useEffect} from 'react'
import {Link,useNavigate} from 'react-router-dom'
import {useApp} from '../../app/AppProviders'
import {Badge,BrandLogo,Button,Card,Count,Icon,useReveal} from '../../components/ui'
import {canAccessEducation,ROLE_INFO,ROLE_LABEL} from '../../config/roles'
import {clearOAuthIntent,readOAuthIntent,useAuth} from '../../features/auth/AuthProvider'

const STEPS=[
 ['mobilization','Mobilization','Capture leads in the field with source tracking and a clear interest flag.'],
 ['enrollment','Enrollment','Convert in one step. Details auto-fill, Aadhar/PAN are validated, and age category is calculated.'],
 ['training','Training','Manage batches, trainers, and 3-stage assessments with automatic grade and certificate tracking.'],
 ['placement','Placement','Record jobs and salary, then confirm retention with three scheduled follow-ups and evidence.']
]

const FEATS=[
 ['dashboard','Clear dashboards','Funnel, placement rate, center summary, and retention metrics at a glance.'],
 ['admin','Role-based access','Admin, Center Head, Trainer, and Placement Officer each see only their relevant workspace.'],
 ['mobilization','Responsive layout','Clean data tables on desktop and mobile-friendly cards and bottom sheets on phones.'],
 ['award','Auto calculations','Age, grades, assessment totals, and percentages are calculated automatically.'],
 ['enrollment','Candidate journey','One profile drawer with a complete timeline from mobilization to final follow-up.'],
 ['download','Export ready','Download filtered records as CSV files for reporting and programme audits.']
]

const BARS=[42,58,51,72,68,86,82]

export default function LandingPage(){
 useReveal()
 const nav=useNavigate(),{theme,toggleTheme,toast}=useApp()
 const {isAuthenticated,userProfile,authLoading}=useAuth()

 useEffect(()=>{
  if(authLoading||!isAuthenticated||!userProfile)return
  const searchParams=new URLSearchParams(window.location.search)
  const urlProg=searchParams.get('programme')
  const intent=readOAuthIntent()
  const prog=urlProg||intent?.programme
  if(!prog)return
  clearOAuthIntent()
  if(prog==='education'&&!canAccessEducation(userProfile.role)){
   toast('Education is available for Admin and Center Head only')
   nav('/app',{replace:true})
   return
  }
  const target=prog==='education'
   ?(intent?.next&&intent.next.startsWith('/education')?intent.next:'/education')
   :(intent?.next&&intent.next.startsWith('/app')?intent.next:'/app')
  nav(target,{replace:true})
 },[authLoading,isAuthenticated,userProfile,nav,toast])

 const scrollToProgrammes=()=>{
  document.getElementById('programmes')?.scrollIntoView({behavior:'smooth'})
 }

 return <div className="land" data-role="admin" data-theme={theme}>
  <header className="lnav">
   <Link to="/" className="logo"><BrandLogo className="lnav-logo"/></Link>
   <nav aria-label="Landing navigation"><a href="#programmes" onClick={e=>{e.preventDefault();scrollToProgrammes()}}>Programmes</a><a href="#journey">Stages</a><a href="#features">Features</a><a href="#roles">Roles</a></nav>
   <div className="lnav-acts">
    <button type="button" className="icon" onClick={toggleTheme} aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'}><Icon name={theme==='dark'?'sun':'moon'} size={18}/></button>
    <Button variant="primary" size="md" onClick={scrollToProgrammes}>Open demo</Button>
   </div>
  </header>

  <section className="hero">
   <div className="hero-bg-a" aria-hidden="true"/>
   <div className="hero-bg-b" aria-hidden="true"/>
   <div className="hcopy">
    <span className="pill">Skilling Programme MIS</span>
    <h1>From first contact to <span className="gold-ul">first job</span>, in one clear workspace.</h1>
    <p>Navjeevan Smart tracks every candidate across mobilization, enrollment, training, and placement with role-based dashboards.</p>
    <div className="cta">
     <Button variant="primary" size="md" className="btn big" onClick={scrollToProgrammes}>Open demo</Button>
     <button type="button" className="btn ghost big" onClick={scrollToProgrammes}>Choose a role</button>
    </div>
    <div className="trust">
     <div><b><Count to={1248}/></b><small>Candidates tracked</small></div>
     <div><b><Count to={86} suffix="%"/></b><small>Placement rate</small></div>
     <div><b><Count to={12}/></b><small>Training centers</small></div>
    </div>
   </div>

   <div className="hviz">
    <div className="hviz-bg" aria-hidden="true"/>
    <Card className="preview">
     <div className="row">
      <div><small className="mu">Programme summary</small><h3 style={{margin:'2px 0 0'}}>Placement &amp; Training</h3></div>
      <span className="live-tag"><i className="live-dot" aria-hidden="true"/>Live</span>
     </div>
     <div className="prev-metric">
      <div className="row"><b>86% placement rate</b><span className="mu">142 placed of 165 completed</span></div>
      <div className="ft"><i style={{width:'86%'}}/></div>
     </div>
     <div className="prev-bars" aria-hidden="true">
      {BARS.map((h,i)=><div key={i} className="prev-bar"><i className={i===5?'gold':''} style={{height:`${h}%`,animationDelay:`${i*0.07}s`}}/></div>)}
     </div>
     <div className="prev-list">
      <div className="prev-row"><span>Priya Nair · DMart</span><Badge t="Placed" tone="ok"/></div>
      <div className="prev-row"><span>Batch B3 · Data Entry (32 students)</span><Badge t="Ongoing" tone="wa"/></div>
      <div className="prev-row"><span>14 certificates issued this month</span><Badge t="Verified" tone="bl"/></div>
     </div>
    </Card>
    <div className="fchip fc1"><Icon name="check" size={14}/> Priya placed at DMart</div>
    <div className="fchip fc2"><Icon name="training" size={14}/> Batch B3 · 32 students</div>
   </div>
  </section>

  <section id="programmes" className="sec">
   <h2>Choose your programme</h2>
   <p className="sub">Select the workspace for your team.</p>
   <div className="prog-grid">
    <Card className="prog-card">
     <span className="icbox"><Icon name="training" size={18}/></span>
     <h3>Skill Development</h3>
     <p>Mobilization to placement, tracked in one workspace.</p>
     <div className="prog-chips">
      <span>Mobilization</span><span>Enrollment</span><span>Training</span><span>Placement</span>
     </div>
     <div className="prog-foot">
      <span className="prog-roles">4 roles</span>
      <Button variant="primary" size="md" onClick={()=>nav('/signin?programme=skill')}>Enter Skill Development</Button>
     </div>
    </Card>
    <Card className="prog-card">
     <span className="icbox"><Icon name="trainer" size={18}/></span>
     <h3>Education</h3>
     <p>Student records with pre-test and post-test progress.</p>
     <div className="prog-chips">
      <span>Student details</span><span>Family</span><span>Assessments</span><span>Progress</span>
     </div>
     <div className="prog-foot">
      <span className="prog-roles">Admin and Center Head</span>
      <Button variant="primary" size="md" onClick={()=>nav('/signin?programme=education')}>Enter Education</Button>
     </div>
    </Card>
   </div>
  </section>

  <section id="journey" className="sec rv">
   <h2>One candidate. Four stages.</h2>
   <p className="sub">A single candidate record grows at every stage so field teams never type the same detail twice.</p>
   <div className="j4">
    {STEPS.map(([i,t,d],k)=><Card key={t} className="stage-card">
     <div className="row"><span className="icbox"><Icon name={i} size={18}/></span><span className="num">0{k+1}</span></div>
     <h3>{t}</h3>
     <p>{d}</p>
    </Card>)}
   </div>
  </section>

  <section id="features" className="sec rv">
   <h2>Built for field and programme teams</h2>
   <p className="sub">Simple workflows designed for daily operations, monitoring, and reporting.</p>
   <div className="f6">
    {FEATS.map(([i,t,d])=><Card key={t} className="stage-card">
     <span className="icbox"><Icon name={i} size={18}/></span>
     <h3>{t}</h3>
     <p>{d}</p>
    </Card>)}
   </div>
  </section>

  <section id="roles" className="sec rv">
   <h2>Choose a role to preview</h2>
   <p className="sub">Each role opens a dedicated workspace with sample programme data.</p>
   <div className="f4">
    {Object.keys(ROLE_LABEL).map(r=><button type="button" key={r} data-role-card={r} className="card role" onClick={()=>nav(`/signin?programme=skill&role=${r}`)}>
     <span className="icbox"><Icon name={ROLE_INFO[r][0]} size={18}/></span>
     <h3 className="role-title"><span className="role-dot" aria-hidden="true"/>{ROLE_LABEL[r]}</h3>
     <p>{ROLE_INFO[r][1]}</p>
     <span className="go">Enter as {ROLE_LABEL[r]} <Icon name="arrow" size={15}/></span>
    </button>)}
   </div>
  </section>

  <footer className="foot"><span className="foot-brand"><BrandLogo height={44}/></span><span>Skilling Programme MIS · Frontend prototype with sample data</span></footer>
 </div>
}
