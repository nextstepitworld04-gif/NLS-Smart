import {createContext,useCallback,useContext,useEffect,useState} from 'react'
import {PROFILES} from '../config/roles'
import {useToast} from '../hooks/useToast'
import * as activityService from '../services/activity'
import * as batchesService from '../services/batches'
import * as candidatesService from '../services/candidates'
import * as educationService from '../services/education'
import * as mastersService from '../services/masters'
import {getStoredTheme,listDeletedRecords,resetDb,restoreDeletedRecord,setStoredTheme} from '../services/mockDb'
import * as usersService from '../services/users'

const Ctx=createContext()
export const useApp=()=>useContext(Ctx)

export function AppProviders({children}){
 const [role,setRoleS]=useState('admin')
 const [theme,setTheme]=useState(()=>getStoredTheme())
 const [profileId,openProfile]=useState(null)
 const [bellOpen,setBellOpen]=useState(false)
 const {toasts,toast,dismiss:dismissToast}=useToast()

 const [cands,setCands]=useState([])
 const [batches,setBatches]=useState([])
 const [masters,setMasters]=useState({centers:[],courses:[],funders:[],trainers:[]})
 const [users,setUsers]=useState([])
 const [activity,setActivity]=useState([])
 const [deletedRecords,setDeletedRecords]=useState([])
 const [revision,setRevision]=useState(0)
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState(null)

 const profile=PROFILES[role]

 useEffect(()=>{
  document.documentElement.dataset.theme=theme
  setStoredTheme(theme)
 },[theme])

 const reload=useCallback(async()=>{
  setLoading(true)
  setError(null)
  const [cRes,bRes,mRes,uRes,aRes]=await Promise.all([
   candidatesService.list({user:profile}),
   batchesService.list({user:profile}),
   mastersService.list(),
   usersService.list(),
   activityService.list()
  ])
  if(cRes.error||bRes.error||mRes.error){
   setError(cRes.error||bRes.error||mRes.error)
  }else{
   setCands(cRes.data)
   setBatches(bRes.data)
   setMasters(mRes.data)
   setUsers(uRes.data||[])
   setActivity(aRes.data||[])
   if(profile.role==='admin'){
    const baseDel=listDeletedRecords(profile).data||[]
    const eduDel=educationService.listDeleted(profile).data||[]
    const combined=[...baseDel,...eduDel].sort((a,b)=>String(b.deleted_at).localeCompare(String(a.deleted_at)))
    setDeletedRecords(combined)
   }else{
    setDeletedRecords([])
   }
  }
  setRevision(v=>v+1)
  setLoading(false)
 },[profile])

 useEffect(()=>{reload()},[reload])

 const setRole=r=>{setRoleS(r);openProfile(null);setBellOpen(false)}

 const reset=async()=>{
  resetDb()
  educationService.resetEducationStorage()
  await reload()
  toast('Demo data restored')
 }

 const toggleTheme=()=>setTheme(t=>t==='dark'?'light':'dark')

 const softDeleteWithUndo=useCallback(async(recordType,id,label,removeFn,restoreFn)=>{
  const res=await removeFn()
  if(res.error)return res
  await reload()
  toast(`Deleted ${label}.`,{
   actionLabel:'Undo',
   duration:10000,
   onAction:async()=>{
    const r=restoreFn?await restoreFn():restoreDeletedRecord(recordType,id,profile)
    if(!r?.error){
     await reload()
     toast(`Restored ${label}`)
    }
   }
  })
  return res
 },[profile,reload,toast])

 const todo=[
  {n:cands.filter(c=>c.interested_join==='Yes'&&!c.enrollment).length,t:'interested candidates to enroll',to:'/app/enrollment',r:['admin','head']},
  {n:cands.filter(c=>c.enrollment&&!c.training).length,t:'enrolled students need a batch',to:'/app/training',r:['admin','head']},
  {n:cands.filter(c=>c.training?.status==='Ongoing'&&!c.training.mid_marks).length,t:'students waiting for mid-test marks',to:'/app/training',r:['admin','trainer']},
  {n:cands.filter(c=>c.training?.status==='Completed'&&!c.placement).length,t:'completed students awaiting placement',to:'/app/placement',r:['admin','placement']},
  {n:cands.filter(c=>c.placement?.status==='Placed'&&!c.placement.fu3_date).length,t:'placed candidates with follow-ups pending',to:'/app/placement',r:['admin','placement']}
 ].filter(x=>x.n>0&&x.r.includes(role))

 return <Ctx.Provider value={{
  profile,role,setRole,reset,theme,toggleTheme,toasts,toast,dismissToast,
  profileId,openProfile,bellOpen,setBellOpen,todo,cands,batches,
  centers:masters.centers,courses:masters.courses,funders:masters.funders,trainers:masters.trainers,
  users,activity,deletedRecords,softDeleteWithUndo,
  revision,loading,error,reload
 }}>{children}</Ctx.Provider>
}
