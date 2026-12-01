import {useEffect,useState} from 'react'

export function Count({to=0,suffix='',dur=800}){
 const [v,setV]=useState(()=>{
  if(typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return Number(to||0)
  return 0
 })
 useEffect(()=>{
  const target=Number(to||0)
  if(typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){setV(target);return}
  let f,s
  const step=t=>{if(s==null)s=t;const p=Math.min(1,(t-s)/dur);setV(Math.round(target*(1-Math.pow(1-p,3))));if(p<1)f=requestAnimationFrame(step)}
  f=requestAnimationFrame(step)
  return()=>cancelAnimationFrame(f)
 },[to,dur])
 return <>{v.toLocaleString('en-IN')}{suffix}</>
}

export function useReveal(){
 useEffect(()=>{
  const nodes=document.querySelectorAll('.rv')
  if(!('IntersectionObserver' in window)){nodes.forEach(n=>n.classList.add('in'));return}
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.08})
  nodes.forEach(n=>io.observe(n))
  return()=>io.disconnect()
 },[])
}
