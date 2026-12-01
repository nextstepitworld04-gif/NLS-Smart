import {createElement as h} from 'react'
import {Badge,Button,Icon,Who} from '../../components/ui'
import {canAction,canDelete} from '../../config/roles'
import {formatDate} from '../../utils/dates'
import {getCandidateStage} from '../../utils/format'

export function getMobilizationColumns({centerName,role,user,onEdit,onDelete}){
 const showDelSlot=canAction(role,'delete','candidate')
 return [
  {key:'name',label:'Candidate',width:'22%',sortable:true,sortValue:c=>c.name,render:c=>h(Who,{c,sub:c.phone})},
  {key:'course_interest',label:'Course',width:'14%',sortable:true,sortValue:c=>c.course_interest||'',render:c=>h('span',{className:'cell-trunc'},c.course_interest||'–')},
  {key:'center_id',label:'Center',width:'13%',sortable:true,sortValue:c=>centerName(c.center_id),render:c=>h('span',{className:'cell-trunc'},centerName(c.center_id))},
  {key:'source',label:'Source',width:'10%',sortable:true,sortValue:c=>c.source||'',render:c=>c.source||'–'},
  {key:'mobilization_date',label:'Mobilized',width:'11%',sortable:true,sortValue:c=>c.mobilization_date||'',render:c=>formatDate(c.mobilization_date)},
  {key:'status',label:'Status',width:'150px',sortable:true,sortValue:c=>getCandidateStage(c)[0],render:c=>{const s=getCandidateStage(c);return h(Badge,{t:s[0],tone:s[1]})}},
  {key:'action',label:'Action',width:'150px',align:'right',render:c=>{
   const canDel=canDelete(role,'candidate',c,user)
   return h('div',{className:'act-cell'},
    h(Button,{variant:'secondary',size:'sm',className:'btn-act',onClick:()=>onEdit(c)},'Edit'),
    showDelSlot&&(canDel
     ?h(Button,{variant:'ghost',size:'sm',className:'btn-del-ic',onClick:()=>onDelete(c),'aria-label':`Delete ${c.name}`,title:'Delete'},h(Icon,{name:'trash',size:15}))
     :h('span',{className:'act-slot-empty','aria-hidden':'true'}))
   )
  }}
 ]
}
