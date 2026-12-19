import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import StudentsPage from './pages/StudentsPage';
import AttendancePage from './pages/AttendancePage';
import GradesPage from './pages/GradesPage';
import TimetablePage from './pages/TimetablePage';
import FeesPage from './pages/FeesPage';
import TeachersPage from './pages/TeachersPage';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import LoaderOverlay from './components/layout/LoaderOverlay';
import OfflineBar from './components/layout/OfflineBar';
import Toast from './components/layout/Toast';
import StudentModal from './components/modals/StudentModal';
import PaymentModal from './components/modals/PaymentModal';
import ReceiptReportModal from './components/modals/ReceiptReportModal';
import TeacherModal from './components/modals/TeacherModal';
import TeacherProfileModal from './components/modals/TeacherProfileModal';

function LoadingSkeleton({ viewId }) {
  if (viewId === 'dashboard') {
    return (
      <div className="skeleton-wrapper">
        <div className="skeleton-element skeleton-header" style={{ width: 350, height: 40, marginBottom: 24 }} />
        <div className="skeleton-grid">
          <div className="skeleton-element skeleton-card" />
          <div className="skeleton-element skeleton-card" />
          <div className="skeleton-element skeleton-card" />
          <div className="skeleton-element skeleton-card" />
        </div>
        <div className="skeleton-row-main">
          <div className="skeleton-element skeleton-panel" style={{ height: 380 }} />
          <div className="skeleton-element skeleton-panel" style={{ height: 380 }} />
        </div>
      </div>
    );
  }
  if (viewId === 'students') {
    return (
      <div className="skeleton-wrapper">
        <div className="skeleton-element skeleton-header" style={{ width: 300, height: 40, marginBottom: 24 }} />
        <div className="skeleton-element" style={{ height: 60, borderRadius: 12, marginBottom: 24 }} />
        <div className="skeleton-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))' }}>
          <div className="skeleton-element" style={{ height: 250, borderRadius: 16 }} />
          <div className="skeleton-element" style={{ height: 250, borderRadius: 16 }} />
          <div className="skeleton-element" style={{ height: 250, borderRadius: 16 }} />
        </div>
      </div>
    );
  }
  return (
    <div className="skeleton-wrapper">
      <div className="skeleton-element skeleton-header" style={{ width: 280, height: 40, marginBottom: 24 }} />
      <div className="skeleton-element skeleton-panel" style={{ height: 400, borderRadius: 16 }} />
    </div>
  );
}

function AppShell() {
  const { isAuthenticated, currentView, isLoadingView, srAnnouncement } = useApp();

  const renderCurrentView = () => {
    if (isLoadingView) return <LoadingSkeleton viewId={currentView} />;
    switch (currentView) {
      case 'dashboard':
        return <DashboardPage />;
      case 'students':
        return <StudentsPage />;
      case 'attendance':
        return <AttendancePage />;
      case 'grades':
        return <GradesPage />;
      case 'timetable':
        return <TimetablePage />;
      case 'fees':
        return <FeesPage />;
      case 'teachers':
        return <TeachersPage />;
      default:
        return <h2>View Not Found</h2>;
    }
  };

  return (
    <>
      <div className="jaali-bg-pattern" />
      <LoaderOverlay />
      <OfflineBar />

      {!isAuthenticated ? (
        <LoginPage />
      ) : (
        <div className="app-layout">
          <Sidebar />
          <div className="main-container">
            <Header />
            <main id="main-content" className="content-area" aria-live="polite">
              {renderCurrentView()}
            </main>
          </div>
          <StudentModal />
          <PaymentModal />
          <ReceiptReportModal />
          <TeacherModal />
          <TeacherProfileModal />
        </div>
      )}

      {srAnnouncement && (
        <div
          id="sr-announcer"
          aria-live="assertive"
          style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}
        >
          {srAnnouncement}
        </div>
      )}
      <Toast />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
