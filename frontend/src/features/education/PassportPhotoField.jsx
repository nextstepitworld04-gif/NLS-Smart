import {useEffect,useRef,useState} from 'react'
import {Button,Icon} from '../../components/ui'
import {PassportPhotoCropDialog} from './PassportPhotoCropDialog'
import {PHOTO_SPEC} from './photoSpec'

export function PassportPhotoField({value,onChange,error}){
 const uploadRef=useRef(null)
 const cameraRef=useRef(null)
 const [localError,setLocalError]=useState('')
 const [dragging,setDragging]=useState(false)
 const [pendingSrc,setPendingSrc]=useState(null)

 const previewHeight=Math.round(140/PHOTO_SPEC.ratio)

 useEffect(()=>{
  return ()=>{
   if(pendingSrc)URL.revokeObjectURL(pendingSrc)
  }
 },[pendingSrc])

 const processFile=file=>{
  if(!file)return
  setLocalError('')
  if(file.type==='image/svg+xml'||/\.svg$/i.test(file.name||'')){
   setLocalError('SVG files are not allowed. Please choose a JPG, PNG or WebP photo.')
   return
  }
  if(!PHOTO_SPEC.allowedTypes.includes(file.type)){
   setLocalError('Please choose a JPG, PNG or WebP photo.')
   return
  }
  if(file.size>PHOTO_SPEC.maxUploadMb*1024*1024){
   setLocalError(`Photo is too large. Maximum size is ${PHOTO_SPEC.maxUploadMb} MB.`)
   return
  }

  const objUrl=URL.createObjectURL(file)
  const img=new Image()
  img.onload=()=>{
   if(!img.naturalWidth||!img.naturalHeight){
    URL.revokeObjectURL(objUrl)
    setLocalError('Could not read the selected image file.')
    return
   }
   if(img.naturalWidth>PHOTO_SPEC.maxSourceWidth||img.naturalHeight>PHOTO_SPEC.maxSourceHeight){
    URL.revokeObjectURL(objUrl)
    setLocalError(`Photo dimensions are too large. Maximum size is ${PHOTO_SPEC.maxSourceWidth} x ${PHOTO_SPEC.maxSourceHeight} px.`)
    return
   }
   if(img.naturalWidth<PHOTO_SPEC.minSourceWidth||img.naturalHeight<PHOTO_SPEC.minSourceHeight){
    URL.revokeObjectURL(objUrl)
    setLocalError(`Photo is too small. Please use a clearer photo, at least ${PHOTO_SPEC.minSourceWidth} x ${PHOTO_SPEC.minSourceHeight} px.`)
    return
   }
   setPendingSrc(prev=>{
    if(prev)URL.revokeObjectURL(prev)
    return objUrl
   })
  }
  img.onerror=()=>{
   URL.revokeObjectURL(objUrl)
   setLocalError('Could not read the selected image file.')
  }
  img.src=objUrl
 }

 const closeCrop=()=>{
  if(pendingSrc)URL.revokeObjectURL(pendingSrc)
  setPendingSrc(null)
 }

 const shownError=localError||error

 return <div className="field full edu-photo-field">
  <label>
   Passport size photo ({PHOTO_SPEC.widthMm} x {PHOTO_SPEC.heightMm} mm) <span className="req">*</span>
  </label>

  <div className="edu-photo-row">
   <div
    className={`edu-photo-box${dragging?' drag':''}${shownError?' invalid':''}`}
    style={{width:140,height:previewHeight}}
    onDragOver={e=>{e.preventDefault();setDragging(true)}}
    onDragLeave={()=>setDragging(false)}
    onDrop={e=>{
     e.preventDefault()
     setDragging(false)
     const f=e.dataTransfer?.files?.[0]
     if(f)processFile(f)
    }}
   >
    {value
     ?<img src={value} alt="Student passport preview"/>
     :<div className="edu-photo-ph">
       <Icon name="mobilization" size={26}/>
       <span>Drop photo here</span>
      </div>}
   </div>

   <div className="edu-photo-meta">
    <p className="mu">JPG, PNG or WebP, up to {PHOTO_SPEC.maxUploadMb} MB. You can crop and zoom after choosing.</p>
    <div className="edu-photo-btns">
     <Button
      variant="secondary"
      size="md"
      onClick={()=>{
       if(uploadRef.current){uploadRef.current.value='';uploadRef.current.click()}
      }}
     >
      {value?'Change':'Upload'}
     </Button>
     <Button
      variant="secondary"
      size="md"
      onClick={()=>{
       if(cameraRef.current){cameraRef.current.value='';cameraRef.current.click()}
      }}
     >
      Take photo
     </Button>
     {value&&<Button variant="ghost" size="md" onClick={()=>{setLocalError('');onChange(null)}}>Remove</Button>}
    </div>
    {shownError&&<small className="edu-err">{shownError}</small>}
   </div>
  </div>

  <input
   ref={uploadRef}
   type="file"
   accept={PHOTO_SPEC.allowedTypes.join(',')}
   hidden
   onChange={e=>processFile(e.target.files?.[0])}
  />
  <input
   ref={cameraRef}
   type="file"
   accept={PHOTO_SPEC.allowedTypes.join(',')}
   capture="user"
   hidden
   onChange={e=>processFile(e.target.files?.[0])}
  />

  {pendingSrc&&<PassportPhotoCropDialog
   imageSrc={pendingSrc}
   onCancel={closeCrop}
   onConfirm={dataUrl=>{
    closeCrop()
    setLocalError('')
    onChange(dataUrl)
   }}
  />}
 </div>
}
