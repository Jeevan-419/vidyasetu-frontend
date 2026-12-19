import React from 'react';
import { useApp } from '../../context/AppContext';

const NAV_ITEMS = [
  { id: 'dashboard', icon: '📊', label: 'Dashboard' },
  { id: 'students', icon: '👨‍🎓', label: 'Students' },
  { id: 'attendance', icon: '📅', label: 'Attendance' },
  { id: 'grades', icon: '🏆', label: 'Grades & Reports' },
  { id: 'timetable', icon: '🕒', label: 'Timetable' },
  { id: 'fees', icon: '₹', label: 'Fees Management' },
  { id: 'teachers', icon: '👩‍🏫', label: 'Teachers' }
];

export default function Sidebar() {
  const { currentView, navigateTo, mobileSidebarOpen, logout } = useApp();

  return (
    <aside
      className={`sidebar ${mobileSidebarOpen ? 'active' : ''}`}
      aria-label="Main Navigation"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className="kolam-decor top-right"
        style={{ opacity: 0.15, filter: 'invert(1)', width: 40, height: 40, top: 5, right: 5 }}
      />

      <div className="sidebar-brand">
        <div className="brand-logo">
          <svg viewBox="0 0 100 100" className="brand-icon">
            <path
              d="M50 15 C35 35 15 45 15 65 C15 80 30 85 50 85 C70 85 85 80 85 65 C85 45 65 35 50 15 Z"
              fill="none"
              stroke="#FF9933"
              strokeWidth="4"
            />
            <path
              d="M50 35 C42 48 28 55 28 68 C28 75 36 78 50 78 C64 78 72 75 72 68 C72 55 58 48 50 35 Z"
              fill="#138808"
              opacity="0.15"
            />
            <path
              d="M50 40 C44 50 35 55 35 68 C35 73 40 75 50 75 C60 75 65 73 65 68 C65 50 56 50 50 40 Z"
              fill="#FF9933"
              opacity="0.3"
            />
            <circle cx="50" cy="65" r="8" fill="#003366" />
          </svg>
        </div>
        <div className="brand-text">
          <h1 className="brand-title">VIDYASETU</h1>
          <span className="brand-subtitle">DIGITAL CAMPUS</span>
        </div>
      </div>

      <div className="sidebar-divider kolam-divider" style={{ opacity: 0.3, filter: 'invert(1)', margin: '5px 20px' }} />

      <nav className="nav-menu">
        {NAV_ITEMS.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={`nav-item ${currentView === item.id ? 'active' : ''}`}
            id={`nav-${item.id}`}
            onClick={(e) => {
              e.preventDefault();
              navigateTo(item.id);
            }}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </a>
        ))}

        <a
          href="#logout"
          className="nav-item"
          id="nav-logout"
          style={{ borderTop: '1px dashed rgba(255,255,255,0.15)', marginTop: 10 }}
          onClick={(e) => {
            e.preventDefault();
            logout();
          }}
        >
          <span className="nav-icon">🚪</span>
          <span className="nav-label">Logout</span>
        </a>
      </nav>

      <div className="shloka-card">
        <p className="shloka-translation">"Knowledge is that which liberates"</p>
      </div>
    </aside>
  );
}
