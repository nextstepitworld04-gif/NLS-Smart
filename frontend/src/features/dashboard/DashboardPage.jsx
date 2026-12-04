import {Link} from 'react-router-dom'
import {BarChart,ProgressBar} from '../../components/charts'
import {Badge,Button,Card,ErrorBanner,Icon,Page,SkeletonRows,Who} from '../../components/ui'
import {formatDate} from '../../utils/dates'
import {formatCurrency,getCandidateStage} from '../../utils/format'
import {getRecentColumns} from './columns'
import {KpiCard} from './components/KpiCard'
import {WelcomeBanner} from './components/WelcomeBanner'
import {useDashboard} from './hooks'

const TINTS=['var(--chart-1)','var(--chart-2)','var(--chart-3)']

export default function DashboardPage(){
 const {
  cands,centers,courses,profile,role,perms,todo,loading,error,reload,
  openProfile,setBellOpen,centerFilter,setCenterFilter,courseFilter,setCourseFilter,data
 }=useDashboard()
 const {done,pl,enrolled,ongoing,rate,placementRate,avgSalary,fu,funnel,byCourse,monthly,grades}=data
 const mx=Math.max(1,cands.length)
 const maxCourse=Math.max(1,...byCourse.map(x=>x.v))
 const centerName=id=>centers.find(c=>c.id===id)?.name||'–'
 const recentCols=getRecentColumns({centerName,onView:openProfile})

 const sub=perms.canSeeAllCenters
  ?'Programme overview across all training centers'
  :perms.scope==='center'
  ?'Overview of candidate progress at your center'
  :'Overview of your assigned batches and student assessments'

 return <Page title="Dashboard" sub={sub}>
  <WelcomeBanner name={profile.full_name} sub={sub}/>

  {error&&<ErrorBanner message={error} onRetry={reload}/>}

  {perms.canViewDashboardFilters&&<div className="dash-filters">
   <label className="fctl">
    <span className="fctl-lbl">Center</span>
    <select value={centerFilter} onChange={e=>setCenterFilter(e.target.value)} aria-label="Filter dashboard by center">
     <option value="">All centers</option>
     {centers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
   </label>
   <label className="fctl">
    <span className="fctl-lbl">Course</span>
    <select value={courseFilter} onChange={e=>setCourseFilter(e.target.value)} aria-label="Filter dashboard by course">
     <option value="">All courses</option>
     {courses.map(c=><option key={c.id} value={c.name}>{c.name}</option>)}
    </select>
   </label>
   {(centerFilter||courseFilter)&&<Button variant="ghost" size="sm" onClick={()=>{setCenterFilter('');setCourseFilter('')}}>Clear filters</Button>}
  </div>}

  {loading?<SkeletonRows rows={4}/>:<>
   <div className="kpis">
    {role==='trainer'?<>
     <KpiCard label="Assigned students" value={cands.length.toLocaleString('en-IN')} icon="mobilization"/>
     <KpiCard label="Ongoing training" value={ongoing.length.toLocaleString('en-IN')} icon="training"/>
     <KpiCard label="Placed" value={pl.length.toLocaleString('en-IN')} icon="placement"/>
     <KpiCard label="Completed training" value={done.length.toLocaleString('en-IN')} icon="award" subText={`${rate(done.length,cands.length)}% of assigned`} highlight/>
    </>:role==='placement'?<>
     <KpiCard label="Completed training" value={done.length.toLocaleString('en-IN')} icon="training"/>
     <KpiCard label="Placed" value={pl.length.toLocaleString('en-IN')} icon="placement"/>
     <KpiCard label="Avg. monthly salary" value={formatCurrency(avgSalary)} icon="award"/>
     <KpiCard label="Placement rate" value={`${placementRate}%`} icon="award" subText={`${pl.length} of ${done.length} completed`} highlight/>
    </>:<>
     <KpiCard label="Mobilized" value={cands.length.toLocaleString('en-IN')} icon="mobilization"/>
     <KpiCard label="Enrolled" value={enrolled.length.toLocaleString('en-IN')} icon="enrollment"/>
     <KpiCard label="Completed training" value={done.length.toLocaleString('en-IN')} icon="training"/>
     <KpiCard label="Placement rate" value={`${placementRate}%`} icon="placement" subText={`${pl.length} placed of ${done.length} completed`} highlight/>
    </>}
   </div>

   <div className="dg">
    {(perms.canManageBatches)&&<Card className="s6">
     <h3>Candidate funnel</h3>
     <div className="fun-list">
      {funnel.map(([l,n],i)=><div className="fun" key={l}>
       <span>{l}</span>
       <ProgressBar value={(n/mx)*100} gold={i===funnel.length-1}/>
       <b>{n}</b>
       <small>{rate(n,cands.length)}%</small>
      </div>)}
     </div>
    </Card>}

    {role==='trainer'?<Card className="s6">
     <h3>Assessment grades</h3>
     <BarChart items={grades}/>
    </Card>:<Card className="s6">
     <h3>Mobilization by month</h3>
     <BarChart items={monthly}/>
    </Card>}

    <Card className="s6">
     <h3>Candidates by course</h3>
     <div className="fun-list">
      {byCourse.map((d,i)=><div className="fun course-bar" key={d.k}>
       <span>{d.k}</span>
       <div className="ft"><i style={{width:`${(d.v/maxCourse)*100}%`,background:TINTS[i%TINTS.length]}}/></div>
       <b>{d.v}</b>
       <small>{rate(d.v,cands.length)}%</small>
      </div>)}
     </div>
    </Card>

    {perms.canSeeAllCenters&&<Card className="s6">
     <h3>Placement rate by center</h3>
     <div className="stbl-wrap">
      <table className="stbl">
       <thead><tr><th>Center</th><th>Placed / Completed</th><th>Rate</th></tr></thead>
       <tbody>{centers.map(c=>{
        const d=done.filter(x=>x.center_id===c.id),p=pl.filter(x=>x.center_id===c.id),v=rate(p.length,d.length)
        return <tr key={c.id}>
         <td>{c.name}</td>
         <td>{p.length} / {d.length}</td>
         <td className="bar-cell"><ProgressBar value={v} gold/><span>{v}%</span></td>
        </tr>
       })}</tbody>
      </table>
     </div>
    </Card>}

    {perms.canSeeAllCenters&&<Card className="s6">
     <h3>Follow-up retention</h3>
     <div className="stbl-wrap">
      <table className="stbl">
       <thead><tr><th>Milestone</th><th>Completed</th><th>Retention</th></tr></thead>
       <tbody>{[1,2,3].map(n=>{
        const cnt=fu(n),pct=pl.length?Math.round((cnt/pl.length)*100):0
        return <tr key={n}>
         <td>Follow-up {n}</td>
         <td>{cnt} / {pl.length}</td>
         <td className="bar-cell"><ProgressBar value={pct}/><span>{pct}%</span></td>
        </tr>
       })}</tbody>
      </table>
     </div>
    </Card>}

    <Card className="s12">
     <div className="row card-head"><h3>Recent candidates</h3><span className="mu">Latest 5 records</span></div>
     <div className="dtable-wrap">
      <table className="dtbl">
       <colgroup>{recentCols.map(c=><col key={c.key} style={{width:c.width}}/>)}</colgroup>
       <thead><tr>{recentCols.map(c=><th key={c.key} className={`al-${c.align||'left'}`}>{c.label}</th>)}</tr></thead>
       <tbody>{cands.slice(0,5).map(r=><tr key={r.id}>
        {recentCols.map(c=><td key={c.key} className={`al-${c.align||'left'}`}>{c.render(r)}</td>)}
       </tr>)}</tbody>
      </table>
     </div>
     <div className="mcards">
      {cands.slice(0,5).map(c=>{
       const s=getCandidateStage(c)
       return <div className="mcard" key={c.id}>
        <div className="row"><Who c={c} sub={c.course_interest}/><Badge t={s[0]} tone={s[1]}/></div>
        <div className="row"><small className="mu">{centerName(c.center_id)} · {formatDate(c.mobilization_date)}</small><Button variant="secondary" size="sm" className="btn-act" onClick={()=>openProfile(c.id)}>View</Button></div>
       </div>
      })}
     </div>
    </Card>
   </div>
  </>}

  <Card className="todo-box todo-bottom">
   <div className="row card-head">
    <h3>Needs attention</h3>
    <div className="row">
     <span className="mu">{todo.length?`${todo.length} pending tasks`:'Up to date'}</span>
     <Button variant="ghost" size="sm" onClick={()=>setBellOpen(true)}>View all</Button>
    </div>
   </div>
   {todo.length?<div className="todo-list">
    {todo.slice(0,4).map(t=><Link key={t.t} to={t.to} className="todo-item">
     <span className="todo-txt"><span className="todo-count">{t.n}</span> {t.t}</span>
     <span className="todo-go">Open <Icon name="arrow" size={14}/></span>
    </Link>)}
   </div>:<p className="mu">All caught up. No pending actions right now.</p>}
  </Card>
 </Page>
}
