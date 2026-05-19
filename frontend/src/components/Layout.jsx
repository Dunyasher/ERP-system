import { Outlet, Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth, useAppDispatch } from '../store/hooks';
import { logout } from '../store/slices/authSlice';
import api from '../utils/api';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  GraduationCap,
  FileText,
  DollarSign,
  Settings,
  UserCircle,
  LogOut,
  Menu,
  X,
  TrendingDown,
  School,
  Calendar,
  UserPlus,
  UserCheck,
  MessageSquare,
  ChevronRight,
  ChevronDown,
  Bell,
  Fingerprint,
  Camera,
  Scan,
  Circle,
  TrendingUp
} from 'lucide-react';
import { useState, useEffect } from 'react';

const Layout = () => {
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  
  const handleLogout = () => {
    dispatch(logout());
  };
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openSubmenus, setOpenSubmenus] = useState({});
  const [sidebarVisibility, setSidebarVisibility] = useState(() => {
    const stored = typeof window !== 'undefined' ? window.localStorage.getItem('sidebarVisibility') : null;
    return stored
      ? JSON.parse(stored)
      : {
          Dashboard: true,
          Students: true,
          Teachers: true,
          Classes: true,
          Messages: true,
        };
  });

  const getSidebarOptionLabel = () => {
    try {
      const gs = localStorage.getItem('adminGeneralSettings');
      if (gs) {
        const parsed = JSON.parse(gs);
        return parsed?.sidebarOptionName?.trim() || null;
      }
    } catch (e) {}
    return null;
  };

  const [sidebarOptionLabel, setSidebarOptionLabel] = useState(getSidebarOptionLabel);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('sidebarVisibility', JSON.stringify(sidebarVisibility));
    }
  }, [sidebarVisibility]);

  useEffect(() => {
    const handleSidebarVisibilityUpdate = () => {
      if (typeof window !== 'undefined') {
        const stored = window.localStorage.getItem('sidebarVisibility');
        if (stored) {
          try {
            setSidebarVisibility(JSON.parse(stored));
          } catch (error) {
            console.error('Failed to parse sidebar visibility settings', error);
          }
        }
      }
    };

    const handleSidebarConfigUpdate = () => {
      setSidebarOptionLabel(getSidebarOptionLabel());
    };

    window.addEventListener('sidebarVisibilityUpdated', handleSidebarVisibilityUpdate);
    window.addEventListener('sidebarConfigUpdated', handleSidebarConfigUpdate);
    return () => window.removeEventListener('sidebarVisibilityUpdated', handleSidebarVisibilityUpdate);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = window.localStorage.getItem('sidebarVisibility');
      if (stored) {
        try {
          setSidebarVisibility(JSON.parse(stored));
        } catch (error) {
          console.error('Failed to parse sidebar visibility settings', error);
        }
      }
    }
  }, [location.pathname]);



  // Define submenus (Settings has submenu with Institute)
  const submenus = {
    'Settings': [
      { name: 'General Settings', path: '/admin/settings', icon: Settings },
      { name: 'Fee Settings', path: '/admin/fee-settings', icon: DollarSign },
      { name: 'Institute Types', path: '/admin/institute-types', icon: School },
      ...(sidebarOptionLabel ? [{ name: sidebarOptionLabel, path: '/admin/settings/sidebar-option', icon: FileText }] : []),
    ],
  };

  const adminMenu = [
    { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard, hasSubmenu: false },
    { name: 'Students', path: '/admin/students', icon: FileText, hasSubmenu: false },
    { name: 'Teachers', path: '/admin/teachers', icon: Users, hasSubmenu: false },
    { name: 'Classes', path: '/admin/classes', icon: BookOpen, hasSubmenu: false },
    { name: 'Attendance', path: '/admin/attendance', icon: Calendar, hasSubmenu: false },
    { name: 'Settings', path: '/admin/settings', icon: Settings, hasSubmenu: true },
    { name: 'Messages', path: '/admin/messages', icon: MessageSquare, hasSubmenu: false },
  ];

  const superAdminMenu = [
    { name: 'Dashboard', path: '/super_admin/dashboard', icon: LayoutDashboard },
    { name: 'Colleges', path: '/admin/settings', icon: School },
    { name: 'All Students', path: '/admin/students', icon: Users },
    { name: 'All Courses', path: '/admin/courses', icon: BookOpen },
    { name: 'Expenses', path: '/admin/expenses', icon: TrendingDown },
    { name: 'Settings', path: '/admin/settings', icon: Settings },
  ];

  const teacherMenu = [
    { name: 'Dashboard', path: '/teacher/dashboard', icon: LayoutDashboard },
    { name: 'My Courses', path: '/teacher/courses', icon: BookOpen },
    { name: 'My Students', path: '/teacher/students', icon: Users },
    { name: 'Attendance', path: '/teacher/attendance', icon: FileText },
  ];

  const studentMenu = [
    { name: 'Dashboard', path: '/student/dashboard', icon: LayoutDashboard },
    { name: 'My Courses', path: '/student/courses', icon: BookOpen },
    { name: 'My Fees', path: '/student/fees', icon: DollarSign },
    { name: 'Attendance', path: '/student/attendance', icon: FileText },
  ];

  const accountantMenu = [
    { name: 'Dashboard', path: '/accountant/dashboard', icon: LayoutDashboard },
    { name: 'Accountant Settings', path: '/admin/accountant-settings', icon: Settings },
    { name: 'Expenses', path: '/admin/expenses', icon: TrendingDown },
    { name: 'Admissions', path: '/accountant/students', icon: Users },
    { name: 'Fees Overview', path: '/admin/fees/overview', icon: DollarSign },
    { name: 'Monthly Payments', path: '/accountant/monthly-payments', icon: Calendar },
    { name: 'Payment Records', path: '/accountant/payment-records', icon: FileText },
  ];

  const menu = user?.role === 'super_admin'
    ? superAdminMenu
    : user?.role === 'admin' 
    ? adminMenu 
    : user?.role === 'teacher' 
    ? teacherMenu 
    : user?.role === 'accountant'
    ? accountantMenu
    : studentMenu;

  const visibleMenu = menu.filter(item => sidebarVisibility[item.name] !== false);

  const { data: unreadNotif } = useQuery({
    queryKey: ['unreadNotifications'],
    queryFn: () => api.get('/notifications/unread/count').then((r) => r.data),
    refetchInterval: 60000,
    retry: false
  });
  const unreadCount = unreadNotif?.count ?? 0;

  const instituteName = (() => {
    try {
      const gs = localStorage.getItem('adminGeneralSettings');
      if (gs) {
        const parsed = JSON.parse(gs);
        if (parsed?.schoolName) return parsed.schoolName;
      }
    } catch (e) {}
    return user?.collegeId?.name || 'Education ERP';
  })();
  const roleLabel = user?.role === 'super_admin' ? 'Super Admin' : user?.role === 'admin' ? 'Admin Dashboard' : user?.role === 'teacher' ? 'Teacher Portal' : user?.role === 'accountant' ? 'Accountant Portal' : 'Student Portal';

  const toggleSubmenu = (menuName) => {
    setOpenSubmenus(prev => ({
      ...prev,
      [menuName]: !prev[menuName]
    }));
  };

  // Auto-open submenu if current path matches a submenu item
  useEffect(() => {
    const currentPath = location.pathname;
    Object.keys(submenus).forEach(menuName => {
      const hasActiveSubmenu = submenus[menuName].some(subItem => 
        currentPath === subItem.path || currentPath.startsWith(subItem.path + '/')
      );
      if (hasActiveSubmenu && !openSubmenus[menuName]) {
        setOpenSubmenus(prev => ({ ...prev, [menuName]: true }));
      }
    });
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Mobile sidebar toggle */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200 shadow-sm p-4 flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Education ERP</h1>
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 hover:bg-gray-100 text-gray-600 rounded-lg"
        >
          {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 z-40 h-screen w-72 bg-gray-100 border-r border-gray-200 shadow-xl transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-full flex flex-col">
          {/* Sidebar Header Brand */}
          <div className="flex items-center gap-4 px-6 py-5 border-b border-gray-200 shrink-0">
            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
              <School size={26} className="text-blue-600" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xl font-bold text-gray-900 leading-tight truncate block w-full">{instituteName}</span>
              <span className="text-sm text-gray-500 truncate block w-full">{roleLabel}</span>
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto pt-4">
            <ul className="py-2">
              {visibleMenu.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
                const isSubmenuOpen = openSubmenus[item.name];
                const submenuItems = submenus[item.name] || [];
                const hasActiveSubmenu = submenuItems.some(subItem => 
                  location.pathname === subItem.path || location.pathname.startsWith(subItem.path + '/')
                );
                const isHighlighted = isActive || hasActiveSubmenu;

                return (
                  <li key={item.path} className="mb-1">
                    {item.hasSubmenu ? (
                      <>
                        <button
                          onClick={() => toggleSubmenu(item.name)}
                          className={`w-full flex items-center justify-between px-5 py-3.5 rounded-lg mx-2 transition-all ${
                            isHighlighted
                              ? 'bg-blue-50 text-blue-700 font-medium'
                              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <Icon size={20} className="flex-shrink-0" />
                            <span className="font-medium text-sm">{item.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {item.badge && (
                              <span className="bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 px-1 flex items-center justify-center flex-shrink-0">
                                {item.badge}
                              </span>
                            )}
                            <ChevronRight size={18} className="flex-shrink-0 opacity-70" />
                          </div>
                        </button>
                        {isSubmenuOpen && submenuItems.length > 0 && (
                          <ul className="py-1 mt-1 space-y-1">
                            {submenuItems.map((subItem) => {
                              const SubIcon = subItem.icon;
                              const isSubActive = location.pathname === subItem.path || location.pathname.startsWith(subItem.path + '/');
                              return (
                                <li key={subItem.path}>
                                  <Link
                                    to={subItem.path}
                                    onClick={() => setSidebarOpen(false)}
                                    className={`flex items-center gap-3 px-5 py-2.5 pl-12 mx-2 rounded-lg transition-all ${
                                      isSubActive
                                        ? 'text-blue-700 bg-blue-50 font-medium'
                                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                                    }`}
                                  >
                                    <SubIcon size={14} className="flex-shrink-0" />
                                    <span className="text-sm font-medium">{subItem.name}</span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </>
                    ) : (
                      <Link
                        to={item.path}
                        onClick={() => setSidebarOpen(false)}
                        className={`flex items-center justify-between px-5 py-3.5 rounded-lg mx-2 transition-all w-[calc(100%-1rem)] ${
                          isActive
                            ? 'bg-blue-50 text-blue-700 font-medium'
                            : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Icon size={20} className="flex-shrink-0" />
                          <span className="font-medium text-sm">{item.name}</span>
                        </div>
                        {item.badge && (
                          <span className="bg-red-500 text-white text-xs font-bold rounded-full min-w-[20px] h-5 px-1 flex items-center justify-center flex-shrink-0">
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    )}
                  </li>
                );
              })}
              {/* Logout at bottom */}
              <li className="mt-4 pt-4 border-t border-gray-200 px-2">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-5 py-3.5 text-gray-600 rounded-lg hover:bg-gray-50 hover:text-gray-900 transition-all"
                >
                  <LogOut size={20} className="flex-shrink-0" />
                  <span className="font-medium text-sm">Logout</span>
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </aside>

      {/* Main content area (top header + content) */}
      <div className="lg:ml-72 flex flex-col min-h-screen pt-14 lg:pt-0">
        {/* Top header bar - desktop */}
        <header className="hidden lg:flex items-center justify-end px-6 py-4 bg-white border-b border-gray-200 shadow-sm flex-shrink-0">
          <div className="flex items-center gap-4">
            <Link
              to="/admin/settings"
              className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              title="Notifications"
            >
              <Bell size={22} />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-xs font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
          </div>
        </header>
        <main className="flex-1 p-2 xs:p-3 sm:p-4 md:p-6 pt-4 lg:pt-6">
          <Outlet />
        </main>
      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
};

export default Layout;

