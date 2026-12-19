import React from 'react';
import { useApp } from '../../context/AppContext';

export default function OfflineBar() {
  const { networkStatus } = useApp();

  return (
    <div
      id="offline-bar"
      className={`offline-bar ${networkStatus === 'offline' ? '' : 'hidden'}`}
      role="alert"
      aria-live="assertive"
    >
      <span className="alert-icon">⚠️</span>
      <span id="offline-bar-text">Offline Mode: Saving changes to local browser cache.</span>
    </div>
  );
}
