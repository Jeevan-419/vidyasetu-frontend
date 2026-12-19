import React from 'react';

export function SubjectIcon({ subjectName }) {
  const norm = subjectName.toLowerCase();
  if (norm.includes('yoga') || norm.includes('mindfulness') || norm.includes('prānāyāma')) {
    return <span style={{ fontSize: '1.1rem', lineHeight: 1 }}>🧘</span>;
  }
  if (norm.includes('math')) {
    return (
      <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2.5" fill="none">
        <path d="M4 12h16M12 4v16M7 7l10 10M17 7L7 17" />
      </svg>
    );
  }
  if (norm.includes('physics') || norm.includes('science') || norm.includes('chemistry') || norm.includes('lab')) {
    if (norm.includes('lab') || norm.includes('practical')) {
      return (
        <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" strokeWidth="2.2" fill="none">
          <path d="M9 3h6M10 3v13a3 3 0 0 0 4 0V3M8 9h8" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" strokeWidth="2" fill="none">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10zM2 12h20" />
      </svg>
    );
  }
  if (norm.includes('english')) {
    return (
      <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" strokeWidth="2" fill="none">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20M4 19.5V5.5A2.5 2.5 0 0 1 6.5 3H20v14H6.5a2.5 2.5 0 0 0-2.5 2.5z" />
      </svg>
    );
  }
  if (norm.includes('sanskrit') || norm.includes('hindi') || norm.includes('regional') || norm.includes('literature')) {
    return <span style={{ fontSize: '1.1rem', lineHeight: 1 }}>🪔</span>;
  }
  if (norm.includes('social') || norm.includes('history') || norm.includes('studies') || norm.includes('civics')) {
    return (
      <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" strokeWidth="2" fill="none">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    );
  }
  if (norm.includes('vocal') || norm.includes('music') || norm.includes('strings') || norm.includes('recital') || norm.includes('veena')) {
    return (
      <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" strokeWidth="2" fill="none">
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </svg>
    );
  }
  if (norm.includes('bharatanatyam') || norm.includes('dance')) {
    return <span style={{ fontSize: '1.1rem', lineHeight: 1 }}>💃</span>;
  }
  if (norm.includes('kabaddi') || norm.includes('sports') || norm.includes('kho-kho') || norm.includes('practice')) {
    return (
      <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" strokeWidth="2" fill="none">
        <circle cx="12" cy="12" r="10" />
        <path d="M6 12l4 4 8-8" />
      </svg>
    );
  }
  if (norm.includes('test') || norm.includes('prep') || norm.includes('board')) {
    return (
      <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" strokeWidth="2" fill="none">
        <path d="M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
      </svg>
    );
  }
  if (norm.includes('assembly') || norm.includes('thiruppavai')) {
    return <span style={{ fontSize: '1.1rem', lineHeight: 1 }}>🏛️</span>;
  }
  return <span style={{ fontSize: '1.1rem', lineHeight: 1 }}>🍱</span>;
}
