import React from 'react';
import { useApp } from '../../context/AppContext';

export default function Toast() {
  const { toastMsg, toastVisible } = useApp();

  if (!toastMsg) return null;

  return (
    <div
      id="toast-msg"
      style={{
        position: 'fixed',
        bottom: '20px',
        right: '20px',
        backgroundColor: 'var(--color-blue)',
        color: '#FFFFFF',
        padding: '12px 24px',
        borderRadius: 'var(--border-radius-md)',
        boxShadow: 'var(--shadow-lg)',
        zIndex: 9999,
        borderLeft: '4px solid var(--color-saffron)',
        fontFamily: 'var(--font-english)',
        fontSize: '0.9rem',
        transition: 'opacity 0.3s ease-out',
        opacity: toastVisible ? 1 : 0,
        pointerEvents: toastVisible ? 'auto' : 'none'
      }}
    >
      {toastMsg}
    </div>
  );
}
