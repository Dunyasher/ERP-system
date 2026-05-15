import React from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../utils/api';
import { 
  Building2, 
  Users, 
  DollarSign, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  CreditCard,
  BarChart3,
  PieChart,
  Activity,
  Settings,
  Eye
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface DashboardData {
  overview: {
    totalColleges: number;
    activeColleges: number;
    trialColleges: number;
    expiredColleges: number;
    blockedColleges: number;
  };
  admins: {
    total: number;
    active: number;
  };
  systemStats: {
    totalStudents: number;
    totalTeachers: number;
    totalCourses: number;
    totalExpenses: number;
  };
  revenue: {
    thisMonth: number;
    lastMonth: number;
  };
  subscriptions: {
    byPlan: {
      free: number;
      basic: number;
      premium: number;
      enterprise: number;
    };
    expiring: Array<{
      id: string;
      name: string;
      plan: string;
      daysRemaining: number;
    }>;
  };
  alerts: {
    expiringSubscriptions: number;
    blockedColleges: number;
    blockedAdmins: number;
  };
  recentActivity: {
    newColleges: Array<{
      id: string;
      name: string;
      type: string;
      createdAt: string;
    }>;
  };
}

const SuperAdminDashboard: React.FC = () => {
  const navigate = useNavigate();

  const { data: dashboardData, isLoading } = useQuery<DashboardData>({
    queryKey: ['superAdminDashboard'],
    queryFn: async () => {
      const response = await api.get('/super-admin/dashboard');
      return response.data;
    }
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  const { overview, admins, systemStats, revenue, subscriptions, alerts, recentActivity } = dashboardData || {} as DashboardData;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Super Admin Dashboard
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            Complete system overview and management
          </p>
        </div>
        <button
          onClick={() => navigate('/admin/settings')}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg flex items-center gap-2 hover:bg-primary-700"
        >
          <Settings className="w-5 h-5" />
          Manage System
        </button>
      </div>

      {/* Alerts */}
      {alerts && (alerts.expiringSubscriptions > 0 || alerts.blockedColleges > 0 || alerts.blockedAdmins > 0) && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border-l-4 border-yellow-400 p-4 rounded">
          <div className="flex items-center">
            <AlertTriangle className="w-5 h-5 text-yellow-400 mr-2" />
            <div>
              <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                System Alerts
              </p>
              <ul className="mt-1 text-sm text-yellow-700 dark:text-yellow-300">
                {alerts.expiringSubscriptions > 0 && (
                  <li>• {alerts.expiringSubscriptions} subscription(s) expiring soon</li>
                )}
                {alerts.blockedColleges > 0 && (
                  <li>• {alerts.blockedColleges} college(s) blocked</li>
                )}
                {alerts.blockedAdmins > 0 && (
                  <li>• {alerts.blockedAdmins} admin(s) blocked</li>
                )}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <div className="p-6 rounded-xl shadow-sm bg-gradient-to-br from-blue-500 to-blue-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-100">Total Colleges</p>
              <p className="text-3xl font-bold mt-2">{overview?.totalColleges || 0}</p>
            </div>
            <Building2 className="w-8 h-8 text-blue-200" />
          </div>
        </div>

        <div className="p-6 rounded-xl shadow-sm bg-gradient-to-br from-green-500 to-green-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-100">Active Colleges</p>
              <p className="text-3xl font-bold mt-2">{overview?.activeColleges || 0}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-green-200" />
          </div>
        </div>

        <div className="p-6 rounded-xl shadow-sm bg-gradient-to-br from-purple-500 to-purple-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-purple-100">Total Admins</p>
              <p className="text-3xl font-bold mt-2">{admins?.total || 0}</p>
            </div>
            <Users className="w-8 h-8 text-purple-200" />
          </div>
        </div>

        <div className="p-6 rounded-xl shadow-sm bg-gradient-to-br from-orange-500 to-orange-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-orange-100">Monthly Revenue</p>
              <p className="text-3xl font-bold mt-2">{formatCurrency(revenue?.thisMonth || 0)}</p>
            </div>
            <DollarSign className="w-8 h-8 text-orange-200" />
          </div>
        </div>

        <div className="p-6 rounded-xl shadow-sm bg-gradient-to-br from-indigo-500 to-indigo-600 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-indigo-100">Total Students</p>
              <p className="text-3xl font-bold mt-2">{systemStats?.totalStudents || 0}</p>
            </div>
            <Activity className="w-8 h-8 text-indigo-200" />
          </div>
        </div>
      </div>

      {/* System Statistics */}
      <div className="p-6 rounded-xl shadow-sm bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-700">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-primary-600" />
          System Statistics
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
            <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Total Students</p>
            <p className="text-2xl font-bold text-blue-900 dark:text-blue-300 mt-1">
              {systemStats?.totalStudents || 0}
            </p>
          </div>
          <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg">
            <p className="text-sm font-medium text-green-600 dark:text-green-400">Total Teachers</p>
            <p className="text-2xl font-bold text-green-900 dark:text-green-300 mt-1">
              {systemStats?.totalTeachers || 0}
            </p>
          </div>
          <div className="bg-purple-50 dark:bg-purple-900/20 p-4 rounded-lg">
            <p className="text-sm font-medium text-purple-600 dark:text-purple-400">Total Courses</p>
            <p className="text-2xl font-bold text-purple-900 dark:text-purple-300 mt-1">
              {systemStats?.totalCourses || 0}
            </p>
          </div>
          <div className="bg-orange-50 dark:bg-orange-900/20 p-4 rounded-lg">
            <p className="text-sm font-medium text-orange-600 dark:text-orange-400">Total Expenses</p>
            <p className="text-2xl font-bold text-orange-900 dark:text-orange-300 mt-1">
              {systemStats?.totalExpenses || 0}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminDashboard;
