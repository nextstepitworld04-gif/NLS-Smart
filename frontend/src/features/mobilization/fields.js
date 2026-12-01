import {CATEGORIES,INTEREST_TYPES,QUALIFICATIONS,SOURCES,YES_NO} from '../../config/constants'
import {PERMISSIONS} from '../../config/roles'

export function getMobilizationSections({role,centers,courses,currentValues={}}){
 const perms=PERMISSIONS[role]||{}
 const activeCenters=centers.filter(c=>c.status!=='Inactive'||c.id===currentValues.center_id)
 const activeCourses=courses.filter(c=>c.status!=='Inactive'||c.name===currentValues.course_interest)

 return [
  {title:'Personal & Center Details',fields:[
   ...(perms.canSeeAllCenters?[{k:'center_id',l:'Center',o:activeCenters.map(c=>({v:c.id,l:c.name})),req:1}]:[]),
   {k:'mobilization_date',l:'Mobilization Date',t:'date',req:1},
   {k:'name',l:'Candidate Name',req:1},
   {k:'category',l:'Category',o:CATEGORIES},
   {k:'location',l:'Location'}
  ]},
  {title:'Contact Details',fields:[
   {k:'phone',l:'Contact No.',t:'tel',p:'[0-9]{10}',hint:'Enter a 10-digit phone number',req:1},
   {k:'whatsapp',l:'WhatsApp / Call No.',t:'tel',p:'[0-9]{10}',hint:'Enter a 10-digit phone number'}
  ]},
  {title:'Education & Interest',fields:[
   {k:'qualification',l:'Educational Qualification',o:QUALIFICATIONS},
   {k:'interest_type',l:'Interested in Job/Training',o:INTEREST_TYPES},
   {k:'course_interest',l:'Interested in Which Course?',o:activeCourses.map(c=>({v:c.name,l:c.name}))},
   {k:'interested_join',l:'Interested to Join?',o:YES_NO}
  ]},
  {title:'Source & Remarks',fields:[
   {k:'source',l:'Source of Information',o:SOURCES},
   {k:'referred_by',l:'Referred By'},
   {k:'remarks',l:'Remarks'},
   {k:'remark2',l:'Remark'}
  ]}
 ]
}
