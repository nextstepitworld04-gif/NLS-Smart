import {useCallback,useEffect,useRef,useState} from 'react'
import {Button,Modal} from '../../components/ui'
import {INACTIVITY_TIMEOUT_MS,INACTIVITY_WARNING_MS} from '../../config/constants'

const ACTIVITY_EVENTS=['mousemove','mousedown','keydown','touchstart','scroll']

export function InactivityModal({enabled,onSignOut}){
 const [warnOpen,setWarnOpen]=useState(false)
 const idleTimerRef=useRef(null)
 const logoutTimerRef=useRef(null)
 const lastResetRef=useRef(0)
 const warnOpenRef=useRef(false)

 useEffect(()=>{
  warnOpenRef.current=warnOpen
 },[warnOpen])

 const clearTimers=useCallback(()=>{
  if(idleTimerRef.current){clearTimeout(idleTimerRef.current);idleTimerRef.current=null}
  if(logoutTimerRef.current){clearTimeout(logoutTimerRef.current);logoutTimerRef.current=null}
 },[])

 const scheduleTimers=useCallback(()=>{
  clearTimers()
  if(!enabled)return
  idleTimerRef.current=setTimeout(()=>{
   setWarnOpen(true)
   logoutTimerRef.current=setTimeout(()=>{
    setWarnOpen(false)
    onSignOut?.()
   },INACTIVITY_WARNING_MS)
  },INACTIVITY_TIMEOUT_MS)
 },[clearTimers,enabled,onSignOut])

 const handleStaySignedIn=useCallback(()=>{
  setWarnOpen(false)
  lastResetRef.current=Date.now()
  scheduleTimers()
 },[scheduleTimers])

 useEffect(()=>{
  if(!enabled){
   setWarnOpen(false)
   clearTimers()
   return
  }
  lastResetRef.current=Date.now()
  scheduleTimers()

  const onActivity=()=>{
   if(warnOpenRef.current)return
   const now=Date.now()
   if(now-lastResetRef.current<1000)return
   lastResetRef.current=now
   scheduleTimers()
  }

  ACTIVITY_EVENTS.forEach(ev=>window.addEventListener(ev,onActivity,{passive:true}))
  return ()=>{
   ACTIVITY_EVENTS.forEach(ev=>window.removeEventListener(ev,onActivity))
   clearTimers()
  }
 },[clearTimers,enabled,scheduleTimers])

 if(!warnOpen)return null
 return <Modal
  title="Session timeout"
  onClose={handleStaySignedIn}
  footer={<Button variant="primary" size="md" onClick={handleStaySignedIn}>Stay signed in</Button>}
 >
  <p>Still there? You will be signed out in 60 seconds</p>
 </Modal>
}
