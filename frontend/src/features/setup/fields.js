import {ENTITY_STATUSES} from '../../config/constants'
import {ROLE_LABEL} from '../../config/roles'

export function getCenterSections({users}){
 const heads=users.filter(u=>u.role==='head'&&u.status!=='Inactive')
 return [
  {title:'Center Identity',fields:[
   {k:'name',l:'Center Name',req:1},
   {k:'code',l:'Short Code (e.g. PUN)',req:1},
   {k:'center_head_id',l:'Center Head',o:heads.map(u=>({v:u.id,l:u.full_name}))},
   {k:'status',l:'Status',o:ENTITY_STATUSES},
   {k:'created_at',l:'Created Date',ro:1}
  ]},
  {title:'Address & Location',fields:[
   {k:'address',l:'Address',req:1,full:true},
   {k:'city',l:'City'},
   {k:'district',l:'District'},
   {k:'state',l:'State'},
   {k:'pincode',l:'Pincode (6 digits)',t:'tel',p:'[0-9]{6}',hint:'Enter a 6-digit pincode'}
  ]},
  {title:'Contact Details',fields:[
   {k:'phone',l:'Phone (10 digits)',t:'tel',p:'[0-9]{10}',hint:'Enter a 10-digit phone number'},
   {k:'email',l:'Email',t:'email'}
  ]}
 ]
}

export function getCourseSections(){
 return [
  {title:'Course Details',fields:[
   {k:'name',l:'Course Name',req:1},
   {k:'code',l:'Course Code'},
   {k:'duration',l:'Duration (hours)',t:'number'},
   {k:'status',l:'Status',o:ENTITY_STATUSES},
   {k:'description',l:'Description',full:true}
  ]}
 ]
}

export function getFunderSections(){
 return [
  {title:'Funder Details',fields:[
   {k:'name',l:'Funder Name',req:1},
   {k:'contact_person',l:'Contact Person'},
   {k:'phone',l:'Phone (10 digits)',t:'tel',p:'[0-9]{10}',hint:'Enter a 10-digit phone number'},
   {k:'email',l:'Email',t:'email'},
   {k:'status',l:'Status',o:ENTITY_STATUSES}
  ]}
 ]
}

export function getUserSections({centers}){
 const activeCenters=centers.filter(c=>c.status!=='Inactive')
 return [
  {title:'User Account & Role',fields:[
   {k:'full_name',l:'Full Name',req:1},
   {k:'role',l:'Role',o:Object.keys(ROLE_LABEL).map(r=>({v:r,l:ROLE_LABEL[r]})),req:1},
   {k:'center_id',l:'Center (required for Head / Trainer)',o:activeCenters.map(c=>({v:c.id,l:c.name}))},
   {k:'status',l:'Status',o:ENTITY_STATUSES}
  ]},
  {title:'Contact Details',fields:[
   {k:'email',l:'Email',t:'email'},
   {k:'phone',l:'Phone (10 digits)',t:'tel',p:'[0-9]{10}',hint:'Enter a 10-digit phone number'}
  ]}
 ]
}
