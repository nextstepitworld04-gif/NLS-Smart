import {createElement as h} from 'react'
import {Badge,Button,Icon} from '../../components/ui'
import {canDelete,ROLE_LABEL} from '../../config/roles'
import {formatDate} from '../../utils/dates'

const statusBadge=s=>h(Badge,{t:s||'Active',tone:s==='Inactive'?'er':'ok'})

export function getCenterColumns({users,cands,batches,onEdit,onDelete}){
 const headName=id=>users.find(u=>u.id===id)?.full_name||'–'
 return [
  {key:'name',label:'Center & Code',width:'22%',sortable:true,sortValue:c=>c.name,render:c=>h('div',null,h('b',{className:'cell-trunc'},c.name),h('small',{className:'subtx'},c.code||'–'))},
  {key:'city',label:'City',width:'13%',sortable:true,sortValue:c=>c.city||'',render:c=>c.city||'–'},
  {key:'phone',label:'Phone',width:'13%',render:c=>c.phone||'–'},
  {key:'head',label:'Center Head',width:'16%',sortable:true,sortValue:c=>headName(c.center_head_id),render:c=>h('span',{className:'cell-trunc'},headName(c.center_head_id))},
  {key:'students',label:'Students',width:'9%',align:'right',sortable:true,sortValue:c=>cands.filter(x=>x.center_id===c.id).length,render:c=>cands.filter(x=>x.center_id===c.id).length},
  {key:'batches',label:'Batches',width:'9%',align:'right',sortable:true,sortValue:c=>batches.filter(b=>b.center_id===c.id).length,render:c=>batches.filter(b=>b.center_id===c.id).length},
  {key:'status',label:'Status',width:'11%',sortable:true,sortValue:c=>c.status||'Active',render:c=>statusBadge(c.status)},
  {key:'action',label:'Action',width:'140px',align:'right',render:c=>h('div',{className:'act-cell'},
   h(Button,{variant:'secondary',size:'sm',className:'btn-act',onClick:()=>onEdit(c)},'Edit'),
   h(Button,{variant:'ghost',size:'sm',className:'btn-del-ic',onClick:()=>onDelete(c),'aria-label':`Delete ${c.name}`,title:'Delete'},h(Icon,{name:'trash',size:15}))
  )}
 ]
}

export function getCourseColumns({cands,batches,onEdit,onDelete}){
 return [
  {key:'name',label:'Course & Code',width:'24%',sortable:true,sortValue:c=>c.name,render:c=>h('div',null,h('b',{className:'cell-trunc'},c.name),h('small',{className:'subtx'},c.code||'–'))},
  {key:'duration',label:'Duration',width:'13%',sortable:true,sortValue:c=>Number(c.duration||0),render:c=>c.duration?`${c.duration} hrs`:'–'},
  {key:'description',label:'Description',width:'26%',render:c=>h('span',{className:'cell-trunc'},c.description||'–')},
  {key:'batches',label:'Batches',width:'10%',align:'right',sortable:true,sortValue:c=>batches.filter(b=>b.course_id===c.id).length,render:c=>batches.filter(b=>b.course_id===c.id).length},
  {key:'students',label:'Students',width:'10%',align:'right',sortable:true,sortValue:c=>cands.filter(x=>x.course_interest===c.name).length,render:c=>cands.filter(x=>x.course_interest===c.name).length},
  {key:'status',label:'Status',width:'11%',sortable:true,sortValue:c=>c.status||'Active',render:c=>statusBadge(c.status)},
  {key:'action',label:'Action',width:'140px',align:'right',render:c=>h('div',{className:'act-cell'},
   h(Button,{variant:'secondary',size:'sm',className:'btn-act',onClick:()=>onEdit(c)},'Edit'),
   h(Button,{variant:'ghost',size:'sm',className:'btn-del-ic',onClick:()=>onDelete(c),'aria-label':`Delete ${c.name}`,title:'Delete'},h(Icon,{name:'trash',size:15}))
  )}
 ]
}

export function getFunderColumns({cands,onEdit,onDelete}){
 return [
  {key:'name',label:'Funder',width:'22%',sortable:true,sortValue:f=>f.name,render:f=>h('b',{className:'cell-trunc'},f.name)},
  {key:'contact_person',label:'Contact Person',width:'18%',sortable:true,sortValue:f=>f.contact_person||'',render:f=>f.contact_person||'–'},
  {key:'phone',label:'Phone',width:'14%',render:f=>f.phone||'–'},
  {key:'email',label:'Email',width:'20%',render:f=>h('span',{className:'cell-trunc'},f.email||'–')},
  {key:'enrollments',label:'Enrollments',width:'11%',align:'right',sortable:true,sortValue:f=>cands.filter(c=>c.enrollment?.funder_id===f.id).length,render:f=>cands.filter(c=>c.enrollment?.funder_id===f.id).length},
  {key:'status',label:'Status',width:'11%',sortable:true,sortValue:f=>f.status||'Active',render:f=>statusBadge(f.status)},
  {key:'action',label:'Action',width:'140px',align:'right',render:f=>h('div',{className:'act-cell'},
   h(Button,{variant:'secondary',size:'sm',className:'btn-act',onClick:()=>onEdit(f)},'Edit'),
   h(Button,{variant:'ghost',size:'sm',className:'btn-del-ic',onClick:()=>onDelete(f),'aria-label':`Delete ${f.name}`,title:'Delete'},h(Icon,{name:'trash',size:15}))
  )}
 ]
}

