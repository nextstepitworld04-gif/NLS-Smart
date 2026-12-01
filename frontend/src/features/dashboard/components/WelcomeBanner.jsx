export function WelcomeBanner({name,sub}){
 const h=new Date().getHours()
 const hi=h<12?'Good morning':h<17?'Good afternoon':'Good evening'
 return <div className="wbanner">
  <div className="wbanner-copy">
   <span className="wbanner-eyebrow">Navjeevan Smart MIS</span>
   <h2>{hi}, {name.split(' ')[0]}</h2>
   <p>{sub}</p>
  </div>
  <div className="wbanner-glow" aria-hidden="true"/>
 </div>
}
