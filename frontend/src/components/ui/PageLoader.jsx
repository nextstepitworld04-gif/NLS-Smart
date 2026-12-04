import {BrandLogo} from './BrandLogo'

export function PageLoader({label='Loading workspace...',full=false,compact=false}){
 return <div className={`ploader${full?' ploader-full':''}${compact?' ploader-compact':''}`} role="status" aria-live="polite">
  <div className="ploader-ring" aria-hidden="true">
   <span className="ploader-arc"/>
   <span className="ploader-core"><BrandLogo height={compact?24:30} className="ploader-logo"/></span>
  </div>
  {label&&<p className="ploader-txt">{label}</p>}
 </div>
}
