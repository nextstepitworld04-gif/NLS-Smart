import {createContext,useCallback,useContext,useEffect,useRef,useState} from 'react'
import {useAuth} from '../features/auth'
import {useToast} from '../hooks/useToast'
import * as activityService from '../services/activity'
import * as batchesService from '../services/batches'
import * as candidatesService from '../services/candidates'
import * as deletedService from '../services/deleted'
import * as mastersService from '../services/masters'
import * as usersService from '../services/users'
import {getStoredTheme,setStoredTheme} from '../utils/theme'

const Ctx=createContext()
export const useApp=()=>useContext(Ctx)

const EMPTY_PROFILE={id:'',role:'',full_name:'',center_id:null}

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
 const hasLoadedRef=useRef(false)

 const profile=userProfile||EMPTY_PROFILE
 const role=profile.role||''

 useEffect(()=>{
  document.documentElement.dataset.theme=theme
  setStoredTheme(theme)
 },[theme])

 const reload=useCallback(async()=>{
  if(!isAuthenticated||!userProfile){
   hasLoadedRef.current=false
   openProfile(null)
   setBellOpen(false)
   setError(null)
   setCands([])
   setBatches([])
   setMasters({centers:[],courses:[],funders:[],trainers:[]})
   setUsers([])
   setActivity([])
   setDeletedRecords([])
   setLoading(false)
   return
  }

  if(!hasLoadedRef.current)setLoading(true)
  setError(null)
  const isAdmin=userProfile.role==='admin'
  const isHead=userProfile.role==='head'
  const [cRes,bRes,mRes,uRes,aRes,delRes]=await Promise.all([
   candidatesService.list({user:userProfile}),
   batchesService.list({user:userProfile}),
   mastersService.list(),
   isAdmin?usersService.list():(isHead?usersService.listTrainers():Promise.resolve({data:[]})),
   isAdmin?activityService.list():Promise.resolve({data:[]}),
   isAdmin?deletedService.listDeletedRecords():Promise.resolve({data:[]})
  ])
  if(cRes.error||bRes.error||mRes.error){
   setError(cRes.error||bRes.error||mRes.error)
  }else{
   setCands(cRes.data||[])
   setBatches(bRes.data||[])
   setMasters(mRes.data||{centers:[],courses:[],funders:[],trainers:[]})
   setUsers((isAdmin||isHead)?(uRes.data||[]):[])
   setActivity(isAdmin?(aRes.data||[]):[])
   setDeletedRecords(isAdmin?(delRes?.data||[]):[])
   hasLoadedRef.current=true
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

 const toggleTheme=()=>setTheme(t=>t==='dark'?'light':'dark')

 const softDeleteWithUndo=useCallback(async(recordType,id,_label,removeFn,restoreFn)=>{
  const res=await removeFn()
  if(res.error)return res
  await reload()
  const typeLabel=String(recordType||'record').replace(/_/g,' ')
  toast(`Deleted ${typeLabel}.`,{
   actionLabel:'Undo',
   duration:10000,
   onAction:async()=>{
    const r=restoreFn?await restoreFn():await deletedService.restoreDeletedRecord(recordType,id)
    if(!r?.error){
     await reload()
     toast(`Restored ${typeLabel}`)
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
  profile,role,setRole,theme,toggleTheme,toasts,toast,dismissToast,
  profileId,openProfile,bellOpen,setBellOpen,todo,cands,batches,
  centers:masters.centers,courses:masters.courses,funders:masters.funders,trainers:masters.trainers,
  users,activity,deletedRecords,softDeleteWithUndo,
  revision,loading,error,reload
 }}>{children}</Ctx.Provider>
}
