/**
 * Plain-language copy for the About page, Landing "About NLS Smart" section, and FAQ accordion.
 * Update placeholder values in organization.js before publishing statistics.
 */
export function getAboutContent(org,brand){
 return {
  title:`About ${brand.fullName}`,
  subtitle:`${brand.tagline} — Supporting Skill Development and Education teams across centers.`,
  mission:`${brand.fullName} (${brand.name}) is a unified Management Information System built for ${org.legalName} to track youth skill training and school-level student progress with clarity, dignity, and strict privacy safeguards.`,
  programmes:[
   {
    key:'skill',
    name:'Skill Development Programme',
    summary:'Tracks candidates seamlessly across four stages: Mobilization (field outreach and interest capture), Enrollment (identity verification and socio-economic intake), Training (batch assignment, Pre/Mid/Post assessments, and certification), and Placement (job records and three scheduled retention follow-ups).'
   },
   {
    key:'education',
    name:'Education Programme',
    summary:'Supports center educators in maintaining student admission records, family backgrounds, passport photographs (with location EXIF stripped), Pre-test and Post-test academic scores, 6 foundational skill ratings, and documented parent/guardian consent.'
   }
  ],
  highlights:[
   {label:'Organisation',value:org.legalName},
   {label:'Centers & Reach',value:'[To be filled by the organisation]'},
   {label:'Candidates Empowered',value:'[To be filled by the organisation]'},
   {label:'Role Workspaces',value:'Admin, Center Head, Trainer, Placement Officer'}
  ]
 }
}

export function getLandingFaqItems(org){
 return [
  {
   id:'who-can-sign-in',
   q:'Who can sign in to NLS Smart?',
   a:`Only invited and active staff members of ${org.legalName} whose official Google email has been added by an Administrator in Setup -> Users and roles can sign in. Public self-registration is disabled.`
  },
  {
   id:'how-roles-work',
   q:'How do programme roles and permissions work?',
   a:'Access is denied by default and enforced on the server by role and center: Admins oversee all centers and Setup; Center Heads manage Mobilization, Enrollment, Training batches, and Education students for their own center; Trainers update marks for their assigned batches only; and Placement Officers record placements and follow-ups for completed candidates without seeing Aadhaar or PAN numbers.'
  },
  {
   id:'data-protection',
   q:'How is student and candidate personal data protected?',
   a:'Aadhaar and PAN numbers are masked to the last four digits by default in tables, profiles (auto-remasking after 30 seconds), and CSV exports. Student photos are re-encoded in the browser to strip EXIF location metadata, Education records require parent/guardian consent, sessions expire after 15 minutes of inactivity, and no tracking or advertising scripts are used.'
  },
  {
   id:'bulk-import',
   q:'How do I bulk-import records safely?',
   a:'Roles with import permission see an Import button next to Export. The 4-step wizard accepts .csv or .xlsx files up to 2 MB (500 rows max, or 100 for Users), provides downloadable templates with a field guide, validates every row on both the browser and server before saving in atomic chunks, and includes a 24-hour Undo for newly created records.'
  },
  {
   id:'get-access',
   q:'How can a new staff member request access?',
   a:`Ask your Programme Administrator to register your name, role, center code, and Google email address in Setup -> Users and roles, or contact support at ${org.supportEmail}. Once added, use "Continue with Google" on the Sign-In page.`
  },
  {
   id:'device-support',
   q:'Which devices and browsers are supported?',
   a:'NLS Smart works on desktop, tablet, and mobile screens (tested down to 360 px width) in modern Chrome, Safari, Edge, and Firefox browsers, with both Light and Dark themes. Avoid opening Google Sign-In inside in-app browsers such as WhatsApp or Instagram—use Chrome or Safari directly.'
  },
  {
   id:'report-problem',
   q:'How do I report a technical problem or data concern?',
   a:`Report technical issues, suspected unauthorised access, or data errors to ${org.supportEmail} or visit the Contact page for full support and Grievance Officer details.`
  },
  {
   id:'request-deletion',
   q:'How can a student, parent, guardian, or candidate request data correction or deletion?',
   a:`Contact the local Center Head or write directly to our Grievance Officer (${org.grievanceOfficerName}) at ${org.grievanceOfficerEmail}. Verified requests for correction or erasure are handled under our Privacy Policy and the Digital Personal Data Protection Act, 2023.`
  }
 ]
}
