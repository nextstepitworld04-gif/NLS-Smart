// Template text. Must be reviewed by the organisation's legal adviser before launch.

export function getPrivacyContent(org,brand){
 return {
  title:'Privacy Policy',
  subtitle:`How ${org.legalName} handles personal data across ${brand.fullName} (${brand.name}) in line with Indian law.`,
  version:org.privacyVersion,
  effectiveDate:org.effectiveDate,
  sections:[
   {
    id:'who-we-are',
    heading:'1. Who We Are',
    paragraphs:[
     `This Privacy Policy explains how ${org.legalName} ("Data Fiduciary", "we", "us") collects, uses, stores, and protects personal data on the ${brand.fullName} (${brand.name}) Skill Development and Education Management Information System, in alignment with the Information Technology Act, 2000, the IT (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011, and India’s Digital Personal Data Protection Act, 2023 (DPDP Act).`,
     `Registered address: ${org.address}, ${org.city}, ${org.state} ${org.pincode}. Website: ${org.websiteUrl}.`
    ]
   },
   {
    id:'data-handled',
    heading:'2. Data We Handle',
    paragraphs:[
     'Depending on the user role and programme, the platform processes only the data required for skill training, placement tracking, and educational support:'
    ],
    bullets:[
     'Authorised Staff Account Data: full name, official Google email address, phone number, assigned role, assigned center, account status, and policy acceptance timestamp.',
     'Skill Development Programme Data: candidate name, phone and WhatsApp number, email, residential address and location, mobilization source, date of birth, gender, category, educational qualification, Aadhaar number, PAN (where collected), annual family income, guardian occupation, batch attendance, pre/mid/post assessment marks, certificate status, employer name, designation, salary, joining date, and retention follow-up remarks and evidence links.',
     'Education Programme Data: student passport-size photograph (stripped of camera EXIF location metadata), school/GR number, class, date of birth, caste category, religion, disability category and certificate flag, Aadhaar or Aadhaar Enrolment number, contact numbers, present and permanent address, mother/father names and occupations, sibling count and schooling status, family monthly income, pre-test and post-test scores, skill ratings, teacher remarks, and guardian consent records.',
     'Technical and Security Data: server access logs, activity audit entries (storing record IDs, actor, timestamps, and action types—never personal phone numbers, addresses, or identity numbers), and essential session state.'
    ]
   },
   {
    id:'purposes',
    heading:'3. Purposes of Processing',
    paragraphs:[
     'Personal data is processed solely for specified, lawful programme purposes:'
    ],
    bullets:[
     'Enrolling eligible youth in Skill Development training batches and tracking learning outcomes.',
     'Facilitating job placement and verifying post-placement retention follow-ups with employers and funding partners.',
     'Managing school-level Education student support, pre-test vs. post-test progress comparisons, and reporting.',
     'Authenticating authorised staff, enforcing center-level access controls, and maintaining audit accountability.'
    ]
   },
   {
    id:'consent-lawful-use',
    heading:'4. Consent and Lawful Use',
    paragraphs:[
     'Personal data is collected only after informing the candidate—or, for children under 18 years in the Education programme, their parent or legal guardian—about the data collected and its programme purpose.',
     'Staff must record verifiable guardian consent in the Education student form and during Education bulk imports. Individuals may withdraw consent or request erasure at any time through their training center or our Grievance Officer.'
    ]
   },
   {
    id:'sharing-providers',
    heading:'5. Service Providers and Sharing',
    paragraphs:[
     `${org.legalName} never sells, rents, or trades personal data to advertisers or data brokers. Data is shared strictly as needed to operate the platform and deliver programmes:`
    ],
    bullets:[
     'Supabase: manages the PostgreSQL database, Row-Level Security (RLS), and authentication session verification.',
     'Google LLC (Google OAuth): verifies staff identity during "Continue with Google" sign-in.',
     'Web Hosting Provider (Vercel / Netlify / Cloudflare Pages, depending on deployment environment): delivers the web application and security headers over HTTPS.',
     'Programme Donors/Funders & Statutory Authorities: aggregate statistics are preferred; identifiable records are shared only where contractually authorised or legally required.'
    ]
   },
   {
    id:'retention-deletion',
    heading:'6. Retention and Deletion',
    paragraphs:[
     'Programme records are retained only for as long as needed to deliver training, track placement retention, meet funder audit obligations, and satisfy applicable statutory retention periods.',
     'Deleted records enter a soft-delete archive recoverable briefly via Undo or by Administrators, after which Administrators can permanently purge records upon validated retention expiry or erasure requests.'
    ]
   },
   {
    id:'security-measures',
    heading:'7. Security Measures',
    paragraphs:[
     'We apply administrative and technical safeguards appropriate to the sensitivity of the data:'
    ],
    bullets:[
     'Default masking of Aadhaar and PAN numbers in tables, profiles (with 30-second auto-remasking), and CSV exports.',
     'Automatic stripping of EXIF location metadata from uploaded student photos via browser canvas re-encoding.',
     'Strict role-based and center-scoped access control enforced on both the server API and database Row-Level Security policies.',
     '15-minute inactivity timeout, cross-tab sign-out propagation, formula-injection-safe CSV exports, strict HTTP security headers, and non-PII activity logs.'
    ]
   },
   {
    id:'childrens-data',
    heading:'8. Children’s Data',
    paragraphs:[
     'Additional safeguards apply to students under 18 years of age in the Education module: verifiable parent/guardian consent is recorded with date and staff attribution, access is strictly restricted to that student’s Center Head and central Administrators, and zero tracking, profiling, or advertising occurs. See our dedicated Data Protection and Children’s Data Notice for full details.'
    ]
   },
   {
    id:'rights',
    heading:'9. Rights of the Data Principal (DPDP Act, 2023)',
    paragraphs:[
     'Every candidate, student (through their parent/guardian), and staff user has the following rights under Indian law:'
    ],
    bullets:[
     'Right to Access Information: request a summary of personal data held and how it has been shared.',
     'Right to Correction and Updating: request correction of inaccurate, incomplete, or outdated details.',
     'Right to Erasure: request deletion of personal data once programme obligations are fulfilled or consent is withdrawn.',
     'Right to Grievance Redressal: submit concerns directly to our Grievance Officer.',
     'Right to Nominate: nominate another person to exercise these rights in the event of death or incapacity.'
    ]
   },
   {
    id:'grievance-officer',
    heading:'10. Grievance Officer and Using Your Rights',
    paragraphs:[
     `To exercise any data right or raise a privacy concern, contact our Grievance Officer (${org.grievanceOfficerName}) at ${org.grievanceOfficerEmail} or our support team at ${org.supportEmail}, or write to ${org.address}, ${org.city}, ${org.state} ${org.pincode}.`
    ]
   },
   {
    id:'changes-effective',
    heading:'11. Policy Changes and Effective Date',
    paragraphs:[
     `Effective Date: ${org.effectiveDate}. Privacy Policy Version: ${org.privacyVersion}.`,
     'When this Policy is updated, staff users will be prompted to review and accept the updated version on their next sign-in.'
    ]
   }
  ]
 }
}
