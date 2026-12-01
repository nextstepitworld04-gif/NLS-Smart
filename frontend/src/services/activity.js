import {readDb} from './mockDb'

export async function list(filters={}){
 const db=readDb()
 let rows=db.activity||[]
 if(filters.user_id)rows=rows.filter(a=>a.user_id===filters.user_id)
 if(filters.action)rows=rows.filter(a=>a.action===filters.action)
 return {data:rows,error:null}
}
