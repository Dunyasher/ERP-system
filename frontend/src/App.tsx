import React, { useEffect, useState, lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth, useAppDispatch } from './store/hooks';
import { checkAuth } from './store/slices/authSlice';
import Login from './pages/Login';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';

// Lazy load all routes
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const SuperAdminDashboard = lazy(() => import('./pages/superAdmin/Dashboard'));
const TeacherDashboard = lazy(() => import('./pages/teacher/Dashboard'));
const AccountantDashboard = lazy(() => import('./pages/accountant/Dashboard'));
const StudentDashboard = lazy(() => import('./pages/student/Dashboard'));
const StudentAttendance = lazy(() => import('./pages/student/Attendance'));
const StudentFees = lazy(() => import('./pages/student/Fees'));
const MonthlyPayments = lazy(() => import('./pages/accountant/MonthlyPayments'));
const PaymentRecords = lazy(() => import('./pages/accountant/PaymentRecords'));
const FeeManagement = lazy(() => import('./pages/admin/FeeManagement'));
const ExpenseManagement = lazy(() => import('./pages/admin/ExpenseManagement'));
const DailyExpenseReport = lazy(() => import('./pages/admin/DailyExpenseReport'));
const Students = lazy(() => import('./pages/admin/Students'));
const StudentFeeHistory = lazy(() => import('./pages/admin/StudentFeeHistory'));
const StudentDetails = lazy(() => import('./pages/admin/StudentDetails'));
const NewAdmission = lazy(() => import('./pages/admin/NewAdmission'));
const StudentPromotion = lazy(() => import('./pages/admin/StudentPromotion'));
const Teachers = lazy(() => import('./pages/admin/Teachers'));
const StaffManagement = lazy(() => import('./pages/admin/StaffManagement'));
const AccountantManagement = lazy(() => import('./pages/admin/AccountantManagement'));
const Courses = lazy(() => import('./pages/admin/Courses'));
const Reports = lazy(() => import('./pages/admin/Reports'));
const AccountsSummaryReport = lazy(() => import('./pages/admin/AccountsSummaryReport'));
const DateReport = lazy(() => import('./pages/admin/DateReport'));
const Classes = lazy(() => import('./pages/admin/Classes'));
const Categories = lazy(() => import('./pages/admin/Categories'));
const InstituteTypes = lazy(() => import('./pages/admin/InstituteTypes'));
const ManageAttendance = lazy(() => import('./pages/admin/ManageAttendance'));
const ManualAttendance = lazy(() => import('./pages/admin/ManualAttendance'));
const StaffAttendance = lazy(() => import('./pages/admin/StaffAttendance'));
const AttendanceReports = lazy(() => import('./pages/admin/AttendanceReports'));
const CardScanner = lazy(() => import('./pages/admin/CardScanner'));
const FaceScan = lazy(() => import('./pages/admin/FaceScan'));
const FingerprintScan = lazy(() => import('./pages/admin/FingerprintScan'));
const OnlineClasses = lazy(() => import('./pages/admin/OnlineClasses'));
const IDCardMenu = lazy(() => import('./pages/admin/IDCardMenu'));
const PrintIDCards = lazy(() => import('./pages/admin/PrintIDCards'));
const PrintStaffCards = lazy(() => import('./pages/admin/PrintStaffCards'));
const IDCardSettings = lazy(() => import('./pages/admin/IDCardSettings'));
const PublicMessages = lazy(() => import('./pages/admin/PublicMessages'));
const StudentFeePayment = lazy(() => import('./pages/admin/StudentFeePayment'));
const StudentFeesOverview = lazy(() => import('./pages/admin/StudentFeesOverview'));
const FeeReceipt = lazy(() => import('./pages/admin/FeeReceipt'));
const Settings = lazy(() => import('./pages/admin/Settings'));
const AccountantSettings = lazy(() => import('./pages/admin/AccountantSettings'));

const RouteLoader: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
      <p className="text-gray-600 dark:text-gray-400">Loading...</p>
    </div>
  </div>
);

const AppRoutes: React.FC = () => {
  const { user, loading } = useAuth();
  const dispatch = useAppDispatch();
  const [forceRender, setForceRender] = useState(false);

  useEffect(() => {
    dispatch(checkAuth());
    const timeoutId = setTimeout(() => setForceRender(true), 1500);
    return () => clearTimeout(timeoutId);
  }, [dispatch]);

  if (loading && !forceRender && localStorage.getItem('token')) {
    return <RouteLoader />;
  }

  const getDashboardPath = (role: string) => {
    switch(role) {
      case 'super_admin': return '/super_admin/dashboard';
      case 'admin': return '/admin/dashboard';
      case 'teacher': return '/teacher/dashboard';
      case 'accountant': return '/accountant/dashboard';
      case 'student': return '/student/dashboard';
      default: return '/login';
    }
  };

  return (
    <Routes>
      <Route path="/login" element={!user ? <Login /> : <Navigate to={getDashboardPath(user.role)} />} />
      
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/super_admin/dashboard" element={<ProtectedRoute allowedRoles={['super_admin']}><Suspense fallback={<RouteLoader />}><SuperAdminDashboard /></Suspense></ProtectedRoute>} />
        <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin', 'super_admin']}><Suspense fallback={<RouteLoader />}><AdminDashboard /></Suspense></ProtectedRoute>} />
        <Route path="/admin/students" element={<ProtectedRoute allowedRoles={['admin', 'super_admin', 'accountant']}><Suspense fallback={<RouteLoader />}><Students /></Suspense></ProtectedRoute>} />
        <Route path="/admin/students/new" element={<ProtectedRoute allowedRoles={['admin', 'super_admin', 'accountant']}><Suspense fallback={<RouteLoader />}><NewAdmission /></Suspense></ProtectedRoute>} />
        <Route path="/admin/students/:id/details" element={<ProtectedRoute allowedRoles={['admin', 'super_admin', 'accountant']}><Suspense fallback={<RouteLoader />}><StudentDetails /></Suspense></ProtectedRoute>} />
        <Route path="/admin/teachers" element={<ProtectedRoute allowedRoles={['admin', 'super_admin']}><Suspense fallback={<RouteLoader />}><Teachers /></Suspense></ProtectedRoute>} />
        <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['admin', 'super_admin']}><Suspense fallback={<RouteLoader />}><Settings /></Suspense></ProtectedRoute>} />
        
        {/* Accountant Routes */}
        <Route path="/accountant/dashboard" element={<ProtectedRoute allowedRoles={['accountant']}><Suspense fallback={<RouteLoader />}><AccountantDashboard /></Suspense></ProtectedRoute>} />
        
        {/* Student Routes */}
        <Route path="/student/dashboard" element={<ProtectedRoute allowedRoles={['student']}><Suspense fallback={<RouteLoader />}><StudentDashboard /></Suspense></ProtectedRoute>} />
      </Route>
      
      <Route path="/" element={<Navigate to={user ? getDashboardPath(user.role) : '/login'} />} />
    </Routes>
  );
}

const App: React.FC = () => {
  return <AppRoutes />;
}

export default App;
