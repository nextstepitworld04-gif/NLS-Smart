import {useEffect,useMemo,useState} from 'react'
import {EmptyState,ErrorBanner,Icon,SkeletonRows} from '../ui'
import {Pagination} from './Pagination'
import {Toolbar} from './Toolbar'

export function DataTable({
 columns,rows,rowKey=r=>r.id,
 q,setQ,searchPlaceholder='Search name or phone',
 chips=[],chip,setChip,
 filters=[],dateFrom,setDateFrom,dateTo,setDateTo,hasActiveFilters,onClearFilters,
 emptyText='Nothing here yet',emptyActionLabel,onEmptyAction,
 loading=false,error=null,onRetry,
 pageSize=10,
 renderMobileCard
}){
 const [sortCol,setSortCol]=useState(null)
 const [sortDir,setSortDir]=useState('asc')
 const [page,setPage]=useState(1)

 const sorted=useMemo(()=>{
  if(!sortCol)return rows
  const col=columns.find(c=>c.key===sortCol)
  if(!col)return rows
  const getVal=col.sortValue||(r=>r[col.key]??'')
  return [...rows].sort((a,b)=>{
   const va=getVal(a),vb=getVal(b)
   if(typeof va==='number'&&typeof vb==='number')return sortDir==='asc'?va-vb:vb-va
   return sortDir==='asc'?String(va).localeCompare(String(vb)):String(vb).localeCompare(String(va))
  })
 },[rows,sortCol,sortDir,columns])

 const totalPages=Math.max(1,Math.ceil(sorted.length/pageSize))
 const safePage=Math.min(page,totalPages)
 const slice=sorted.slice((safePage-1)*pageSize,safePage*pageSize)

 useEffect(()=>{setPage(1)},[q,chip,rows.length])

 const toggleSort=key=>{
  if(sortCol===key)setSortDir(d=>d==='asc'?'desc':'asc')
  else{setSortCol(key);setSortDir('asc')}
 }

 const showToolbar=setQ||chips.length>0||filters.length>0||setDateFrom

 return <div className="dt-wrap">
  {showToolbar&&<Toolbar
   q={q} setQ={setQ} chips={chips} chip={chip} setChip={setChip} placeholder={searchPlaceholder}
   filters={filters} dateFrom={dateFrom} setDateFrom={setDateFrom} dateTo={dateTo} setDateTo={setDateTo}
   hasActiveFilters={hasActiveFilters} onClearFilters={onClearFilters}
  />}
  {error&&<ErrorBanner message={error} onRetry={onRetry}/>}
  {loading?<SkeletonRows rows={5}/>:slice.length>0?<>
   <div className="card table-card">
    <div className="dtable-wrap">
     <table className="dtbl">
      <colgroup>{columns.map(c=><col key={c.key} style={{width:c.width}}/>)}</colgroup>
      <thead>
       <tr>{columns.map(c=>{
        const al=c.align||'left'
        return <th key={c.key} className={`al-${al}`}>
         {c.sortable?<button type="button" className={`sort-btn al-${al}`} onClick={()=>toggleSort(c.key)}>
          <span>{c.label}</span>
          <span className={'sort-ind'+(sortCol===c.key?' on':'')}>{sortCol===c.key?(sortDir==='asc'?'↑':'↓'):<Icon name="sort" size={12}/>}</span>
         </button>:c.label}
        </th>
       })}</tr>
      </thead>
      <tbody>{slice.map(r=><tr key={rowKey(r)}>
       {columns.map(c=><td key={c.key} className={`al-${c.align||'left'}`}>{c.render(r)}</td>)}
      </tr>)}</tbody>
     </table>
    </div>
    {renderMobileCard&&<div className="mcards">{slice.map(r=>renderMobileCard(r))}</div>}
   </div>
   <Pagination page={safePage} totalPages={totalPages} totalRows={sorted.length} pageSize={pageSize} onPageChange={setPage}/>
  </>:<EmptyState t={emptyText} actionLabel={emptyActionLabel} onAction={onEmptyAction}/>}
 </div>
}
