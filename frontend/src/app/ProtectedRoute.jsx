import {Navigate} from 'react-router-dom'
import {canAccessRoute} from '../config/roles'
import {useRole} from '../hooks/useRole'

export function ProtectedRoute({path,children}){
 const {role}=useRole()
 if(!canAccessRoute(role,path))return <Navigate to="/app" replace/>
 return children
}
