import {createElement as h} from 'react'
import {Badge,Button,Icon,Who} from '../../components/ui'
import {canAction,canDelete} from '../../config/roles'
import {calculateAge,calculateAgeCategory} from '../../utils/calculations'
import {formatDate} from '../../utils/dates'

export function getReadyColumns({centerName,onAction}){
 return [
  {key:'name',label:'Candidate',width:'24%',sortable:true,sortValue:c=>c.name,render:c=>h(Who,{c,sub:c.phone})},
  {key:'course_interest',label:'Course',width:'18%',sortable:true,sortValue:c=>c.course_interest||'',render:c=>h('span',{className:'cell-trunc'},c.course_interest||'–')},
  {key:'center_id',label:'Center',width:'16%',sortable:true,sortValue:c=>centerName(c.center_id),render:c=>h('span',{className:'cell-trunc'},centerName(c.center_id))},
  {key:'mobilization_date',label:'Mobilized',width:'13%',sortable:true,sortValue:c=>c.mobilization_date||'',render:c=>formatDate(c.mobilization_date)},
  {key:'status',label:'Status',width:'150px',render:()=>h(Badge,{t:'Pending',tone:'wa'})},
  {key:'action',label:'Action',width:'150px',align:'right',render:c=>h('div',{className:'act-cell'},
   h(Button,{variant:'secondary',size:'sm',className:'btn-act',onClick:()=>onAction(c)},'Record')
  )}
 ]
}

export function getEnrolledColumns({centerName,funderName,role,user,onAction,onDelete}){
 const showDelSlot=canAction(role,'delete','enrollment')
 return [
  {key:'name',label:'Candidate',width:'20%',sortable:true,sortValue:c=>c.name,render:c=>h(Who,{c,sub:c.phone})},
  {key:'enrollment_no',label:'Enrollment No.',width:'14%',sortable:true,sortValue:c=>c.enrollment.enrollment_no,render:c=>h('span',{className:'cell-trunc'},c.enrollment.enrollment_no)},
  {key:'center_id',label:'Center',width:'12%',sortable:true,sortValue:c=>centerName(c.center_id),render:c=>h('span',{className:'cell-trunc'},centerName(c.center_id))},
  {key:'age',label:'Gender / Age',width:'14%',sortable:true,sortValue:c=>calculateAge(c.enrollment.dob)??0,render:c=>{const a=calculateAge(c.enrollment.dob);return `${c.enrollment.gender||'—'} · ${a??'–'} (${calculateAgeCategory(a)})`}},
  {key:'funder',label:'Funder',width:'12%',sortable:true,sortValue:c=>funderName(c.enrollment.funder_id),render:c=>h('span',{className:'cell-trunc'},funderName(c.enrollment.funder_id))},
  {key:'status',label:'Status',width:'150px',render:()=>h(Badge,{t:'Enrolled',tone:'bl'})},
  {key:'action',label:'Action',width:'150px',align:'right',render:c=>{
   const canDel=canDelete(role,'enrollment',c,user)
   return h('div',{className:'act-cell'},
    h(Button,{variant:'secondary',size:'sm',className:'btn-act',onClick:()=>onAction(c)},'Edit'),
    showDelSlot&&(canDel
     ?h(Button,{variant:'ghost',size:'sm',className:'btn-del-ic',onClick:()=>onDelete(c),'aria-label':`Delete enrollment for ${c.name}`,title:'Delete'},h(Icon,{name:'trash',size:15}))
     :h('span',{className:'act-slot-empty','aria-hidden':'true'}))
   )
  }}
 ]
}
