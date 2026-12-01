import {Button} from '../ui/Button'
import {Icon} from '../ui/Icon'

export function Pagination({page,totalPages,totalRows,pageSize,onPageChange}){
 if(totalRows<=pageSize)return null
 const start=(page-1)*pageSize+1
 const end=Math.min(page*pageSize,totalRows)
 return <div className="pager">
  <span className="mu">Showing {start}–{end} of {totalRows}</span>
  <div className="pager-btns">
   <Button variant="secondary" size="sm" disabled={page<=1} onClick={()=>onPageChange(page-1)} aria-label="Previous page"><Icon name="chevLeft" size={14}/> Prev</Button>
   <span className="pager-num">Page {page} / {totalPages}</span>
   <Button variant="secondary" size="sm" disabled={page>=totalPages} onClick={()=>onPageChange(page+1)} aria-label="Next page">Next <Icon name="chevRight" size={14}/></Button>
  </div>
 </div>
}
