const THEME_KEY='nj_theme'

export function getStoredTheme(){
 try{return localStorage.getItem(THEME_KEY)||'light'}catch(e){return 'light'}
}

export function setStoredTheme(theme){
 try{localStorage.setItem(THEME_KEY,theme)}catch(e){}
}
