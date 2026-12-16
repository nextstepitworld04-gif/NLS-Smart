// Template text. Must be reviewed by the organisation's legal adviser before launch.

export function getDataProtectionContent(org,brand){
 return {
  title:'Data Protection & Children’s Data Notice',
  subtitle:'Clear notice for parents, guardians, candidates, and center staff on how student and child information is safeguarded.',
  version:org.privacyVersion,
  effectiveDate:org.effectiveDate,
  sections:[
   {
    id:'for-parents-guardians',
    heading:'1. Notice for Parents and Guardians',
    paragraphs:[
     `When a child enrols in the Education programme supported by ${org.legalName} using ${brand.fullName} (${brand.name}), we record essential academic and family details solely to deliver learning support and measure reading, writing, speaking, and comprehension progress.`
    ]
   },
   {
    id:'what-we-record',
    heading:'2. What Is Recorded About a Student and Why',
    paragraphs:[
     'Only information relevant to educational admission, classroom progress, and social support eligibility is recorded:'
    ],
    bullets:[
     'Student identification and admission details: name, class, GR No., School No., date of birth, gender, birth certificate availability, and a passport-size photo (with location metadata removed).',
     'Identity and support categories: caste category, religion, disability category and certificate availability, and Aadhaar / Aadhaar Enrolment number (displayed masked by default).',
     'Contact and family background: parent/guardian names and occupations, address, phone numbers, sibling schooling count, and family monthly income.',
     'Learning assessments: pre-test and post-test marks and 1-to-5 skill ratings (Reading, Writing, Speaking, Confidence, Understanding, Critical Thinking) to measure improvement.'
    ]
   },
   {
    id:'guardian-consent',
    heading:'3. Mandatory Guardian Consent',
    paragraphs:[
     'Under India’s Digital Personal Data Protection Act, 2023, verifiable consent from a parent or legal guardian is required before processing a child’s personal data.',
     'The Education student form records whether guardian consent has been obtained, the consent date, and the name of the Center Head who recorded it. Students whose guardian consent has not yet been confirmed are clearly flagged as "Consent pending" in the incomplete records checklist until confirmation is completed.'
    ]
   },
   {
    id:'no-tracking',
    heading:'4. Zero Tracking, Profiling, or Advertising',
    paragraphs:[
     `${brand.name} does NOT conduct behavioural monitoring, automated commercial profiling, targeted advertising, or cross-site tracking of children or any user.`,
     'No third-party advertising networks or social tracking pixels exist anywhere on this platform. Assessment scores are used strictly by teachers and center leadership to understand student learning progress.'
    ]
   },
   {
    id:'who-can-see',
    heading:'5. Who Can See Student Data',
    paragraphs:[
     'Student records are protected by strict role-based and center-based permissions enforced on the server:'
    ],
    bullets:[
     'Center Heads: can view, add, and update student records belonging strictly to their own assigned center.',
     'Programme Administrators (Admin): have read-only access in the Education workspace to oversee programme quality across centers.',
     'Trainers and Placement Officers: have zero access to the Education module or children’s records.'
    ]
   },
   {
    id:'correction-deletion',
    heading:'6. Requesting Correction or Deletion',
    paragraphs:[
     'Parents, guardians, and adult candidates can review, correct, or request deletion of personal information at any time by contacting their local Center Head or emailing our Grievance Officer:',
     `Grievance Officer: ${org.grievanceOfficerName} (${org.grievanceOfficerEmail}) · General Support: ${org.supportEmail} · Address: ${org.address}, ${org.city}, ${org.state} ${org.pincode}.`
    ]
   }
  ]
 }
}
