import {useApp} from '../../app/AppProviders'
import {Avatar} from './Avatar'

export function Who({c,sub}){
 const {openProfile}=useApp()
 return <button type="button" className="who" title="View candidate profile" onClick={e=>{e.stopPropagation();openProfile(c.id)}}>
  <Avatar name={c.name} size={34}/>
  <span className="who-tx"><b>{c.name}</b>{sub&&<small>{sub}</small>}</span>
 </button>
}
