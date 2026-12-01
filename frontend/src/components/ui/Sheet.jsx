import {useRef} from 'react'
import {Icon} from './Icon'
import {useDialogAccessibility} from './Modal'

export function Sheet({title,onClose,children,footer,onSubmit}){
 const ref=useRef(null)
 useDialogAccessibility(ref,onClose)
 const Tag=onSubmit?'form':'div'
 return <div className="overlay sheetw" onClick={onClose}>
  <Tag ref={ref} className="sheet" role="dialog" aria-modal="true" aria-label={title} {...(onSubmit?{noValidate:true,onSubmit}:{})} onClick={e=>e.stopPropagation()}>
   <div className="shhead">
    <div className="grab"/>
    <div className="row"><h3>{title}</h3><button type="button" className="icon" onClick={onClose} aria-label="Close"><Icon name="close" size={18}/></button></div>
   </div>
   <div className="shbody">{children}</div>
   {footer&&<div className="actions">{footer}</div>}
  </Tag>
 </div>
}
