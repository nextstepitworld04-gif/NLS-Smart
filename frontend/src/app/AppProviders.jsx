import {createContext,useCallback,useContext,useEffect,useState} from 'react'
import {useAuth} from '../features/auth'
import {useToast} from '../hooks/useToast'
import * as activityService from '../services/activity'
import * as batchesService from '../services/batches'
import * as candidatesService from '../services/candidates'
import * as deletedService from '../services/deleted'
import * as educationService from '../services/education'
import * as mastersService from '../services/masters'
import * as usersService from '../services/users'
import {getStoredTheme,setStoredTheme} from '../utils/theme'

const Ctx=createContext()
export const useApp=()=>useContext(Ctx)

const EMPTY_PROFILE={id:'',role:'admin',full_name:'',center_id:null}

export function AppProviders({children}){
 const {userProfile,isAuthenticated}=useAuth()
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
 const [loading,setLoading]=useState(false)
 const [error,setError]=useState(null)

 const profile=userProfile||EMPTY_PROFILE
 const role=profile.role||'admin'

 useEffect(()=>{
  document.documentElement.dataset.theme=theme
  setStoredTheme(theme)
 },[theme])

 const reload=useCallback(async()=>{
  if(!isAuthenticated||!userProfile){
   setCands([])
   setBatches([])
   setMasters({centers:[],courses:[],funders:[],trainers:[]})
   setUsers([])
   setActivity([])
   setDeletedRecords([])
   setLoading(false)
   return
  }

  setLoading(true)
  setError(null)
  const [cRes,bRes,mRes,uRes,aRes]=await Promise.all([
   candidatesService.list({user:userProfile}),
   batchesService.list({user:userProfile}),
   mastersService.list(),
   usersService.list(),
   activityService.list()
  ])
  if(cRes.error||bRes.error||mRes.error){
   setError(cRes.error||bRes.error||mRes.error)
  }else{
   setCands(cRes.data||[])
   setBatches(bRes.data||[])
   setMasters(mRes.data||{centers:[],courses:[],funders:[],trainers:[]})
   setUsers(uRes.data||[])
   setActivity(aRes.data||[])
   if(userProfile.role==='admin'){
    const delRes=await deletedService.listDeletedRecords()
    setDeletedRecords(delRes.data||[])
   }else{
    setDeletedRecords([])
   }
  }
  setRevision(v=>v+1)
  setLoading(false)
 },[isAuthenticated,userProfile])

 useEffect(()=>{reload()},[reload])

 // Role comes from authenticated DB user; keep setRole as safe no-op for compatibility
 const setRole=useCallback(()=>{
  openProfile(null)
  setBellOpen(false)
 },[])

 const reset=useCallback(async()=>{
  if(role!=='admin')return
  const res=await deletedService.resetDemoData()
  if(res.error){
   toast(res.error,{tone:'er'})
   return
  }
  await educationService.resetEducationStorage()
  await reload()
  toast('Demo data restored')
 },[role,reload,toast])

 const toggleTheme=()=>setTheme(t=>t==='dark'?'light':'dark')

 const softDeleteWithUndo=useCallback(async(recordType,id,label,removeFn,restoreFn)=>{
  const res=await removeFn()
  if(res.error)return res
  await reload()
  toast(`Deleted ${label}.`,{
   actionLabel:'Undo',
   duration:10000,
   onAction:async()=>{
    const r=restoreFn?await restoreFn():await deletedService.restoreDeletedRecord(recordType,id)
    if(!r?.error){
     await reload()
     toast(`Restored ${label}`)
    }
   }
  })
  return res
 },[reload,toast])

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
