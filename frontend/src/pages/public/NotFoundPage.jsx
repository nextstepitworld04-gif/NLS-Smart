import {Link} from 'react-router-dom'
import {BrandLogo,Card} from '../../components/ui'
import {BRAND} from '../../config/brand'
import {PublicLayout} from './PublicLayout'

export default function NotFoundPage(){
 return <PublicLayout>
  <section className="notfound-wrap">
   <Card className="notfound-card">
    <BrandLogo height={48}/>
    <span className="pill">404 · Page Not Found</span>
    <h1>This page could not be found</h1>
    <p className="mu">The link you followed may have moved or is not available on {BRAND.fullName} ({BRAND.name}).</p>
    <div className="notfound-acts">
     <Link to="/" className="btn">Go to Home</Link>
     <Link to="/signin" className="btn ghost">Sign in</Link>
     <Link to="/contact" className="link-tx">Contact Support</Link>
    </div>
   </Card>
  </section>
 </PublicLayout>
}