export function getUserColumns({centers,currentUser,onEdit,onDelete}){
 const centerName=id=>centers.find(c=>c.id===id)?.name||'All centers'
 return [
  {key:'full_name',label:'Name',width:'20%',sortable:true,sortValue:u=>u.full_name,render:u=>h('b',{className:'cell-trunc'},u.full_name)},
  {key:'email',label:'Email',width:'22%',render:u=>h('span',{className:'cell-trunc'},u.email||'–')},
  {key:'phone',label:'Phone',width:'13%',render:u=>u.phone||'–'},
  {key:'role',label:'Role',width:'15%',sortable:true,sortValue:u=>ROLE_LABEL[u.role]||u.role,render:u=>h(Badge,{t:ROLE_LABEL[u.role]||u.role,tone:'bl'})},
  {key:'center',label:'Center',width:'15%',sortable:true,sortValue:u=>centerName(u.center_id),render:u=>h('span',{className:'cell-trunc'},u.center_id?centerName(u.center_id):'All centers')},
  {key:'status',label:'Status',width:'10%',sortable:true,sortValue:u=>u.status||'Active',render:u=>statusBadge(u.status)},
  {key:'action',label:'Action',width:'140px',align:'right',render:u=>h('div',{className:'act-cell'},
   h(Button,{variant:'secondary',size:'sm',className:'btn-act',onClick:()=>onEdit(u)},'Edit'),
   canDelete(currentUser?.role,'user',u,currentUser)&&h(Button,{variant:'ghost',size:'sm',className:'btn-del-ic',onClick:()=>onDelete(u),'aria-label':`Delete ${u.full_name}`,title:'Delete'},h(Icon,{name:'trash',size:15}))
  )}
 ]
}

export function getDeletedColumns({onRestore,onPurge}){
 return [
  {key:'record_type',label:'Type',width:'16%',sortable:true,sortValue:r=>r.type_label||r.record_type,render:r=>h(Badge,{t:r.type_label||r.record_type,tone:'bl'})},
  {key:'name',label:'Name',width:'26%',sortable:true,sortValue:r=>r.name,render:r=>h('b',{className:'cell-trunc'},r.name)},
  {key:'deleted_by',label:'Deleted by',width:'20%',sortable:true,sortValue:r=>r.deleted_by,render:r=>r.deleted_by},
  {key:'deleted_at',label:'Date',width:'16%',sortable:true,sortValue:r=>r.deleted_at,render:r=>formatDate(r.deleted_at)},
  {key:'action',label:'Actions',width:'220px',align:'right',render:r=>h('div',{className:'act-cell'},
   h(Button,{variant:'secondary',size:'sm',onClick:()=>onRestore(r)},'Restore'),
   h(Button,{variant:'danger',size:'sm',onClick:()=>onPurge(r)},'Delete permanently')
  )}
 ]
}

const actTone=a=>a==='delete'||a==='purge'?'er':a==='restore'?'ok':a==='create'?'wa':'bl'

export function getActivityColumns(){
 return [
  {key:'timestamp',label:'Time',width:'15%',sortable:true,sortValue:a=>a.timestamp,render:a=>`${formatDate(a.timestamp)} ${String(a.timestamp).slice(11,16)}`},
  {key:'module',label:'Module',width:'15%',sortable:true,sortValue:a=>a.module||'Skill Development',render:a=>h(Badge,{t:a.module||'Skill Development',tone:'bl'})},
  {key:'user_name',label:'User',width:'16%',sortable:true,sortValue:a=>a.user_name,render:a=>h('b',{className:'cell-trunc'},a.user_name)},
  {key:'action',label:'Action',width:'11%',sortable:true,sortValue:a=>a.action,render:a=>h(Badge,{t:a.action,tone:actTone(a.action)})},
  {key:'record',label:'Record',width:'21%',sortable:true,sortValue:a=>a.record_name,render:a=>h('span',{className:'cell-trunc'},`${a.record_type}: ${a.record_name}`)},
  {key:'details',label:'Details',width:'22%',render:a=>h('span',{className:'cell-trunc'},a.details||'–')}
 ]
}
