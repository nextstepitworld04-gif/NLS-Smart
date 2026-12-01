import {formatDate} from '../../utils/dates'
import {Icon} from './Icon'

export function FollowUpChips({placement}){
 const joinMs=placement?.joining_date?new Date(placement.joining_date).getTime():null
 const now=Date.now()
 return <div className="fuchips" aria-label="Follow-up milestones">
  {[1,2,3].map(n=>{
   const d=placement?.[`fu${n}_date`]
   const dueMs=joinMs?joinMs+n*30*86400000:null
   const overdue=!d&&dueMs&&now>dueMs&&placement?.status==='Placed'
   const state=d?'done':overdue?'overdue':'pending'
   const tip=d?`Follow-up ${n}: ${formatDate(d)}`:overdue?`Follow-up ${n} overdue`:`Follow-up ${n} pending`
   return <span key={n} className={`fuchip fuchip-${state}`} title={tip}>
    <span className="fuchip-ic" aria-hidden="true">{d?<Icon name="check" size={11}/>:overdue?<Icon name="clock" size={11}/>:null}</span>
    <span>FU{n}</span>
   </span>
  })}
 </div>
}
