import {Icon} from './Icon'

export function Page({title,sub,actions,children}){
 return <section className="page">
  <div className="ptop">
   <div><h1>{title}</h1>{sub&&<p className="psub">{sub}</p>}</div>
   {actions&&<div className="acts">{actions}</div>}
  </div>
  {children}
 </section>
}

export function Fab({onClick,label='Add'}){
 return <button type="button" className="fab" onClick={onClick} aria-label={label}><Icon name="plus" size={22}/></button>
}
