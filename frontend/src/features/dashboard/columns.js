import {createElement as h} from 'react'
import {Badge,Button,Who} from '../../components/ui'
import {formatDate} from '../../utils/dates'
import {getCandidateStage} from '../../utils/format'

export function getRecentColumns({centerName,onView}){
 return [
  {key:'name',label:'Candidate',width:'28%',render:c=>h(Who,{c,sub:c.phone})},
  {key:'course_interest',label:'Course',width:'18%',render:c=>c.course_interest||'–'},
  {key:'center_id',label:'Center',width:'18%',render:c=>centerName(c.center_id)},
  {key:'mobilization_date',label:'Mobilized',width:'14%',render:c=>formatDate(c.mobilization_date)},
  {key:'status',label:'Status',width:'14%',render:c=>{const s=getCandidateStage(c);return h(Badge,{t:s[0],tone:s[1]})}},
  {key:'action',label:'Action',width:'120px',align:'right',render:c=>h(Button,{variant:'secondary',size:'sm',className:'btn-act',onClick:()=>onView(c.id)},'View')}
 ]
}
