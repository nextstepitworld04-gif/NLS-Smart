import {Button} from './Button'
import {Modal} from './Modal'

export function ConfirmDialog({
 title,
 message,
 detail,
 confirmLabel='Delete',
 confirmVariant='danger',
 secondaryLabel,
 onSecondary,
 cancelLabel='Cancel',
 onConfirm,
 onCancel
}){
 return <Modal
  title={title}
  onClose={onCancel}
  footer={<>
   <Button variant="secondary" size="md" onClick={onCancel}>{cancelLabel}</Button>
   {secondaryLabel&&onSecondary&&<Button variant="secondary" size="md" onClick={onSecondary}>{secondaryLabel}</Button>}
   {onConfirm&&<Button variant={confirmVariant} size="md" onClick={onConfirm}>{confirmLabel}</Button>}
  </>}
 >
  <p>{message}</p>
  {detail&&<p className="mu" style={{marginTop:8}}>{detail}</p>}
 </Modal>
}
