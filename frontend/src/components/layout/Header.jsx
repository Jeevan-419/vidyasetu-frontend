import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';

export default function Header() {
  const {
    user,
    logout,
    theme,
    setTheme,
    textSize,
    setTextSize,
    screenReaderMode,
    setScreenReaderMode,
    setSrAnnouncement,
    networkStatus,
    setNetworkStatus,
    alertToast,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setSidebarCollapsed,
    setMobileSidebarOpen,
    currentView,
    navigateTo,
    setPendingSearch
  } = useApp();

  const [a11yOpen, setA11yOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchVal, setSearchVal] = useState('');

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    const closeAll = () => {
      setA11yOpen(false);
      setNotifOpen(false);
      setMobileSidebarOpen(false);
    };
    document.addEventListener('click', closeAll);
    return () => document.removeEventListener('click', closeAll);
  }, [setMobileSidebarOpen]);

  const handleSidebarToggle = (e) => {
    e.stopPropagation();
    if (window.innerWidth <= 768) {
      setMobileSidebarOpen((prev) => !prev);
    } else {
      setSidebarCollapsed((prev) => !prev);
    }
  };

  const handleNetworkChange = (e) => {
    const isOnline = e.target.checked;
    setNetworkStatus(isOnline ? 'online' : 'offline');
    if (isOnline) {
      alertToast('Back online. Syncing data...');
    } else {
      alertToast('Offline Mode: Saving changes to local browser cache.');
    }
  };

  const handleThemeToggle = () => {
    setTheme((prev) => (prev === 'dark' ? 'default' : 'dark'));
  };

  const handleContrastToggle = (e) => {
    setTheme(e.target.checked ? 'high-contrast' : 'default');
  };

  const handleSrToggle = (e) => {
    setScreenReaderMode(e.target.checked);
    if (e.target.checked) {
      setSrAnnouncement('Screen reader accessibility mode activated.');
    }
  };

  const handleGlobalSearch = (e) => {
    const val = e.target.value;
    setSearchVal(val);
    setPendingSearch(val.trim().toLowerCase());
    if (currentView !== 'students') {
      navigateTo('students');
    }
  };

  const displayName = user.username ? user.username.charAt(0).toUpperCase() + user.username.slice(1) : 'Admin';
  const initials = (user.username || 'AB').substring(0, 2).toUpperCase();

  return (
    <header className="app-header">
      <div className="header-left">
        <button id="sidebar-toggle" className="sidebar-toggle" aria-label="Toggle Navigation Menu" onClick={handleSidebarToggle}>
          ☰
        </button>
        <div className="header-search">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            id="global-search"
            placeholder="Search Roll No, Name..."
            aria-label="Search students or records"
            value={searchVal}
            onChange={handleGlobalSearch}
          />
        </div>
      </div>

      <div className="header-right">
        <div className="network-simulator">
          <label className="toggle-switch">
            <input type="checkbox" id="network-toggle" checked={networkStatus === 'online'} onChange={handleNetworkChange} />
            <span className="slider" />
          </label>
          <span className={`network-status-label ${networkStatus === 'offline' ? 'network-status-offline' : ''}`} id="network-status-text">
            {networkStatus === 'online' ? 'Online (5G)' : 'Offline Mode'}
          </span>
        </div>

        <button
          className="theme-switch-btn"
          id="theme-toggle-btn"
          title="Toggle Dark/Light Mode"
          aria-label="Toggle dark mode"
          onClick={handleThemeToggle}
        >
          {theme === 'dark' ? '☀️' : '🌙'}
        </button>

        <div className="a11y-panel-container">
          <button
            className="header-btn"
            id="a11y-btn"
            title="Accessibility Settings"
            aria-haspopup="true"
            aria-expanded={a11yOpen}
            onClick={(e) => {
              e.stopPropagation();
              setNotifOpen(false);
              setA11yOpen((prev) => !prev);
            }}
          >
            ♿ Accessibility
          </button>
          <div className={`dropdown-menu a11y-menu ${a11yOpen ? 'active' : ''}`} id="a11y-dropdown" onClick={(e) => e.stopPropagation()}>
            <div className="a11y-option">
              <span>Text Size</span>
              <div className="btn-group">
                <button
                  id="font-dec"
                  className={`a11y-control-btn ${textSize === 'sm' ? 'active' : ''}`}
                  title="Decrease Font"
                  onClick={() => setTextSize('sm')}
                >
                  -
                </button>
                <button
                  id="font-normal"
                  className={`a11y-control-btn ${textSize === 'normal' ? 'active' : ''}`}
                  title="Reset Font"
                  onClick={() => setTextSize('normal')}
                >
                  Normal
                </button>
                <button
                  id="font-inc"
                  className={`a11y-control-btn ${textSize === 'lg' ? 'active' : ''}`}
                  title="Increase Font"
                  onClick={() => setTextSize('lg')}
                >
                  +
                </button>
              </div>
            </div>
            <div className="a11y-option">
              <span>High Contrast</span>
              <label className="toggle-switch">
                <input type="checkbox" id="contrast-toggle" checked={theme === 'high-contrast'} onChange={handleContrastToggle} />
                <span className="slider" />
              </label>
            </div>
            <div className="a11y-option">
              <span>Screen Reader Mode</span>
              <label className="toggle-switch">
                <input type="checkbox" id="screenreader-toggle" checked={screenReaderMode} onChange={handleSrToggle} />
                <span className="slider" />
              </label>
            </div>
          </div>
        </div>

        <div className="notification-container">
          <button
            className="header-btn notification-bell"
            id="notification-btn"
            aria-label={`Notifications, ${unreadCount} unread items`}
            onClick={(e) => {
              e.stopPropagation();
              setA11yOpen(false);
              setNotifOpen((prev) => !prev);
            }}
          >
            🔔
            {unreadCount > 0 && (
              <span className="badge" id="notif-count" style={{ display: 'flex' }}>
                {unreadCount}
              </span>
            )}
          </button>
          <div className={`dropdown-menu notifications-menu ${notifOpen ? 'active' : ''}`} id="notifications-dropdown" onClick={(e) => e.stopPropagation()}>
            <div className="notif-header">
              <h3>Recent Alerts</h3>
              <button id="mark-all-read" className="text-btn" onClick={markAllNotificationsRead}>
                Mark all as read
              </button>
            </div>
            <ul className="notif-list" id="notif-list">
              {notifications.map((n) => (
                <li
                  key={n.id}
                  className={`notif-item ${n.unread ? 'unread' : ''}`}
                  onClick={() => markNotificationRead(n.id)}
                >
                  <div className="notif-title">{n.title}</div>
                  <div className="notif-time">🕒 {n.time}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="profile-card">
          <div className="profile-avatar">
            <span className="avatar-initials">{initials}</span>
          </div>
          <div className="profile-info">
            <div className="profile-name">{displayName}</div>
            <div className="profile-role">{user.role || 'Principal / Administrator'}</div>
          </div>
          <button
            id="header-logout-btn"
            className="logout-btn-header"
            title="Logout"
            onClick={(e) => {
              e.stopPropagation();
              logout();
            }}
          >
            🚪
          </button>
        </div>
      </div>
    </header>
  );
}
