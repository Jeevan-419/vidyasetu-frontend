import React from 'react';
import { useApp } from '../../context/AppContext';

export default function LoaderOverlay() {
  const { isLoadingView } = useApp();

  return (
    <div id="loader-overlay" className={`loader-overlay ${isLoadingView ? '' : 'hidden'}`}>
      <div className="loader-container">
        <svg className="chakra-loader" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="40" stroke="#FF9933" strokeWidth="2" fill="none" strokeDasharray="10 5" />
          <circle cx="50" cy="50" r="30" stroke="#003366" strokeWidth="4" fill="none" />
          <g stroke="#003366" strokeWidth="2">
            <line x1="50" y1="20" x2="50" y2="80" />
            <line x1="20" y1="50" x2="80" y2="50" />
            <line x1="29" y1="29" x2="71" y2="71" />
            <line x1="71" y1="29" x2="29" y2="71" />
            <line x1="50" y1="50" x2="60" y2="21" />
            <line x1="50" y1="50" x2="40" y2="79" />
            <line x1="50" y1="50" x2="79" y2="40" />
            <line x1="50" y1="50" x2="21" y2="60" />
            <line x1="50" y1="50" x2="39" y2="21" />
            <line x1="50" y1="50" x2="61" y2="79" />
            <line x1="50" y1="50" x2="79" y2="60" />
            <line x1="50" y1="50" x2="21" y2="40" />
          </g>
          <circle cx="50" cy="50" r="5" fill="#003366" />
        </svg>
        <p id="loader-text" className="loader-text">
          please wait...
        </p>
      </div>
    </div>
  );
}
