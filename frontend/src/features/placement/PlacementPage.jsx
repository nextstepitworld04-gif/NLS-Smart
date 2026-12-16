import {useState} from 'react'
import {DataTable} from '../../components/data'
import {FormSheet} from '../../components/forms'
import {Badge,Button,ConfirmDialog,FollowUpChips,Icon,Page,Who} from '../../components/ui'
import {PLACEMENT_STATUSES} from '../../config/constants'
import {canDelete,canImport,PERMISSIONS} from '../../config/roles'
import {ImportWizard} from '../imports'
import {exportCSV} from '../../utils/csv'
import {formatDate} from '../../utils/dates'
import {formatCurrency} from '../../utils/format'
import {getPlacementColumns} from './columns'
import {getPlacementSections} from './fields'
import {usePlacement} from './hooks'

const toneOf=s=>s==='Placed'?'ok':s==='Not Placed'?'er':'wa'

export default function PlacementPage(){
 const {data:cands,centers,courses,profile,loading,error,reload,save,remove}=usePlacement()
 const [q,setQ]=useState(''),[ed,setEd]=useState(null),[delTarget,setDelTarget]=useState(null)
 const [centerF,setCenterF]=useState(''),[courseF,setCourseF]=useState(''),[statusF,setStatusF]=useState('')
  const [dateFrom,setDateFrom]=useState(''),[dateTo,setDateTo]=useState('')
 const [impOpen,setImpOpen]=useState(false)

 const role=profile.role
 const perms=PERMISSIONS[role]||{}

 const list=cands.filter(c=>{
  if(c.training?.status!=='Completed')return false
  if(q&&!(c.name+c.phone+(c.placement?.company||'')).toLowerCase().includes(q.toLowerCase()))return false
  if(centerF&&c.center_id!==centerF)return false
  if(courseF&&c.course_interest!==courseF)return false
  const st=c.placement?.status||'Pending'
  if(statusF&&st!==statusF)return false
  if(dateFrom&&(c.placement?.joining_date||'')<dateFrom)return false
  if(dateTo&&(c.placement?.joining_date||'')>dateTo)return false
  return true
 })

 const hasFilters=!!(q||centerF||courseF||statusF||dateFrom||dateTo)
 const clearFilters=()=>{setQ('');setCenterF('');setCourseF('');setStatusF('');setDateFrom('');setDateTo('')}

 const filters=[
  ...(perms.canSeeAllCenters?[{key:'center',label:'Center',value:centerF,onChange:setCenterF,options:centers.map(c=>({v:c.id,l:c.name}))}]:[]),
  {key:'course',label:'Course',value:courseF,onChange:setCourseF,options:courses.map(c=>({v:c.name,l:c.name}))},
  {key:'status',label:'Status',value:statusF,onChange:setStatusF,options:PLACEMENT_STATUSES}
 ]

 const columns=getPlacementColumns({role,user:profile,onAction:setEd,onDelete:setDelTarget})
 const sections=getPlacementSections()

 return <Page
  title="Placement"
  sub="Record job placements and 3-stage follow-ups for candidates who completed training (personal IDs hidden)"
  actions={<>
   {perms.canExport&&<Button variant="secondary" size="md" onClick={()=>exportCSV('placement',list.map(c=>({name:c.name,phone:c.phone,...(c.placement||{})})))}><Icon name="download" size={15}/> Export CSV</Button>}
   {canImport(role,'placement')&&<Button variant="secondary" size="md" onClick={()=>setImpOpen(true)}><Icon name="upload" size={15}/> Import</Button>}
  </>}
 >
  <DataTable
   columns={columns}
   rows={list}
   q={q} setQ={setQ}
   filters={filters} dateFrom={dateFrom} setDateFrom={setDateFrom} dateTo={dateTo} setDateTo={setDateTo}
   hasActiveFilters={hasFilters} onClearFilters={clearFilters}
   loading={loading} error={error} onRetry={reload}
   emptyText="No placement records match your filters."
   renderMobileCard={c=>{
    const p=c.placement
    return <div className="mcard" key={c.id}>
     <div className="row"><Who c={c} sub={p?.company?`${p.company} · ${p.designation||''}`:c.phone}/><Badge t={p?.status||'Pending'} tone={toneOf(p?.status)}/></div>
     <div className="row">
      <small className="mu">{p?.salary?formatCurrency(p.salary):'Salary –'}{p?.joining_date?` · Joined ${formatDate(p.joining_date)}`:''}</small>
      <div className="act-cell">
       <Button variant="secondary" size="sm" className="btn-act" onClick={()=>setEd(c)}>{p?'Edit':'Record'}</Button>
       {p&&canDelete(role,'placement',p,profile)&&<Button variant="ghost" size="sm" className="btn-del-ic" onClick={()=>setDelTarget(c)} aria-label={`Delete placement for ${c.name}`}><Icon name="trash" size={15}/></Button>}
      </div>
     </div>
     <FollowUpChips placement={p}/>
    </div>
   }}
  />

  {ed&&<FormSheet
   title={`Placement · ${ed.name}`}
   sections={sections}
   values={ed.placement||{status:'Placed'}}
   onSave={d=>save(ed.id,d)}
   onClose={()=>setEd(null)}
   onDelete={ed.placement&&canDelete(role,'placement',ed.placement,profile)?()=>{const t=ed;setEd(null);setDelTarget(t)}:undefined}
  />}

  {delTarget&&<ConfirmDialog
   title={`Delete placement record for ${delTarget.name}?`}
   message="The placement record will be removed while keeping earlier training and enrollment records."
   onConfirm={async()=>{await remove(delTarget);setDelTarget(null)}}
   onCancel={()=>setDelTarget(null)}
  />}

  <ImportWizard module="placement" open={impOpen} onClose={()=>setImpOpen(false)}/>
 </Page>
}
