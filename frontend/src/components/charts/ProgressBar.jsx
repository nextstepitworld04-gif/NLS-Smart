export function ProgressBar({value=0,gold=false,className=''}){
 return <div className={`ft ${className}`.trim()}><i className={gold?'gold':''} style={{width:`${Math.max(0,Math.min(100,value))}%`}}/></div>
}
