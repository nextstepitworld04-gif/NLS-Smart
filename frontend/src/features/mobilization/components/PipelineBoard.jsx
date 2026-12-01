import {Badge,EmptyState,Who} from '../../../components/ui'
import {PIPELINE_COLUMNS} from '../../../config/constants'
import {getCandidateStage} from '../../../utils/format'

export function PipelineBoard({rows,onSelectCandidate}){
 if(!rows.length)return <EmptyState/>
 return <div className="board">
  {PIPELINE_COLUMNS.map(([t,...alt])=>{
   const col=rows.filter(c=>{const l=getCandidateStage(c)[0];return l===t||alt.includes(l)})
   return <div className="col" key={t}>
    <div className="row"><b>{t}</b><Badge t={col.length}/></div>
    {col.map(c=><div className="card tap mini" key={c.id} onClick={()=>onSelectCandidate(c.id)}><Who c={c} sub={c.course_interest}/></div>)}
    {!col.length&&<small className="mu">No candidates</small>}
   </div>
  })}
 </div>
}
