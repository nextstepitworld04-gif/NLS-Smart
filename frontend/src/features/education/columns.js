import {createElement as h} from 'react'
import {Avatar,Badge,Button,Icon} from '../../components/ui'
import {statusTone} from '../../utils/education'

function renderStudentCell(s,photo,onView){
 return h('button',{type:'button',className:'who',title:'View student profile',onClick:e=>{e.stopPropagation();onView(s)}},
  photo
   ?h('img',{src:photo,alt:s.student_name,className:'edu-av-img'})
   :h(Avatar,{name:s.student_name,size:34}),
  h('span',{className:'who-tx'},
   h('b',null,s.student_name||'–'),
   h('small',null,s.contact_no||'–')
  )
 )
}

function renderImprovement(val){
 if(val==null)return h('span',{className:'mu'},'–')
 const arrow=val>0?'↑':val<0?'↓':'→'
 const cls=val>0?'edu-imp up':val<0?'edu-imp down':'edu-imp flat'
 const sign=val>0?'+':''
 return h('span',{className:cls},`${arrow} ${sign}${val}%`)
}

export function getEducationColumns({centerName,role,photos={},onView,onEdit,onDelete}){
 const isHead=role==='head'
 const cols=[
  {key:'student_name',label:'Student',width:'165px',sortable:true,sortValue:s=>s.student_name||'',render:s=>renderStudentCell(s,photos[s.id],onView)},
  {key:'gr_no',label:'GR No / School No',width:'118px',sortable:true,sortValue:s=>s.gr_no||'',render:s=>h('span',{className:'cell-trunc',title:`${s.gr_no||'–'} / ${s.school_no||'–'}`},`${s.gr_no||'–'} / ${s.school_no||'–'}`)},
  {key:'class_selected',label:'Class',width:'74px',sortable:true,sortValue:s=>s.class_selected||'',render:s=>s.class_selected||'–'}
 ]

 if(role==='admin'){
  cols.push({key:'center_id',label:'Center',width:'98px',sortable:true,sortValue:s=>centerName(s.center_id),render:s=>h('span',{className:'cell-trunc'},centerName(s.center_id))})
 }

 cols.push(
  {key:'gender_age',label:'Gender / Age',width:'92px',sortable:true,sortValue:s=>`${s.gender||''} ${s.age??''}`,render:s=>`${s.gender||'–'} · ${s.age!=null?`${s.age}y`:'–'}`},
  {key:'pre_percentage',label:'Pre %',width:'62px',align:'right',sortable:true,sortValue:s=>s.pre_percentage??-1,render:s=>s.pre_percentage!=null?`${s.pre_percentage}%`:'–'},
  {key:'post_percentage',label:'Post %',width:'64px',align:'right',sortable:true,sortValue:s=>s.post_percentage??-1,render:s=>s.post_percentage!=null?`${s.post_percentage}%`:'–'},
  {key:'improvement',label:'Improvement',width:'92px',align:'right',sortable:true,sortValue:s=>s.improvement??-999,render:s=>renderImprovement(s.improvement)},
  {key:'status',label:'Status',width:'156px',sortable:true,sortValue:s=>s.status,render:s=>h('div',{className:'edu-st-cell'},
   h(Badge,{t:s.status,tone:statusTone(s.status)}),
   !s.guardian_consent_given&&h(Badge,{t:'Consent pending',tone:'wa'}),
   h('small',{className:'mu'},`${s.sections_completed}/4 sections`)
  )},
  {key:'action',label:'Actions',width:'150px',align:'right',render:s=>h('div',{className:'act-cell'},
   isHead
    ?h('span',{className:'act-cell'},
      h(Button,{variant:'secondary',size:'sm',className:'btn-act',onClick:()=>onEdit(s)},'Edit'),
      h(Button,{variant:'ghost',size:'sm',className:'btn-del-ic',onClick:()=>onDelete(s),'aria-label':`Delete ${s.student_name}`,title:'Delete'},h(Icon,{name:'trash',size:15}))
     )
    :h(Button,{variant:'secondary',size:'sm',className:'btn-act',onClick:()=>onView(s)},'View')
  )}
 )

 return cols
}
