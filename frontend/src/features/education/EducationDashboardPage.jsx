import {useMemo,useState} from 'react'
import {Link,useNavigate} from 'react-router-dom'
import {Donut} from '../../components/charts'
import {Avatar,Badge,Button,Card,ErrorBanner,Icon,Page,SkeletonRows} from '../../components/ui'
import {canEditEducation} from '../../config/roles'
import {formatDate} from '../../utils/dates'
import {EDUCATION_SKILLS,statusTone} from '../../utils/education'
import {KpiCard} from '../dashboard/components/KpiCard'
import {WelcomeBanner} from '../dashboard/components/WelcomeBanner'
import {useEducationStudents} from './hooks'

const TINTS=['var(--chart-1)','var(--chart-2)','var(--chart-3)']

const avg=nums=>{
 if(!nums.length)return null
 return Math.round((nums.reduce((a,b)=>a+b,0)/nums.length)*10)/10
}

function GroupedBars({rows,max=100,unit='%'}){
 if(!rows.length)return <p className="mu">No assessment data available yet.</p>
 return <div className="edu-gbars">
  <div className="edu-glegend">
   <span><i style={{background:'var(--chart-2)'}}/> Pre-test</span>
   <span><i style={{background:'var(--chart-1)'}}/> Post-test</span>
  </div>
  <div className="edu-glist">
   {rows.map(r=><div className="edu-grow" key={r.label}>
    <span className="edu-glabel" title={r.label}>{r.label}</span>
    <div className="edu-gbpair">
     <div className="edu-gtrack"><i style={{width:`${Math.min(100,((r.pre||0)/max)*100)}%`,background:'var(--chart-2)'}}/></div>
     <div className="edu-gtrack"><i style={{width:`${Math.min(100,((r.post||0)/max)*100)}%`,background:'var(--chart-1)'}}/></div>
    </div>
    <small className="edu-gnums">
     {r.pre!=null?`${r.pre}${unit}`:'–'} / {r.post!=null?`${r.post}${unit}`:'–'}
    </small>
   </div>)}
  </div>
 </div>
}

