import {Button} from '../ui/Button'
import {SearchInput} from './SearchInput'

export function Toolbar({
 q,setQ,chips=[],chip,setChip,placeholder='Search name or phone',
 filters=[],dateFrom,setDateFrom,dateTo,setDateTo,hasActiveFilters,onClearFilters
}){
 return <div className="toolbar-wrap">
  {(setQ||filters.length>0||setDateFrom)&&<div className="filter-bar">
   {setQ&&<div className="fctl fctl-search">
    <span className="fctl-lbl">Search</span>
    <SearchInput value={q} onChange={setQ} placeholder={placeholder}/>
   </div>}
   {filters.map(f=><label key={f.key} className="fctl">
    <span className="fctl-lbl">{f.label}</span>
    <select value={f.value} onChange={e=>f.onChange(e.target.value)} aria-label={f.label}>
     <option value="">All</option>
     {f.options.map(o=>{
      const v=typeof o==='object'?o.v:o,l=typeof o==='object'?o.l:o
      return <option key={v} value={v}>{l}</option>
     })}
    </select>
   </label>)}
   {setDateFrom&&<label className="fctl">
    <span className="fctl-lbl">From</span>
    <input type="date" className={dateFrom?'':'is-empty'} value={dateFrom} onChange={e=>setDateFrom(e.target.value)} aria-label="From date"/>
   </label>}
   {setDateTo&&<label className="fctl">
    <span className="fctl-lbl">To</span>
    <input type="date" className={dateTo?'':'is-empty'} value={dateTo} onChange={e=>setDateTo(e.target.value)} aria-label="To date"/>
   </label>}
   {hasActiveFilters&&onClearFilters&&<Button variant="ghost" size="sm" className="fclear" onClick={onClearFilters}>Clear all</Button>}
  </div>}
  {chips.length>0&&<div className="chips">{chips.map(c=><button key={c} type="button" className={'chip '+(c===chip?'on':'')} onClick={()=>setChip(c)}>{c}</button>)}</div>}
 </div>
}
