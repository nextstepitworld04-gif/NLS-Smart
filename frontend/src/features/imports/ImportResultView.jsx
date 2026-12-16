import {ProgressBar} from '../../components/charts'
import {Badge,Button,Icon} from '../../components/ui'
import {exportCSV} from '../../utils/csv'

export function ImportResultView({
 module,
 phase,
 progress,
 totals,
 failedRows,
 batchId,
 undone,
 undoing,
 errorMessage,
 onViewRecords,
 onUndo
}){
 const handleDownloadFailed=()=>{
  exportCSV(`${module}_failed_rows`,failedRows)
 }

 if(phase==='dry_run'||phase==='committing'){
  return <div className="imp-result">
   <h3>{phase==='dry_run'?'Verifying rows on server...':'Importing records...'}</h3>
   <p className="mu">{phase==='dry_run'?'Running server validation and scope checks.':'Writing validated records in atomic chunks of 100.'}</p>
   <ProgressBar value={progress}/>
   <small className="mu">{progress}% complete</small>
  </div>
 }

 if(errorMessage&&!totals){
  return <div className="imp-result">
   <div className="errbox" role="alert">
    <Icon name="alert" size={18}/>
    <span>{errorMessage}</span>
   </div>
  </div>
 }

 return <div className="imp-result">
  <div className="imp-result-head">
   <Badge t={undone?'Import undone':'Import complete'} tone={undone?'wa':'ok'}/>
   <h3>{undone?'Records created by this import were soft-deleted.':'Import summary'}</h3>
  </div>

  {errorMessage&&<div className="errbox" role="alert">
   <Icon name="alert" size={18}/>
   <span>{errorMessage}</span>
  </div>}

  <div className="imp-res-grid">
   <div className="imp-res-card"><small>Imported</small><b>{totals?.imported??0}</b></div>
   <div className="imp-res-card"><small>Updated</small><b>{totals?.updated??0}</b></div>
   <div className="imp-res-card"><small>Skipped</small><b>{totals?.skipped??0}</b></div>
   <div className="imp-res-card"><small>Failed</small><b>{totals?.failed??0}</b></div>
  </div>

  <div className="imp-res-acts">
   <Button variant="primary" size="md" onClick={onViewRecords}>
    View records <Icon name="arrow" size={15}/>
   </Button>
   {failedRows.length>0&&<Button variant="secondary" size="md" onClick={handleDownloadFailed}>
    <Icon name="download" size={15}/> Download failed rows
   </Button>}
   {batchId&&(totals?.imported||0)>0&&!undone&&<Button variant="danger" size="md" disabled={undoing} onClick={onUndo}>
    <Icon name="rotateCcw" size={15}/> {undoing?'Undoing...':'Undo this import'}
   </Button>}
  </div>
 </div>
}
