import {Link} from 'react-router-dom'
import {useApp} from '../../app/AppProviders'
import {BrandLogo,DemoBanner,Icon} from '../../components/ui'
import {BRAND} from '../../config/brand'
import {LandingFooter} from './LandingFooter'

export function PublicLayout({children}){
 const {theme,toggleTheme}=useApp()

 return <div className="land public-page" data-role="admin" data-theme={theme}>
  <DemoBanner/>
  <header className="lnav no-print">
   <Link to="/" className="logo" aria-label={BRAND.name}><BrandLogo className="lnav-logo"/></Link>
   <nav aria-label="Public navigation">
    <Link to="/">Home</Link>
    <Link to="/about">About</Link>
    <Link to="/contact">Contact</Link>
    <Link to="/legal/privacy">Privacy</Link>
    <Link to="/legal/terms">Terms</Link>
   </nav>
   <div className="lnav-acts">
    <button type="button" className="icon" onClick={toggleTheme} aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'}>
     <Icon name={theme==='dark'?'sun':'moon'} size={18}/>
    </button>
    <Link to="/signin" className="btn">Sign in</Link>
   </div>
  </header>

  <main className="pub-main">{children}</main>

  <LandingFooter/>
 </div>
}
