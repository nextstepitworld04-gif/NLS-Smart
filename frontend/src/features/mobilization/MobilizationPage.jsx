import {useState} from 'react'
import {DataTable,Toolbar} from '../../components/data'
import {FormSheet} from '../../components/forms'
import {Badge,Button,ConfirmDialog,Fab,Icon,Page,Steps,Who} from '../../components/ui'
import {canAction,canDelete,canImport,PERMISSIONS} from '../../config/roles'
import {ImportWizard} from '../imports'
import {exportCSV} from '../../utils/csv'
import {formatDate,todayISO} from '../../utils/dates'
import {getCandidateStage} from '../../utils/format'
import {getMobilizationColumns} from './columns'
import {PipelineBoard} from './components/PipelineBoard'
import {getMobilizationSections} from './fields'
import {useMobilization} from './hooks'

export default function MobilizationPage(){
 const {data:cands,courses,centers,profile,loading,error,reload,save,remove,checkDuplicate,openProfile}=useMobilization()
 const [q,setQ]=useState(''),[chip,setChip]=useState('All'),[ed,setEd]=useState(null),[view,setView]=useState('list')
 const [centerF,setCenterF]=useState(''),[courseF,setCourseF]=useState(''),[statusF,setStatusF]=useState('')
 const [dateFrom,setDateFrom]=useState(''),[dateTo,setDateTo]=useState('')
 const [delTarget,setDelTarget]=useState(null)
 const [impOpen,setImpOpen]=useState(false)

 const role=profile.role
 const perms=PERMISSIONS[role]||{}
 const centerName=id=>centers.find(c=>c.id===id)?.name||'–'

 const list=cands.filter(c=>{
  if(q&&!(c.name+c.phone).toLowerCase().includes(q.toLowerCase()))return false
  if(chip==='Interested'&&c.interested_join!=='Yes')return false
  if(chip==='Not interested'&&c.interested_join!=='No')return false
  if(chip==='Enrolled'&&!c.enrollment)return false
  if(centerF&&c.center_id!==centerF)return false
  if(courseF&&c.course_interest!==courseF)return false
  if(statusF&&getCandidateStage(c)[0]!==statusF)return false
  if(dateFrom&&(c.mobilization_date||'')<dateFrom)return false
  if(dateTo&&(c.mobilization_date||'')>dateTo)return false
  return true
 })

 const hasFilters=!!(centerF||courseF||statusF||dateFrom||dateTo||q||chip!=='All')
 const clearFilters=()=>{setQ('');setChip('All');setCenterF('');setCourseF('');setStatusF('');setDateFrom('');setDateTo('')}

 const filters=[
  ...(perms.canSeeAllCenters?[{key:'center',label:'Center',value:centerF,onChange:setCenterF,options:centers.map(c=>({v:c.id,l:c.name}))}]:[]),
  {key:'course',label:'Course',value:courseF,onChange:setCourseF,options:courses.map(c=>({v:c.name,l:c.name}))},
  {key:'status',label:'Status',value:statusF,onChange:setStatusF,options:['Mobilized','Interested','Enrolled','Ongoing','Completed','Dropped','Placed']}
 ]

 const columns=getMobilizationColumns({centerName,role,user:profile,onEdit:setEd,onDelete:setDelTarget})
 const sections=ed?getMobilizationSections({role,centers,courses,currentValues:ed}):[]
 const canCreate=canAction(role,'create','candidate')

 const linkedSummary=c=>{
  const parts=[]
  if(c.enrollment)parts.push('enrollment')
  if(c.training)parts.push('training record')
  if(c.placement)parts.push('placement record')
  return parts.length?`This also removes: ${parts.join(', ')}.`:'No linked enrollment, training, or placement records exist.'
 }

 return <Page
  title="Mobilization"
  sub={`${cands.length} candidates tracked in field outreach and referrals`}
  actions={<>
   <div className="seg" role="group" aria-label="View mode">
    <button type="button" className={view==='list'?'on':''} onClick={()=>setView('list')}><Icon name="list" size={15}/> List</button>
    <button type="button" className={view==='board'?'on':''} onClick={()=>setView('board')}><Icon name="board" size={15}/> Pipeline</button>
   </div>
   {perms.canExport&&<Button variant="secondary" size="md" onClick={()=>exportCSV('mobilization',list.map(({enrollment,training,placement,...r})=>r))}><Icon name="download" size={15}/> Export</Button>}
   {canImport(role,'mobilization')&&<Button variant="secondary" size="md" onClick={()=>setImpOpen(true)}><Icon name="upload" size={15}/> Import</Button>}
   {canCreate&&<Button variant="primary" size="md" className="hide-sm" onClick={()=>setEd({mobilization_date:todayISO(),interested_join:'Yes'})}><Icon name="plus" size={15}/> New candidate</Button>}
  </>}
 >
  {view==='list'?<DataTable
   columns={columns}
   rows={list}
   q={q} setQ={setQ}
   chips={['All','Interested','Not interested','Enrolled']} chip={chip} setChip={setChip}
   filters={filters} dateFrom={dateFrom} setDateFrom={setDateFrom} dateTo={dateTo} setDateTo={setDateTo}
   hasActiveFilters={hasFilters} onClearFilters={clearFilters}
   loading={loading} error={error} onRetry={reload}
   emptyText="No mobilization records match your filters."
   emptyActionLabel={canCreate?'Add candidate':undefined}
   onEmptyAction={canCreate?()=>setEd({mobilization_date:todayISO(),interested_join:'Yes'}):undefined}
   renderMobileCard={c=>{
    const s=getCandidateStage(c)
    return <div className="mcard" key={c.id}>
     <div className="row"><Who c={c} sub={`${c.course_interest||'—'} · ${c.phone}`}/><Badge t={s[0]} tone={s[1]}/></div>
     <div className="row">
      <small className="mu">{formatDate(c.mobilization_date)} · {centerName(c.center_id)} · {c.source||'–'}</small>
      <div className="act-cell">
       <Button variant="secondary" size="sm" className="btn-act" onClick={()=>setEd(c)}>Edit</Button>
       {canDelete(role,'candidate',c,profile)&&<Button variant="ghost" size="sm" className="btn-del-ic" onClick={()=>setDelTarget(c)} aria-label={`Delete ${c.name}`}><Icon name="trash" size={15}/></Button>}
      </div>
     </div>
     <Steps n={s[2]}/>
    </div>
   }}
  />:<>
   <Toolbar q={q} setQ={setQ} filters={filters} dateFrom={dateFrom} setDateFrom={setDateFrom} dateTo={dateTo} setDateTo={setDateTo} hasActiveFilters={hasFilters} onClearFilters={clearFilters}/>
   <PipelineBoard rows={list} onSelectCandidate={openProfile}/>
  </>}

  {canCreate&&<Fab onClick={()=>setEd({mobilization_date:todayISO(),interested_join:'Yes'})} label="Add candidate"/>}

  {ed&&<FormSheet
   title={ed.id?'Edit mobilization':'New mobilization'}
   sections={sections}
   values={ed}
   onSave={d=>save(d,ed.id)}
   onClose={()=>setEd(null)}
   checkDuplicate={d=>checkDuplicate(d,ed.id)}
   onDelete={ed.id&&canDelete(role,'candidate',ed,profile)?()=>{const t=ed;setEd(null);setDelTarget(t)}:undefined}
  />}

  {delTarget&&<ConfirmDialog
   title={`Delete ${delTarget.name}?`}
   message="This candidate will be moved to Deleted records and hidden from lists, counts, and exports."
   detail={linkedSummary(delTarget)}
   onConfirm={async()=>{await remove(delTarget);setDelTarget(null)}}
   onCancel={()=>setDelTarget(null)}
  />}

  <ImportWizard module="mobilization" open={impOpen} onClose={()=>setImpOpen(false)}/>
 </Page>
}