export default function EducationDashboardPage(){
 const nav=useNavigate()
 const {students,photos,centers,profile,role,loading,error,reload}=useEducationStudents()
 const [centerFilter,setCenterFilter]=useState('')
 const canAdd=canEditEducation(role)
 const centerName=id=>centers.find(c=>c.id===id)?.name||'–'

 const filtered=useMemo(()=>{
  if(role==='admin'&&centerFilter)return students.filter(s=>s.center_id===centerFilter)
  return students
 },[students,role,centerFilter])

 const curMonth=new Date().toISOString().slice(0,7)

 const stats=useMemo(()=>{
  const total=filtered.length
  const thisMonth=filtered.filter(s=>(s.application_date||s.created_at||'').slice(0,7)===curMonth).length
  const preVals=filtered.map(s=>s.pre_percentage).filter(v=>v!=null)
  const postVals=filtered.map(s=>s.post_percentage).filter(v=>v!=null)
  const impVals=filtered.map(s=>s.improvement).filter(v=>v!=null)

  const classMap=new Map()
  filtered.forEach(s=>{
   const c=s.class_selected||'Unassigned'
   classMap.set(c,(classMap.get(c)||0)+1)
  })
  const byClass=[...classMap.entries()]
   .sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true}))
   .map(([k,v])=>({k,v}))

  const genderMap=new Map()
  filtered.forEach(s=>{
   const g=s.gender||'Other'
   genderMap.set(g,(genderMap.get(g)||0)+1)
  })
  const byGender=[...genderMap.entries()].map(([k,v])=>({k,v}))

  const groupKeys=role==='admin'
   ?centers.filter(c=>!centerFilter||c.id===centerFilter).map(c=>({key:c.id,label:c.name,match:s=>s.center_id===c.id}))
   :byClass.map(c=>({key:c.k,label:c.k,match:s=>(s.class_selected||'Unassigned')===c.k}))

  const prePostByGroup=groupKeys.map(g=>{
   const sub=filtered.filter(g.match)
   return {
    label:g.label,
    pre:avg(sub.map(s=>s.pre_percentage).filter(v=>v!=null)),
    post:avg(sub.map(s=>s.post_percentage).filter(v=>v!=null))
   }
  })

  const skillLevels=EDUCATION_SKILLS.map(([k,label])=>({
   label,
   pre:avg(filtered.map(s=>s[`pre_${k}`]).filter(v=>v!=null).map(Number)),
   post:avg(filtered.map(s=>s[`post_${k}`]).filter(v=>v!=null).map(Number))
  }))

  const incomplete=filtered.filter(s=>s.status!=='Complete'||!s.guardian_consent_given)

  return {
   total,
   thisMonth,
   avgPre:avg(preVals),
   avgPost:avg(postVals),
   avgImp:avg(impVals),
   byClass,
   byGender,
   prePostByGroup,
   skillLevels,
   incomplete
  }
 },[filtered,curMonth,role,centers,centerFilter])

 const maxClass=Math.max(1,...stats.byClass.map(x=>x.v))
 const sub=role==='admin'
  ?'Overview of student records and assessment progress across all centers'
  :'Overview of student records and pre/post progress at your center'

 return <Page
  title="Education Dashboard"
  sub={sub}
  actions={canAdd?<Button variant="primary" size="md" onClick={()=>nav('/education/students/new')}><Icon name="plus" size={15}/> Add Student</Button>:null}
 >
  <WelcomeBanner name={profile.full_name} sub={sub}/>

  {error&&<ErrorBanner message={error} onRetry={reload}/>}

  {role==='admin'&&<div className="dash-filters">
   <label className="fctl">
    <span className="fctl-lbl">Center</span>
    <select value={centerFilter} onChange={e=>setCenterFilter(e.target.value)} aria-label="Filter education dashboard by center">
     <option value="">All centers</option>
     {centers.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
   </label>
   {centerFilter&&<Button variant="ghost" size="sm" onClick={()=>setCenterFilter('')}>Clear filters</Button>}
  </div>}

  {loading?<SkeletonRows rows={4}/>:<>
   <div className="kpis edu-kpis">
    <KpiCard label="Total students" value={stats.total.toLocaleString('en-IN')} icon="mobilization"/>
    <KpiCard label="Added this month" value={stats.thisMonth.toLocaleString('en-IN')} icon="plus"/>
    <KpiCard label="Average pre-test %" value={stats.avgPre!=null?`${stats.avgPre}%`:'–'} icon="enrollment"/>
    <KpiCard label="Average post-test %" value={stats.avgPost!=null?`${stats.avgPost}%`:'–'} icon="training"/>
    <KpiCard
     label="Average improvement"
     value={stats.avgImp!=null?`${stats.avgImp>=0?'+':''}${stats.avgImp}%`:'–'}
     icon="award"
     subText="Post % minus Pre %"
     highlight
    />
   </div>

   <div className="dg">
    <Card className="s6">
     <h3>Students by class</h3>
     {stats.byClass.length?<div className="fun-list">
      {stats.byClass.map((d,i)=><div className="fun course-bar" key={d.k}>
       <span>{d.k}</span>
       <div className="ft"><i style={{width:`${(d.v/maxClass)*100}%`,background:TINTS[i%TINTS.length]}}/></div>
       <b>{d.v}</b>
       <small>{stats.total?Math.round((d.v/stats.total)*100):0}%</small>
      </div>)}
     </div>:<p className="mu">No student records yet.</p>}
    </Card>

    <Card className="s6">
     <h3>Gender split</h3>
     {stats.byGender.length?<Donut data={stats.byGender}/>:<p className="mu">No student records yet.</p>}
    </Card>

    <Card className="s6">
     <h3>{role==='admin'?'Pre vs Post average by center':'Pre vs Post average by class'}</h3>
     <GroupedBars rows={stats.prePostByGroup} max={100} unit="%"/>
    </Card>

    <Card className="s6">
     <h3>Average skill level (Pre vs Post)</h3>
     <GroupedBars rows={stats.skillLevels} max={5} unit="/5"/>
    </Card>

    <Card className="s12">
     <div className="row card-head">
      <h3>Recent students</h3>
      <Button variant="ghost" size="sm" onClick={()=>nav('/education/students')}>View all</Button>
     </div>
     <div className="dtable-wrap">
      <table className="dtbl">
       <colgroup>
        <col style={{width:'24%'}}/>
        <col style={{width:'15%'}}/>
        <col style={{width:'11%'}}/>
        {role==='admin'&&<col style={{width:'15%'}}/>}
        <col style={{width:'10%'}}/>
        <col style={{width:'10%'}}/>
        <col style={{width:'15%'}}/>
       </colgroup>
       <thead>
        <tr>
         <th className="al-left">Student</th>
         <th className="al-left">GR No</th>
         <th className="al-left">Class</th>
         {role==='admin'&&<th className="al-left">Center</th>}
         <th className="al-right">Pre %</th>
         <th className="al-right">Post %</th>
         <th className="al-left">Status</th>
        </tr>
       </thead>
       <tbody>
        {filtered.slice(0,5).map(s=><tr key={s.id} className="edu-row-click" onClick={()=>nav(`/education/students/${s.id}`)}>
         <td>
          <div className="who">
           {photos[s.id]?<img src={photos[s.id]} alt={s.student_name} className="edu-av-img"/>:<Avatar name={s.student_name} size={34}/>}
           <span className="who-tx"><b>{s.student_name}</b><small>{formatDate(s.application_date)}</small></span>
          </div>
         </td>
         <td>{s.gr_no||'–'}</td>
         <td>{s.class_selected||'–'}</td>
         {role==='admin'&&<td><span className="cell-trunc">{centerName(s.center_id)}</span></td>}
         <td className="al-right">{s.pre_percentage!=null?`${s.pre_percentage}%`:'–'}</td>
         <td className="al-right">{s.post_percentage!=null?`${s.post_percentage}%`:'–'}</td>
         <td>
          <div className="edu-st-cell">
           <Badge t={s.status} tone={statusTone(s.status)}/>
           {!s.guardian_consent_given&&<Badge t="Consent pending" tone="wa"/>}
          </div>
         </td>
        </tr>)}
       </tbody>
      </table>
     </div>
     <div className="mcards">
      {filtered.slice(0,5).map(s=><div className="mcard" key={s.id} onClick={()=>nav(`/education/students/${s.id}`)}>
       <div className="row"><b>{s.student_name}</b><div className="edu-st-cell" style={{alignItems:'flex-end'}}><Badge t={s.status} tone={statusTone(s.status)}/>{!s.guardian_consent_given&&<Badge t="Consent pending" tone="wa"/>}</div></div>
       <div className="row">
        <small className="mu">{s.class_selected||'–'} · {s.gr_no||'–'}</small>
        <small className="mu">Pre {s.pre_percentage!=null?`${s.pre_percentage}%`:'–'} · Post {s.post_percentage!=null?`${s.post_percentage}%`:'–'}</small>
       </div>
      </div>)}
     </div>
    </Card>
   </div>
  </>}

  <Card className="todo-box todo-bottom">
   <div className="row card-head">
    <h3>Incomplete records</h3>
    <div className="row">
     <span className="mu">{stats.incomplete.length?`${stats.incomplete.length} incomplete`:'All complete'}</span>
     <Button variant="ghost" size="sm" onClick={()=>nav('/education/students?status=incomplete')}>View all</Button>
    </div>
   </div>
   {stats.incomplete.length?<div className="todo-list">
    {stats.incomplete.slice(0,4).map(s=><Link key={s.id} to={`/education/students/${s.id}`} className="todo-item">
     <span className="todo-txt">
      <Badge t={s.status} tone={statusTone(s.status)}/>
      {!s.guardian_consent_given&&<Badge t="Consent pending" tone="wa"/>}
      <span>{s.student_name} · {s.class_selected||'–'} ({s.sections_completed}/4 sections)</span>
     </span>
     <span className="todo-go">Open <Icon name="arrow" size={14}/></span>
    </Link>)}
   </div>:<p className="mu">All student records are complete.</p>}
  </Card>
 </Page>
}
