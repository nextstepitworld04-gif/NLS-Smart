import {useCallback,useEffect,useState} from 'react'
import {useApp} from '../../app/AppProviders'
import * as educationService from '../../services/education'

export function useEducationStudents(){
 const {profile,role,centers,revision,softDeleteWithUndo,toast}=useApp()
 const [students,setStudents]=useState([])
 const [photos,setPhotos]=useState({})
 const [loading,setLoading]=useState(true)
 const [error,setError]=useState(null)

 const load=useCallback(async()=>{
  setLoading(true)
  setError(null)
  const res=await educationService.list({user:profile})
  if(res.error){
   setError(res.error)
   setStudents([])
  }else{
   const rows=res.data||[]
   setStudents(rows)
   const pairs=await Promise.all(rows.map(async s=>[s.id,(await educationService.getPhoto(s.id)).data]))
   setPhotos(Object.fromEntries(pairs.filter(([,v])=>!!v)))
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
