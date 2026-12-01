import {Icon} from '../ui/Icon'

export function SearchInput({value,onChange,placeholder='Search name or phone'}){
 return <div className="sbox">
  <Icon name="search" size={16}/>
  <input className="search" placeholder={placeholder} value={value} onChange={e=>onChange(e.target.value)} aria-label={placeholder}/>
 </div>
}
