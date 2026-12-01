import {useApp} from '../app/AppProviders'
import {PERMISSIONS,ROLE_LABEL} from '../config/roles'

export function useRole(){
 const {role,setRole,profile}=useApp()
 return {
  role,
  setRole,
  profile,
  label:ROLE_LABEL[role]||role,
  permissions:PERMISSIONS[role]||{}
 }
}
