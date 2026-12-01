import {BATCH_STATUSES,TRAINING_STATUSES,YES_NO} from '../../config/constants'
import {PERMISSIONS} from '../../config/roles'

export function getBatchSections({role,courses,centers,trainers,currentValues={}}){
 const perms=PERMISSIONS[role]||{}
 const activeCourses=courses.filter(c=>c.status!=='Inactive'||c.id===currentValues.course_id)
 const activeCenters=centers.filter(c=>c.status!=='Inactive'||c.id===currentValues.center_id)
 return [
  {title:'Batch Details',fields:[
   {k:'batch_no',l:'Batch No',req:1},
   {k:'course_id',l:'Course',o:activeCourses.map(c=>({v:c.id,l:c.name})),req:1},
   ...(perms.canSeeAllCenters?[{k:'center_id',l:'Center',o:activeCenters.map(c=>({v:c.id,l:c.name})),req:1}]:[]),
   {k:'trainer_id',l:'Trainer',o:trainers.map(t=>({v:t.id,l:t.full_name}))},
   {k:'status',l:'Batch Status',o:BATCH_STATUSES}
  ]},
  {title:'Schedule',fields:[
   {k:'start_date',l:'Start Date',t:'date',req:1},
   {k:'end_date',l:'End Date',t:'date',req:1}
  ]}
 ]
}

export function getTrainingSections({candidate,batches,canManageBatches,canEditMarks,canTransferBatch}){
 const allowBatch=canManageBatches||canTransferBatch
 return [
  {title:'Batch & Status',fields:[
   {k:'batch_id',l:'Batch No (Transfer)',o:batches.filter(b=>b.center_id===candidate.center_id).map(b=>({v:b.id,l:`${b.batch_no} (${b.status||'Running'})`})),ro:!allowBatch},
   {k:'status',l:'Training Status',o:TRAINING_STATUSES},
   {k:'drop_reason',l:'Remark (reason for drop)'},
   {k:'certificate',l:'Received Certificate',o:YES_NO,ro:!canManageBatches}
  ]},
  {title:'Assessment Marks (out of 150 each)',fields:[
   {k:'pre_marks',l:'Pre Test (out of 150)',t:'number',max:150,ro:!canEditMarks},
   {k:'mid_marks',l:'Mid Test (out of 150)',t:'number',max:150,ro:!canEditMarks},
   {k:'post_marks',l:'Post Assessment (out of 150)',t:'number',max:150,ro:!canEditMarks}
  ]}
 ]
}
