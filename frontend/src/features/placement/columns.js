import {createElement as h} from 'react'
import {Badge,Button,FollowUpChips,Icon,Who} from '../../components/ui'
import {canAction,canDelete} from '../../config/roles'
import {formatDate} from '../../utils/dates'
import {formatCurrency} from '../../utils/format'

const toneOf=s=>s==='Placed'?'ok':s==='Not Placed'?'er':'wa'

export function getPlacementColumns({role,user,onAction,onDelete}){
 const showDelSlot=canAction(role,'delete','placement')
 return [
  {key:'name',label:'Candidate',width:'20%',sortable:true,sortValue:c=>c.name,render:c=>h(Who,{c,sub:c.phone})},
  {key:'company',label:'Company & Role',width:'16%',sortable:true,sortValue:c=>c.placement?.company||'',render:c=>c.placement?.company?h('div',null,h('b',{className:'cell-trunc'},c.placement.company),h('small',{className:'subtx cell-trunc'},c.placement.designation||'–')):'–'},
  {key:'salary',label:'Salary',width:'9%',align:'right',sortable:true,sortValue:c=>Number(c.placement?.salary||0),render:c=>formatCurrency(c.placement?.salary)},
  {key:'joining_date',label:'Joining Date',width:'11%',sortable:true,sortValue:c=>c.placement?.joining_date||'',render:c=>c.placement?.joining_date?formatDate(c.placement.joining_date):'–'},
  {key:'followups',label:'Follow-ups',width:'226px',render:c=>h(FollowUpChips,{placement:c.placement})},
  {key:'status',label:'Status',width:'150px',sortable:true,sortValue:c=>c.placement?.status||'Pending',render:c=>h(Badge,{t:c.placement?.status||'Pending',tone:toneOf(c.placement?.status)})},
  {key:'action',label:'Action',width:'150px',align:'right',render:c=>{
   const canDel=c.placement&&canDelete(role,'placement',c.placement,user)
   return h('div',{className:'act-cell'},
    h(Button,{variant:'secondary',size:'sm',className:'btn-act',onClick:()=>onAction(c)},c.placement?'Edit':'Record'),
    showDelSlot&&(canDel
     ?h(Button,{variant:'ghost',size:'sm',className:'btn-del-ic',onClick:()=>onDelete(c),'aria-label':`Delete placement for ${c.name}`,title:'Delete'},h(Icon,{name:'trash',size:15}))
     :h('span',{className:'act-slot-empty','aria-hidden':'true'}))
   )
  }}
 ]
}
