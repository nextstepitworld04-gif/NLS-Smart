import {useMemo,useState} from 'react'
import {useApp} from '../../app/AppProviders'
import {GRADE_SCALE} from '../../config/constants'
import {PERMISSIONS} from '../../config/roles'
import {calculateGrade} from '../../utils/calculations'
import {MONTHS} from '../../utils/dates'

export function useDashboard(){
 const {cands,centers,courses,profile,role,todo,loading,error,reload,openProfile,setBellOpen}=useApp()
 const [centerFilter,setCenterFilter]=useState('')
 const [courseFilter,setCourseFilter]=useState('')

 const perms=PERMISSIONS[role]||{}

 const filtered=useMemo(()=>{
  if(!perms.canViewDashboardFilters)return cands
  return cands.filter(c=>(!centerFilter||c.center_id===centerFilter)&&(!courseFilter||c.course_interest===courseFilter))
 },[cands,perms.canViewDashboardFilters,centerFilter,courseFilter])

 const metrics=useMemo(()=>{
  const done=filtered.filter(c=>c.training?.status==='Completed')
  const pl=filtered.filter(c=>c.placement?.status==='Placed')
  const enrolled=filtered.filter(c=>c.enrollment||c.enrollment_no)
  const ongoing=filtered.filter(c=>c.training?.status==='Ongoing')
  const rate=(p,d)=>d?Math.round((p/d)*100):0
  const placementRate=rate(pl.length,done.length)
  const avgSalary=pl.length?Math.round(pl.reduce((a,c)=>a+(Number(c.placement.salary)||0),0)/pl.length):0
  const fu=n=>pl.filter(c=>c.placement?.[`fu${n}_date`]).length

  const funnel=[
   ['Mobilized',filtered.length],
   ['Interested',filtered.filter(c=>c.interested_join==='Yes').length],
   ['Enrolled',enrolled.length],
   ['In training',filtered.filter(c=>c.training).length],
   ['Completed',done.length],
   ['Placed',pl.length]
  ]

  const byCourse=Object.entries(filtered.reduce((a,c)=>(a[c.course_interest||'Other']=(a[c.course_interest||'Other']||0)+1,a),{})).map(([k,v])=>({k,v}))

  const keys=[...new Set(filtered.map(c=>(c.mobilization_date||'').slice(0,7)))].filter(Boolean).sort().slice(-6)
  const cm=keys.map(k=>filtered.filter(c=>(c.mobilization_date||'').startsWith(k)).length)
  const maxMonth=Math.max(1,...cm)
  const monthly=keys.map((k,i)=>({label:MONTHS[Number(k.slice(5))-1],value:cm[i],highlight:cm[i]===maxMonth}))

  const grades=GRADE_SCALE.map((g,i)=>({
   label:`Grade ${g.grade}`,
   value:done.filter(c=>calculateGrade(c.training?.percentage)===g.grade).length,
   highlight:i===0
  }))

  return {done,pl,enrolled,ongoing,rate,placementRate,avgSalary,fu,funnel,byCourse,monthly,grades}
 },[filtered])

 return {
  cands:filtered,centers,courses,profile,role,perms,todo,loading,error,reload,
  openProfile,setBellOpen,centerFilter,setCenterFilter,courseFilter,setCourseFilter,
  data:metrics
 }
}
