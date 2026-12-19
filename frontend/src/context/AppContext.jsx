import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, getAuthToken, setAuthToken, setUnauthorizedHandler } from '../services/api';
import { BANGALORE_TIMEZONE, getBangaloreNowParts, getKolkataDateParts } from '../utils/dateTime';

const AppContext = createContext(null);

const DEFAULT_NOTIFICATIONS = [
  { id: 'n1', title: 'Republic Day Parade & Assembly Scheduled', unread: true, time: '10:00 AM' },
  { id: 'n2', title: 'Diwali Holidays Announcement (School Closed)', unread: true, time: 'Yesterday' },
  { id: 'n3', title: 'Weekly Yoga & Mindfulness Assembly', unread: false, time: '2 days ago' }
];

const DEFAULT_ACTIVITIES = [
  { id: 'act_1', text: 'Principal Adarsh Babu logged in.', time: '10:15 AM', type: 'auth' },
  { id: 'act_2', text: 'Saved trimester attendance for Class 12-A.', time: '09:30 AM', type: 'attendance' },
  { id: 'act_3', text: 'Fee invoice paid for Aarav Patel.', time: 'Yesterday', type: 'fees' }
];

const VALID_VIEWS = new Set(['dashboard', 'students', 'attendance', 'grades', 'timetable', 'fees', 'teachers']);

