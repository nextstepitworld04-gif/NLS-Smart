export function ToastList({toasts=[],onDismiss}){
 return <div className="toasts" role="status" aria-live="polite">
  {toasts.map(t=><div key={t.id} className="toast">
   <span>{t.m}</span>
   {t.actionLabel&&t.onAction&&<button type="button" className="toast-act" onClick={()=>{t.onAction();onDismiss?.(t.id)}}>{t.actionLabel}</button>}
  </div>)}
 </div>
}
