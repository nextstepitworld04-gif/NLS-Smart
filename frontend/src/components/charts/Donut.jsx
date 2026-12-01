const TINTS=['var(--chart-1)','var(--chart-2)','var(--chart-3)']

export function Donut({data=[]}){
 const tot=data.reduce((a,d)=>a+d.v,0)||1
 const C=2*Math.PI*38
 let acc=0
 return <div className="donutw">
  <svg viewBox="0 0 100 100" className="donut">
   <circle cx="50" cy="50" r="38" className="dtrack"/>
   {data.map((d,i)=>{
    const L=(d.v/tot)*C,o=-acc
    acc+=L
    return <circle key={d.k} cx="50" cy="50" r="38" fill="none" stroke={TINTS[i%TINTS.length]} strokeWidth="12" strokeDasharray={`${L} ${C-L}`} strokeDashoffset={o} transform="rotate(-90 50 50)"/>
   })}
   <text x="50" y="55" textAnchor="middle" className="dtxt">{tot}</text>
  </svg>
  <div className="legend">{data.map((d,i)=><div key={d.k}><i style={{background:TINTS[i%TINTS.length]}}/>{d.k} <b>{d.v}</b></div>)}</div>
 </div>
}