export function AppProvider({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(getAuthToken()));
  const [user, setUser] = useState(() => ({
    username: localStorage.getItem('gurukul_admin_username') || 'admin',
    role: localStorage.getItem('gurukul_admin_role') || 'Principal / Administrator'
  }));
  const [currentView, setCurrentView] = useState(() => {
    const hash = window.location.hash.slice(1);
    return VALID_VIEWS.has(hash) ? hash : 'dashboard';
  });
  const [isLoadingView, setIsLoadingView] = useState(false);

  const [theme, setTheme] = useState(() => localStorage.getItem('gurukul_theme') || 'default');
  const [textSize, setTextSize] = useState(() => localStorage.getItem('gurukul_textSize') || 'normal');
  const [screenReaderMode, setScreenReaderMode] = useState(false);
  const [srAnnouncement, setSrAnnouncement] = useState('');

  const [networkStatus, setNetworkStatus] = useState('online');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [ptms, setPtms] = useState([]);

  const [notifications, setNotifications] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('gurukul_notifications')) || DEFAULT_NOTIFICATIONS;
    } catch {
      return DEFAULT_NOTIFICATIONS;
    }
  });
  const [activities, setActivities] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('gurukul_activities')) || DEFAULT_ACTIVITIES;
    } catch {
      return DEFAULT_ACTIVITIES;
    }
  });

  const [pendingSearch, setPendingSearch] = useState('');
  const [nowTick, setNowTick] = useState(() => Date.now());
  const notifiedPeriodsRef = useRef({});

  const initialParts = getKolkataDateParts();
  const [calendarYear, setCalendarYear] = useState(initialParts.year);
  const [calendarMonth, setCalendarMonth] = useState(initialParts.month - 1);

  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef(null);

  // Modals state
  const [studentModalState, setStudentModalState] = useState({ open: false, studentId: null });
  const [paymentModalState, setPaymentModalState] = useState({ open: false, studentId: null, amount: 0 });
  const [receiptModalState, setReceiptModalState] = useState({ open: false, mode: null, studentId: null, historyItem: null });
  const [teacherModalState, setTeacherModalState] = useState({ open: false, teacherId: null });
  const [teacherProfileModalState, setTeacherProfileModalState] = useState({ open: false, teacherId: null });

  const alertToast = useCallback((msg) => {
    setToastMsg(msg);
    setToastVisible(true);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastVisible(false);
    }, 3500);
  }, []);

  const addActivity = useCallback((text, type = 'system') => {
    const timeStr = new Date().toLocaleTimeString('en-IN', {
      timeZone: BANGALORE_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    setActivities((prev) => {
      const next = [{ id: `act_${Date.now()}`, text, time: timeStr, type }, ...prev].slice(0, 20);
      localStorage.setItem('gurukul_activities', JSON.stringify(next));
      return next;
    });
  }, []);

  const addNotification = useCallback((title) => {
    const timeStr = new Date().toLocaleTimeString('en-IN', {
      timeZone: BANGALORE_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit'
    });
    setNotifications((prev) => {
      const next = [{ id: `notif_${Date.now()}`, title, unread: true, time: timeStr }, ...prev];
      localStorage.setItem('gurukul_notifications', JSON.stringify(next));
      return next;
    });
  }, []);

  const markNotificationRead = useCallback((id) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, unread: false } : n));
      localStorage.setItem('gurukul_notifications', JSON.stringify(next));
      return next;
    });
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, unread: false }));
      localStorage.setItem('gurukul_notifications', JSON.stringify(next));
      return next;
    });
  }, []);

  const logout = useCallback(
    (silent = false) => {
      setAuthToken(null);
      localStorage.removeItem('gurukul_admin_session');
      setIsAuthenticated(false);
      window.location.hash = '';
      if (!silent) {
        alertToast('Logged out successfully.');
      }
    },
    [alertToast]
  );

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout(true);
      alertToast('Session expired. Please sign in again.');
    });
  }, [logout, alertToast]);

  const refreshStateData = useCallback(async () => {
    if (!getAuthToken()) return;
    try {
      const [dbStudents, dbAttendance, dbHistory, dbTeachers, dbPtms] = await Promise.all([
        api.getStudents(),
        api.getAttendance(),
        api.getFeesHistory(),
        api.getTeachers(),
        api.getPtms()
      ]);
      setStudents(dbStudents || []);
      setAttendance(dbAttendance || {});
      setPaymentHistory(dbHistory || []);
      setTeachers(dbTeachers || []);
      setPtms(dbPtms || []);
    } catch (err) {
      if (err.status !== 401) {
        console.error('Failed to refresh state data:', err);
        alertToast('⚠️ Server synchronization failed.');
      }
    }
  }, [alertToast]);

  // Verify existing JWT on startup
  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setIsAuthenticated(false);
      return;
    }
    api
      .getMe()
      .then((res) => {
        if (res?.user) {
          setUser({
            username: res.user.username,
            role: res.user.role || 'Principal / Administrator'
          });
          setIsAuthenticated(true);
          return refreshStateData();
        }
        return null;
      })
      .catch(() => {
        setAuthToken(null);
        setIsAuthenticated(false);
      });
  }, [refreshStateData]);

  // Sync theme to <html data-theme="...">
  useEffect(() => {
    localStorage.setItem('gurukul_theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Sync text size & sidebar collapsed classes to <body>
  useEffect(() => {
    localStorage.setItem('gurukul_textSize', textSize);
    document.body.classList.remove('a11y-text-sm', 'a11y-text-lg', 'a11y-text-xl');
    if (textSize === 'sm') document.body.classList.add('a11y-text-sm');
    else if (textSize === 'lg') document.body.classList.add('a11y-text-lg');
    else if (textSize === 'xl') document.body.classList.add('a11y-text-xl');
  }, [textSize]);

  useEffect(() => {
    if (sidebarCollapsed) {
      document.body.classList.add('sidebar-collapsed');
    } else {
      document.body.classList.remove('sidebar-collapsed');
    }
  }, [sidebarCollapsed]);

  // Live clock ticker (updates automatically every minute on the minute boundary) + 3-min period reminders
  useEffect(() => {
    if (!isAuthenticated) return undefined;

    const checkReminders = () => {
      const now = new Date();
      setNowTick(now.getTime());
      const { weekday, minsOfDay, dateStr } = getBangaloreNowParts(now);
      if (['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].includes(weekday)) {
        const pTimes = [
          { id: 1, start: '08:00', label: 'Period 1' },
          { id: 2, start: '08:45', label: 'Period 2' },
          { id: 3, start: '09:40', label: 'Period 3' },
          { id: 4, start: '11:10', label: 'Period 4' },
          { id: 5, start: '12:05', label: 'Period 5' },
          { id: 6, start: '13:10', label: 'Period 6' }
        ];
        pTimes.forEach((p) => {
          const [sh, sm] = p.start.split(':').map(Number);
          const diff = sh * 60 + sm - minsOfDay;
          if (diff === 3) {
            const notifKey = `${dateStr}_${p.id}`;
            if (!notifiedPeriodsRef.current[notifKey]) {
              notifiedPeriodsRef.current[notifKey] = true;
              addNotification(`🔔 Lecture alert: ${p.label} starts in 3 minutes!`);
              alertToast(`🔔 Reminder: ${p.label} starts in 3 minutes!`);
            }
          }
        });
      }
    };

    checkReminders();
    let intervalId;
    const msUntilNextMinute = 60000 - (Date.now() % 60000);
    const timeoutId = setTimeout(() => {
      checkReminders();
      intervalId = setInterval(checkReminders, 60000);
    }, msUntilNextMinute);

    return () => {
      clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, [isAuthenticated, addNotification, alertToast]);

  const navigateTo = useCallback(
    async (viewId) => {
      if (!getAuthToken()) return;
      if (viewId === 'logout') {
        logout();
        return;
      }
      const target = VALID_VIEWS.has(viewId) ? viewId : 'dashboard';
      setIsLoadingView(true);
      await refreshStateData();
      setTimeout(() => {
        setCurrentView(target);
        window.location.hash = target;
        setMobileSidebarOpen(false);
        setIsLoadingView(false);
      }, 300);
    },
    [logout, refreshStateData]
  );

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.slice(1);
      if (VALID_VIEWS.has(hash) && isAuthenticated) {
        setCurrentView(hash);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [isAuthenticated]);

  const loginSuccess = useCallback(
    async (data) => {
      setAuthToken(data.token);
      localStorage.setItem('gurukul_admin_session', 'active');
      localStorage.setItem('gurukul_admin_username', data.username);
      localStorage.setItem('gurukul_admin_role', data.role || 'Principal / Administrator');
      setUser({
        username: data.username,
        role: data.role || 'Principal / Administrator'
      });
      setIsAuthenticated(true);
      alertToast(`Welcome back, ${data.username}!`);
      addActivity(`${data.username} logged in successfully.`, 'auth');
      await refreshStateData();
      setCurrentView('dashboard');
      window.location.hash = 'dashboard';
    },
    [addActivity, alertToast, refreshStateData]
  );

  const openStudentModal = useCallback(
    (studentId = null) => {
      if (networkStatus === 'offline') {
        alertToast('⚠️ Modifying student registry requires Online syncing state.');
        return;
      }
      setStudentModalState({ open: true, studentId });
    },
    [networkStatus, alertToast]
  );

  const closeStudentModal = useCallback(() => {
    setStudentModalState({ open: false, studentId: null });
  }, []);

  const openPaymentGate = useCallback((studentId, amount) => {
    setPaymentModalState({ open: true, studentId, amount });
  }, []);

  const closePaymentGate = useCallback(() => {
    setPaymentModalState({ open: false, studentId: null, amount: 0 });
  }, []);

  const openReportCard = useCallback((studentId) => {
    setReceiptModalState({ open: true, mode: 'report', studentId, historyItem: null });
  }, []);

  const openInvoiceReceipt = useCallback((historyItem) => {
    setReceiptModalState({ open: true, mode: 'invoice', studentId: null, historyItem });
  }, []);

  const closeReceiptModal = useCallback(() => {
    setReceiptModalState({ open: false, mode: null, studentId: null, historyItem: null });
  }, []);

  const openTeacherModal = useCallback((teacherId = null) => {
    setTeacherModalState({ open: true, teacherId });
  }, []);

  const closeTeacherModal = useCallback(() => {
    setTeacherModalState({ open: false, teacherId: null });
  }, []);

  const openTeacherProfile = useCallback((teacherId) => {
    setTeacherProfileModalState({ open: true, teacherId });
  }, []);

  const closeTeacherProfile = useCallback(() => {
    setTeacherProfileModalState({ open: false, teacherId: null });
  }, []);

  const currentTime = useMemo(() => new Date(nowTick), [nowTick]);

  const value = {
    isAuthenticated,
    user,
    loginSuccess,
    logout,
    currentView,
    navigateTo,
    isLoadingView,
    theme,
    setTheme,
    textSize,
    setTextSize,
    screenReaderMode,
    setScreenReaderMode,
    srAnnouncement,
    setSrAnnouncement,
    networkStatus,
    setNetworkStatus,
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    students,
    attendance,
    paymentHistory,
    teachers,
    ptms,
    refreshStateData,
    notifications,
    addNotification,
    markNotificationRead,
    markAllNotificationsRead,
    activities,
    addActivity,
    pendingSearch,
    setPendingSearch,
    currentTime,
    calendarYear,
    setCalendarYear,
    calendarMonth,
    setCalendarMonth,
    toastMsg,
    toastVisible,
    alertToast,
    studentModalState,
    openStudentModal,
    closeStudentModal,
    paymentModalState,
    openPaymentGate,
    closePaymentGate,
    receiptModalState,
    openReportCard,
    openInvoiceReceipt,
    closeReceiptModal,
    teacherModalState,
    openTeacherModal,
    closeTeacherModal,
    teacherProfileModalState,
    openTeacherProfile,
    closeTeacherProfile
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
