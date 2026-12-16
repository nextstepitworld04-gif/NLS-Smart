// Template text. Must be reviewed by the organisation's legal adviser before launch.

export function getTermsContent(org,brand){
 return {
  title:'Terms and Conditions',
  subtitle:`Programme workspace rules for ${brand.fullName} (${brand.name}), operated by ${org.legalName}.`,
  version:org.termsVersion,
  effectiveDate:org.effectiveDate,
  sections:[
   {
    id:'acceptance',
    heading:'1. Acceptance of These Terms',
    paragraphs:[
     `These Terms and Conditions govern authorised use of the ${brand.fullName} (${brand.name}) web platform, operated by ${org.legalName} ("Organisation", "we", "us").`,
     'By signing in to or using the platform, you confirm that you are an authorised team member and that you accept these Terms together with our Privacy Policy. If you do not agree, you must decline and sign out immediately.'
    ]
   },
   {
    id:'eligibility',
    heading:'2. Who May Use This Platform',
    paragraphs:[
     `${brand.name} is an internal Management Information System restricted strictly to invited and authorised staff, trainers, center heads, placement officers, and administrators of the Skill Development and Education programmes.`,
     'Public registration is disabled. Access is granted only when an Administrator adds your official Google account email to the active user roster and assigns a role and center scope.'
    ]
   },
   {
    id:'accounts-signin',
    heading:'3. Accounts and Google Sign-In',
    paragraphs:[
     'Authentication uses Google OAuth sign-in managed through Supabase Authentication. Permissions, visible pages, and center access are determined solely by your server-side user record.',
     'If your role changes or your engagement with the programme ends, your account status will be updated or deactivated by an Administrator.'
    ]
   },
   {
    id:'access-security',
    heading:'4. Keeping Access Secure',
    paragraphs:[
     'You are responsible for safeguarding the Google account used to access the platform. You must lock unattended devices, avoid signing in on untrusted public computers, and sign out when finished.',
     'Sessions automatically lock and sign out after 15 minutes of inactivity (following a 60-second warning), and signing out in one browser tab signs out all open tabs on that device. Report suspected unauthorised access immediately to support or the Administrator.'
    ]
   },
   {
    id:'acceptable-use',
    heading:'5. Acceptable Use',
    paragraphs:[
     'You agree to use the platform strictly for legitimate Skill Development and Education programme operations. You must not:'
    ],
    bullets:[
     'Enter fabricated records or upload data without lawful programme authority and notice to the person concerned.',
     'Share your Google login credentials, transfer session tokens, or allow an unauthorised person to view candidate or student screens.',
     'Attempt to scrape, bulk-download outside approved CSV exports, probe security boundaries, or bypass role and center restrictions.',
     'Upload malicious files, macros, scripts, or content unrelated to programme records.'
    ]
   },
   {
    id:'data-responsibility',
    heading:'6. Responsibility for Data Entered, Imported, and Exported',
    paragraphs:[
     'Staff who create, edit, bulk-import, or export candidate and student records must ensure that:',
     'Only verified, accurate, and necessary programme information is entered or uploaded via CSV/Excel templates; appropriate consent and privacy notices have been provided before collecting personal information; and exported CSV reports are stored securely, never shared casually over unsecured channels, and deleted when no longer required for approved reporting.'
    ]
   },
   {
    id:'childrens-data',
    heading:'7. Children’s and Minor Students’ Data',
    paragraphs:[
     'The Education module stores academic and background information relating to school-aged students, including children under 18 years of age. Under the Digital Personal Data Protection Act, 2023 (India), verifiable consent of a parent or legal guardian is mandatory before processing a child’s personal data.',
     'Center Heads must record guardian consent truthfully in the student profile and during Education bulk imports, and must honour all restrictions detailed in our Data Protection and Children’s Data Notice.'
    ]
   },
   {
    id:'intellectual-property',
    heading:'8. Intellectual Property and the NLS Smart Brand',
    paragraphs:[
     `The ${brand.name} and ${brand.fullName} name, tagline ("${brand.tagline}"), logos, interface layouts, documentation, and underlying platform software remain the property of ${org.legalName} and its licensors.`,
     'Authorised users receive a limited, non-exclusive, revocable permission to use the platform for internal programme administration only.'
    ]
   },
   {
    id:'availability',
    heading:'9. Platform Availability and Changes',
    paragraphs:[
     'We aim to keep the platform reliable for daily field and center work, but uninterrupted availability is not guaranteed during maintenance windows, hosting updates, or network outages.',
     'Features, assessment structures, and import templates may be updated as programme requirements evolve.'
    ]
   },
   {
    id:'suspension-termination',
    heading:'10. Suspension and Termination',
    paragraphs:[
     'Administrators may deactivate or suspend any user account immediately where role access is no longer needed, suspicious activity is detected, or these Terms or programme data rules are breached.'
    ]
   },
   {
    id:'disclaimers',
    heading:'11. Disclaimers and Limitation of Liability',
    paragraphs:[
     'The platform is provided on an "as is" and "as available" basis for programme record-keeping and reporting. While input validation and server checks help prevent errors, staff remain responsible for the accuracy of source documents and marks.',
     `To the maximum extent permitted under applicable Indian law, ${org.legalName} is not liable for indirect or consequential losses arising from unauthorised credential sharing, local device compromise, or external network disruptions.`
    ]
   },
   {
    id:'governing-law',
    heading:'12. Governing Law and Jurisdiction',
    paragraphs:[
     'These Terms are governed by the laws of India, including the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023.',
     `Subject to applicable law, competent courts in ${org.jurisdictionCity}, India shall have jurisdiction over any dispute arising from these Terms.`
    ]
   },
   {
    id:'changes',
    heading:'13. Changes to These Terms',
    paragraphs:[
     'When material updates are made to these Terms or the Privacy Policy, the version number will be updated and active users will be asked to review and accept the updated policy upon their next sign-in.'
    ]
   },
   {
    id:'contact',
    heading:'14. Contact',
    paragraphs:[
     `Questions regarding these Terms or account access may be directed to ${org.legalName} at ${org.supportEmail}, or via the Grievance Officer listed on our Contact page.`
    ]
   }
  ]
 }
}
