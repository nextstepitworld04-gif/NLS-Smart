import {useRef} from 'react'
import {Icon} from './Icon'
import {useDialogAccessibility} from './Modal'

export function Drawer({label,onClose,children}){
 const ref=useRef(null)
 useDialogAccessibility(ref,onClose)
 return <div className="overlay drawerw" onClick={onClose}>
  <aside ref={ref} className="drawer" role="dialog" aria-modal="true" onClick={e=>e.stopPropagation()} aria-label={label}>
   <button type="button" className="icon x" onClick={onClose} aria-label="Close"><Icon name="close" size={18}/></button>
   {children}
  </aside>
 </div>
}
