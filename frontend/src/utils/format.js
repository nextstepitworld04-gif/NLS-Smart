export function cleanObject(o){
 return Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v===''?null:v]))
}

export function formatCurrency(val){
 if(val==null||val==='')return '–'
 return `₹${Number(val).toLocaleString('en-IN')}`
}

export function getCandidateStage(c){
 if(c.placement?.status==='Placed')return ['Placed','ok',4]
 if(c.training){
  const tone=c.training.status==='Dropped'?'er':c.training.status==='Completed'?'ok':'wa'
  return [c.training.status,tone,3]
 }
 if(c.enrollment)return ['Enrolled','bl',2]
 if(c.interested_join==='Yes')return ['Interested','bl',1]
 return ['Mobilized','',1]
}
