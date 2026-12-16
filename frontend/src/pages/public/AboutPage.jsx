import {Link} from 'react-router-dom'
import {Card,Icon} from '../../components/ui'
import {BRAND} from '../../config/brand'
import {ORGANIZATION} from '../../config/organization'
import {getAboutContent} from '../../content/legal/infoContent'
import {PublicLayout} from './PublicLayout'

export default function AboutPage(){
 const about=getAboutContent(ORGANIZATION,BRAND)

 return <PublicLayout>
  <section className="legal-wrap">
   <div className="legal-head">
    <div className="legal-head-copy">
     <span className="pill">{BRAND.tagline}</span>
     <h1 style={{marginTop:10}}>{about.title}</h1>
     <p className="psub">{about.subtitle}</p>
    </div>
   </div>

   <Card className="pub-mission-card">
    <h2>Our Mission</h2>
    <p>{about.mission}</p>
    <div className="pub-stat-grid">
     {about.highlights.map(item=><div className="pub-stat-box" key={item.label}>
      <small>{item.label}</small>
      <b>{item.value}</b>
     </div>)}
    </div>
   </Card>

   <div className="prog-grid" style={{marginTop:24}}>
    {about.programmes.map(p=><Card key={p.key} className="prog-card">
     <span className="icbox"><Icon name={p.key==='education'?'trainer':'training'} size={18}/></span>
     <h3>{p.name}</h3>
     <p>{p.summary}</p>
     <div className="prog-foot">
      <Link to={`/signin?programme=${p.key}`} className="btn">Open {p.name}</Link>
     </div>
    </Card>)}
   </div>

   <Card className="pub-info-card" style={{marginTop:24}}>
    <h3>Transparency &amp; Governance</h3>
    <p className="mu">Review how staff accounts, student records, and guardian consent are handled across the platform.</p>
    <div className="pub-links-row">
     <Link to="/legal/terms" className="link-tx">Terms and Conditions</Link>
     <Link to="/legal/privacy" className="link-tx">Privacy Policy</Link>
     <Link to="/legal/data-protection" className="link-tx">Data Protection Notice</Link>
     <Link to="/legal/cookies" className="link-tx">Cookies and Storage</Link>
     <Link to="/contact" className="link-tx">Contact &amp; Grievance</Link>
    </div>
   </Card>
  </section>
 </PublicLayout>
}
