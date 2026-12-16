import {lazy,Suspense} from 'react'
import {Navigate,Route,Routes} from 'react-router-dom'
import {PageLoader} from '../components/ui'
import {canAccessEducation,canEditEducation,NAV} from '../config/roles'
import {useRole} from '../hooks/useRole'
import {ProtectedRoute} from './ProtectedRoute'

const DashboardPage=lazy(()=>import('../features/dashboard/DashboardPage'))
const MobilizationPage=lazy(()=>import('../features/mobilization/MobilizationPage'))
const EnrollmentPage=lazy(()=>import('../features/enrollment/EnrollmentPage'))
const TrainingPage=lazy(()=>import('../features/training/TrainingPage'))
const PlacementPage=lazy(()=>import('../features/placement/PlacementPage'))
const SetupPage=lazy(()=>import('../features/setup/SetupPage'))

const EducationDashboardPage=lazy(()=>import('../features/education/EducationDashboardPage'))
const EducationStudentsPage=lazy(()=>import('../features/education/EducationStudentsPage'))
const EducationNewStudentPage=lazy(()=>import('../features/education/EducationNewStudentPage'))
const EducationStudentDetailPage=lazy(()=>import('../features/education/EducationStudentDetailPage'))
const EducationEditStudentPage=lazy(()=>import('../features/education/EducationEditStudentPage'))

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
 return <Suspense fallback={<PageLoader label="Loading page..."/>}>
  <Routes>
   {allowed.map(([path])=>{
    const Comp=PAGE_MAP[path]
    const el=<ProtectedRoute path={path}><Comp/></ProtectedRoute>
    return path==='/app'
     ?<Route key={path} index element={el}/>
     :<Route key={path} path={path.slice(5)} element={el}/>
   })}
   <Route path="*" element={<Navigate to="/app" replace/>}/>
  </Routes>
 </Suspense>
}

export function EducationRoutes(){
 const {role}=useRole()
 if(!canAccessEducation(role))return <Navigate to="/app" replace/>
 const canEdit=canEditEducation(role)
 return <Suspense fallback={<PageLoader label="Loading education module..."/>}>
  <Routes>
   <Route index element={<EducationDashboardPage/>}/>
   <Route path="students" element={<EducationStudentsPage/>}/>
   <Route path="students/new" element={canEdit?<EducationNewStudentPage/>:<Navigate to="/education/students" replace/>}/>
   <Route path="students/:id" element={<EducationStudentDetailPage/>}/>
   <Route path="students/:id/edit" element={canEdit?<EducationEditStudentPage/>:<Navigate to="/education/students" replace/>}/>
   <Route path="*" element={<Navigate to="/education" replace/>}/>
  </Routes>
 </Suspense>
}
