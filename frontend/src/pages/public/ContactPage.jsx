import {Link} from 'react-router-dom'
import {Card,Icon} from '../../components/ui'
import {BRAND} from '../../config/brand'
import {ORGANIZATION} from '../../config/organization'
import {digitsOnly} from '../../utils/validators'
import {PublicLayout} from './PublicLayout'

export default function ContactPage(){
 const fullAddress=[...new Set([ORGANIZATION.address,ORGANIZATION.city,ORGANIZATION.state,ORGANIZATION.pincode].filter(Boolean))].join(', ')
 const phoneDigits=digitsOnly(ORGANIZATION.supportPhone)

 return <PublicLayout>
  <section className="legal-wrap">
   <div className="legal-head">
    <div className="legal-head-copy">
     <h1>Contact &amp; Grievance Officer</h1>
     <p className="psub">Reach {ORGANIZATION.legalName} regarding {BRAND.fullName} ({BRAND.name}) support, data access, or privacy grievances.</p>
    </div>
   </div>

   <div className="pub-cards">
    <Card className="pub-info-card">
     <div className="pub-card-head">
      <span className="icbox"><Icon name="mapPin" size={18}/></span>
      <h2>Organisation Office</h2>
     </div>
     <div className="kv pub-kv">
      <div>
       <small>Legal Name</small>
       <b>{ORGANIZATION.legalName}</b>
      </div>
      <div>
       <small>Address</small>
       <b>{fullAddress||'[To be filled by the organisation]'}</b>
      </div>
      <div>
       <small>Support Email</small>
       <b>{ORGANIZATION.supportEmail
        ?<a className="link-tx" href={`mailto:${ORGANIZATION.supportEmail}`}>{ORGANIZATION.supportEmail}</a>
        :'[To be filled by the organisation]'}</b>
      </div>
      <div>
       <small>Support Phone</small>
       <b>{phoneDigits
        ?<a className="link-tx" href={`tel:${phoneDigits}`}>{ORGANIZATION.supportPhone}</a>
        :(ORGANIZATION.supportPhone||'[To be filled by the organisation]')}</b>
      </div>
     </div>
    </Card>

    <Card className="pub-info-card">
     <div className="pub-card-head">
      <span className="icbox"><Icon name="admin" size={18}/></span>
      <h2>Grievance Officer (DPDP Act, 2023)</h2>
     </div>
     <p className="mu">For personal data access, correction, consent withdrawal, or erasure requests across Skill Development and Education records:</p>
     <div className="kv pub-kv">
      <div>
       <small>Grievance Officer</small>
       <b>{ORGANIZATION.grievanceOfficerName}</b>
      </div>
      <div>
       <small>Grievance Email</small>
       <b>{ORGANIZATION.grievanceOfficerEmail
        ?<a className="link-tx" href={`mailto:${ORGANIZATION.grievanceOfficerEmail}`}>{ORGANIZATION.grievanceOfficerEmail}</a>
        :'[To be filled by the organisation]'}</b>
      </div>
      <div>
       <small>Jurisdiction City</small>
       <b>{ORGANIZATION.jurisdictionCity}</b>
      </div>
     </div>
     <div className="pub-links-row">
      <Link to="/legal/privacy" className="link-tx">Privacy Policy</Link>
      <Link to="/legal/data-protection" className="link-tx">Data Protection Notice</Link>
      <Link to="/legal/terms" className="link-tx">Terms and Conditions</Link>
     </div>
    </Card>
   </div>
  </section>
 </PublicLayout>
}
