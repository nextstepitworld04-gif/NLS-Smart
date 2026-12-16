import {maskAadhar,maskPan} from './validators'

const PHOTO_KEYS=new Set(['photo','photos','image_data','imageData'])

function sanitizeCsvCell(v){
 let s=String(v??'')
 if(/^[=+\-@\t\r]/.test(s))s=`'${s}`
 return `"${s.replace(/"/g,'""')}"`
}

function maskCsvField(key,val){
 if(val==null||val==='')return val
 if(key==='aadhar'||key==='aadhaar_number')return maskAadhar(val,false)
 if(key==='pan')return maskPan(val,false)
 return val
}

export function exportCSV(name,rows){
 if(!rows.length)return
 const h=Object.keys(rows[0]).filter(k=>!PHOTO_KEYS.has(k))
 const t=[
  h.map(sanitizeCsvCell).join(','),
  ...rows.map(r=>h.map(k=>sanitizeCsvCell(maskCsvField(k,r[k]))).join(','))
 ].join('\n')
 const url=URL.createObjectURL(new Blob([t],{type:'text/csv'}))
 const a=document.createElement('a')
 a.href=url
 a.download=`${name}.csv`
 a.click()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}
