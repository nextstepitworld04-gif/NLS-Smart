export function Button({variant='primary',size='md',className='',children,type='button',...rest}){
 return <button type={type} className={`ui-btn ui-btn-${variant} ui-btn-${size} ${className}`.trim()} {...rest}>{children}</button>
}
