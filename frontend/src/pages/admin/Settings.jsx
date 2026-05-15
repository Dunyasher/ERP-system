import { useState, useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../../utils/api';
import toast from 'react-hot-toast';
import {
  Settings as SettingsIcon,
  User,
  Lock,
  Users,
  BarChart3,
  Mail,
  Phone,
  Save,
  Trash2,
  Edit,
  Eye,
  EyeOff,
  GraduationCap,
  BookOpen,
  FileText,
  School,
  DollarSign,
  X,
  Search,
  Bell,
  CheckCircle,
  AlertCircle,
  Info,
  AlertTriangle,
  Shield,
  KeyRound,
  Building2,
  XCircle,
  Upload,
  Plus,
  CreditCard,
  History
} from 'lucide-react';
import { useAuth } from '../../store/hooks';

const GENERAL_SETTINGS_KEY = 'adminGeneralSettings';

const loadGeneralSettings = () => {
  try {
    const saved = localStorage.getItem(GENERAL_SETTINGS_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {}
  const y = new Date().getFullYear();
  return {
    schoolName: '',
    schoolAddress: '',
    academicYear: `${y - 1} - ${y}`,
    timeZone: 'America/New_York',
    language: 'en',
    dateFormat: 'MM/DD/YYYY',
    enableParentPortal: true,
    enableEmailNotifications: true,
    enableSmsNotifications: false
  };
};

const TIMEZONES = [
  { value: 'America/New_York', label: '(GMT-05:00) Eastern Time (US & Canada)' },
  { value: 'America/Chicago', label: '(GMT-06:00) Central Time (US & Canada)' },
  { value: 'America/Los_Angeles', label: '(GMT-08:00) Pacific Time (US & Canada)' },
  { value: 'Asia/Karachi', label: '(GMT+05:00) Pakistan Standard Time' },
  { value: 'Asia/Kolkata', label: '(GMT+05:30) India Standard Time' },
  { value: 'Europe/London', label: '(GMT+00:00) Greenwich Mean Time' },
  { value: 'UTC', label: '(GMT+00:00) UTC' }
];

const LANGUAGES = [
  { value: 'en', label: 'English' },
  { value: 'ur', label: 'Urdu' },
  { value: 'ar', label: 'Arabic' }
];

const DATE_FORMATS = [
  { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
  { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' }
];

const ACADEMIC_YEARS = [
  `${new Date().getFullYear() - 2} - ${new Date().getFullYear() - 1}`,
  `${new Date().getFullYear() - 1} - ${new Date().getFullYear()}`,
  `${new Date().getFullYear()} - ${new Date().getFullYear() + 1}`
];

const ACADEMIC_SETTINGS_KEY = 'adminAcademicSettings';

const loadAcademicSettings = () => {
  try {
    const saved = localStorage.getItem(ACADEMIC_SETTINGS_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return {
    gradingSystem: 'percentage',
    subjectsPerClass: '6',
    attendanceType: 'daily',
    enableExamMarks: true,
    passPercentage: '50%',
    enableOnlineExams: true,
    enableClassPromotion: true
  };
};

const GRADING_SYSTEMS = [
  { value: 'percentage', label: 'Percentage' },
  { value: 'letter', label: 'Letter Grade' },
  { value: 'gpa', label: 'GPA' }
];

const ATTENDANCE_TYPES = [
  { value: 'daily', label: 'Daily (Present/Absent)' },
  { value: 'period', label: 'Period-based' },
  { value: 'hourly', label: 'Hourly' }
];

const PASS_PERCENTAGES = ['40%', '50%', '60%', '70%', '80%'];

const SYSTEM_SETTINGS_KEY = 'adminSystemSettings';

const loadSystemSettings = () => {
  try {
    const saved = localStorage.getItem(SYSTEM_SETTINGS_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {}
  return {
    timezone: 'America/New_York',
    dateFormat: 'MM/DD/YYYY',
    sessionTimeout: 30,
    allowFileUploads: true,
    enableGoogleIntegration: true,
    logo: '',
    wallpaper: ''
  };
};

const Settings = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const initialTab = queryParams.get('tab') || 'general';
  const initialSubTab = queryParams.get('subtab') || 'profile';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [systemSubTab, setSystemSubTab] = useState(initialSubTab);

  // Sync state with URL params
  useEffect(() => {
    const tab = queryParams.get('tab');
    const subtab = queryParams.get('subtab');
    if (tab) setActiveTab(tab);
    if (subtab) setSystemSubTab(subtab);
  }, [location.search]);
  const [generalSettings, setGeneralSettings] = useState(loadGeneralSettings);
  const [academicSettings, setAcademicSettings] = useState(loadAcademicSettings);
  const [systemSettings, setSystemSettings] = useState(loadSystemSettings);
  
  const logoInputRef = useRef(null);
  const wallpaperInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (event, type) => {
    const file = event.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      setIsUploading(true);
      const res = await api.post('/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      const fileUrl = res.data.url;
      setSystemSettings(prev => ({
        ...prev,
        [type]: fileUrl
      }));
      toast.success(`${type === 'logo' ? 'Logo' : 'Wallpaper'} uploaded successfully`);
    } catch (error) {
      console.error('Upload Error:', error);
      toast.error(`Failed to upload ${type}`);
    } finally {
      setIsUploading(false);
      event.target.value = '';
    }
  };
  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [showEditPasswordModal, setShowEditPasswordModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [editPasswordForm, setEditPasswordForm] = useState({
    newPassword: '',
    confirmPassword: ''
  });
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [showPasswordResetModal, setShowPasswordResetModal] = useState(false);
  const [passwordResetForm, setPasswordResetForm] = useState({
    newPassword: '',
    confirmPassword: ''
  });
  const [showCreateAdminModal, setShowCreateAdminModal] = useState(false);
  const [createAdminForm, setCreateAdminForm] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    phone: '',
    collegeId: ''
  });

  const [createInstituteForm, setCreateInstituteForm] = useState({
    name: '',
    email: '',
    password: '',
    instituteType: 'school',
    phone: '',
    subscription: {
      plan: 'free',
      startDate: new Date().toISOString().split('T')[0],
      endDate: '',
      isActive: true
    },
    adminEmail: '',
    adminPassword: ''
  });

  const [showCreateInstituteModal, setShowCreateInstituteModal] = useState(false);
  const [showSubscriptionModal, setShowSubscriptionModal] = useState(false);
  const [selectedInstitute, setSelectedInstitute] = useState(null);
  const [subscriptionForm, setSubscriptionForm] = useState({
    plan: 'free',
    endDate: '',
    isActive: true
  });

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    email: '',
    firstName: '',
    lastName: '',
    phone: ''
  });

  // Password form state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // User management form state
  const [userForm, setUserForm] = useState({
    email: '',
    password: '',
    role: 'student',
    firstName: '',
    lastName: '',
    phone: ''
  });

  // Fetch current user profile
  const { data: currentUser } = useQuery({
    queryKey: ['currentProfile'],
    queryFn: async () => {
      const response = await api.get('/settings/profile');
      return response.data;
    }
  });

  // Fetch all users (Admin only)
  const { data: users = [] } = useQuery({
    queryKey: ['allUsers'],
    queryFn: async () => {
      const response = await api.get('/settings/users');
      return response.data;
    },
    enabled: activeTab === 'system' && systemSubTab === 'users'
  });

  // Fetch all college admins (Super Admin only)
  const { data: allAdminsData, refetch: refetchAdmins } = useQuery({
    queryKey: ['allCollegeAdmins'],
    queryFn: async () => {
      const response = await api.get('/super-admin/admins');
      return response.data;
    },
    enabled: user?.role === 'super_admin' && activeTab === 'system' && (systemSubTab === 'college-admins' || systemSubTab === 'institutes')
  });

  // Fetch all institutes (Super Admin only)
  const { data: institutesData, refetch: refetchInstitutes } = useQuery({
    queryKey: ['allInstitutes'],
    queryFn: async () => {
      const response = await api.get('/super-admin/institutes');
      return response.data;
    },
    enabled: user?.role === 'super_admin' && activeTab === 'system' && systemSubTab === 'institutes'
  });

  // Fetch subscription payments (Super Admin only)
  const { data: paymentsData, refetch: refetchPayments } = useQuery({
    queryKey: ['subscriptionPayments'],
    queryFn: async () => {
      const response = await api.get('/super-admin/payments');
      return response.data;
    },
    enabled: user?.role === 'super_admin' && activeTab === 'system' && systemSubTab === 'payments'
  });

  // Reset admin password mutation
  const resetPasswordMutation = useMutation({
    mutationFn: async ({ adminId, newPassword }) => {
      return api.put(`/colleges/admins/${adminId}/reset-password`, { newPassword });
    },
    onSuccess: () => {
      refetchAdmins();
      toast.success('Password reset successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to reset password');
    }
  });

  // Create new admin mutation
  const createAdminMutation = useMutation({
    mutationFn: async (data) => {
      return api.post(`/colleges/${data.collegeId}/assign-admin`, data);
    },
    onSuccess: () => {
      refetchAdmins();
      setShowCreateAdminModal(false);
      setCreateAdminForm({
        email: '',
        password: '',
        firstName: '',
        lastName: '',
        phone: '',
        collegeId: ''
      });
      toast.success('Admin created successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to create admin');
    }
  });

  const createInstituteMutation = useMutation({
    mutationFn: async (data) => {
      return api.post('/super-admin/institutes', data);
    },
    onSuccess: () => {
      refetchInstitutes();
      setShowCreateInstituteModal(false);
      setCreateInstituteForm({
        name: '',
        email: '',
        password: '',
        instituteType: 'school',
        phone: '',
        subscription: {
          plan: 'free',
          startDate: new Date().toISOString().split('T')[0],
          endDate: '',
          isActive: true
        },
        adminEmail: '',
        adminPassword: ''
      });
      toast.success('Institute and Admin created successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to create institute');
    }
  });

  const updateSubscriptionMutation = useMutation({
    mutationFn: async ({ instituteId, data }) => {
      return api.put(`/super-admin/institutes/${instituteId}/subscription`, data);
    },
    onSuccess: () => {
      refetchInstitutes();
      setShowSubscriptionModal(false);
      toast.success('Subscription updated successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to update subscription');
    }
  });

  const toggleInstituteStatusMutation = useMutation({
    mutationFn: async ({ instituteId, isActive }) => {
      return api.put(`/super-admin/institutes/${instituteId}/status`, { isActive });
    },
    onSuccess: () => {
      refetchInstitutes();
      toast.success('Status updated successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to update status');
    }
  });

  const handleCreateAdmin = (e) => {
    e.preventDefault();
    if (!createAdminForm.collegeId) {
      toast.error('Please select a college');
      return;
    }
    if (createAdminForm.password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    createAdminMutation.mutate(createAdminForm);
  };

  // Fetch all colleges for admin creation (Super Admin only)
  const { data: collegesData } = useQuery({
    queryKey: ['allColleges'],
    queryFn: async () => {
      const response = await api.get('/super-admin/institutes');
      return response.data;
    },
    enabled: user?.role === 'super_admin' && (showCreateAdminModal || systemSubTab === 'institutes')
  });

  // Filter users based on search query
  const filteredUsers = useMemo(() => {
    if (!userSearchQuery) return users;
    const query = userSearchQuery.toLowerCase();
    return users.filter(user => 
      user.email.toLowerCase().includes(query) ||
      user.role.toLowerCase().includes(query) ||
      (user.isActive ? 'active' : 'inactive').includes(query)
    );
  }, [users, userSearchQuery]);

  // Fetch system stats
  const { data: stats } = useQuery({
    queryKey: ['systemStats'],
    queryFn: async () => {
      const response = await api.get('/settings/stats');
      return response.data;
    }
  });

  // Update profile form when user data loads
  useEffect(() => {
    if (currentUser) {
      setProfileForm({
        email: currentUser.email || '',
        firstName: currentUser.profile?.firstName || '',
        lastName: currentUser.profile?.lastName || '',
        phone: currentUser.profile?.phone || ''
      });
    }
  }, [currentUser]);

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data) => {
      const payload = {
        email: data.email || undefined,
        profile: {}
      };
      
      // Only include profile fields that have values
      if (data.firstName !== undefined && data.firstName !== null) {
        payload.profile.firstName = data.firstName;
      }
      if (data.lastName !== undefined && data.lastName !== null) {
        payload.profile.lastName = data.lastName;
      }
      if (data.phone !== undefined && data.phone !== null) {
        payload.profile.phone = data.phone;
      }
      
      return api.put('/settings/profile', payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['currentProfile'] });
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      toast.success('Profile updated successfully');
    },
    onError: (error) => {
      console.error('Profile update error:', error);
      const errorMessage = error.response?.data?.message || 
                         error.response?.data?.error || 
                         'Failed to update profile';
      toast.error(errorMessage);
      
      // Show validation errors if available
      if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        error.response.data.errors.forEach(err => {
          if (err.msg) {
            toast.error(err.msg);
          }
        });
      }
    }
  });

  // Change password mutation
  const changePasswordMutation = useMutation({
    mutationFn: async (data) => {
      return api.put('/settings/password', {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword
      });
    },
    onSuccess: () => {
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed successfully');
    },
    onError: (error) => {
      console.error('Password change error:', error);
      const errorMessage = error.response?.data?.message || 
                         error.response?.data?.error || 
                         'Failed to change password';
      toast.error(errorMessage);
      
      // Show validation errors if available
      if (error.response?.data?.errors && Array.isArray(error.response.data.errors)) {
        error.response.data.errors.forEach(err => {
          if (err.msg) {
            toast.error(err.msg);
          }
        });
      }
    }
  });

  // Update user mutation (Admin)
  const updateUserMutation = useMutation({
    mutationFn: async ({ userId, data }) => {
      return api.put(`/settings/users/${userId}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      setEditingUserId(null);
      toast.success('User updated successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to update user');
    }
  });

  // Change user password mutation (Admin)
  const changeUserPasswordMutation = useMutation({
    mutationFn: async ({ userId, password }) => {
      return api.put(`/settings/password/${userId}`, { newPassword: password });
    },
    onSuccess: () => {
      toast.success('Password updated successfully');
      setShowEditPasswordModal(false);
      setSelectedUser(null);
      setEditPasswordForm({ newPassword: '', confirmPassword: '' });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to update password');
    }
  });

  // Delete user mutation (Admin)
  const deleteUserMutation = useMutation({
    mutationFn: async (userId) => {
      return api.delete(`/settings/users/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      toast.success('User deleted successfully');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to delete user');
    }
  });

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    updateProfileMutation.mutate(profileForm);
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    changePasswordMutation.mutate({
      currentPassword: passwordForm.currentPassword,
      newPassword: passwordForm.newPassword
    });
  };

  const handleUserPasswordChange = (userId, newPassword) => {
    if (!newPassword || newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    changeUserPasswordMutation.mutate({ userId, password: newPassword });
  };

  const handleOpenEditPassword = (user) => {
    setSelectedUser(user);
    setEditPasswordForm({ newPassword: '', confirmPassword: '' });
    setShowEditPasswordModal(true);
  };

  const handleEditPasswordSubmit = (e) => {
    e.preventDefault();
    
    if (editPasswordForm.newPassword !== editPasswordForm.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    
    if (editPasswordForm.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    
    if (selectedUser) {
      handleUserPasswordChange(selectedUser._id, editPasswordForm.newPassword);
      setShowEditPasswordModal(false);
      setEditPasswordForm({ newPassword: '', confirmPassword: '' });
      setSelectedUser(null);
    }
  };

  // Handle admin password reset (Super Admin only)
  const handleAdminPasswordReset = async (e) => {
    e.preventDefault();
    
    if (passwordResetForm.newPassword !== passwordResetForm.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (passwordResetForm.newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    resetPasswordMutation.mutate({
      adminId: selectedUser.id,
      newPassword: passwordResetForm.newPassword
    }, {
      onSuccess: (data) => {
        setShowPasswordResetModal(false);
        setSelectedUser(null);
        setPasswordResetForm({ newPassword: '', confirmPassword: '' });
        toast.success(`Password reset! New password: ${data.data.admin.newPassword}`);
      }
    });
  };

  const handleDeleteUser = (userId) => {
    if (window.confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      deleteUserMutation.mutate(userId);
    }
  };

  // Fetch notifications
  const { data: notifications = [], refetch: refetchNotifications } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => {
      const response = await api.get('/notifications?limit=100');
      return response.data;
    },
    enabled: activeTab === 'notificationsettings',
    refetchInterval: activeTab === 'notificationsettings' ? 30000 : false
  });

  const { data: unreadCount = { count: 0 } } = useQuery({
    queryKey: ['unreadNotifications'],
    queryFn: async () => {
      const response = await api.get('/notifications/unread/count');
      return response.data;
    },
    refetchInterval: 30000 // Refetch every 30 seconds
  });

  // Mark notification as read
  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId) => {
      return api.put(`/notifications/${notificationId}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unreadNotifications'] });
    }
  });

  // Mark all as read
  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      return api.put('/notifications/read-all');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unreadNotifications'] });
      toast.success('All notifications marked as read');
    }
  });

  // Initialize general settings from college profile when empty
  useEffect(() => {
    if (currentUser?.college && (!generalSettings.schoolName || !generalSettings.schoolAddress)) {
      const addr = currentUser.college.contactInfo?.address;
      const fullAddress = addr ? [addr.street, addr.city, addr.state, addr.zipCode, addr.country].filter(Boolean).join(', ') : '';
      setGeneralSettings(prev => ({
        ...prev,
        schoolName: prev.schoolName || currentUser.college.name || '',
        schoolAddress: prev.schoolAddress || fullAddress || ''
      }));
    }
  }, [currentUser]);

  const saveGeneralSettings = () => {
    localStorage.setItem(GENERAL_SETTINGS_KEY, JSON.stringify(generalSettings));
    toast.success('Settings saved successfully!');
  };

  const saveAcademicSettings = () => {
    localStorage.setItem(ACADEMIC_SETTINGS_KEY, JSON.stringify(academicSettings));
    toast.success('Academic settings saved successfully!');
  };

  const saveSystemSettings = () => {
    localStorage.setItem(SYSTEM_SETTINGS_KEY, JSON.stringify(systemSettings));
    toast.success('System settings saved successfully!');
  };

  const tabs = [
    { id: 'general', name: 'General Settings' },
    { id: 'academic', name: 'Academic Settings' },
    { id: 'system', name: 'System Settings' },
    { id: 'notificationsettings', name: 'Notification Settings', badge: unreadCount.count > 0 ? unreadCount.count : null }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-6">
          Settings
        </h1>

        {/* Tabs - Blue active, gray inactive */}
        <div className="bg-white dark:bg-gray-800 rounded-t-lg shadow-sm border border-gray-200 dark:border-gray-700 border-b-0 overflow-hidden">
          <nav className="flex" aria-label="Tabs">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  relative flex-1 flex items-center justify-center gap-2 px-4 py-4 text-sm font-medium transition-colors
                  ${activeTab === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'bg-white dark:bg-gray-800 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                  }
                `}
              >
                {tab.name}
                {tab.badge && tab.badge > 0 && (
                  <span className="absolute -top-1 -right-1 sm:static sm:ml-1 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                    {tab.badge > 99 ? '99+' : tab.badge}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        {/* Tab Content */}
        <div className="bg-white dark:bg-gray-800 rounded-b-lg shadow-sm border border-gray-200 dark:border-gray-700 border-t-0 p-6 sm:p-8">
          {/* General Settings Tab */}
          {activeTab === 'general' && (
            <div className="space-y-5 max-w-xl">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">School Name:</label>
                <input
                  type="text"
                  value={generalSettings.schoolName}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, schoolName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">School Address:</label>
                <input
                  type="text"
                  value={generalSettings.schoolAddress}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, schoolAddress: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Academic Year:</label>
                <select
                  value={generalSettings.academicYear}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, academicYear: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {ACADEMIC_YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Time Zone:</label>
                <select
                  value={generalSettings.timeZone}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, timeZone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {TIMEZONES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Language:</label>
                <select
                  value={generalSettings.language}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, language: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date Format:</label>
                <select
                  value={generalSettings.dateFormat}
                  onChange={(e) => setGeneralSettings({ ...generalSettings, dateFormat: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {DATE_FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
              </div>
              <div className="flex items-center justify-between py-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Enable Parent Portal:</label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={generalSettings.enableParentPortal}
                    onClick={() => setGeneralSettings({ ...generalSettings, enableParentPortal: !generalSettings.enableParentPortal })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${generalSettings.enableParentPortal ? 'bg-green-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${generalSettings.enableParentPortal ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                  <span className="text-sm text-gray-500">{generalSettings.enableParentPortal ? 'Enabled' : 'Disabled'}</span>
                </div>
              </div>
              <div className="flex items-center justify-between py-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Enable Email Notifications:</label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={generalSettings.enableEmailNotifications}
                    onClick={() => setGeneralSettings({ ...generalSettings, enableEmailNotifications: !generalSettings.enableEmailNotifications })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${generalSettings.enableEmailNotifications ? 'bg-green-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${generalSettings.enableEmailNotifications ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                  <span className="text-sm text-gray-500">{generalSettings.enableEmailNotifications ? 'Enabled' : 'Disabled'}</span>
                </div>
              </div>
              <div className="flex items-center justify-between py-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Enable SMS Notifications:</label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={generalSettings.enableSmsNotifications}
                    onClick={() => setGeneralSettings({ ...generalSettings, enableSmsNotifications: !generalSettings.enableSmsNotifications })}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${generalSettings.enableSmsNotifications ? 'bg-green-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                  >
                    <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${generalSettings.enableSmsNotifications ? 'translate-x-6' : 'translate-x-1'}`} />
                  </button>
                  <span className="text-sm text-gray-500">{generalSettings.enableSmsNotifications ? 'Enabled' : 'Disabled'}</span>
                </div>
              </div>
              <button
                onClick={saveGeneralSettings}
                className="mt-4 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                Save Changes
              </button>
            </div>
          )}

          {/* Academic Settings Tab */}
          {activeTab === 'academic' && (
            <div className="space-y-5 max-w-2xl">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                Academic Settings
              </h2>
              <div className="grid gap-5">
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 shrink-0 w-40">Grading System:</label>
                  <select
                    value={academicSettings.gradingSystem}
                    onChange={(e) => setAcademicSettings({ ...academicSettings, gradingSystem: e.target.value })}
                    className="flex-1 max-w-xs px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {GRADING_SYSTEMS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
                  </select>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 shrink-0 w-40">Subjects Per Class:</label>
                  <input
                    type="text"
                    value={academicSettings.subjectsPerClass}
                    onChange={(e) => setAcademicSettings({ ...academicSettings, subjectsPerClass: e.target.value })}
                    className="flex-1 max-w-xs px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 shrink-0 w-40">Attendance Type:</label>
                  <select
                    value={academicSettings.attendanceType}
                    onChange={(e) => setAcademicSettings({ ...academicSettings, attendanceType: e.target.value })}
                    className="flex-1 max-w-xs px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {ATTENDANCE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 shrink-0 w-40">Enable Exam Marks:</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={academicSettings.enableExamMarks}
                      onClick={() => setAcademicSettings({ ...academicSettings, enableExamMarks: !academicSettings.enableExamMarks })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${academicSettings.enableExamMarks ? 'bg-green-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${academicSettings.enableExamMarks ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                    <span className="text-sm text-gray-500">{academicSettings.enableExamMarks ? 'Enabled' : 'Disabled'}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 shrink-0 w-40">Pass Percentage:</label>
                  <select
                    value={academicSettings.passPercentage}
                    onChange={(e) => setAcademicSettings({ ...academicSettings, passPercentage: e.target.value })}
                    className="flex-1 max-w-xs px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {PASS_PERCENTAGES.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 shrink-0 w-40">Enable Online Exams:</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={academicSettings.enableOnlineExams}
                      onClick={() => setAcademicSettings({ ...academicSettings, enableOnlineExams: !academicSettings.enableOnlineExams })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${academicSettings.enableOnlineExams ? 'bg-green-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${academicSettings.enableOnlineExams ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                    <span className="text-sm text-gray-500">{academicSettings.enableOnlineExams ? 'Enabled' : 'Disabled'}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 shrink-0 w-40">Enable Class Promotion:</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={academicSettings.enableClassPromotion}
                      onClick={() => setAcademicSettings({ ...academicSettings, enableClassPromotion: !academicSettings.enableClassPromotion })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${academicSettings.enableClassPromotion ? 'bg-green-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${academicSettings.enableClassPromotion ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                    <span className="text-sm text-gray-500">{academicSettings.enableClassPromotion ? 'Enabled' : 'Disabled'}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={saveAcademicSettings}
                className="mt-6 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                Save Changes
              </button>
            </div>
          )}

          {/* System Settings Tab - Profile, Password, Users, College Admins, System Overview */}
          {activeTab === 'system' && (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2 border-b border-gray-200 dark:border-gray-700 pb-4 mb-4">
                {[
                  { id: 'profile', name: 'My Profile', icon: User },
                  { id: 'password', name: 'Change Password', icon: Lock },
                  { id: 'users', name: 'User Management', icon: Users },
                  ...(user?.role === 'super_admin' ? [
                    { id: 'institutes', name: 'Institute Management', icon: Building2 },
                    { id: 'college-admins', name: 'College Admins', icon: Shield },
                    { id: 'payments', name: 'Subscription History', icon: History }
                  ] : []),
                  { id: 'overview', name: 'System Settings', icon: BarChart3 }
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      onClick={() => setSystemSubTab(t.id)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                        systemSubTab === t.id
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      {t.name}
                    </button>
                  );
                })}
              </div>
              {systemSubTab === 'profile' && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <User className="w-6 h-6" />
                My Profile
              </h2>

              {/* Admin Details Section (Read-Only) */}
              {currentUser && user?.role === 'admin' && (
                <div className="bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-200 dark:border-blue-800 rounded-lg p-6">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-blue-600" />
                    Admin Account Details
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Phone Number */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                      <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2 flex items-center gap-2">
                        <Phone className="w-4 h-4" />
                        Phone Number
                      </label>
                      <p className="text-lg font-semibold text-gray-900 dark:text-white">
                        {currentUser.profile?.phone || currentUser.college?.contactInfo?.phone || 'Not set'}
                      </p>
                    </div>

                    {/* College Name */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                      <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2 flex items-center gap-2">
                        <Building2 className="w-4 h-4" />
                        {currentUser.college?.instituteType === 'school' ? 'School Name' : 
                         currentUser.college?.instituteType === 'academy' ? 'Academy Name' : 
                         currentUser.college?.instituteType === 'short_course' ? 'Institute Name' : 
                         'College Name'}
                      </label>
                      <p className="text-lg font-semibold text-gray-900 dark:text-white">
                        {currentUser.college?.name || 'Not assigned'}
                      </p>
                      {currentUser.college?.instituteType && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 capitalize">
                          Type: {currentUser.college.instituteType.replace('_', ' ')}
                        </p>
                      )}
                    </div>

                    {/* Address */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 md:col-span-2">
                      <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2 flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        Address
                      </label>
                      {currentUser.college?.contactInfo?.address ? (
                        <div className="text-gray-900 dark:text-white">
                          {currentUser.college.contactInfo.address.street && (
                            <p className="font-medium">{currentUser.college.contactInfo.address.street}</p>
                          )}
                          <p className="text-sm">
                            {[
                              currentUser.college.contactInfo.address.city,
                              currentUser.college.contactInfo.address.state,
                              currentUser.college.contactInfo.address.zipCode,
                              currentUser.college.contactInfo.address.country
                            ].filter(Boolean).join(', ') || 'No address details'}
                          </p>
                        </div>
                      ) : (
                        <p className="text-gray-500 dark:text-gray-400">No address set</p>
                      )}
                    </div>

                    {/* Password Field with Show/Hide */}
                    <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 md:col-span-2">
                      <label className="block text-sm font-medium text-gray-600 dark:text-gray-400 mb-2 flex items-center gap-2">
                        <Lock className="w-4 h-4" />
                        Password
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={currentUser.password || 'Not set'}
                          readOnly
                          className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 pr-12 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white font-mono"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                        >
                          {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                        Your account password (visible to you and super admin)
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Editable Profile Form */}
              <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                  Edit Profile Information
                </h3>
                <form onSubmit={handleProfileSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        Email Address *
                      </label>
                      <input
                        type="email"
                        value={profileForm.email}
                        onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                        required
                        className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                        <Phone className="w-4 h-4" />
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                        autoComplete="tel"
                        className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        First Name
                      </label>
                      <input
                        type="text"
                        name="firstName"
                        value={profileForm.firstName}
                        onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                        autoComplete="given-name"
                        className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                        Last Name
                      </label>
                      <input
                        type="text"
                        name="lastName"
                        value={profileForm.lastName}
                        onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                        autoComplete="family-name"
                        className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={updateProfileMutation.isLoading}
                      className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all disabled:opacity-50 flex items-center gap-2 font-semibold"
                    >
                      <Save className="w-5 h-5" />
                      {updateProfileMutation.isLoading ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {systemSubTab === 'password' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Lock className="w-6 h-6" />
                Change Password
              </h2>
              <form onSubmit={handlePasswordSubmit} className="space-y-6 max-w-2xl">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Current Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPassword ? 'text' : 'password'}
                      value={passwordForm.currentPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                      required
                      className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showCurrentPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    New Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                      required
                      minLength={6}
                      className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Must be at least 6 characters</p>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Confirm New Password *
                  </label>
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    required
                    minLength={6}
                    className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={changePasswordMutation.isLoading}
                    className="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all disabled:opacity-50 flex items-center gap-2 font-semibold"
                  >
                    <Lock className="w-5 h-5" />
                    {changePasswordMutation.isLoading ? 'Changing...' : 'Change Password'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {systemSubTab === 'users' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center flex-wrap gap-4">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Users className="w-6 h-6" />
                  User Management
                </h2>
              </div>
              
              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by email, role, or status..."
                  value={userSearchQuery}
                  onChange={(e) => setUserSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                />
              </div>

              {/* Filtered Users Count */}
              {userSearchQuery && (
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  Showing {filteredUsers.length} of {users.length} users
                </p>
              )}

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                  <thead className="bg-gray-50 dark:bg-gray-700">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Email
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Role
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                    {filteredUsers.map((user) => (
                      <tr key={user._id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                          {user.email}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                            user.role === 'super_admin' || user.role === 'admin'
                              ? 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
                              : user.role === 'teacher'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                              : 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                          }`}>
                            {user.role}
                          </span>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                            user.isActive
                              ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                              : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                          }`}>
                            {user.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleOpenEditPassword(user)}
                              className="text-indigo-600 hover:text-indigo-900 dark:text-indigo-400 dark:hover:text-indigo-300 transition-colors"
                              title="Edit Password"
                            >
                              <Lock className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteUser(user._id)}
                              className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                              title="Delete User"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredUsers.length === 0 && (
                      <tr>
                        <td colSpan="4" className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                          {userSearchQuery ? 'No users found matching your search.' : 'No users found.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Edit Password Modal */}
          {showEditPasswordModal && selectedUser && (
            <div 
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setShowEditPasswordModal(false);
                  setSelectedUser(null);
                  setEditPasswordForm({ newPassword: '', confirmPassword: '' });
                }
              }}
            >
              <div 
                className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <Lock className="w-6 h-6" />
                      Edit Password
                    </h2>
                    <button
                      onClick={() => {
                        setShowEditPasswordModal(false);
                        setSelectedUser(null);
                        setEditPasswordForm({ newPassword: '', confirmPassword: '' });
                      }}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                    <p className="text-sm text-blue-800 dark:text-blue-200">
                      <strong>User:</strong> {selectedUser.email}
                    </p>
                    <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
                      Role: {selectedUser.role}
                    </p>
                  </div>

                  <form onSubmit={handleEditPasswordSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        New Password *
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          value={editPasswordForm.newPassword}
                          onChange={(e) => setEditPasswordForm({ ...editPasswordForm, newPassword: e.target.value })}
                          required
                          minLength={6}
                          className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                          placeholder="Enter new password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                        >
                          {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Must be at least 6 characters</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Confirm New Password *
                      </label>
                      <input
                        type="password"
                        value={editPasswordForm.confirmPassword}
                        onChange={(e) => setEditPasswordForm({ ...editPasswordForm, confirmPassword: e.target.value })}
                        required
                        minLength={6}
                        className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                        placeholder="Confirm new password"
                      />
                    </div>

                    <div className="mb-4 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                      <p className="text-sm text-yellow-800 dark:text-yellow-200">
                        <strong>Default Password:</strong> <code className="font-mono bg-yellow-100 dark:bg-yellow-900 px-2 py-1 rounded">password123</code>
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditPasswordForm({ 
                            newPassword: 'password123', 
                            confirmPassword: 'password123' 
                          });
                        }}
                        className="mt-2 text-xs text-yellow-700 dark:text-yellow-300 hover:text-yellow-900 dark:hover:text-yellow-100 underline"
                      >
                        Click to reset to default password
                      </button>
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                      <button
                        type="button"
                        onClick={() => {
                          setShowEditPasswordModal(false);
                          setSelectedUser(null);
                          setEditPasswordForm({ newPassword: '', confirmPassword: '' });
                        }}
                        className="px-6 py-2 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={changeUserPasswordMutation.isLoading}
                        className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-semibold"
                      >
                        <Lock className="w-4 h-4" />
                        {changeUserPasswordMutation.isLoading ? 'Updating...' : 'Update Password'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {systemSubTab === 'institutes' && user?.role === 'super_admin' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center flex-wrap gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <Building2 className="w-6 h-6" />
                    Institute Management
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Manage all schools, colleges and academies in the system
                  </p>
                </div>
                <button
                  onClick={() => setShowCreateInstituteModal(true)}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all flex items-center gap-2 font-semibold shadow-lg"
                >
                  <Plus className="w-5 h-5" />
                  Add New School
                </button>
              </div>

              {institutesData && (
                <>
                  {/* Summary Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Schools</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{institutesData.total}</p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Active Schools</p>
                      <p className="text-2xl font-bold text-green-600 mt-1">
                        {institutesData.institutes.filter(i => i.isActive && i.subscription.isActive).length}
                      </p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Admins</p>
                      <p className="text-2xl font-bold text-indigo-600 mt-1">{allAdminsData?.total || 0}</p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Expired</p>
                      <p className="text-2xl font-bold text-red-600 mt-1">
                        {institutesData.institutes.filter(i => i.subscription.status === 'expired').length}
                      </p>
                    </div>
                  </div>

                  {/* Institutes Table */}
                  <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-gray-50 dark:bg-gray-700/50">
                          <tr>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Institute Details</th>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Admin Info</th>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Subscription</th>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                          {institutesData.institutes.map((inst) => (
                            <tr key={inst.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                              <td className="px-4 py-4">
                                <div className="font-bold text-gray-900 dark:text-white">{inst.name}</div>
                                <div className="text-xs text-gray-500 mt-1 capitalize">{inst.instituteType.replace('_', ' ')}</div>
                                <div className="text-xs text-gray-400">{inst.email}</div>
                              </td>
                              <td className="px-4 py-4">
                                {inst.admin ? (
                                  <div className="space-y-1">
                                    <div className="text-sm font-medium text-gray-900 dark:text-white flex items-center gap-1">
                                      <User className="w-3 h-3" />
                                      {inst.admin.name}
                                    </div>
                                    <div className="text-xs text-gray-500 flex items-center gap-1">
                                      <Mail className="w-3 h-3" />
                                      {inst.admin.email}
                                    </div>
                                    <div className="text-xs text-gray-500 flex items-center gap-1">
                                      <Phone className="w-3 h-3" />
                                      {inst.admin.phone}
                                    </div>
                                  </div>
                                ) : (
                                  <span className="text-xs text-yellow-600 bg-yellow-100 px-2 py-1 rounded">No Admin Assigned</span>
                                )}
                              </td>
                              <td className="px-4 py-4">
                                <div className="flex flex-col gap-1">
                                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full w-fit ${
                                    inst.subscription.plan === 'enterprise' ? 'bg-purple-100 text-purple-700' :
                                    inst.subscription.plan === 'premium' ? 'bg-blue-100 text-blue-700' :
                                    inst.subscription.plan === 'basic' ? 'bg-green-100 text-green-700' :
                                    'bg-gray-100 text-gray-700'
                                  }`}>
                                    {inst.subscription.plan}
                                  </span>
                                  <div className="text-[10px] text-gray-500">
                                    Ends: {inst.subscription.endDate ? new Date(inst.subscription.endDate).toLocaleDateString() : 'Never'}
                                  </div>
                                  <span className={`text-[10px] w-fit px-1.5 rounded ${
                                    inst.subscription.status === 'active' ? 'text-green-600 bg-green-50' :
                                    inst.subscription.status === 'expiring' ? 'text-orange-600 bg-orange-50' :
                                    'text-red-600 bg-red-50'
                                  }`}>
                                    {inst.subscription.status}
                                  </span>
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                  inst.isActive 
                                    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' 
                                    : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                                }`}>
                                  {inst.isActive ? 'Active' : 'Blocked'}
                                </span>
                              </td>
                              <td className="px-4 py-4">
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => {
                                      setSelectedInstitute(inst);
                                      setSubscriptionForm({
                                        plan: inst.subscription.plan,
                                        endDate: inst.subscription.endDate ? inst.subscription.endDate.split('T')[0] : '',
                                        isActive: inst.subscription.isActive
                                      });
                                      setShowSubscriptionModal(true);
                                    }}
                                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                    title="Manage Subscription"
                                  >
                                    <CreditCard className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (window.confirm(`Are you sure you want to ${inst.isActive ? 'block' : 'unblock'} this institute?`)) {
                                        toggleInstituteStatusMutation.mutate({ instituteId: inst.id, isActive: !inst.isActive });
                                      }
                                    }}
                                    className={`p-1.5 rounded-lg transition-colors ${
                                      inst.isActive ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'
                                    }`}
                                    title={inst.isActive ? 'Block Institute' : 'Unblock Institute'}
                                  >
                                    {inst.isActive ? <XCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Create Institute Modal */}
          {showCreateInstituteModal && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
              <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <Plus className="w-6 h-6 text-indigo-600" />
                      Register New Institute
                    </h2>
                    <button onClick={() => setShowCreateInstituteModal(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                      <X className="w-6 h-6" />
                    </button>
                  </div>

                  <form onSubmit={(e) => { e.preventDefault(); createInstituteMutation.mutate(createInstituteForm); }} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Institute Basic Info */}
                      <div className="col-span-2">
                        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">Institute Details</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Institute Name*</label>
                            <input
                              type="text"
                              required
                              value={createInstituteForm.name}
                              onChange={(e) => setCreateInstituteForm({...createInstituteForm, name: e.target.value})}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                              placeholder="e.g. Springfield Academy"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Institute Type*</label>
                            <select
                              value={createInstituteForm.instituteType}
                              onChange={(e) => setCreateInstituteForm({...createInstituteForm, instituteType: e.target.value})}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                            >
                              <option value="school">School</option>
                              <option value="college">College</option>
                              <option value="academy">Academy</option>
                              <option value="short_course">Short Course Institute</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email*</label>
                            <input
                              type="email"
                              required
                              value={createInstituteForm.email}
                              onChange={(e) => setCreateInstituteForm({...createInstituteForm, email: e.target.value})}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Phone Number</label>
                            <input
                              type="tel"
                              value={createInstituteForm.phone}
                              onChange={(e) => setCreateInstituteForm({...createInstituteForm, phone: e.target.value})}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Subscription Info */}
                      <div className="col-span-2">
                        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">Subscription Plan</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Plan*</label>
                            <select
                              value={createInstituteForm.subscription.plan}
                              onChange={(e) => setCreateInstituteForm({...createInstituteForm, subscription: {...createInstituteForm.subscription, plan: e.target.value}})}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                            >
                              <option value="free">Free Trial</option>
                              <option value="basic">Basic Plan</option>
                              <option value="premium">Premium Plan</option>
                              <option value="enterprise">Enterprise Plan</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Date</label>
                            <input
                              type="date"
                              value={createInstituteForm.subscription.endDate}
                              onChange={(e) => setCreateInstituteForm({...createInstituteForm, subscription: {...createInstituteForm.subscription, endDate: e.target.value}})}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Admin Credentials */}
                      <div className="col-span-2">
                        <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-3">Primary Admin Account</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Admin Email*</label>
                            <input
                              type="email"
                              required
                              value={createInstituteForm.adminEmail}
                              onChange={(e) => setCreateInstituteForm({...createInstituteForm, adminEmail: e.target.value})}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                              placeholder="admin@school.com"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Admin Password*</label>
                            <input
                              type="password"
                              required
                              minLength={6}
                              value={createInstituteForm.adminPassword}
                              onChange={(e) => setCreateInstituteForm({...createInstituteForm, adminPassword: e.target.value})}
                              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                            />
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end gap-3 pt-6 border-t border-gray-200 dark:border-gray-700">
                      <button
                        type="button"
                        onClick={() => setShowCreateInstituteModal(false)}
                        className="px-6 py-2.5 text-gray-700 dark:text-gray-300 font-semibold hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={createInstituteMutation.isLoading}
                        className="px-8 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-bold rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all shadow-lg shadow-indigo-200 disabled:opacity-50"
                      >
                        {createInstituteMutation.isLoading ? 'Registering...' : 'Register Institute'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* Manage Subscription Modal */}
          {showSubscriptionModal && selectedInstitute && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
              <div className="bg-white dark:bg-gray-800 rounded-2xl max-w-md w-full shadow-2xl">
                <div className="p-6">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">Manage Subscription</h2>
                  <p className="text-sm text-gray-500 mb-6">Updating subscription for <span className="font-bold text-gray-900 dark:text-white">{selectedInstitute.name}</span></p>
                  
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Plan</label>
                      <select
                        value={subscriptionForm.plan}
                        onChange={(e) => setSubscriptionForm({...subscriptionForm, plan: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                      >
                        <option value="free">Free Trial</option>
                        <option value="basic">Basic Plan</option>
                        <option value="premium">Premium Plan</option>
                        <option value="enterprise">Enterprise Plan</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Expiry Date</label>
                      <input
                        type="date"
                        value={subscriptionForm.endDate}
                        onChange={(e) => setSubscriptionForm({...subscriptionForm, endDate: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        id="isSubActive"
                        checked={subscriptionForm.isActive}
                        onChange={(e) => setSubscriptionForm({...subscriptionForm, isActive: e.target.checked})}
                        className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                      />
                      <label htmlFor="isSubActive" className="text-sm font-medium text-gray-700 dark:text-gray-300">Subscription is Active</label>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 mt-8">
                    <button onClick={() => setShowSubscriptionModal(false)} className="px-4 py-2 text-gray-500 font-semibold">Cancel</button>
                    <button
                      onClick={() => updateSubscriptionMutation.mutate({ instituteId: selectedInstitute.id, data: subscriptionForm })}
                      disabled={updateSubscriptionMutation.isLoading}
                      className="px-6 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50"
                    >
                      {updateSubscriptionMutation.isLoading ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
          {systemSubTab === 'college-admins' && user?.role === 'super_admin' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center flex-wrap gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <Shield className="w-6 h-6" />
                    College Admins Management
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    View and manage all college admins across all institutes
                  </p>
                </div>
                <button
                  onClick={() => setShowCreateAdminModal(true)}
                  className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all flex items-center gap-2 font-semibold shadow-lg"
                >
                  <Users className="w-5 h-5" />
                  Create New Admin
                </button>
              </div>

              {allAdminsData && (
                <>
                  {/* Summary Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm bg-gradient-to-br from-blue-500/10 to-indigo-500/10">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Admins</p>
                          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{allAdminsData.summary.totalAdmins}</p>
                        </div>
                        <Users className="w-8 h-8 text-blue-500 opacity-50" />
                      </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm bg-gradient-to-br from-green-500/10 to-emerald-500/10">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Active Admins</p>
                          <p className="text-3xl font-bold text-green-600 mt-2">{allAdminsData.summary.activeAdmins}</p>
                        </div>
                        <CheckCircle className="w-8 h-8 text-green-500 opacity-50" />
                      </div>
                    </div>

                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm bg-gradient-to-br from-red-500/10 to-pink-500/10">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Blocked Admins</p>
                          <p className="text-3xl font-bold text-red-600 mt-2">{allAdminsData.summary.inactiveAdmins}</p>
                        </div>
                        <XCircle className="w-8 h-8 text-red-500 opacity-50" />
                      </div>
                    </div>
                  </div>

                  {/* Admins Table */}
                  <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-gray-50 dark:bg-gray-700/50">
                          <tr className="border-b border-gray-200 dark:border-gray-700">
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Name</th>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Email</th>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Phone</th>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">College</th>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Password</th>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                          {allAdminsData.admins.map((admin) => (
                            <tr key={admin.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                              <td className="px-4 py-4">
                                <div className="font-medium text-gray-900 dark:text-white">
                                  {admin.name}
                                </div>
                              </td>
                              <td className="px-4 py-4 text-gray-700 dark:text-gray-300">
                                {admin.email}
                              </td>
                              <td className="px-4 py-4 text-gray-700 dark:text-gray-300">
                                <div className="flex items-center gap-2">
                                  <Phone className="w-4 h-4 text-gray-400" />
                                  {admin.phone}
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <div>
                                  <div className="font-medium text-gray-900 dark:text-white">
                                    {admin.college.name}
                                  </div>
                                  <div className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                                    {admin.college.instituteType.replace('_', ' ')}
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <div className="flex items-center gap-2">
                                  <KeyRound className="w-4 h-4 text-gray-400" />
                                  <code className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded text-sm font-mono">
                                    {admin.password}
                                  </code>
                                </div>
                              </td>
                              <td className="px-4 py-4">
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                  admin.isActive
                                    ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                                    : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                                }`}>
                                  {admin.isActive ? 'Active' : 'Blocked'}
                                </span>
                              </td>
                              <td className="px-4 py-4">
                                <div className="flex items-center gap-2">
                                  <button
                                    onClick={() => {
                                      setSelectedUser(admin);
                                      setPasswordResetForm({ newPassword: '', confirmPassword: '' });
                                      setShowPasswordResetModal(true);
                                    }}
                                    className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                    title="Reset Password"
                                  >
                                    <Lock className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (window.confirm(`Are you sure you want to ${admin.isActive ? 'block' : 'unblock'} this admin?`)) {
                                        api.put(`/super-admin/admins/${admin.id}/block`, { isActive: !admin.isActive })
                                          .then(() => {
                                            refetchAdmins();
                                            toast.success('Admin status updated');
                                          })
                                          .catch(() => toast.error('Failed to update admin status'));
                                      }
                                    }}
                                    className={`p-1.5 rounded-lg transition-colors ${
                                      admin.isActive ? 'text-red-600 hover:bg-red-50' : 'text-green-600 hover:bg-green-50'
                                    }`}
                                    title={admin.isActive ? 'Block Admin' : 'Unblock Admin'}
                                  >
                                    {admin.isActive ? <XCircle className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {allAdminsData.admins.length === 0 && (
                      <div className="text-center py-12 bg-gray-50 dark:bg-gray-700/20 rounded-xl mt-4">
                        <Shield className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                        <p className="text-gray-600 dark:text-gray-400">
                          No college admins found.
                        </p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* Create New Admin Modal */}
          {showCreateAdminModal && (
            <div
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setShowCreateAdminModal(false);
                  setCreateAdminForm({
                    email: '',
                    password: '',
                    firstName: '',
                    lastName: '',
                    phone: '',
                    collegeId: ''
                  });
                }
              }}
            >
              <div
                className="bg-white dark:bg-gray-800 rounded-lg max-w-2xl w-full shadow-xl max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <Users className="w-6 h-6" />
                      Create New Admin
                    </h2>
                    <button
                      onClick={() => {
                        setShowCreateAdminModal(false);
                        setCreateAdminForm({
                          email: '',
                          password: '',
                          firstName: '',
                          lastName: '',
                          phone: '',
                          collegeId: ''
                        });
                      }}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <form onSubmit={handleCreateAdmin} className="space-y-4">
                    {/* College Selection */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                        <Building2 className="w-4 h-4" />
                        College/Institute *
                      </label>
                      <select
                        value={createAdminForm.collegeId}
                        onChange={(e) => setCreateAdminForm({ ...createAdminForm, collegeId: e.target.value })}
                        required
                        className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                      >
                        <option value="">Select a college...</option>
                        {collegesData?.institutes?.map((college) => (
                          <option key={college.id} value={college.id}>
                            {college.name} ({college.instituteType})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Email */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                        <Mail className="w-4 h-4" />
                        Email Address *
                      </label>
                      <input
                        type="email"
                        value={createAdminForm.email}
                        onChange={(e) => setCreateAdminForm({ ...createAdminForm, email: e.target.value })}
                        required
                        className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                        placeholder="admin@example.com"
                      />
                    </div>

                    {/* Password */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                        <Lock className="w-4 h-4" />
                        Password *
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          value={createAdminForm.password}
                          onChange={(e) => setCreateAdminForm({ ...createAdminForm, password: e.target.value })}
                          required
                          minLength={6}
                          className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                          placeholder="Enter password (min 6 characters)"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                        >
                          {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Must be at least 6 characters</p>
                    </div>

                    {/* First Name */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        First Name
                      </label>
                      <input
                        type="text"
                        value={createAdminForm.firstName}
                        onChange={(e) => setCreateAdminForm({ ...createAdminForm, firstName: e.target.value })}
                        className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                        placeholder="First name"
                      />
                    </div>

                    {/* Last Name */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Last Name
                      </label>
                      <input
                        type="text"
                        value={createAdminForm.lastName}
                        onChange={(e) => setCreateAdminForm({ ...createAdminForm, lastName: e.target.value })}
                        className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                        placeholder="Last name"
                      />
                    </div>

                    {/* Phone */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2 flex items-center gap-2">
                        <Phone className="w-4 h-4" />
                        Phone Number
                      </label>
                      <input
                        type="tel"
                        value={createAdminForm.phone}
                        onChange={(e) => setCreateAdminForm({ ...createAdminForm, phone: e.target.value })}
                        className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                        placeholder="Phone number"
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                      <button
                        type="button"
                        onClick={() => {
                          setShowCreateAdminModal(false);
                          setCreateAdminForm({
                            email: '',
                            password: '',
                            firstName: '',
                            lastName: '',
                            phone: '',
                            collegeId: ''
                          });
                        }}
                        className="px-6 py-2 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={createAdminMutation.isLoading}
                        className="px-6 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg hover:from-indigo-700 hover:to-purple-700 transition-all font-semibold flex items-center gap-2 disabled:opacity-50"
                      >
                        <Save className="w-4 h-4" />
                        {createAdminMutation.isLoading ? 'Creating...' : 'Create Admin'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* Admin Password Reset Modal */}
          {showPasswordResetModal && selectedUser && (
            <div
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
              onClick={() => {
                setShowPasswordResetModal(false);
                setSelectedUser(null);
                setPasswordResetForm({ newPassword: '', confirmPassword: '' });
              }}
            >
              <div
                className="bg-white dark:bg-gray-800 rounded-lg max-w-md w-full shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-6">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      <KeyRound className="w-6 h-6" />
                      Reset Admin Password
                    </h2>
                    <button
                      onClick={() => {
                        setShowPasswordResetModal(false);
                        setSelectedUser(null);
                        setPasswordResetForm({ newPassword: '', confirmPassword: '' });
                      }}
                      className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
                    <p className="text-sm text-blue-800 dark:text-blue-200">
                      <strong>Admin:</strong> {selectedUser.name}
                    </p>
                    <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
                      Email: {selectedUser.email} | College: {selectedUser.college?.name || 'N/A'}
                    </p>
                    <p className="text-xs text-blue-600 dark:text-blue-300 mt-1">
                      Current Password: <code className="font-mono bg-blue-100 dark:bg-blue-900 px-2 py-1 rounded">{selectedUser.password}</code>
                    </p>
                  </div>

                  <form onSubmit={handleAdminPasswordReset} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        New Password *
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? 'text' : 'password'}
                          value={passwordResetForm.newPassword}
                          onChange={(e) => setPasswordResetForm({ ...passwordResetForm, newPassword: e.target.value })}
                          required
                          minLength={6}
                          className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                          placeholder="Enter new password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                        >
                          {showNewPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Must be at least 6 characters</p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Confirm New Password *
                      </label>
                      <input
                        type="password"
                        value={passwordResetForm.confirmPassword}
                        onChange={(e) => setPasswordResetForm({ ...passwordResetForm, confirmPassword: e.target.value })}
                        required
                        minLength={6}
                        className="w-full border-2 border-gray-300 dark:border-gray-600 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                        placeholder="Confirm new password"
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                      <button
                        type="button"
                        onClick={() => {
                          setShowPasswordResetModal(false);
                          setSelectedUser(null);
                          setPasswordResetForm({ newPassword: '', confirmPassword: '' });
                        }}
                        className="px-6 py-2 border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-all font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={resetPasswordMutation.isLoading}
                        className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-all font-semibold flex items-center gap-2 disabled:opacity-50"
                      >
                        <Save className="w-4 h-4" />
                        {resetPasswordMutation.isLoading ? 'Resetting...' : 'Reset Password'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {systemSubTab === 'overview' && (
            <div className="space-y-5 max-w-2xl">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">
                System Settings
              </h2>
              <div className="grid gap-5">
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 shrink-0 w-48">System Logo:</label>
                  <div className="flex flex-col items-end gap-2">
                    {systemSettings.logo && (
                      <img src={systemSettings.logo} alt="System Logo" className="h-12 w-auto object-contain rounded border border-gray-200 dark:border-gray-700 bg-white p-1" />
                    )}
                    <input 
                      type="file" 
                      ref={logoInputRef} 
                      className="hidden" 
                      accept="image/*" 
                      onChange={(e) => handleFileUpload(e, 'logo')} 
                    />
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => logoInputRef.current?.click()}
                      className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors flex items-center gap-2 text-sm font-medium disabled:opacity-50"
                    >
                      <Upload className="w-4 h-4" />
                      {isUploading ? 'Uploading...' : 'Upload New Logo'}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 shrink-0 w-48">Wallpaper:</label>
                  <div className="flex flex-col items-end gap-2">
                    {systemSettings.wallpaper && (
                      <img src={systemSettings.wallpaper} alt="Wallpaper" className="h-20 w-32 object-cover rounded border border-gray-200 dark:border-gray-700 bg-white" />
                    )}
                    <input 
                      type="file" 
                      ref={wallpaperInputRef} 
                      className="hidden" 
                      accept="image/*" 
                      onChange={(e) => handleFileUpload(e, 'wallpaper')} 
                    />
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => wallpaperInputRef.current?.click()}
                      className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors flex items-center gap-2 text-sm font-medium disabled:opacity-50"
                    >
                      <Upload className="w-4 h-4" />
                      {isUploading ? 'Uploading...' : 'Upload New Wallpaper'}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 shrink-0 w-48">Timezone:</label>
                  <select
                    value={systemSettings.timezone}
                    onChange={(e) => setSystemSettings({ ...systemSettings, timezone: e.target.value })}
                    className="flex-1 max-w-xs px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {TIMEZONES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 shrink-0 w-48">Date Format:</label>
                  <select
                    value={systemSettings.dateFormat}
                    onChange={(e) => setSystemSettings({ ...systemSettings, dateFormat: e.target.value })}
                    className="flex-1 max-w-xs px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {DATE_FORMATS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                  </select>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 shrink-0 w-48">Session Timeout (minutes):</label>
                  <input
                    type="number"
                    min={5}
                    max={480}
                    value={systemSettings.sessionTimeout}
                    onChange={(e) => setSystemSettings({ ...systemSettings, sessionTimeout: parseInt(e.target.value) || 30 })}
                    className="flex-1 max-w-xs px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 shrink-0 w-48">Allow File Uploads:</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={systemSettings.allowFileUploads}
                      onClick={() => setSystemSettings({ ...systemSettings, allowFileUploads: !systemSettings.allowFileUploads })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${systemSettings.allowFileUploads ? 'bg-green-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${systemSettings.allowFileUploads ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                    <span className="text-sm text-gray-500">{systemSettings.allowFileUploads ? 'Enabled' : 'Disabled'}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300 shrink-0 w-48">Enable Google Integration:</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={systemSettings.enableGoogleIntegration}
                      onClick={() => setSystemSettings({ ...systemSettings, enableGoogleIntegration: !systemSettings.enableGoogleIntegration })}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${systemSettings.enableGoogleIntegration ? 'bg-green-600' : 'bg-gray-300 dark:bg-gray-600'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${systemSettings.enableGoogleIntegration ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                    <span className="text-sm text-gray-500">{systemSettings.enableGoogleIntegration ? 'Enabled' : 'Disabled'}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={saveSystemSettings}
                className="mt-6 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2"
              >
                <Save className="w-4 h-4" />
                Save Changes
              </button>
            </div>
          )}
            </div>
          )}

          {activeTab === 'notificationsettings' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center flex-wrap gap-4">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <Bell className="w-6 h-6" />
                  Notifications
                  {unreadCount.count > 0 && (
                    <span className="bg-red-500 text-white text-sm font-bold rounded-full px-3 py-1">
                      {unreadCount.count} unread
                    </span>
                  )}
                </h2>
                {notifications.length > 0 && unreadCount.count > 0 && (
                  <button
                    onClick={() => markAllAsReadMutation.mutate()}
                    disabled={markAllAsReadMutation.isLoading}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2 text-sm font-semibold"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Mark All as Read
                  </button>
                )}
              </div>
              {notifications.length === 0 ? (
                <div className="text-center py-12">
                  <Bell className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500 dark:text-gray-400 text-lg">No notifications yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map((notification) => {
                    const getPriorityIcon = () => {
                      switch (notification.priority) {
                        case 'critical': return <AlertTriangle className="w-5 h-5 text-red-500" />;
                        case 'high': return <AlertCircle className="w-5 h-5 text-orange-500" />;
                        case 'medium': return <Info className="w-5 h-5 text-blue-500" />;
                        default: return <Info className="w-5 h-5 text-gray-500" />;
                      }
                    };
                    const getPriorityColor = () => {
                      switch (notification.priority) {
                        case 'critical': return 'border-red-500 bg-red-50 dark:bg-red-900/20';
                        case 'high': return 'border-orange-500 bg-orange-50 dark:bg-orange-900/20';
                        case 'medium': return 'border-blue-500 bg-blue-50 dark:bg-blue-900/20';
                        default: return 'border-gray-300 bg-white dark:bg-gray-800';
                      }
                    };
                    return (
                      <div key={notification._id} className={`border-l-4 rounded-lg p-4 shadow-sm transition-all ${notification.isRead ? 'opacity-75 ' + getPriorityColor() : getPriorityColor() + ' font-semibold'}`} onClick={() => { if (!notification.isRead) markAsReadMutation.mutate(notification._id); }}>
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3 flex-1">
                            <div className="mt-1">{getPriorityIcon()}</div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h3 className={`font-semibold ${notification.isRead ? 'text-gray-700 dark:text-gray-300' : 'text-gray-900 dark:text-white'}`}>{notification.title}</h3>
                                {!notification.isRead && <span className="bg-blue-500 text-white text-xs px-2 py-0.5 rounded-full">New</span>}
                              </div>
                              <p className={`text-sm ${notification.isRead ? 'text-gray-600 dark:text-gray-400' : 'text-gray-700 dark:text-gray-300'}`}>{notification.message}</p>
                              <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                                <span>{new Date(notification.createdAt).toLocaleString()}</span>
                                {notification.metadata?.updatedBy && <span>By: {notification.metadata.updatedBy}</span>}
                                {notification.metadata?.amount && <span className="font-semibold text-green-600 dark:text-green-400">Amount: {notification.metadata.amount.toLocaleString()}</span>}
                                {notification.metadata?.category && <span className="px-2 py-1 bg-gray-200 dark:bg-gray-700 rounded">{notification.metadata.category}</span>}
                              </div>
                            </div>
                          </div>
                          {!notification.isRead && <button onClick={(e) => { e.stopPropagation(); markAsReadMutation.mutate(notification._id); }} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300" title="Mark as read"><CheckCircle className="w-5 h-5" /></button>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
          {systemSubTab === 'payments' && user?.role === 'super_admin' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center flex-wrap gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                    <History className="w-6 h-6" />
                    Subscription History
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                    Track all subscription payments and revenue from institutes
                  </p>
                </div>
              </div>

              {paymentsData && (
                <>
                  {/* Revenue Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Total Revenue</p>
                      <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                        ${paymentsData.statistics.total}
                      </p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">This Month</p>
                      <p className="text-2xl font-bold text-indigo-600 mt-1">
                        ${paymentsData.statistics.thisMonth}
                      </p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Today</p>
                      <p className="text-2xl font-bold text-green-600 mt-1">
                        ${paymentsData.statistics.today}
                      </p>
                    </div>
                    <div className="bg-white dark:bg-gray-800 p-4 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm">
                      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">Premium Revenue</p>
                      <p className="text-2xl font-bold text-purple-600 mt-1">
                        ${paymentsData.statistics.byPlan.premium}
                      </p>
                    </div>
                  </div>

                  {/* Payments Table */}
                  <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-sm">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left">
                        <thead className="bg-gray-50 dark:bg-gray-700/50">
                          <tr>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Transaction ID</th>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Institute</th>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Plan</th>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Amount</th>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                            <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                          {paymentsData.payments.map((payment) => (
                            <tr key={payment._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                              <td className="px-4 py-4">
                                <code className="text-xs font-mono text-gray-500">{payment.transactionId}</code>
                              </td>
                              <td className="px-4 py-4">
                                <div className="font-medium text-gray-900 dark:text-white">{payment.instituteId?.name}</div>
                                <div className="text-xs text-gray-500 capitalize">{payment.instituteId?.instituteType}</div>
                              </td>
                              <td className="px-4 py-4">
                                <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium capitalize ${
                                  payment.plan === 'premium' ? 'bg-purple-100 text-purple-700' :
                                  payment.plan === 'enterprise' ? 'bg-blue-100 text-blue-700' :
                                  'bg-gray-100 text-gray-700'
                                }`}>
                                  {payment.plan}
                                </span>
                              </td>
                              <td className="px-4 py-4">
                                <span className="font-bold text-gray-900 dark:text-white">${payment.amount}</span>
                              </td>
                              <td className="px-4 py-4 text-sm text-gray-500">
                                {new Date(payment.paymentDate).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric'
                                })}
                              </td>
                              <td className="px-4 py-4">
                                <span className="inline-flex items-center gap-1 text-xs font-medium text-green-600">
                                  <CheckCircle className="w-3 h-3" />
                                  {payment.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {paymentsData.payments.length === 0 && (
                      <div className="text-center py-12">
                        <History className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500 dark:text-gray-400">No payments recorded yet.</p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
