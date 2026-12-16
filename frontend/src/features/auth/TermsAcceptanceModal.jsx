import {useState} from 'react'
import {Link} from 'react-router-dom'
import {Button} from '../../components/ui'
import {CURRENT_POLICY_VERSION,hasAcceptedCurrentPolicies,ORGANIZATION} from '../../config/organization'
import {apiRequest} from '../../services/apiClient'
import {useAuth} from './AuthProvider'

export function TermsAcceptanceModal(){
 const {isAuthenticated,userProfile,signOut,refreshProfile}=useAuth()
 const [checked,setChecked]=useState(false)
 const [saving,setSaving]=useState(false)
 const [error,setError]=useState('')

 if(!isAuthenticated||!userProfile||hasAcceptedCurrentPolicies(userProfile)){
  return null
 }

 const handleAccept=async()=>{
  if(!checked||saving)return
  setSaving(true)
  setError('')
  const res=await apiRequest('/me/accept-terms',{
   method:'POST',
   body:{
    version:CURRENT_POLICY_VERSION,
    terms_version:ORGANIZATION.termsVersion,
    privacy_version:ORGANIZATION.privacyVersion
   }
  })
  if(res.error){
   setSaving(false)
   setError(res.error||'Could not record acceptance. Please try again.')
   return
  }
  await refreshProfile()
  setSaving(false)
 }

 const handleDecline=async()=>{
  if(saving)return
  setSaving(true)
  await signOut()
  setSaving(false)
 }

 return <div className="overlay modalw">
  <div className="modal" role="dialog" aria-modal="true" aria-label="Accept Terms and Privacy Policy">
   <div className="shhead">
    <h3>Review and Accept Policies</h3>
   </div>
   <div className="shbody" style={{gap:14}}>
    <p>Before continuing to {ORGANIZATION.shortName}, please review and accept our current Terms and Conditions (v{ORGANIZATION.termsVersion}) and Privacy Policy (v{ORGANIZATION.privacyVersion}).</p>
    <div className="notebox">
     <p>Read the full documents (opens in a new tab):</p>
     <div className="pub-links-row" style={{marginTop:8}}>
      <Link to="/legal/terms" target="_blank" rel="noopener noreferrer" className="link-tx">Terms and Conditions</Link>
      <Link to="/legal/privacy" target="_blank" rel="noopener noreferrer" className="link-tx">Privacy Policy</Link>
     </div>
    </div>
    <label className="edu-check-row">
     <input type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)} disabled={saving}/>
     <span>I have read and agree to the Terms and Conditions and Privacy Policy. <span className="req">*</span></span>
    </label>
    {error&&<p className="err">{error}</p>}
   </div>
   <div className="actions">
    <Button variant="secondary" size="md" disabled={saving} onClick={handleDecline}>Decline and sign out</Button>
    <Button variant="primary" size="md" disabled={!checked||saving} onClick={handleAccept}>{saving?'Saving...':'Accept and continue'}</Button>
   </div>
  </div>
 </div>
}
