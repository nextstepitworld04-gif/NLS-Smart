import {Icon} from '../../../components/ui'

export function KpiCard({label,value,icon,subText='',highlight=false}){
 return <div className={'kpi'+(highlight?' highlight':'')}>
  <div className="kpi-top"><span>{label}</span><span className="kpi-ic"><Icon name={icon} size={17}/></span></div>
  <b>{value}</b>
  {subText&&<small className="kpi-sub">{subText}</small>}
 </div>
}
