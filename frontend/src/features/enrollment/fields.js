import {GENDERS,QUALIFICATIONS} from '../../config/constants'

const f=(k,l,x={})=>({k,l,...x})

export function getEnrollmentSections({funders,currentValues={}}){
 const activeFunders=funders.filter(x=>x.status!=='Inactive'||x.id===currentValues.funder_id)
 return [
  {title:'Enrollment & Programme',fields:[
   f('enrollment_no','Enrollment No (auto)',{ro:1}),
   f('funder_id','Funder Name',{o:activeFunders.map(x=>({v:x.id,l:x.name}))})
  ]},
  {title:'Personal Details',fields:[
   f('gender','Gender',{o:GENDERS}),
   f('dob','Date of Birth',{t:'date',req:1}),
   f('aadhar','Aadhar No. (12 digits, no spaces)',{p:'[0-9]{12}',hint:'Enter a 12-digit Aadhar number',req:1}),
   f('pan','PAN No. (no spaces)',{p:'[A-Z]{5}[0-9]{4}[A-Z]',hint:'Format: ABCDE1234F'})
  ]},
  {title:'Contact & Address',fields:[
   f('phone','Contact No.',{t:'tel',p:'[0-9]{10}',hint:'Enter a 10-digit phone number'}),
   f('whatsapp','WhatsApp No.',{t:'tel',p:'[0-9]{10}',hint:'Enter a 10-digit phone number'}),
   f('email','E-mail ID',{t:'email'}),
   f('location','Location'),
   f('address','Address (complete & proper)',{req:1,full:true})
  ]},
  {title:'Education & Family',fields:[
   f('qualification','Educational Qualification',{o:QUALIFICATIONS}),
   f('specialization','Specialization'),
   f('annual_income','Annual Family Income (Rs)',{t:'number'}),
   f('guardian_occupation',"Guardian's Occupation")
  ]}
 ]
}
