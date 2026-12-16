import Papa from 'papaparse'
import {readSheet} from 'read-excel-file/browser'

export const MAX_IMPORT_FILE_BYTES=2*1024*1024
export const MAX_IMPORT_COLS=50
export const DEFAULT_MAX_IMPORT_ROWS=500

const MACRO_EXTENSIONS=['.xlsm','.xls','.xlsb','.xltm','.xlam','.docm']

function hasVbaMacroSignature(buffer){
 try{
  const bytes=new Uint8Array(buffer)
  const target='vbaProject.bin'
  for(let i=0;i<=bytes.length-target.length;i++){
   let match=true
   for(let j=0;j<target.length;j++){
    if(bytes[i+j]!==target.charCodeAt(j)){match=false;break}
   }
   if(match)return true
  }
 }catch{
  return false
 }
 return false
}

export async function parseImportFile(file,{maxRows=DEFAULT_MAX_IMPORT_ROWS}={}){
 if(!file)throw new Error('Please select a file.')
 const name=String(file.name||'').toLowerCase()
 if(MACRO_EXTENSIONS.some(ext=>name.endsWith(ext))){
  throw new Error('Macro-enabled and legacy Excel files (.xlsm, .xls) are rejected. Please save as .xlsx or .csv.')
 }
 const isCsv=name.endsWith('.csv')
 const isXlsx=name.endsWith('.xlsx')
 if(!isCsv&&!isXlsx){
  throw new Error('Only .csv and .xlsx files are supported.')
 }
 if(file.size>MAX_IMPORT_FILE_BYTES){
  throw new Error('File exceeds the 2 MB limit.')
 }

 let rawRows=[]
 if(isCsv){
  const text=await file.text()
  const parsed=Papa.parse(text,{
   header:false,
   skipEmptyLines:'greedy'
  })
  if(parsed.errors?.length&&!parsed.data?.length){
   throw new Error('Could not parse the CSV file.')
  }
  rawRows=parsed.data||[]
 }else{
  const buf=await file.arrayBuffer()
  if(hasVbaMacroSignature(buf)){
   throw new Error('Workbook contains macros and was rejected.')
  }
  rawRows=await readSheet(buf,{sheet:1})
 }

 if(!Array.isArray(rawRows)||rawRows.length<2){
  throw new Error('The file must contain a header row and at least one data row.')
 }

 const headers=(rawRows[0]||[]).map(c=>String(c??'').trim())
 if(!headers.length||headers.every(h=>!h)){
  throw new Error('Header row is empty.')
 }
 if(headers.length>MAX_IMPORT_COLS){
  throw new Error(`Too many columns (${headers.length}). Maximum allowed is ${MAX_IMPORT_COLS}.`)
 }

 const dataRows=rawRows.slice(1).filter(r=>Array.isArray(r)&&r.some(cell=>cell!==null&&cell!==undefined&&String(cell).trim()!==''))
 if(!dataRows.length){
  throw new Error('No data rows found below the header row.')
 }
 if(dataRows.length>maxRows){
  throw new Error(`Too many rows (${dataRows.length}). Maximum allowed for this module is ${maxRows}.`)
 }

 return {
  fileName:file.name,
  headers,
  rows:dataRows.map(r=>headers.map((_,idx)=>r[idx]??''))
 }
}

function normHeader(s){
 return String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'')
}

export function autoMapColumns(headers,fields){
 const used=new Set()
 return headers.map(h=>{
  const nh=normHeader(h)
  if(!nh)return ''
  let hit=fields.find(f=>!used.has(f.k)&&(normHeader(f.k)===nh||normHeader(f.l)===nh))
  if(!hit){
   hit=fields.find(f=>!used.has(f.k)&&Array.isArray(f.aliases)&&f.aliases.some(a=>normHeader(a)===nh))
  }
  if(hit){
   used.add(hit.k)
   return hit.k
  }
  return ''
 })
}
