import {useCallback,useEffect,useRef,useState} from 'react'
import {Button,Icon} from '../../components/ui'
import {useDialogAccessibility} from '../../components/ui/Modal'
import {PHOTO_SPEC} from './photoSpec'

const CHECKLIST=[
 'Plain white or light background',
 'Face straight, looking at the camera',
 'Both eyes open, no cap or sunglasses',
 'Head fills about 70 to 80 percent of the height',
 'Recent, clear photo'
]

function distTouches(t1,t2){
 return Math.hypot(t1.clientX-t2.clientX,t1.clientY-t2.clientY)
}

export function PassportPhotoCropDialog({imageSrc,onCancel,onConfirm}){
 const modalRef=useRef(null)
 const frameRef=useRef(null)
 const imgRef=useRef(null)
 const dragRef=useRef(null)
 const pinchRef=useRef(null)

 useDialogAccessibility(modalRef,onCancel)

 const [natSize,setNatSize]=useState({w:PHOTO_SPEC.widthPx,h:PHOTO_SPEC.heightPx})
 const [frameSize,setFrameSize]=useState({w:280,h:Math.round(280/PHOTO_SPEC.ratio)})
 const [zoom,setZoom]=useState(1)
 const [pan,setPan]=useState({x:0,y:0})
 const [showGuide,setShowGuide]=useState(true)

 const measureFrame=useCallback(()=>{
  const el=frameRef.current
  if(!el)return
  const r=el.getBoundingClientRect()
  if(r.width>0&&r.height>0)setFrameSize({w:r.width,h:r.height})
 },[])

 useEffect(()=>{
  measureFrame()
  window.addEventListener('resize',measureFrame)
  return ()=>window.removeEventListener('resize',measureFrame)
 },[measureFrame])

 const baseScale=Math.max(frameSize.w/natSize.w,frameSize.h/natSize.h)
 const dispW=natSize.w*baseScale*zoom
 const dispH=natSize.h*baseScale*zoom

 const clampPan=useCallback((x,y,z=zoom)=>{
  const bs=Math.max(frameSize.w/natSize.w,frameSize.h/natSize.h)
  const dw=natSize.w*bs*z
  const dh=natSize.h*bs*z
  const maxX=Math.max(0,(dw-frameSize.w)/2)
  const maxY=Math.max(0,(dh-frameSize.h)/2)
  return {
   x:Math.max(-maxX,Math.min(maxX,x)),
   y:Math.max(-maxY,Math.min(maxY,y))
  }
 },[frameSize,natSize,zoom])

 const updateZoom=nextZoom=>{
  const z=Math.max(1,Math.min(3,nextZoom))
  setZoom(z)
  setPan(p=>clampPan(p.x,p.y,z))
 }

 const handleReset=()=>{
  setZoom(1)
  setPan({x:0,y:0})
 }

 const handleAutoFit=()=>{
  const z=1.15
  setZoom(z)
  setPan(clampPan(0,Math.round(frameSize.h*0.04),z))
 }

 const onMouseDown=e=>{
  e.preventDefault()
  dragRef.current={startX:e.clientX,startY:e.clientY,origX:pan.x,origY:pan.y}
 }

 useEffect(()=>{
  const onMove=e=>{
   if(!dragRef.current)return
   const dx=e.clientX-dragRef.current.startX
   const dy=e.clientY-dragRef.current.startY
   setPan(clampPan(dragRef.current.origX+dx,dragRef.current.origY+dy))
  }
  const onUp=()=>{dragRef.current=null}
  window.addEventListener('mousemove',onMove)
  window.addEventListener('mouseup',onUp)
  return ()=>{
   window.removeEventListener('mousemove',onMove)
   window.removeEventListener('mouseup',onUp)
  }
 },[clampPan])

 const onTouchStart=e=>{
  if(e.touches.length===2){
   dragRef.current=null
   pinchRef.current={dist:distTouches(e.touches[0],e.touches[1]),origZoom:zoom}
  }else if(e.touches.length===1){
   pinchRef.current=null
   dragRef.current={startX:e.touches[0].clientX,startY:e.touches[0].clientY,origX:pan.x,origY:pan.y}
  }
 }

 const onTouchMove=e=>{
  if(e.touches.length===2&&pinchRef.current){
   e.preventDefault()
   const ratio=distTouches(e.touches[0],e.touches[1])/Math.max(1,pinchRef.current.dist)
   updateZoom(pinchRef.current.origZoom*ratio)
  }else if(e.touches.length===1&&dragRef.current){
   const dx=e.touches[0].clientX-dragRef.current.startX
   const dy=e.touches[0].clientY-dragRef.current.startY
   setPan(clampPan(dragRef.current.origX+dx,dragRef.current.origY+dy))
  }
 }

 const onTouchEnd=()=>{
  dragRef.current=null
  pinchRef.current=null
 }

 const onFrameKeyDown=e=>{
  const step=10
  if(e.key==='ArrowLeft'){e.preventDefault();setPan(p=>clampPan(p.x-step,p.y))}
  else if(e.key==='ArrowRight'){e.preventDefault();setPan(p=>clampPan(p.x+step,p.y))}
  else if(e.key==='ArrowUp'){e.preventDefault();setPan(p=>clampPan(p.x,p.y-step))}
  else if(e.key==='ArrowDown'){e.preventDefault();setPan(p=>clampPan(p.x,p.y+step))}
  else if(e.key==='+'||e.key==='='){e.preventDefault();updateZoom(zoom+0.1)}
  else if(e.key==='-'){e.preventDefault();updateZoom(zoom-0.1)}
 }

 const handleConfirm=()=>{
  const img=imgRef.current
  if(!img)return
  const canvas=document.createElement('canvas')
  canvas.width=PHOTO_SPEC.widthPx
  canvas.height=PHOTO_SPEC.heightPx
  const ctx=canvas.getContext('2d')
  ctx.fillStyle=PHOTO_SPEC.background
  ctx.fillRect(0,0,PHOTO_SPEC.widthPx,PHOTO_SPEC.heightPx)
  ctx.imageSmoothingEnabled=true
  ctx.imageSmoothingQuality='high'

  const totalScale=baseScale*zoom
  const visLeftInDisp=(dispW-frameSize.w)/2-pan.x
  const visTopInDisp=(dispH-frameSize.h)/2-pan.y
  const sx=Math.max(0,visLeftInDisp/totalScale)
  const sy=Math.max(0,visTopInDisp/totalScale)
  const sw=Math.min(natSize.w-sx,frameSize.w/totalScale)
  const sh=Math.min(natSize.h-sy,frameSize.h/totalScale)

  ctx.drawImage(img,sx,sy,sw,sh,0,0,PHOTO_SPEC.widthPx,PHOTO_SPEC.heightPx)

  let q=PHOTO_SPEC.quality
  let dataUrl=canvas.toDataURL(PHOTO_SPEC.mime,q)
  const byteSize=d=>Math.round(((d.length-23)*3)/4)
  while(byteSize(dataUrl)>120*1024&&q>0.6){
   q=Math.max(0.6,Math.round((q-0.05)*100)/100)
   dataUrl=canvas.toDataURL(PHOTO_SPEC.mime,q)
  }
  onConfirm(dataUrl)
 }

 return <div className="overlay modalw" onClick={onCancel}>
  <div ref={modalRef} className="modal edu-crop-modal" onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Crop passport photo">
   <div className="shhead">
    <div className="row">
     <h3>Crop passport photo</h3>
     <button type="button" className="icon" onClick={onCancel} aria-label="Close"><Icon name="close" size={18}/></button>
    </div>
   </div>

   <div className="shbody edu-crop-body">
    <div className="edu-crop-stage">
     <div
      ref={frameRef}
      className="edu-crop-frame"
      style={{aspectRatio:String(PHOTO_SPEC.ratio)}}
      tabIndex={0}
      role="application"
      aria-label="Passport photo crop area. Drag or use arrow keys to position, plus or minus to zoom."
      onMouseDown={onMouseDown}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onKeyDown={onFrameKeyDown}
     >
      <img
       ref={imgRef}
       src={imageSrc}
       alt="Crop preview"
       draggable={false}
       onLoad={e=>{
        setNatSize({w:e.currentTarget.naturalWidth,h:e.currentTarget.naturalHeight})
        measureFrame()
       }}
       style={{
        width:`${dispW}px`,
        height:`${dispH}px`,
        left:`${frameSize.w/2+pan.x-dispW/2}px`,
        top:`${frameSize.h/2+pan.y-dispH/2}px`
       }}
      />
      {showGuide&&<svg className="edu-crop-guide" viewBox="0 0 280 360" aria-hidden="true">
       <ellipse cx="140" cy="144" rx="68" ry="88" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="6 5"/>
       <line x1="48" y1="144" x2="232" y2="144" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="4 4"/>
       <path d="M28 360 C46 284 94 264 140 264 C186 264 234 284 252 360" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="6 5"/>
      </svg>}
     </div>

     <div className="edu-crop-controls">
      <label className="edu-zoom-lbl">
       <span>Zoom ({Math.round(zoom*100)}%)</span>
       <input
        type="range"
        min="100"
        max="300"
        step="1"
        value={Math.round(zoom*100)}
        onChange={e=>updateZoom(Number(e.target.value)/100)}
        aria-label="Zoom percentage"
       />
      </label>

      <label className="edu-guide-check">
       <input type="checkbox" checked={showGuide} onChange={e=>setShowGuide(e.target.checked)}/>
       <span>Show guide</span>
      </label>

      <div className="edu-crop-tools">
       <Button variant="secondary" size="sm" onClick={handleAutoFit}>Auto-fit</Button>
       <Button variant="ghost" size="sm" onClick={handleReset}>Reset</Button>
      </div>
     </div>
    </div>

    <div className="edu-crop-checklist">
     <h4>Passport photo checklist ({PHOTO_SPEC.widthMm} x {PHOTO_SPEC.heightMm} mm)</h4>
     <ul>
      {CHECKLIST.map(item=><li key={item}><Icon name="check" size={14}/><span>{item}</span></li>)}
     </ul>
    </div>
   </div>

   <div className="actions">
    <Button variant="secondary" size="md" onClick={onCancel}>Cancel</Button>
    <Button variant="primary" size="md" onClick={handleConfirm}>Use photo</Button>
   </div>
  </div>
 </div>
}
