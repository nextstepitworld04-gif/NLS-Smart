import {Link,useLocation,useNavigate} from 'react-router-dom'
import {BrandLogo,Icon} from '../../components/ui'
import {BRAND} from '../../config/brand'
import {ORGANIZATION} from '../../config/organization'
import {digitsOnly,safeUrl} from '../../utils/validators'

const ADDRESS_LINE=[...new Set([ORGANIZATION.address,ORGANIZATION.city,ORGANIZATION.state,ORGANIZATION.pincode].filter(Boolean))].join(', ')

export function LandingFooter(){
 const nav=useNavigate()
 const location=useLocation()
 const year=new Date().getFullYear()
 const phoneDigits=digitsOnly(ORGANIZATION.supportPhone)
 const socialEntries=Object.entries(ORGANIZATION.socialLinks||{}).filter(([,href])=>Boolean(safeUrl(href)))

 const goSection=sectionId=>{
  if(location.pathname==='/'){
   document.getElementById(sectionId)?.scrollIntoView({behavior:'smooth'})
   return
  }
  nav('/')
  setTimeout(()=>{
   document.getElementById(sectionId)?.scrollIntoView({behavior:'smooth'})
  },120)
 }

 const scrollTop=()=>{
  window.scrollTo({top:0,behavior:'smooth'})
 }

 return <footer className="lfoot no-print">
  <div className="lfoot-grid">
   <div className="lfoot-col lfoot-brand-col">
    <Link to="/" className="foot-brand" aria-label={BRAND.name}>
     <BrandLogo height={44}/>
    </Link>
    <p className="lfoot-tag">{BRAND.tagline}</p>
    <p className="lfoot-desc">{BRAND.shortDescription}</p>
    <ul className="lfoot-contact">
     {ADDRESS_LINE&&<li><Icon name="mapPin" size={15}/><span>{ADDRESS_LINE}</span></li>}
     {ORGANIZATION.supportEmail&&<li><Icon name="mail" size={15}/><a href={`mailto:${ORGANIZATION.supportEmail}`}>{ORGANIZATION.supportEmail}</a></li>}
     {ORGANIZATION.supportPhone&&phoneDigits&&<li><Icon name="phone" size={15}/><a href={`tel:${phoneDigits}`}>{ORGANIZATION.supportPhone}</a></li>}
    </ul>
   </div>

   <div className="lfoot-col">
    <h3>Programmes</h3>
    <ul>
     <li><Link to="/signin?programme=skill">Skill Development</Link></li>
     <li><Link to="/signin?programme=education">Education</Link></li>
    </ul>
   </div>

   <div className="lfoot-col">
    <h3>Platform</h3>
    <ul>
     <li><button type="button" className="lfoot-link-btn" onClick={()=>goSection('journey')}>Stages</button></li>
     <li><button type="button" className="lfoot-link-btn" onClick={()=>goSection('features')}>Features</button></li>
     <li><button type="button" className="lfoot-link-btn" onClick={()=>goSection('roles')}>Roles</button></li>
     <li><Link to="/signin">Sign in</Link></li>
     <li><Link to="/about">About</Link></li>
    </ul>
   </div>

   <div className="lfoot-col">
    <h3>Legal &amp; Help</h3>
    <ul>
     <li><Link to="/legal/terms">Terms and Conditions</Link></li>
     <li><Link to="/legal/privacy">Privacy Policy</Link></li>
     <li><Link to="/legal/data-protection">Data Protection Notice</Link></li>
     <li><Link to="/legal/cookies">Cookies and Storage</Link></li>
     <li><Link to="/contact">Contact and Grievance</Link></li>
    </ul>
   </div>
  </div>

  <div className="lfoot-bar">
   <div className="lfoot-bar-left">
    <span>© {year} {ORGANIZATION.legalName}. All rights reserved.</span>
    <span className="lfoot-ver">Terms v{ORGANIZATION.termsVersion} · Privacy v{ORGANIZATION.privacyVersion}</span>
   </div>
   <div className="lfoot-bar-right">
    {socialEntries.length>0&&<div className="lfoot-social">
     {socialEntries.map(([name,url])=><a key={name} href={safeUrl(url)} target="_blank" rel="noopener noreferrer">{name}</a>)}
    </div>}
    <button type="button" className="btn ghost lfoot-top-btn" onClick={scrollTop}>Back to top</button>
   </div>
  </div>
 </footer>
}
