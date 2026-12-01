export function Avatar({name='?',size=36}){
 const initials=name.split(' ').filter(Boolean).map(x=>x[0]).slice(0,2).join('').toUpperCase()||'?'
 return <span className="av" style={{width:size,height:size,fontSize:size>44?18:13}}>{initials}</span>
}
