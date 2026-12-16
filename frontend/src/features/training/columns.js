import {createElement as h} from 'react'
import {Badge,Button,Icon,Who} from '../../components/ui'
import {canAction,canDelete} from '../../config/roles'
import {calculateGrade} from '../../utils/calculations'

const toneOf=s=>s==='Completed'?'ok':s==='Dropped'?'er':'wa'

export function getTrainingColumns({batchNo,role,user,onAction,onDelete}){
 const showDelSlot=canAction(role,'delete','training')
 return [
  {key:'name',label:'Candidate',width:'21%',sortable:true,sortValue:c=>c.name,render:c=>h(Who,{c,sub:c.phone})},
  {key:'enrollment_no',label:'Enrollment No.',width:'14%',sortable:true,sortValue:c=>c.enrollment?.enrollment_no||c.enrollment_no||'',render:c=>h('span',{className:'cell-trunc'},c.enrollment?.enrollment_no||c.enrollment_no||'–')},
  {key:'batch',label:'Batch',width:'10%',sortable:true,sortValue:c=>batchNo(c.training?.batch_id)||'',render:c=>c.training?.batch_id?`Batch ${batchNo(c.training.batch_id)||'–'}`:'Unassigned'},
  {key:'score',label:'Score',width:'14%',sortable:true,sortValue:c=>c.training?.percentage??-1,render:c=>c.training?`${c.training.total_marks}/450 (${c.training.percentage}% · ${calculateGrade(c.training.percentage)})`:'–'},
  {key:'certificate',label:'Certificate',width:'10%',sortable:true,sortValue:c=>c.training?.certificate||'No',render:c=>c.training?.certificate==='Yes'?h(Badge,{t:'Issued',tone:'ok'}):h('span',{className:'mu'},'No')},
  {key:'status',label:'Status',width:'150px',sortable:true,sortValue:c=>c.training?.status||'Pending',render:c=>c.training?h(Badge,{t:c.training.status,tone:toneOf(c.training.status)}):h(Badge,{t:'Pending',tone:'wa'})},
  {key:'action',label:'Action',width:'150px',align:'right',render:c=>{
   const canDel=c.training&&canDelete(role,'training',c,user)
   return h('div',{className:'act-cell'},
    h(Button,{variant:'secondary',size:'sm',className:'btn-act',onClick:()=>onAction(c)},c.training?'Edit':'Record'),
    showDelSlot&&(canDel
     ?h(Button,{variant:'ghost',size:'sm',className:'btn-del-ic',onClick:()=>onDelete(c),'aria-label':`Delete training for ${c.name}`,title:'Delete'},h(Icon,{name:'trash',size:15}))
     :h('span',{className:'act-slot-empty','aria-hidden':'true'}))
   )
  }}
 ]
}
