/**
 * Organisation details and policy versions.
 * Single source of truth for public, legal, consent, and footer views.
 * Fill in all "[To be filled by the organisation]" values and reserved example domains before launch.
 */
export const ORGANIZATION={
 legalName:'[To be filled by the organisation]',
 shortName:'NLS Smart',
 fullName:'Navjeevan Smart',
 address:'[To be filled by the organisation]',
 city:'[To be filled by the organisation]',
 state:'[To be filled by the organisation]',
 pincode:'[To be filled by the organisation]',
 supportEmail:'support@example.org',
 supportPhone:'',
 grievanceOfficerName:'[To be filled by the organisation]',
 grievanceOfficerEmail:'grievance@example.org',
 jurisdictionCity:'[To be filled by the organisation]',
 websiteUrl:'https://example.org',
 effectiveDate:'[To be filled by the organisation]',
 termsVersion:'2026-01',
 privacyVersion:'2026-01',
 socialLinks:{
  website:'',
  linkedin:'',
  instagram:'',
  youtube:'',
  facebook:''
 }
}

/** Canonical policy acceptance key persisted on user records. */
export const CURRENT_POLICY_VERSION=`terms:${ORGANIZATION.termsVersion}|privacy:${ORGANIZATION.privacyVersion}`

export function hasAcceptedCurrentPolicies(user){
 if(!user)return true
 return user.accepted_terms_version===CURRENT_POLICY_VERSION
}
