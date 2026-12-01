import logoImg from '../../assets/logo/nls-smart-logo.png'

/** Renders the NLS Smart brand logo image with preserved aspect ratio. */
export function BrandLogo({height,className=''}){
 return <img
  src={logoImg}
  alt="NLS Smart"
  className={className?`brand-logo ${className}`:'brand-logo'}
  style={height!==undefined?{height}:undefined}
 />
}
