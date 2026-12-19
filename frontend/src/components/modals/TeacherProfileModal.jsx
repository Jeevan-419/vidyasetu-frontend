import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export default function TeacherProfileModal() {
  const {
    teachers,
    teacherProfileModalState,
    closeTeacherProfile,
    alertToast,
    addNotification,
    addActivity,
    refreshStateData
  } = useApp();

  const [assignClass, setAssignClass] = useState('12');
  const [assignSection, setAssignSection] = useState('A');
  const [saving, setSaving] = useState(false);

  const teacher = teachers.find((t) => t.id === teacherProfileModalState.teacherId);

  useEffect(() => {
    if (teacher) {
      setAssignClass(teacher.class);
      setAssignSection(teacher.section);
    }
  }, [teacher]);

  useEffect(() => {
    if (!teacherProfileModalState.open) return undefined;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeTeacherProfile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [teacherProfileModalState.open, closeTeacherProfile]);

  if (!teacherProfileModalState.open || !teacher) return null;

  const initials = `${teacher.firstName?.[0] || 'T'}${teacher.lastName?.[0] || ''}`;

  const handleSaveAssignment = async () => {
    setSaving(true);
    try {
      await api.updateTeacher(teacher.id, { class: assignClass, section: assignSection });
      alertToast(`Assigned Dr. ${teacher.firstName} ${teacher.lastName} to Class ${assignClass} - ${assignSection} successfully.`);
      addNotification(`Assigned Dr. ${teacher.firstName} ${teacher.lastName} to Class ${assignClass} - ${assignSection}`);
      addActivity(`Updated class assignment for Dr. ${teacher.firstName} ${teacher.lastName}: Class ${assignClass} - ${assignSection}`, 'teachers');
      await refreshStateData();
    } catch (err) {
      alertToast(`⚠️ Update failed: ${err.message || 'unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      id="teacher-profile-modal"
      className="modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeTeacherProfile();
      }}
    >
      <div className="modal-content teacher-profile-modal-content">
        <div className="modal-header">
          <h2 id="profile-modal-title">👨‍🏫 Faculty Profile Detail</h2>
          <button className="close-modal-btn" id="close-profile-modal" aria-label="Close modal" onClick={closeTeacherProfile}>
            &times;
          </button>
        </div>

        <div className="teacher-profile-body-layout">
          <div className="profile-info-sidebar">
            <div className="avatar-container">
              <div id="tp-avatar">{initials}</div>
            </div>
            <h3 id="tp-name">
              Dr. {teacher.firstName} {teacher.lastName}
            </h3>
            <span id="tp-id">{teacher.id}</span>

            <div className="profile-fields-list">
              <div className="profile-field">
                <span className="field-label">🎓 Qualification</span>
                <span className="field-value" id="tp-qualification">
                  {teacher.qualification || 'B.Ed'}
                </span>
              </div>
              <div className="profile-field">
                <span className="field-label">💼 Experience</span>
                <span className="field-value" id="tp-experience">
                  {teacher.experience} Years
                </span>
              </div>
              <div className="profile-field">
                <span className="field-label">📚 Subject</span>
                <span className="field-value" id="tp-subject">
                  {teacher.subject}
                </span>
              </div>
              <div className="profile-field">
                <span className="field-label">🏫 Assigned Class</span>
                <span className="field-value" id="tp-class-section">
                  Class {teacher.class} - {teacher.section}
                </span>
              </div>
              <div className="profile-field">
                <span className="field-label">📞 Contact</span>
                <span className="field-value" id="tp-contact">
                  +91 {teacher.phone}
                </span>
              </div>
              <div className="profile-field">
                <span className="field-label">⚡ Status</span>
                <span id="tp-status" className={`attendance-status-badge ${teacher.status === 'Available' ? 'present' : 'absent'}`}>
                  {teacher.status}
                </span>
              </div>
            </div>
          </div>

          <div className="profile-schedule-main">
            <div className="schedule-header-row">
              <h4>📅 Weekly Lecture Timetable</h4>
              <span className="schedule-badge">Standard 5-Slot Schedule</span>
            </div>

            <div className="timetable-table-wrapper">
              <table className="schedule-table">
                <thead>
                  <tr>
                    <th>Day of Week</th>
                    <th>
                      Period 1 <span className="slot-time">08:00 - 08:40</span>
                    </th>
                    <th>
                      Period 2 <span className="slot-time">08:45 - 09:40</span>
                    </th>
                    <th>
                      Period 3 <span className="slot-time">09:40 - 10:35</span>
                    </th>
                    <th>
                      Period 4 <span className="slot-time">11:10 - 12:00</span>
                    </th>
                    <th>
                      Period 5 <span className="slot-time">12:05 - 13:10</span>
                    </th>
                  </tr>
                </thead>
                <tbody id="tp-schedule-tbody">
                  {DAYS.map((day) => {
                    const slots = teacher.schedule?.[day] || ['Free', 'Free', 'Free', 'Free', 'Free'];
                    return (
                      <tr key={day} style={{ borderBottom: '1px solid var(--color-border)' }}>
                        <td style={{ padding: 8, fontWeight: 600, textAlign: 'left', background: 'var(--color-bg-base)' }}>{day}</td>
                        {slots.map((slot, idx) => (
                          <td
                            key={`${day}-${idx}`}
                            style={{
                              padding: 8,
                              color: slot === 'Free' ? 'var(--color-text-muted)' : 'var(--color-saffron)',
                              fontWeight: slot === 'Free' ? 400 : 600
                            }}
                          >
                            {slot}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="assign-teacher-section">
              <div className="assign-section-title">
                <h4>🏫 Modify Class Assignment</h4>
                <p>Re-assign teacher to Class & Section</p>
              </div>
              <div className="assign-controls-row">
                <div className="assign-select-group">
                  <label htmlFor="tp-assign-class">Class</label>
                  <select id="tp-assign-class" value={assignClass} onChange={(e) => setAssignClass(e.target.value)}>
                    <option value="10">Class 10</option>
                    <option value="11">Class 11</option>
                    <option value="12">Class 12</option>
                  </select>
                </div>
                <div className="assign-select-group">
                  <label htmlFor="tp-assign-section">Section</label>
                  <select id="tp-assign-section" value={assignSection} onChange={(e) => setAssignSection(e.target.value)}>
                    <option value="A">Section A</option>
                    <option value="B">Section B</option>
                    <option value="C">Section C</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" id="close-profile-btn" style={{ width: 100 }} onClick={closeTeacherProfile}>
            Close
          </button>
          <button type="button" className="btn btn-saffron" id="tp-assign-btn" disabled={saving} onClick={handleSaveAssignment}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
