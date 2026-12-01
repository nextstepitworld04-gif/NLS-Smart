export function exportCSV(name,rows){
 if(!rows.length)return
 const h=Object.keys(rows[0])
 const q=v=>`"${String(v??'').replace(/"/g,'""')}"`
 const t=[h.map(q).join(','),...rows.map(r=>h.map(k=>q(r[k])).join(','))].join('\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([t],{type:'text/csv'}))
 a.download=`${name}.csv`
 a.click()
}
