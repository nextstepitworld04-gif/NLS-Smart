import {useCallback,useEffect,useRef,useState} from 'react'
import {useApp} from '../../app/AppProviders'
import * as educationService from '../../services/education'

export function useEducationStudents(){
 const {profile,role,centers,revision,softDeleteWithUndo,toast}=useApp()
 const [students,setStudents]=useState([])
 const [photos,setPhotos]=useState({})
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState(null)
 const hasLoadedRef=useRef(false)

 const load=useCallback(async()=>{
  if(!profile?.id){
   hasLoadedRef.current=false
   setStudents([])
   setPhotos({})
   setError(null)
   setLoading(false)
   return
  }
  if(!hasLoadedRef.current)setLoading(true)
  setError(null)
  const [res,phRes]=await Promise.all([
   educationService.list({user:profile}),
   educationService.listPhotos()
  ])
  if(res.error){
   setError(res.error)
   setStudents([])
  }else{
   setStudents(res.data||[])
   setPhotos(phRes.data||{})
   hasLoadedRef.current=true
  }
  setLoading(false)
 },[profile])

 useEffect(()=>{load()},[load,revision])

 const remove=useCallback(async student=>{
  const res=await softDeleteWithUndo(
   'education_student',
   student.id,
   student.student_name||'student',
   ()=>educationService.remove(student.id,profile),
   ()=>educationService.restore(student.id,profile)
  )
  if(res?.error){
   toast(res.error,{tone:'er'})
   return res
  }
  await load()
  return res
 },[load,profile,softDeleteWithUndo,toast])

 return {
  students,
  photos,
  centers,
  profile,
  role,
  loading,
  error,
  reload:load,
  remove
 }
}
