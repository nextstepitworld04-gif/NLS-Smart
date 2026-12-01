import {Badge,Button,Card,EmptyState,Icon} from '../../../components/ui'
import {canDelete} from '../../../config/roles'
import {formatDate,formatMonth} from '../../../utils/dates'

const statusTone=s=>s==='Completed'?'ok':s==='Running'?'wa':'bl'

export function BatchGrid({batches,courses,candidates,role,user,canManageBatches,onEditBatch,onDeleteBatch}){
 if(!batches.length)return <EmptyState t="No batches yet"/>
 const courseName=id=>courses.find(c=>c.id===id)?.name||'—'
 return <div className="cards">
  {batches.map(b=>{
   const cnt=candidates.filter(c=>c.training?.batch_id===b.id).length
   const st=b.status||'Running'
   return <Card key={b.id} className="batch-card">
    <div className="row">
     <b>Batch {b.batch_no}</b>
     <div className="act-cell">
      <Badge t={courseName(b.course_id)} tone="bl"/>
      <Badge t={st} tone={statusTone(st)}/>
     </div>
    </div>
    <p className="mu">{formatDate(b.start_date)} to {formatDate(b.end_date)} ({formatMonth(b.start_date)} / {formatMonth(b.end_date)})</p>
    <div className="row">
     <small className="mu">{cnt} {cnt===1?'student':'students'} assigned</small>
     {(canManageBatches||canDelete(role,'batch',b,user))&&<div className="act-cell">
      {canManageBatches&&<Button variant="secondary" size="sm" className="btn-act" onClick={()=>onEditBatch(b)}>Edit</Button>}
      {canDelete(role,'batch',b,user)&&<Button variant="ghost" size="sm" className="btn-del-ic" onClick={()=>onDeleteBatch({...b,studentCount:cnt})} aria-label={`Delete Batch ${b.batch_no}`} title="Delete"><Icon name="trash" size={15}/></Button>}
     </div>}
    </div>
   </Card>
  })}
 </div>
}
