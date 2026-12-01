export function BarChart({items=[]}){
 const max=Math.max(1,...items.map(x=>x.value))
 return <div className="cols">
  {items.map(x=><div key={x.label}>
   <b>{x.value}</b>
   <i className={x.highlight?'gold':''} style={{height:`${(x.value/max)*100}%`}}/>
   <small>{x.label}</small>
  </div>)}
 </div>
}
