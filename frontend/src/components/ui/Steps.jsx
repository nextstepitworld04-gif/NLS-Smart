export function Steps({n}){
 return <div className="steps" aria-label={`Stage ${n} of 4`}>
  {['Mobilized','Enrolled','Training','Placed'].map((s,i)=><i key={s} title={s} className={i<n?'on':''}/>)}
 </div>
}
