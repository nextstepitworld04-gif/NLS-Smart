import {Icon} from './Icon'

const BADGE_ICONS={ok:'check',wa:'clock',er:'alert',bl:'info'}

export function Badge({t,tone=''}){
 const ic=BADGE_ICONS[tone]||'info'
 return <span className={'badge '+tone}><Icon name={ic} size={12}/><span>{t}</span></span>
}
