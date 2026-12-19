import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';

export default function TeachersPage() {
  const { teachers, openTeacherModal, openTeacherProfile, alertToast, addNotification, addActivity, refreshStateData } = useApp();

  const [deptFilter, setDeptFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchFilter, setSearchFilter] = useState('');

  const [totalTeachers, setTotalTeachers] = useState(teachers.length);

  useEffect(() => {
    let active = true;
    setTotalTeachers(teachers.length);
    api
      .getTeacherCount()
      .then((res) => {
        if (active && typeof res?.count === 'number') {
          setTotalTeachers(res.count);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [teachers.length]);

  const activeTeachers = teachers.filter((t) => t.status === 'Available').length;
  const assignedClasses = new Set(teachers.map((t) => t.class)).size;

  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const currentDayName = daysOfWeek[new Date().getDay()];
  const activeDay = currentDayName === 'Saturday' || currentDayName === 'Sunday' ? 'Monday' : currentDayName;

  let activeLecturesCount = 0;
  teachers.forEach((t) => {
    if (t.status === 'Available' && t.schedule && t.schedule[activeDay]) {
      activeLecturesCount += t.schedule[activeDay].filter((slot) => slot !== 'Free').length;
    }
  });

  const filtered = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    return teachers.filter((t) => {
      let dept = 'General Education';
      if (t.subject === 'Mathematics' || t.subject === 'Science') dept = 'Science & Mathematics';
      else if (t.subject === 'Sanskrit' || t.subject === 'English') dept = 'Languages & Literature';
      else if (t.subject === 'Social Studies' || t.subject === 'Arts') dept = 'Humanities & Fine Arts';

      if (deptFilter && dept !== deptFilter) return false;
      if (subjectFilter && t.subject !== subjectFilter) return false;
      if (statusFilter && t.status !== statusFilter) return false;
      if (q) {
        const name = `${t.firstName} ${t.lastName}`.toLowerCase();
        return name.includes(q) || t.id.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q);
      }
      return true;
    });
  }, [teachers, deptFilter, subjectFilter, statusFilter, searchFilter]);

  const handleRemoveTeacher = async (t) => {
    if (!window.confirm(`Are you sure you want to remove Dr. ${t.firstName} ${t.lastName} from faculty?`)) {
      return;
    }
    try {
      await api.deleteTeacher(t.id);
      alertToast(`Dr. ${t.firstName} ${t.lastName} removed from faculty.`);
      addNotification(`Removed teacher Dr. ${t.firstName} ${t.lastName}`);
      addActivity(`Removed faculty member: Dr. ${t.firstName} ${t.lastName} (ID: ${t.id})`, 'teachers');
      await refreshStateData();
    } catch (err) {
      alertToast(err.message ? `⚠️ ${err.message}` : '⚠️ Failed to remove teacher.');
    }
  };

  return (
    <>
      <div className="view-header">
        <div className="view-title-area">
          <span className="view-subtitle-devanagari">Manage faculty, schedules and assignments</span>
          <h2>Teacher Management</h2>
        </div>
        <div className="view-actions">
          <button className="btn btn-saffron" id="add-teacher-trigger" onClick={() => openTeacherModal()}>
            ➕ Add Teacher
          </button>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="stats-card saffron-border">
          <div className="stats-icon-wrapper">👩‍🏫</div>
          <div className="stats-details">
            <span className="stats-title">Total Teachers</span>
            <span className="stats-value" id="stats-total-teachers">
              {totalTeachers} Teachers
            </span>
            <span className="stats-comparison">✓ Roster active</span>
          </div>
        </div>

        <div className="stats-card green-border">
          <div className="stats-icon-wrapper">✓</div>
          <div className="stats-details">
            <span className="stats-title">Available Today</span>
            <span className="stats-value" id="stats-active-teachers">
              {activeTeachers} Active
            </span>
            <span className="stats-comparison">Ready for lectures</span>
          </div>
        </div>

        <div className="stats-card gold-border">
          <div className="stats-icon-wrapper">🏫</div>
          <div className="stats-details">
            <span className="stats-title">Classes Assigned</span>
            <span className="stats-value" id="stats-assigned-classes">
              {assignedClasses} Classes
            </span>
            <span className="stats-comparison">Classes 10, 11, 12</span>
          </div>
        </div>

        <div className="stats-card blue-border">
          <div className="stats-icon-wrapper">⚡</div>
          <div className="stats-details">
            <span className="stats-title">Active Lectures</span>
            <span className="stats-value" id="stats-active-lectures">
              {activeLecturesCount} Today
            </span>
            <span className="stats-comparison">Scheduled slots for {activeDay}</span>
          </div>
        </div>
      </div>

      <div className="filters-row">
        <div className="filter-group">
          <label htmlFor="filter-teacher-dept">Department</label>
          <select id="filter-teacher-dept" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
            <option value="">All Departments</option>
            <option value="Science & Mathematics">Science & Mathematics</option>
            <option value="Languages & Literature">Languages & Literature</option>
            <option value="Humanities & Fine Arts">Humanities & Fine Arts</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-teacher-subject">Subject</label>
          <select id="filter-teacher-subject" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            <option value="">All Subjects</option>
            <option value="Mathematics">Mathematics</option>
            <option value="Science">Science</option>
            <option value="Sanskrit">Sanskrit</option>
            <option value="Social Studies">Social Studies</option>
            <option value="English">English</option>
            <option value="Arts">Arts</option>
          </select>
        </div>

        <div className="filter-group">
          <label htmlFor="filter-teacher-status">Status</label>
          <select id="filter-teacher-status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="Available">Available</option>
            <option value="Busy">Busy</option>
          </select>
        </div>

        <div className="filter-group" style={{ flexGrow: 1, minWidth: 200 }}>
          <label htmlFor="filter-teacher-search">Search Faculty</label>
          <input
            type="text"
            id="filter-teacher-search"
            placeholder="Search name, ID or subject..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
          />
        </div>
      </div>

      <div className="student-grid" id="teachers-grid-container">
        {filtered.length === 0 ? (
          <div style={{ gridColumn: 'span 3', textAlign: 'center', padding: 50, color: 'var(--color-text-muted)' }}>
            <div style={{ fontSize: '3rem', marginBottom: 10 }}>👩‍🏫</div>
            <h3>No Faculty Members Found</h3>
            <p>Try resetting filters or enroll a new teacher to get started.</p>
          </div>
        ) : (
          filtered.map((t) => {
            const initials = `${t.firstName?.[0] || 'T'}${t.lastName?.[0] || ''}`;
            const statusClass = t.status === 'Available' ? 'present' : 'absent';

            return (
              <div key={t.id} className="student-card teacher-card">
                <div className="student-card-header">
                  <div className="student-avatar-circle teacher-avatar-circle">{initials}</div>
                  <div className="student-header-meta">
                    <span
                      className="student-id-badge"
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        backgroundColor: 'var(--color-saffron-light)',
                        color: 'var(--color-saffron)',
                        padding: '2px 8px',
                        borderRadius: 6,
                        width: 'fit-content',
                        marginBottom: 4,
                        display: 'inline-block',
                        border: '1px solid rgba(255, 153, 51, 0.3)'
                      }}
                    >
                      ID: {t.id}
                    </span>
                    <span className="student-class-badge" style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--color-blue)' }}>
                      {t.subject}
                    </span>
                    <span className="student-roll-badge">
                      Class {t.class} - {t.section}
                    </span>
                  </div>
                </div>

                <div className="student-names-section" style={{ marginTop: 12 }}>
                  <div className="student-name-en" style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--color-blue)' }}>
                    Dr. {t.firstName} {t.lastName}
                  </div>
                </div>

                <div className="student-info-body" style={{ marginTop: 15, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.85rem' }}>
                  <div className="info-row" style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="info-label" style={{ color: 'var(--color-text-muted)' }}>
                      🎓 Experience:
                    </span>
                    <span className="info-val" style={{ fontWeight: 600 }}>
                      {t.experience} Years
                    </span>
                  </div>
                  <div className="info-row" style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="info-label" style={{ color: 'var(--color-text-muted)' }}>
                      📞 Contact:
                    </span>
                    <span className="info-val" style={{ fontWeight: 600 }}>
                      +91 {t.phone}
                    </span>
                  </div>
                  <div className="info-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="info-label" style={{ color: 'var(--color-text-muted)' }}>
                      ⚡ Status:
                    </span>
                    <span
                      className={`attendance-status-badge ${statusClass}`}
                      style={{ fontSize: '0.75rem', padding: '3px 10px', borderRadius: 12, fontWeight: 700 }}
                    >
                      {t.status}
                    </span>
                  </div>
                </div>

                <div
                  className="student-card-actions"
                  style={{ marginTop: 20, display: 'flex', gap: 8, borderTop: '1px solid var(--color-border)', paddingTop: 15 }}
                >
                  <button
                    className="card-action-btn btn btn-secondary view-profile-btn"
                    style={{ flex: 1.2, padding: 8, fontSize: '0.85rem', fontWeight: 600, borderRadius: 10 }}
                    onClick={() => openTeacherProfile(t.id)}
                  >
                    View Profile
                  </button>
                  <button
                    className="card-action-btn btn btn-primary edit-teacher-btn"
                    style={{ flex: 0.9, padding: 8, fontSize: '0.85rem', fontWeight: 600, borderRadius: 10 }}
                    onClick={() => openTeacherModal(t.id)}
                  >
                    Edit
                  </button>
                  <button
                    className="action-icon-btn delete-btn remove-teacher-btn"
                    style={{ width: 36, height: 36, borderRadius: 10 }}
                    title="Remove Teacher"
                    onClick={() => handleRemoveTeacher(t)}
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
