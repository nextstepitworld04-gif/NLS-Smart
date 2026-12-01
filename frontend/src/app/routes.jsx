import {Navigate,Route,Routes} from 'react-router-dom'
import {NAV} from '../config/roles'
import {useRole} from '../hooks/useRole'
import DashboardPage from '../features/dashboard/DashboardPage'
import MobilizationPage from '../features/mobilization/MobilizationPage'
import EnrollmentPage from '../features/enrollment/EnrollmentPage'
import TrainingPage from '../features/training/TrainingPage'
import PlacementPage from '../features/placement/PlacementPage'
import SetupPage from '../features/setup/SetupPage'
import {EducationDashboardPage,EducationEditStudentPage,EducationNewStudentPage,EducationStudentDetailPage,EducationStudentsPage} from '../features/education'
import {ProtectedRoute} from './ProtectedRoute'

const PAGE_MAP={
 '/app':DashboardPage,
 '/app/mobilization':MobilizationPage,
 '/app/enrollment':EnrollmentPage,
 '/app/training':TrainingPage,
 '/app/placement':PlacementPage,
 '/app/setup':SetupPage
}

export function AppRoutes(){
 const {role}=useRole()
 const allowed=NAV[role]||[]
 return <Routes>
  {allowed.map(([path])=>{
   const Comp=PAGE_MAP[path]
   const el=<ProtectedRoute path={path}><Comp/></ProtectedRoute>
   return path==='/app'
    ?<Route key={path} index element={el}/>
    :<Route key={path} path={path.slice(5)} element={el}/>
  })}
  <Route path="*" element={<Navigate to="/app" replace/>}/>
 </Routes>
}

export function EducationRoutes(){
 return <Routes>
  <Route index element={<EducationDashboardPage/>}/>
  <Route path="students" element={<EducationStudentsPage/>}/>
  <Route path="students/new" element={<EducationNewStudentPage/>}/>
  <Route path="students/:id" element={<EducationStudentDetailPage/>}/>
  <Route path="students/:id/edit" element={<EducationEditStudentPage/>}/>
  <Route path="*" element={<Navigate to="/education" replace/>}/>
 </Routes>
}
