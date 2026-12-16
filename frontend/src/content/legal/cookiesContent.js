// Template text. Must be reviewed by the organisation's legal adviser before launch.

export function getCookiesContent(org,brand){
 return {
  title:'Cookies and Browser Storage Notice',
  subtitle:`Transparent overview of the exact browser storage ${brand.fullName} (${brand.name}) uses—with zero tracking or advertising.`,
  version:org.privacyVersion,
  effectiveDate:org.effectiveDate,
  sections:[
   {
    id:'no-tracking-declaration',
    heading:'1. No Advertising or Behavioural Tracking',
    paragraphs:[
     `${brand.name}, operated by ${org.legalName}, does NOT use advertising cookies, analytics trackers, fingerprinting scripts, or third-party marketing pixels.`,
     'Browser storage is used strictly for essential sign-in functionality, cross-tab security, and remembering your light or dark display preference.'
    ]
   },
   {
    id:'storage-used',
    heading:'2. Browser Storage Used by the Platform',
    paragraphs:[
     'Only the following technical keys are stored in your browser when you use the platform:'
    ],
    bullets:[
     'Authentication Session (Supabase Auth via localStorage): keeps your verified Google OAuth PKCE session active so you remain signed in while working.',
     'OAuth Sign-In Continuity ("nls_oauth_intent" in sessionStorage and localStorage): remembers which programme workspace (Skill Development or Education) you selected while returning from Google sign-in, and automatically expires after 15 minutes.',
     'Cross-Tab Sign-Out Sync ("nls_signout_event" in localStorage and "nls_auth_channel" via BroadcastChannel): ensures clicking Sign Out in one tab immediately signs out all other open tabs of the workspace.',
     'Display Theme Preference ("nj_theme" in localStorage): remembers whether you selected Light or Dark mode.'
    ]
   },
   {
    id:'third-party-auth',
    heading:'3. Essential Third-Party Sign-In Cookies',
    paragraphs:[
     'When you click "Continue with Google", Google LLC sets cookies on accounts.google.com under Google’s own authentication policies solely to complete your sign-in request and verify your Google account. Neither Supabase nor this application reads your personal Google browsing history.'
    ]
   },
   {
    id:'managing-storage',
    heading:'4. Clearing or Managing Browser Storage',
    paragraphs:[
     'Because only strictly necessary functional storage is used, disabling localStorage or sessionStorage in your browser will prevent signing in or remembering your theme preference.',
     'Signing out clears your active authentication session immediately. You can also clear site data at any time through your browser settings.'
    ]
   },
   {
    id:'questions',
    heading:'5. Questions',
    paragraphs:[
     `If you have questions about cookies or browser storage on ${brand.name}, email ${org.supportEmail} or write to ${org.grievanceOfficerEmail}.`
    ]
   }
  ]
 }
}
