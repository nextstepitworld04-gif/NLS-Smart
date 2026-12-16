export const CATEGORIES=['General','OBC','SC','ST','Other']
export const QUALIFICATIONS=['10th Pass','12th Pass','Graduate','Post Graduate','Diploma']
export const GENDERS=['Male','Female','Other']
export const INTEREST_TYPES=['Training','Job','Both']
export const SOURCES=['Camp','Referral','Social Media','Poster','Walk-in']
export const YES_NO=['Yes','No']
export const TRAINING_STATUSES=['Ongoing','Completed','Dropped']
export const BATCH_STATUSES=['Planned','Running','Completed']
export const PLACEMENT_STATUSES=['Pending','Placed','Not Placed']
export const EVIDENCE_PROOFS=['Offer Letter','Salary Slip','Joining Letter','Other']
export const ENTITY_STATUSES=['Active','Inactive']
export const ACTIVITY_ACTIONS=['create','edit','delete','restore','purge']

export const GRADE_SCALE=[
 {grade:'A',min:80,label:'80%+'},
 {grade:'B',min:60,label:'60–79%'},
 {grade:'C',min:40,label:'40–59%'},
 {grade:'D',min:0,label:'Below 40%'}
]

export const AGE_CATEGORIES=[
 {label:'18–25',max:25},
 {label:'26–35',max:35},
 {label:'36+',max:Infinity}
]

export const INACTIVITY_TIMEOUT_MS=15*60*1000
export const INACTIVITY_WARNING_MS=60*1000

export const PIPELINE_COLUMNS=[
 ['Mobilized'],
 ['Interested'],
 ['Enrolled'],
 ['Training','Ongoing','Dropped'],
 ['Completed'],
 ['Placed']
]
