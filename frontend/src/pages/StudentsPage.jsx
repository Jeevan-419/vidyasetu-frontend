import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';

export default function StudentsPage() {
  const {
    students,
    pendingSearch,
    setPendingSearch,
    openStudentModal,
    openReportCard,
    networkStatus,
    alertToast,
    addNotification,
    addActivity,
    refreshStateData
  } = useApp();

  const [classFilter, setClassFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [nameFilter, setNameFilter] = useState('');

  useEffect(() => {
    if (pendingSearch) {
      setNameFilter(pendingSearch);
      setPendingSearch('');
    }
  }, [pendingSearch, setPendingSearch]);

  const query = nameFilter.trim().toLowerCase();
  const filtered = students.filter((student) => {
    if (classFilter && student.class !== classFilter) return false;
    if (sectionFilter && student.section !== sectionFilter) return false;
    if (query) {
      const fullName = `${student.firstName} ${student.lastName}`.toLowerCase();
      return (
        student.id.toLowerCase().includes(query) ||
        String(student.rollNumber).includes(query) ||
        fullName.includes(query)
      );
    }
    return true;
  });

  const handleDelete = async (student) => {
    if (networkStatus === 'offline') {
      alertToast('⚠️ Deleting records requires Online database connections.');
      return;
    }
    if (!window.confirm(`Are you sure you want to withdraw ${student.firstName} ${student.lastName}?`)) {
      return;
    }
    try {
      await api.deleteStudent(student.id);
      alertToast('Student registry deleted.');
      addNotification('Student withdrawn from registry');
      addActivity(`Deleted record for student ID: ${student.id}`, 'students');
      await refreshStateData();
    } catch (err) {
      alertToast(err.message ? `⚠️ ${err.message}` : '⚠️ Withdrawal failed.');
    }
  };

  return (
    <>
      <div className="view-header">
        <div className="view-title-area">
          <span className="view-subtitle-devanagari">Registry Operations</span>
          <h2>Student Management Directory</h2>
        </div>
        <div className="view-actions">
          <button className="btn btn-saffron" id="add-student-trigger" onClick={() => openStudentModal()}>
            ➕ Enroll New Student
          </button>
        </div>
      </div>

      <div className="filters-row">
        <div className="filter-group">
          <label htmlFor="filter-class-val">Class</label>
          <select id="filter-class-val" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
            <option value="">All Classes</option>
            <option value="10">Class 10</option>
            <option value="11">Class 11</option>
            <option value="12">Class 12</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-section-val">Section</label>
          <select id="filter-section-val" value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)}>
            <option value="">All Sections</option>
            <option value="A">Section A</option>
            <option value="B">Section B</option>
            <option value="C">Section C</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-search-name">Student Name</label>
          <input
            type="text"
            id="filter-search-name"
            placeholder="Search name..."
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
          />
        </div>
      </div>

      <div className="student-grid" id="students-grid-container">
        {filtered.length === 0 ? (
          <div style={{ gridColumn: 'span 3', textAlign: 'center', padding: 50, color: 'var(--color-text-muted)' }}>
            No students found matching current filters.
          </div>
        ) : (
          filtered.map((student) => {
            const initials = `${student.firstName?.[0] || ''}${student.lastName?.[0] || ''}`;
            let attendanceColor = 'var(--color-green)';
            if (student.attendancePct < 75) attendanceColor = 'var(--color-danger)';
            else if (student.attendancePct < 85) attendanceColor = 'var(--color-saffron)';

            return (
              <div key={student.id} className="student-card">
                <div className="student-card-header">
                  <div className="student-avatar-circle">{initials}</div>
                  <div className="student-header-meta">
                    <span
                      className="student-id-badge"
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        backgroundColor: 'var(--color-saffron-light)',
                        color: 'var(--color-saffron)',
                        padding: '2px 6px',
                        borderRadius: 4,
                        width: 'fit-content',
                        marginBottom: 4,
                        display: 'inline-block',
                        border: '1px solid rgba(255, 153, 51, 0.3)'
                      }}
                    >
                      ID: {student.id}
                    </span>
                    <span className="student-roll-badge">Roll: {student.rollNumber}</span>
                    <span className="student-class-badge">
                      Class {student.class} - {student.section}
                    </span>
                  </div>
                </div>

                <div className="student-names-section">
                  <div className="student-name-en" style={{ fontSize: '1.1rem', fontWeight: 600 }}>
                    {student.firstName} {student.lastName}
                  </div>
                </div>

                <div className="student-attendance-metric" style={{ marginTop: 10 }}>
                  <div
                    className="attendance-header-row"
                    style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}
                  >
                    <span>📅 Attendance</span>
                    <span>{student.attendancePct}%</span>
                  </div>
                  <div
                    className="attendance-bar-bg"
                    style={{ height: 6, background: 'var(--color-blue-light)', borderRadius: 3, overflow: 'hidden' }}
                  >
                    <div
                      className="attendance-bar-fill"
                      style={{ width: `${student.attendancePct}%`, height: '100%', backgroundColor: attendanceColor }}
                    />
                  </div>
                </div>

                <div
                  className="student-info-body"
                  style={{ marginTop: 15, display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.85rem' }}
                >
                  <div className="info-row" style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="info-label" style={{ color: 'var(--color-text-muted)' }}>
                      Parent:
                    </span>
                    <span className="info-val" style={{ fontWeight: 500 }}>
                      {student.parentName}
                    </span>
                  </div>
                  <div className="info-row" style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="info-label" style={{ color: 'var(--color-text-muted)' }}>
                      Contact:
                    </span>
                    <span className="info-val" style={{ fontWeight: 500 }}>
                      +91 {student.parentPhone}
                    </span>
                  </div>
                  <div className="info-row" style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="info-label" style={{ color: 'var(--color-text-muted)' }}>
                      Aadhaar:
                    </span>
                    <span className="info-val" style={{ fontWeight: 500 }}>
                      {student.aadhaar || 'Not Submitted'}
                    </span>
                  </div>
                </div>

                <div className="student-card-action-buttons" style={{ marginTop: 20, display: 'flex', gap: 10 }}>
                  <button
                    className="card-action-btn btn btn-secondary view-btn"
                    style={{ flex: 1, padding: 6 }}
                    title="View Report Card"
                    onClick={() => openReportCard(student.id)}
                  >
                    View Details
                  </button>
                  <button
                    className="card-action-btn btn btn-primary edit-btn"
                    style={{ flex: 1, padding: 6 }}
                    title="Edit Student"
                    onClick={() => openStudentModal(student.id)}
                  >
                    Edit Profile
                  </button>
                  <button
                    className="delete-icon-btn delete-btn"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.1rem', padding: '0 5px' }}
                    title="Delete Records"
                    onClick={() => handleDelete(student)}
                  >
                    🗑️
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
