export const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

export function formatDate(d){
 if(!d)return '–'
 const x=new Date(d)
 if(Number.isNaN(x.getTime()))return '–'
 return `${String(x.getDate()).padStart(2,'0')}-${MONTHS[x.getMonth()]}-${x.getFullYear()}`
}

export function formatMonth(d){
 if(!d)return '–'
 const x=new Date(d)
 if(Number.isNaN(x.getTime()))return '–'
 return `${MONTHS[x.getMonth()]}-${x.getFullYear()}`
}

export function todayISO(){
 return new Date().toISOString().slice(0,10)
}
