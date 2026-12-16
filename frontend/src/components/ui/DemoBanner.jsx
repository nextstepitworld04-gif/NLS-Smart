import {AUTH_MODE} from '../../features/auth/AuthProvider'

export function DemoBanner(){
 if(AUTH_MODE!=='demo')return null
 return <div className="demo-banner" role="alert">
  Demo mode: data is stored only in this browser and is NOT secure. Do not enter real personal data.
 </div>
}
