import React, { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, Calendar, DollarSign, Clock, CheckCircle2, AlertCircle, FileText, 
  Plus, Eye, EyeOff, Search, Filter, PlayCircle, RefreshCw, CreditCard, ChevronRight, UserCheck, Check, Info, ArrowUpRight, ArrowDownLeft
} from 'lucide-react';
import api from '../../utils/api';

const FeeSettings = () => {
  const [activeTab, setActiveTab] = useState('settings');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  // Data states
  const [settings, setSettings] = useState({
    isAutoGenerationEnabled: true,
    autoGenerationDate: 1,
    defaultMonthlyFee: 5000,
    defaultExamFee: 0,
    defaultTransportFee: 0,
    defaultFineCharges: 100,
    defaultAnnualFee: 0,
    classOverrides: [],
    studentOverrides: []
  });

  const [dues, setDues] = useState([]);
  const [duesFilter, setDuesFilter] = useState({ month: new Date().getMonth() + 1, year: new Date().getFullYear(), visibility: 'visible', search: '' });
  const [logs, setLogs] = useState([]);
  const [stats, setStats] = useState(null);

  // Modals
  const [showManualDueModal, setShowManualDueModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [selectedDue, setSelectedDue] = useState(null);

  // Form states for modals
  const [manualDueForm, setManualDueForm] = useState({
    studentId: '',
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    dueDate: new Date(new Date().getFullYear(), new Date().getMonth(), 10).toISOString().split('T')[0],
    monthlyFeeAmount: 5000,
    examFeeAmount: 0,
    transportFeeAmount: 0,
    fineAmount: 0,
    annualFeeAmount: 0,
    extraChargesAmount: 0,
    extraChargesNote: '',
    discountAmount: 0,
    scholarshipAmount: 0
  });

  const [payForm, setPayForm] = useState({
    amountPaid: '',
    paymentMethod: 'cash',
    paymentDate: new Date().toISOString().split('T')[0],
    notes: ''
  });

  const [studentsList, setStudentsList] = useState([]);
  const [coursesList, setCoursesList] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [classOverrideForm, setClassOverrideForm] = useState({
    monthlyFee: '',
    examFee: '',
    transportFee: '',
    annualFee: ''
  });
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [studentOverrideForm, setStudentOverrideForm] = useState({
    monthlyFee: '',
    discountAmount: '',
    scholarshipPercentage: ''
  });

  useEffect(() => {
    fetchSettings();
    fetchStudents();
    fetchCourses();
  }, []);

  useEffect(() => {
    if (activeTab === 'dues') fetchDues();
    if (activeTab === 'logs') fetchLogs();
    if (activeTab === 'reports') fetchStats();
  }, [activeTab, duesFilter.month, duesFilter.year, duesFilter.visibility]);

  const showToast = (msg, type = 'success') => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await api.get('/monthly-fees/settings');
      if (res.data) setSettings(res.data);
    } catch (err) {
      showToast('Error loading fee settings', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await api.get('/students?status=active');
      setStudentsList(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCourses = async () => {
    try {
      const res = await api.get('/courses');
      setCoursesList(res.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchDues = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/monthly-fees/dues?month=${duesFilter.month}&year=${duesFilter.year}&visibility=${duesFilter.visibility}`);
      setDues(res.data || []);
    } catch (err) {
      showToast('Error loading monthly dues', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/monthly-fees/logs');
      setLogs(res.data || []);
    } catch (err) {
      showToast('Error loading generation logs', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await api.get('/monthly-fees/stats');
      setStats(res.data || null);
    } catch (err) {
      showToast('Error loading dashboard analytics', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddClassOverride = () => {
    if (!selectedCourseId) return showToast('Please select a class first', 'error');
    
    // Find course name for display
    const course = coursesList.find(c => c._id === selectedCourseId);
    
    const newOverride = {
      courseId: { _id: selectedCourseId, name: course?.name },
      monthlyFee: classOverrideForm.monthlyFee ? parseFloat(classOverrideForm.monthlyFee) : null,
      examFee: classOverrideForm.examFee ? parseFloat(classOverrideForm.examFee) : null,
      transportFee: classOverrideForm.transportFee ? parseFloat(classOverrideForm.transportFee) : null,
      annualFee: classOverrideForm.annualFee ? parseFloat(classOverrideForm.annualFee) : null
    };

    // Check if class already exists, if so update it
    const existingIndex = settings.classOverrides.findIndex(co => 
      co.courseId?._id === selectedCourseId || co.courseId === selectedCourseId
    );

    const updatedOverrides = [...settings.classOverrides];
    if (existingIndex >= 0) {
      updatedOverrides[existingIndex] = newOverride;
    } else {
      updatedOverrides.push(newOverride);
    }

    setSettings({ ...settings, classOverrides: updatedOverrides });
    setClassOverrideForm({ monthlyFee: '', examFee: '', transportFee: '', annualFee: '' });
    setSelectedCourseId('');
    showToast('Class override added to pending changes. Save to apply.');
  };

  const handleRemoveClassOverride = (indexToRemove) => {
    const updatedOverrides = settings.classOverrides.filter((_, idx) => idx !== indexToRemove);
    setSettings({ ...settings, classOverrides: updatedOverrides });
  };

  const handleAddStudentOverride = () => {
    if (!selectedStudentId) return showToast('Please select a student first', 'error');
    
    const student = studentsList.find(s => s._id === selectedStudentId);
    
    const newOverride = {
      studentId: { _id: selectedStudentId, personalInfo: student?.personalInfo, srNo: student?.srNo, rollNo: student?.rollNo },
      monthlyFee: studentOverrideForm.monthlyFee ? parseFloat(studentOverrideForm.monthlyFee) : null,
      discountAmount: studentOverrideForm.discountAmount ? parseFloat(studentOverrideForm.discountAmount) : 0,
      scholarshipPercentage: studentOverrideForm.scholarshipPercentage ? parseFloat(studentOverrideForm.scholarshipPercentage) : 0
    };

    const existingIndex = settings.studentOverrides.findIndex(so => 
      so.studentId?._id === selectedStudentId || so.studentId === selectedStudentId
    );

    const updatedOverrides = [...settings.studentOverrides];
    if (existingIndex >= 0) {
      updatedOverrides[existingIndex] = newOverride;
    } else {
      updatedOverrides.push(newOverride);
    }

    setSettings({ ...settings, studentOverrides: updatedOverrides });
    setStudentOverrideForm({ monthlyFee: '', discountAmount: '', scholarshipPercentage: '' });
    setSelectedStudentId('');
    showToast('Student override added to pending changes. Save to apply.');
  };

  const handleRemoveStudentOverride = (indexToRemove) => {
    const updatedOverrides = settings.studentOverrides.filter((_, idx) => idx !== indexToRemove);
    setSettings({ ...settings, studentOverrides: updatedOverrides });
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/monthly-fees/settings', settings);
      showToast('Fee settings updated successfully');
    } catch (err) {
      showToast('Failed to save settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRunAutoGenerate = async () => {
    if (!window.confirm(`Run automatic fee generation for Month ${duesFilter.month}/${duesFilter.year}?`)) return;
    setActionLoading(true);
    try {
      const res = await api.post('/monthly-fees/auto-generate', { month: duesFilter.month, year: duesFilter.year });
      showToast(`Success: Generated dues for ${res.data?.result?.studentsProcessed || 0} active students.`);
      fetchDues();
    } catch (err) {
      showToast(err.response?.data?.message || 'Error generating fees', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateManualDue = async (e) => {
    e.preventDefault();
    if (!manualDueForm.studentId) return showToast('Please select a student', 'error');
    setSaving(true);
    try {
      await api.post('/monthly-fees/dues/manual', manualDueForm);
      showToast('Manual due created successfully');
      setShowManualDueModal(false);
      fetchDues();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create due', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePayDue = async (e) => {
    e.preventDefault();
    if (!payForm.amountPaid || parseFloat(payForm.amountPaid) <= 0) return showToast('Enter valid amount', 'error');
    setSaving(true);
    try {
      await api.put(`/monthly-fees/dues/${selectedDue._id}/pay`, payForm);
      showToast('Payment recorded successfully');
      setShowPayModal(false);
      fetchDues();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to record payment', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleHide = async (due) => {
    try {
      if (due.visibilityStatus === 'hidden') {
        await api.put(`/monthly-fees/dues/${due._id}/unhide`);
        showToast('Due record restored successfully');
      } else {
        if (!window.confirm('Hide this due record from active lists?')) return;
        await api.put(`/monthly-fees/dues/${due._id}/hide`, { reason: 'Admin requested hide' });
        showToast('Due record hidden successfully');
      }
      fetchDues();
    } catch (err) {
      showToast('Failed to change visibility', 'error');
    }
  };

  const filteredDuesList = dues.filter(d => {
    if (!duesFilter.search) return true;
    const name = d.studentId?.personalInfo?.fullName?.toLowerCase() || '';
    const roll = d.studentId?.rollNo?.toLowerCase() || d.studentId?.srNo?.toLowerCase() || '';
    return name.includes(duesFilter.search.toLowerCase()) || roll.includes(duesFilter.search.toLowerCase());
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-blue-900 via-indigo-900 to-purple-900 p-8 rounded-2xl text-white shadow-xl">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <span className="p-2.5 bg-white/10 rounded-xl backdrop-blur-md border border-white/20">
              <DollarSign className="w-8 h-8 text-blue-300" />
            </span>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight">Automatic Monthly Billing System</h1>
              <p className="text-blue-200 text-sm max-w-xl">Configure automated billing cycles, manage monthly dues, process carry-forward balances, and view financial logs.</p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRunAutoGenerate}
            disabled={actionLoading}
            className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold rounded-xl shadow-lg flex items-center gap-2.5 transition-all transform hover:scale-105 disabled:opacity-50"
          >
            {actionLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <PlayCircle className="w-5 h-5" />}
            Run Auto-Generate Now
          </button>
        </div>
      </div>

      {/* Toast Notification */}
      {notification && (
        <div className={`fixed top-6 right-6 z-50 p-4 rounded-xl shadow-2xl flex items-center gap-3 text-white transition-all transform animate-bounce ${
          notification.type === 'error' ? 'bg-red-600' : 'bg-emerald-600'
        }`}>
          {notification.type === 'error' ? <AlertCircle className="w-6 h-6" /> : <CheckCircle2 className="w-6 h-6" />}
          <span className="font-semibold">{notification.msg}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-gray-200 dark:border-gray-800 gap-2 bg-white dark:bg-gray-900 p-2 rounded-xl shadow-sm">
        <button
          onClick={() => setActiveTab('settings')}
          className={`flex items-center gap-2 px-5 py-3 rounded-lg font-semibold text-sm transition-all ${
            activeTab === 'settings' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
          }`}
        >
          <SettingsIcon className="w-4 h-4" />
          Auto Generation Settings
        </button>
        <button
          onClick={() => setActiveTab('dues')}
          className={`flex items-center gap-2 px-5 py-3 rounded-lg font-semibold text-sm transition-all ${
            activeTab === 'dues' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
          }`}
        >
          <Calendar className="w-4 h-4" />
          Monthly Dues Manager
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`flex items-center gap-2 px-5 py-3 rounded-lg font-semibold text-sm transition-all ${
            activeTab === 'logs' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          Auto-Generation Logs
        </button>
        <button
          onClick={() => setActiveTab('reports')}
          className={`flex items-center gap-2 px-5 py-3 rounded-lg font-semibold text-sm transition-all ${
            activeTab === 'reports' ? 'bg-blue-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800'
          }`}
        >
          <DollarSign className="w-4 h-4" />
          Fee Analytics & Reports
        </button>
      </div>

      {/* Tab Content 1: Settings */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl p-8 space-y-8 border border-gray-100 dark:border-gray-800">
          <div className="flex items-center justify-between pb-6 border-b border-gray-100 dark:border-gray-800">
            <div>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">General Fee System Configuration</h2>
              <p className="text-gray-500 text-sm">Define baseline charges and scheduling for automatic billing cycles.</p>
            </div>
            <div className="flex items-center gap-3">
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.isAutoGenerationEnabled}
                  onChange={(e) => setSettings({ ...settings, isAutoGenerationEnabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-600"></div>
                <span className="ml-3 font-bold text-gray-700 dark:text-gray-200">
                  {settings.isAutoGenerationEnabled ? 'Auto-Generation Active' : 'Auto-Generation Disabled'}
                </span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Monthly Billing Trigger Date</label>
              <div className="relative">
                <Calendar className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <select
                  value={settings.autoGenerationDate}
                  onChange={(e) => setSettings({ ...settings, autoGenerationDate: parseInt(e.target.value) })}
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 font-semibold focus:ring-2 focus:ring-blue-500"
                >
                  {[...Array(28)].map((_, i) => (
                    <option key={i + 1} value={i + 1}>Every month on the {i + 1}{i === 0 ? 'st' : i === 1 ? 'nd' : i === 2 ? 'rd' : 'th'} date</option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-gray-500">System checks daily and auto-bills active students on this day.</p>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Default Monthly Tuition Fee</label>
              <div className="relative">
                <DollarSign className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="number"
                  value={settings.defaultMonthlyFee}
                  onChange={(e) => setSettings({ ...settings, defaultMonthlyFee: parseFloat(e.target.value) || 0 })}
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 font-semibold focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <p className="text-xs text-gray-500">Standard monthly amount applied if no class/student override exists.</p>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Default Exam Fee</label>
              <div className="relative">
                <DollarSign className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="number"
                  value={settings.defaultExamFee}
                  onChange={(e) => setSettings({ ...settings, defaultExamFee: parseFloat(e.target.value) || 0 })}
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 font-semibold focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Default Transport Fee</label>
              <div className="relative">
                <DollarSign className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="number"
                  value={settings.defaultTransportFee}
                  onChange={(e) => setSettings({ ...settings, defaultTransportFee: parseFloat(e.target.value) || 0 })}
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 font-semibold focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Fine Charges (Per Overdue Cycle)</label>
              <div className="relative">
                <DollarSign className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="number"
                  value={settings.defaultFineCharges}
                  onChange={(e) => setSettings({ ...settings, defaultFineCharges: parseFloat(e.target.value) || 0 })}
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 font-semibold focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Annual Registration Fee</label>
              <div className="relative">
                <DollarSign className="absolute left-4 top-3.5 w-5 h-5 text-gray-400" />
                <input
                  type="number"
                  value={settings.defaultAnnualFee}
                  onChange={(e) => setSettings({ ...settings, defaultAnnualFee: parseFloat(e.target.value) || 0 })}
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 font-semibold focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-gray-100 dark:border-gray-800">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Class-Specific Fee Overrides</h3>
                <p className="text-sm text-gray-500">Configure custom fee structures for different classes (e.g. 5th Class vs 10th Class).</p>
              </div>
            </div>

            {/* Class Override Form */}
            <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 mb-8">
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
                <div className="space-y-2 md:col-span-1">
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">Select Class *</label>
                  <select
                    value={selectedCourseId}
                    onChange={(e) => setSelectedCourseId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 font-semibold focus:ring-2 focus:ring-blue-500 text-sm"
                  >
                    <option value="">-- Choose Class --</option>
                    {coursesList.map(c => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2 md:col-span-1">
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">Monthly Tuition</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <input
                      type="number" placeholder="Default"
                      value={classOverrideForm.monthlyFee}
                      onChange={(e) => setClassOverrideForm({ ...classOverrideForm, monthlyFee: e.target.value })}
                      className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 text-sm font-semibold"
                    />
                  </div>
                </div>
                <div className="space-y-2 md:col-span-1">
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">Exam Fee</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <input
                      type="number" placeholder="Default"
                      value={classOverrideForm.examFee}
                      onChange={(e) => setClassOverrideForm({ ...classOverrideForm, examFee: e.target.value })}
                      className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 text-sm font-semibold"
                    />
                  </div>
                </div>
                <div className="space-y-2 md:col-span-1">
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">Transport Fee</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <input
                      type="number" placeholder="Default"
                      value={classOverrideForm.transportFee}
                      onChange={(e) => setClassOverrideForm({ ...classOverrideForm, transportFee: e.target.value })}
                      className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 text-sm font-semibold"
                    />
                  </div>
                </div>
                <div className="md:col-span-1">
                  <button
                    type="button"
                    onClick={handleAddClassOverride}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow transition-all flex items-center justify-center gap-2 text-sm"
                  >
                    <Plus className="w-4 h-4" /> Add / Update
                  </button>
                </div>
              </div>
            </div>
            {settings.classOverrides && settings.classOverrides.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
                <table className="w-full text-left border-collapse bg-white dark:bg-gray-900">
                  <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-500 uppercase">
                    <tr>
                      <th className="py-3 px-4">Class / Course Name</th>
                      <th className="py-3 px-4 text-right">Monthly Fee</th>
                      <th className="py-3 px-4 text-right">Exam Fee</th>
                      <th className="py-3 px-4 text-right">Transport Fee</th>
                      <th className="py-3 px-4 text-right">Annual Fee</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-sm font-semibold">
                    {settings.classOverrides.map((override, idx) => (
                      <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <td className="py-3 px-4 text-blue-600">{override.courseId?.name || 'Unknown Class'}</td>
                        <td className="py-3 px-4 text-right">Rs. {override.monthlyFee ?? '-'}</td>
                        <td className="py-3 px-4 text-right">Rs. {override.examFee ?? '-'}</td>
                        <td className="py-3 px-4 text-right">Rs. {override.transportFee ?? '-'}</td>
                        <td className="py-3 px-4 text-right">Rs. {override.annualFee ?? '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6 bg-gray-50 dark:bg-gray-800/50 rounded-xl text-center text-gray-500 text-sm font-semibold">
                No specific class overrides added yet. All classes follow default fees.
              </div>
            )}
          </div>

          <div className="pt-8 border-t border-gray-100 dark:border-gray-800">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white">Student-Specific Fee Overrides</h3>
                <p className="text-sm text-gray-500">Add custom fee rules, discounts, or scholarships for specific students.</p>
              </div>
            </div>

            {/* Student Override Form */}
            <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-2xl border border-gray-200 dark:border-gray-700 mb-8">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                <div className="space-y-2 md:col-span-1">
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">Select Student *</label>
                  <select
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full px-4 py-2.5 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 font-semibold focus:ring-2 focus:ring-blue-500 text-sm"
                  >
                    <option value="">-- Choose Student --</option>
                    {studentsList.map(s => (
                      <option key={s._id} value={s._id}>{s.personalInfo?.fullName} (Roll: {s.rollNo || s.srNo})</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2 md:col-span-1">
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">Custom Monthly Fee</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <input
                      type="number" placeholder="Leave blank to use class default"
                      value={studentOverrideForm.monthlyFee}
                      onChange={(e) => setStudentOverrideForm({ ...studentOverrideForm, monthlyFee: e.target.value })}
                      className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 text-sm font-semibold"
                    />
                  </div>
                </div>
                <div className="space-y-2 md:col-span-1">
                  <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">Monthly Discount Amount</label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <input
                      type="number" placeholder="Fixed amount"
                      value={studentOverrideForm.discountAmount}
                      onChange={(e) => setStudentOverrideForm({ ...studentOverrideForm, discountAmount: e.target.value })}
                      className="w-full pl-9 pr-3 py-2.5 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 text-sm font-semibold text-emerald-600"
                    />
                  </div>
                </div>
                <div className="md:col-span-1">
                  <button
                    type="button"
                    onClick={handleAddStudentOverride}
                    className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl shadow transition-all flex items-center justify-center gap-2 text-sm"
                  >
                    <Plus className="w-4 h-4" /> Add Override
                  </button>
                </div>
              </div>
            </div>

            {settings.studentOverrides && settings.studentOverrides.length > 0 ? (
              <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
                <table className="w-full text-left border-collapse bg-white dark:bg-gray-900">
                  <thead className="bg-gray-50 dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 text-xs font-bold text-gray-500 uppercase">
                    <tr>
                      <th className="py-3 px-4">Student Name & Roll</th>
                      <th className="py-3 px-4 text-right">Custom Monthly Fee</th>
                      <th className="py-3 px-4 text-right">Fixed Discount</th>
                      <th className="py-3 px-4 text-right">Scholarship %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-sm font-semibold">
                    {settings.studentOverrides.map((override, idx) => (
                      <tr key={idx} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                        <td className="py-3 px-4 text-purple-600">
                          {override.studentId?.personalInfo?.fullName || 'Unknown'} 
                          <span className="text-gray-400 text-xs ml-2">(Roll: {override.studentId?.rollNo || override.studentId?.srNo})</span>
                        </td>
                        <td className="py-3 px-4 text-right">{override.monthlyFee ? `Rs. ${override.monthlyFee}` : 'Uses Class Default'}</td>
                        <td className="py-3 px-4 text-right text-emerald-600">{override.discountAmount ? `Rs. ${override.discountAmount}` : '-'}</td>
                        <td className="py-3 px-4 text-right text-emerald-600">{override.scholarshipPercentage ? `${override.scholarshipPercentage}%` : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6 bg-gray-50 dark:bg-gray-800/50 rounded-xl text-center text-gray-500 text-sm font-semibold">
                No specific student overrides added yet. All students follow class fees.
              </div>
            )}
          </div>


          <div className="pt-6 border-t border-gray-100 dark:border-gray-800 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg transition-all flex items-center gap-2"
            >
              {saving ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Check className="w-5 h-5" />}
              Save Configuration
            </button>
          </div>
        </form>
      )}

      {/* Tab Content 2: Monthly Dues Manager */}
      {activeTab === 'dues' && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl p-8 space-y-6 border border-gray-100 dark:border-gray-800">
          <div className="flex flex-col md:flex-row justify-between gap-4 pb-6 border-b border-gray-100 dark:border-gray-800">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800 p-1.5 rounded-xl">
                <select
                  value={duesFilter.month}
                  onChange={(e) => setDuesFilter({ ...duesFilter, month: parseInt(e.target.value) })}
                  className="bg-transparent font-bold px-3 py-1.5 rounded-lg focus:outline-none"
                >
                  {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map((m, i) => (
                    <option key={i + 1} value={i + 1}>{m}</option>
                  ))}
                </select>
                <select
                  value={duesFilter.year}
                  onChange={(e) => setDuesFilter({ ...duesFilter, year: parseInt(e.target.value) })}
                  className="bg-transparent font-bold px-3 py-1.5 rounded-lg focus:outline-none"
                >
                  {[2025, 2026, 2027, 2028].map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              {/* Visibility Filter Tabs */}
              <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
                <button
                  onClick={() => setDuesFilter({ ...duesFilter, visibility: 'visible' })}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    duesFilter.visibility === 'visible' ? 'bg-white dark:bg-gray-700 text-blue-600 shadow-sm' : 'text-gray-500'
                  }`}
                >
                  Active Records
                </button>
                <button
                  onClick={() => setDuesFilter({ ...duesFilter, visibility: 'hidden' })}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    duesFilter.visibility === 'hidden' ? 'bg-white dark:bg-gray-700 text-red-600 shadow-sm' : 'text-gray-500'
                  }`}
                >
                  Hidden Records
                </button>
                <button
                  onClick={() => setDuesFilter({ ...duesFilter, visibility: 'all' })}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    duesFilter.visibility === 'all' ? 'bg-white dark:bg-gray-700 text-purple-600 shadow-sm' : 'text-gray-500'
                  }`}
                >
                  All Records
                </button>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search student / roll no..."
                  value={duesFilter.search}
                  onChange={(e) => setDuesFilter({ ...duesFilter, search: e.target.value })}
                  className="pl-9 pr-4 py-2 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 text-sm focus:outline-none"
                />
              </div>
            </div>

            <button
              onClick={() => setShowManualDueModal(true)}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg flex items-center gap-2 transition-all self-start"
            >
              <Plus className="w-5 h-5" />
              Add Manual Due / Extra Charge
            </button>
          </div>

          {loading ? (
            <div className="py-12 text-center text-gray-500">Loading dues...</div>
          ) : filteredDuesList.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <FileText className="w-12 h-12 text-gray-300 mx-auto" />
              <h3 className="text-lg font-bold text-gray-700 dark:text-gray-300">No Dues Found</h3>
              <p className="text-gray-400 text-sm max-w-sm mx-auto">No monthly fee records exist for the selected period or filter criteria. Click 'Run Auto-Generate Now' to populate dues.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800 text-xs font-bold text-gray-400 uppercase tracking-wider">
                    <th className="py-4 px-4">Due No</th>
                    <th className="py-4 px-4">Student Info</th>
                    <th className="py-4 px-4 text-right">Fee Breakdown</th>
                    <th className="py-4 px-4 text-right">Previous Arrears</th>
                    <th className="py-4 px-4 text-right font-extrabold text-blue-600">Total Due</th>
                    <th className="py-4 px-4 text-right">Paid</th>
                    <th className="py-4 px-4 text-right font-extrabold text-red-600">Remaining</th>
                    <th className="py-4 px-4 text-center">Status</th>
                    <th className="py-4 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
                  {filteredDuesList.map(d => (
                    <tr key={d._id} className={`hover:bg-gray-50/50 dark:hover:bg-gray-800/50 transition-colors ${d.visibilityStatus === 'hidden' ? 'opacity-50 bg-gray-100/50 dark:bg-gray-800/30' : ''}`}>
                      <td className="py-4 px-4 font-mono font-bold text-gray-600 dark:text-gray-300">
                        {d.dueNo}
                        {d.visibilityStatus === 'hidden' && (
                          <span className="ml-2 px-2 py-0.5 bg-red-100 text-red-700 rounded text-xs font-bold">Hidden</span>
                        )}
                      </td>
                      <td className="py-4 px-4 font-semibold text-gray-900 dark:text-white">
                        <div>{d.studentId?.personalInfo?.fullName || 'N/A'}</div>
                        <div className="text-xs text-gray-400 font-mono">Roll: {d.studentId?.rollNo || d.studentId?.srNo}</div>
                      </td>
                      <td className="py-4 px-4 text-right text-gray-600 dark:text-gray-300">
                        <div>Tuition: Rs. {d.monthlyFeeAmount || 0}</div>
                        {(d.examFeeAmount > 0 || d.transportFeeAmount > 0) && (
                          <div className="text-xs text-gray-400">Exam: {d.examFeeAmount} | Trans: {d.transportFeeAmount}</div>
                        )}
                        {d.extraChargesAmount > 0 && (
                          <div className="text-xs text-purple-600 font-bold">+{d.extraChargesAmount} ({d.extraChargesNote || 'Extra'})</div>
                        )}
                      </td>
                      <td className="py-4 px-4 text-right font-semibold text-amber-600">Rs. {d.previousDueAmount || 0}</td>
                      <td className="py-4 px-4 text-right font-extrabold text-blue-600 text-base">Rs. {d.totalAmount || 0}</td>
                      <td className="py-4 px-4 text-right font-semibold text-emerald-600">Rs. {d.paidAmount || 0}</td>
                      <td className="py-4 px-4 text-right font-extrabold text-red-600 text-base">Rs. {d.remainingAmount || 0}</td>
                      <td className="py-4 px-4 text-center">
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                          d.status === 'paid' ? 'bg-emerald-100 text-emerald-800' :
                          d.status === 'partial' ? 'bg-amber-100 text-amber-800' :
                          d.status === 'overdue' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {d.status}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          {d.remainingAmount > 0 && (
                            <button
                              onClick={() => { setSelectedDue(d); setShowPayModal(true); }}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs shadow-md flex items-center gap-1.5 transition-all"
                            >
                              <CreditCard className="w-3.5 h-3.5" /> Pay
                            </button>
                          )}
                          <button
                            onClick={() => handleToggleHide(d)}
                            title={d.visibilityStatus === 'hidden' ? 'Restore / Unhide' : 'Hide Record'}
                            className={`p-1.5 rounded-lg border transition-all ${
                              d.visibilityStatus === 'hidden' ? 'bg-emerald-50 border-emerald-200 text-emerald-600 hover:bg-emerald-100' : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-red-50 hover:text-red-600'
                            }`}
                          >
                            {d.visibilityStatus === 'hidden' ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab Content 3: Auto-Generation Logs */}
      {activeTab === 'logs' && (
        <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl p-8 space-y-6 border border-gray-100 dark:border-gray-800">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white pb-4 border-b border-gray-100 dark:border-gray-800">System Audit & Generation Logs</h2>
          {loading ? (
            <div className="py-12 text-center text-gray-500">Loading logs...</div>
          ) : logs.length === 0 ? (
            <div className="py-16 text-center text-gray-400 font-semibold">No generation logs available.</div>
          ) : (
            <div className="space-y-4">
              {logs.map(log => (
                <div key={log._id} className="p-6 rounded-2xl border border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/30 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className={`p-2 rounded-xl ${log.status === 'success' ? 'bg-emerald-100 text-emerald-600' : 'bg-red-100 text-red-600'}`}>
                        {log.status === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
                      </span>
                      <div>
                        <div className="font-bold text-gray-900 dark:text-white">Batch Auto-Generation: Month {log.month}/{log.year}</div>
                        <div className="text-xs text-gray-500">Triggered via {log.triggeredBy.toUpperCase()} | Date: {new Date(log.runDate).toLocaleString()}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 text-sm font-semibold">
                      <div>Students Processed: <span className="text-blue-600">{log.studentsProcessed}</span></div>
                      <div>Total Generated: <span className="text-emerald-600">Rs. {log.totalGeneratedAmount}</span></div>
                    </div>
                  </div>
                  <div className="text-xs bg-white dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800 font-mono text-gray-600 dark:text-gray-300 space-y-1">
                    {log.details?.map((detail, idx) => <div key={idx}>• {detail}</div>)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab Content 4: Analytics */}
      {activeTab === 'reports' && stats && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-gradient-to-br from-blue-500 to-blue-700 p-6 rounded-2xl text-white shadow-xl">
              <div className="flex justify-between items-center opacity-80 text-sm font-semibold">
                <span>Total Billed (All Months)</span>
                <DollarSign className="w-5 h-5" />
              </div>
              <div className="text-3xl font-extrabold mt-3">Rs. {stats.totalBilled}</div>
            </div>
            <div className="bg-gradient-to-br from-emerald-500 to-teal-700 p-6 rounded-2xl text-white shadow-xl">
              <div className="flex justify-between items-center opacity-80 text-sm font-semibold">
                <span>Total Collected</span>
                <ArrowDownLeft className="w-5 h-5" />
              </div>
              <div className="text-3xl font-extrabold mt-3">Rs. {stats.totalCollected}</div>
            </div>
            <div className="bg-gradient-to-br from-rose-500 to-red-700 p-6 rounded-2xl text-white shadow-xl">
              <div className="flex justify-between items-center opacity-80 text-sm font-semibold">
                <span>Total Pending Arrears</span>
                <ArrowUpRight className="w-5 h-5" />
              </div>
              <div className="text-3xl font-extrabold mt-3">Rs. {stats.totalPending}</div>
            </div>
            <div className="bg-gradient-to-br from-purple-500 to-indigo-700 p-6 rounded-2xl text-white shadow-xl">
              <div className="flex justify-between items-center opacity-80 text-sm font-semibold">
                <span>Paid / Unpaid Ratio</span>
                <UserCheck className="w-5 h-5" />
              </div>
              <div className="text-3xl font-extrabold mt-3">{stats.paidCount} Paid / {stats.unpaidCount} Due</div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-xl p-8 border border-gray-100 dark:border-gray-800 space-y-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white pb-4 border-b border-gray-100 dark:border-gray-800">Pending Fee Defaulters List</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 dark:border-gray-800 text-xs font-bold text-gray-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Due No</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Billing Month</th>
                    <th className="py-3 px-4 text-right">Outstanding Amount</th>
                    <th className="py-3 px-4 text-center">Due Date</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-sm font-semibold">
                  {stats.pendingStudents?.map(s => (
                    <tr key={s.dueId} className="hover:bg-gray-50 dark:hover:bg-gray-800">
                      <td className="py-4 px-4 font-mono font-bold text-gray-600 dark:text-gray-300">{s.dueNo}</td>
                      <td className="py-4 px-4 text-gray-900 dark:text-white">
                        <div>{s.studentName}</div>
                        <div className="text-xs text-gray-400 font-mono">Roll: {s.rollNo}</div>
                      </td>
                      <td className="py-4 px-4 font-bold text-blue-600">{s.month}/{s.year}</td>
                      <td className="py-4 px-4 text-right font-extrabold text-red-600 text-base">Rs. {s.remainingAmount}</td>
                      <td className="py-4 px-4 text-center text-gray-500">{new Date(s.dueDate).toLocaleDateString()}</td>
                      <td className="py-4 px-4 text-center">
                        <span className="px-3 py-1 bg-red-100 text-red-800 font-bold uppercase text-xs rounded-full">{s.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal 1: Create Manual Due */}
      {showManualDueModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl max-w-2xl w-full p-8 border border-gray-100 dark:border-gray-800 space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Add Manual Due & Extra Charges</h2>
              <button onClick={() => setShowManualDueModal(false)} className="text-gray-400 hover:text-gray-600 font-extrabold text-2xl">&times;</button>
            </div>
            <form onSubmit={handleCreateManualDue} className="space-y-6">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300">Select Active Student *</label>
                <select
                  required
                  value={manualDueForm.studentId}
                  onChange={(e) => setManualDueForm({ ...manualDueForm, studentId: e.target.value })}
                  className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 font-semibold focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">-- Choose Student --</option>
                  {studentsList.map(s => (
                    <option key={s._id} value={s._id}>{s.personalInfo?.fullName} (Roll: {s.rollNo || s.srNo})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold">Month</label>
                  <input
                    type="number" min="1" max="12" required
                    value={manualDueForm.month}
                    onChange={(e) => setManualDueForm({ ...manualDueForm, month: parseInt(e.target.value) })}
                    className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold">Year</label>
                  <input
                    type="number" required
                    value={manualDueForm.year}
                    onChange={(e) => setManualDueForm({ ...manualDueForm, year: parseInt(e.target.value) })}
                    className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold">Tuition Fee</label>
                  <input
                    type="number" required
                    value={manualDueForm.monthlyFeeAmount}
                    onChange={(e) => setManualDueForm({ ...manualDueForm, monthlyFeeAmount: parseFloat(e.target.value) || 0 })}
                    className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border font-bold text-blue-600"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold">Extra Charges (Fine/Transport/Etc.)</label>
                  <input
                    type="number"
                    value={manualDueForm.extraChargesAmount}
                    onChange={(e) => setManualDueForm({ ...manualDueForm, extraChargesAmount: parseFloat(e.target.value) || 0 })}
                    className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border font-bold text-purple-600"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-semibold">Extra Charges Description Note</label>
                <input
                  type="text" placeholder="e.g. Lab breakage fee, late library book"
                  value={manualDueForm.extraChargesNote}
                  onChange={(e) => setManualDueForm({ ...manualDueForm, extraChargesNote: e.target.value })}
                  className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-emerald-600">Discount Amount</label>
                  <input
                    type="number"
                    value={manualDueForm.discountAmount}
                    onChange={(e) => setManualDueForm({ ...manualDueForm, discountAmount: parseFloat(e.target.value) || 0 })}
                    className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border font-bold text-emerald-600"
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-semibold text-emerald-600">Scholarship Deduction</label>
                  <input
                    type="number"
                    value={manualDueForm.scholarshipAmount}
                    onChange={(e) => setManualDueForm({ ...manualDueForm, scholarshipAmount: parseFloat(e.target.value) || 0 })}
                    className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border font-bold text-emerald-600"
                  />
                </div>
              </div>

              <div className="p-4 bg-blue-50 dark:bg-gray-800 rounded-2xl flex justify-between items-center text-lg font-extrabold">
                <span className="text-blue-900 dark:text-blue-200">Total Calculated Payable:</span>
                <span className="text-blue-600 text-2xl">
                  Rs. {Math.max(0, (manualDueForm.monthlyFeeAmount + manualDueForm.extraChargesAmount) - (manualDueForm.discountAmount + manualDueForm.scholarshipAmount))}
                </span>
              </div>

              <div className="flex justify-end gap-4 pt-4 border-t border-gray-100">
                <button
                  type="button" onClick={() => setShowManualDueModal(false)}
                  className="px-6 py-2.5 rounded-xl border font-bold text-gray-500 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit" disabled={saving}
                  className="px-8 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg"
                >
                  {saving ? 'Creating...' : 'Create Due'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Process Payment Modal */}
      {showPayModal && selectedDue && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl max-w-lg w-full p-8 border border-gray-100 dark:border-gray-800 space-y-6">
            <div className="flex justify-between items-center pb-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Process Monthly Fee Payment</h2>
              <button onClick={() => setShowPayModal(false)} className="text-gray-400 hover:text-gray-600 font-extrabold text-2xl">&times;</button>
            </div>
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-2xl space-y-2">
              <div className="text-sm font-semibold text-gray-500">Student: <span className="font-bold text-gray-900 dark:text-white">{selectedDue.studentId?.personalInfo?.fullName}</span></div>
              <div className="text-sm font-semibold text-gray-500">Due #${selectedDue.dueNo} ({selectedDue.month}/{selectedDue.year})</div>
              <div className="text-xl font-extrabold text-red-600 pt-1">Remaining Balance: Rs. {selectedDue.remainingAmount}</div>
            </div>
            <form onSubmit={handlePayDue} className="space-y-4">
              <div className="space-y-2">
                <label className="block text-sm font-semibold">Payment Amount (Rs.) *</label>
                <input
                  type="number" max={selectedDue.remainingAmount} required
                  placeholder={`Max: ${selectedDue.remainingAmount}`}
                  value={payForm.amountPaid}
                  onChange={(e) => setPayForm({ ...payForm, amountPaid: e.target.value })}
                  className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border text-xl font-extrabold text-emerald-600 focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-semibold">Payment Method</label>
                <select
                  value={payForm.paymentMethod}
                  onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}
                  className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border font-semibold focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="online">Online Payment</option>
                  <option value="cheque">Cheque</option>
                </select>
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-semibold">Payment Note / Ref No</label>
                <input
                  type="text" placeholder="Transaction ref, bank slip no"
                  value={payForm.notes}
                  onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })}
                  className="w-full p-3 bg-gray-50 dark:bg-gray-800 rounded-xl border"
                />
              </div>
              <div className="flex justify-end gap-4 pt-4 border-t border-gray-100">
                <button
                  type="button" onClick={() => setShowPayModal(false)}
                  className="px-6 py-2.5 rounded-xl border font-bold text-gray-500 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit" disabled={saving}
                  className="px-8 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg flex items-center gap-2"
                >
                  <CreditCard className="w-5 h-5" /> {saving ? 'Processing...' : 'Confirm Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FeeSettings;
