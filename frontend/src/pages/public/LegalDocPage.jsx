import {Badge,Button,Icon} from '../../components/ui'
import {PublicLayout} from './PublicLayout'

export function LegalDocPage({doc}){
 const jumpTo=id=>{
  document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'})
 }

 return <PublicLayout>
  <section className="legal-wrap">
   <div className="legal-head">
    <div className="legal-head-copy">
     <div className="legal-meta">
      <Badge t={`Version ${doc.version}`} tone="ok"/>
      <span className="mu">Last updated: {doc.effectiveDate}</span>
     </div>
     <h1>{doc.title}</h1>
     {doc.subtitle&&<p className="psub">{doc.subtitle}</p>}
    </div>
    <div className="legal-head-acts no-print">
     <Button variant="secondary" size="md" onClick={()=>window.print()}>
      <Icon name="printer" size={16}/> Print
     </Button>
    </div>
   </div>

   <div className="legal-grid">
    <aside className="legal-toc no-print" aria-label="Table of contents">
     <div className="legal-panel legal-toc-card">
      <h2>Contents</h2>
      <ul>
       {doc.sections.map(s=><li key={s.id}>
        <button type="button" className="legal-toc-btn" onClick={()=>jumpTo(s.id)}>{s.heading}</button>
       </li>)}
      </ul>
     </div>
    </aside>

    <article className="legal-article">
     <div className="legal-panel legal-doc-card">
      {doc.sections.map(s=><section key={s.id} id={s.id} className="legal-sec">
       <h2>{s.heading}</h2>
       {(s.paragraphs||[]).map((p,i)=><p key={i}>{p}</p>)}
       {Array.isArray(s.bullets)&&s.bullets.length>0&&<ul>
        {s.bullets.map((b,i)=><li key={i}>{b}</li>)}
       </ul>}
      </section>)}
     </div>
    </article>
   </div>
  </section>
 </PublicLayout>
}
