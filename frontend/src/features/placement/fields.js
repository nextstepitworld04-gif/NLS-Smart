import {EVIDENCE_PROOFS,PLACEMENT_STATUSES} from '../../config/constants'

const f=(k,l,x={})=>({k,l,...x})
const fu=n=>[f(`fu${n}_date`,`Follow-up ${n} – Date`,{t:'date'}),f(`fu${n}_remarks`,`Follow-up ${n} – Remarks`)]

export function getPlacementSections(){
 return [
  {title:'Job Details',fields:[
   f('status','Placement Status',{o:PLACEMENT_STATUSES}),
   f('company','Company Name'),
   f('designation','Designation'),
   f('joining_date','Joining Date',{t:'date'}),
   f('salary','Monthly Salary Offered (Rs.)',{t:'number'})
  ]},
  {title:'Follow-up Tracking',fields:[...fu(1),...fu(2),...fu(3)]},
  {title:'Verification & Evidence',fields:[
   f('evidence_proof','Evidence Proof',{o:EVIDENCE_PROOFS}),
   f('evidence_link','Evidence Link')
  ]}
 ]
}
