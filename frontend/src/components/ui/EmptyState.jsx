import {Button} from './Button'
import {Icon} from './Icon'

export function EmptyState({t='Nothing here yet',actionLabel,onAction}){
 return <div className="empty">
  <Icon name="folder" size={28}/>
  <span>{t}</span>
  {actionLabel&&onAction&&<Button variant="secondary" size="sm" onClick={onAction}>{actionLabel}</Button>}
 </div>
}

export function SkeletonRows({rows=5}){
 return <div className="card skel-wrap" aria-busy="true" aria-label="Loading records">
  {Array.from({length:rows}).map((_,i)=><div key={i} className="skel-row">
   <span className="skel skel-av"/><span className="skel skel-lg"/><span className="skel skel-md"/><span className="skel skel-sm"/>
  </div>)}
 </div>
}

export function ErrorBanner({message,onRetry}){
 if(!message)return null
 return <div className="errbox" role="alert">
  <Icon name="alert" size={18}/>
  <span>{message}</span>
  {onRetry&&<Button variant="secondary" size="sm" onClick={onRetry}>Retry</Button>}
 </div>
}
