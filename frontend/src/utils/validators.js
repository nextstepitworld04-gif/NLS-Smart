export const PHONE_RE=/^[0-9]{10}$/
export const AADHAR_RE=/^[0-9]{12}$/
export const PAN_RE=/^[A-Z]{5}[0-9]{4}[A-Z]$/
export const PINCODE_RE=/^[0-9]{6}$/
export const EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidPhone(v){return PHONE_RE.test(String(v||'').trim())}
export function isValidAadhar(v){return AADHAR_RE.test(String(v||'').trim())}
export function isValidPan(v){return PAN_RE.test(String(v||'').trim())}
export function isValidPincode(v){return PINCODE_RE.test(String(v||'').trim())}
export function isValidEmail(v){return EMAIL_RE.test(String(v||'').trim())}

export function isValidMark(v){
 if(v===''||v==null)return true
 const n=Number(v)
 return !Number.isNaN(n)&&n>=0&&n<=150
}

export function validateField(f,val){
 const v=String(val??'').trim()
 if(f.req&&!v)return `${f.l} is required`
 if(!v)return ''
 if(f.p&&!new RegExp(`^(?:${f.p})$`).test(v))return f.hint||`Enter a valid ${f.l.toLowerCase()}`
 if(f.t==='email'&&!isValidEmail(v))return 'Enter a valid email address'
 if(f.t==='number'){
  const num=Number(v)
  if(Number.isNaN(num)||num<0||(f.max!=null&&num>f.max))return f.max!=null?`Enter a value between 0 and ${f.max}`:'Enter a valid non-negative number'
 }
 return ''
}
