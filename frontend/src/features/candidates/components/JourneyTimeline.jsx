import {Icon} from '../../../components/ui'

export function JourneyTimeline({events}){
 return <ul className="tl">
  {events.map(([icon,title,detail,ok],k)=><li key={k} className={ok?'ok':''}>
   <span><Icon name={icon} size={15}/></span>
   <div><b>{title}</b>{detail&&<small>{detail}</small>}</div>
  </li>)}
 </ul>
}
