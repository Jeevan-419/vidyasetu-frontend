import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';

const INITIAL_TEACHER = {
  id: '',
  firstName: '',
  lastName: '',
  subject: '',
  class: '',
  section: '',
  qualification: '',
  experience: '',
  phone: '',
  status: 'Available'
};

export default function TeacherModal() {
  const {
    teachers,
    teacherModalState,
    closeTeacherModal,
    alertToast,
    addNotification,
    addActivity,
    refreshStateData
  } = useApp();

  const [form, setForm] = useState(INITIAL_TEACHER);
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(teacherModalState.teacherId);

  useEffect(() => {
    if (!teacherModalState.open) return;
    if (teacherModalState.teacherId) {
      const t = teachers.find((item) => item.id === teacherModalState.teacherId);
      if (t) {
        setForm({
          id: t.id,
          firstName: t.firstName || '',
          lastName: t.lastName || '',
          subject: t.subject || '',
          class: t.class || '',
          section: t.section || '',
          qualification: t.qualification || '',
          experience: String(t.experience ?? ''),
          phone: t.phone || '',
          status: t.status || 'Available'
        });
      }
    } else {
      setForm(INITIAL_TEACHER);
    }
  }, [teacherModalState, teachers]);

  if (!teacherModalState.open) return null;

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const teacherIdVal = form.id.trim().toUpperCase();

    if (!isEdit && teachers.some((t) => t.id === teacherIdVal)) {
      alertToast('⚠️ Error: Teacher ID already exists.');
      return;
    }

    const payload = {
      id: teacherIdVal,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      subject: form.subject,
      class: form.class,
      section: form.section,
      qualification: form.qualification.trim(),
      experience: parseInt(form.experience, 10) || 0,
      phone: form.phone.trim(),
      status: form.status
    };

    setSaving(true);
    try {
      if (isEdit) {
        await api.updateTeacher(teacherIdVal, payload);
        alertToast('Faculty profile updated successfully.');
        addNotification(`Updated profile for Dr. ${payload.firstName} ${payload.lastName}`);
        addActivity(`Updated faculty profile: Dr. ${payload.firstName} ${payload.lastName}`, 'teachers');
      } else {
        await api.createTeacher(payload);
        alertToast('New faculty member enrolled successfully!');
        addNotification(`Enrolled teacher Dr. ${payload.firstName} ${payload.lastName}`);
        addActivity(`Enrolled new faculty member: Dr. ${payload.firstName} ${payload.lastName} (ID: ${teacherIdVal})`, 'teachers');
      }
      closeTeacherModal();
      await refreshStateData();
    } catch (err) {
      alertToast(`⚠️ Save failed: ${err.message || 'unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div id="teacher-modal" className="modal" role="dialog" aria-modal="true" aria-labelledby="t-modal-title">
      <div className="modal-content">
        <div className="modal-header">
          <h2 id="t-modal-title">{isEdit ? 'Edit Faculty Profile' : 'Enroll New Faculty'}</h2>
          <button className="close-modal-btn" id="close-teacher-modal" onClick={closeTeacherModal}>
            &times;
          </button>
        </div>
        <form id="teacher-form" className="modal-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="teacher-first-name" className="required">
                First Name
              </label>
              <input
                type="text"
                id="teacher-first-name"
                required
                placeholder="e.g. Rajesh"
                value={form.firstName}
                onChange={handleChange('firstName')}
              />
            </div>
            <div className="form-group">
              <label htmlFor="teacher-last-name" className="required">
                Last Name
              </label>
              <input
                type="text"
                id="teacher-last-name"
                required
                placeholder="e.g. Sharma"
                value={form.lastName}
                onChange={handleChange('lastName')}
              />
            </div>
            <div className="form-group">
              <label htmlFor="teacher-id-val" className="required">
                Teacher ID
              </label>
              <input
                type="text"
                id="teacher-id-val"
                required
                disabled={isEdit}
                placeholder="e.g. TCH101"
                value={form.id}
                onChange={handleChange('id')}
              />
            </div>
            <div className="form-group">
              <label htmlFor="teacher-subject" className="required">
                Subject
              </label>
              <select id="teacher-subject" required value={form.subject} onChange={handleChange('subject')}>
                <option value="">Select Subject</option>
                <option value="Mathematics">Mathematics</option>
                <option value="Science">Science</option>
                <option value="Sanskrit">Sanskrit</option>
                <option value="Social Studies">Social Studies</option>
                <option value="English">English</option>
                <option value="Arts">Arts</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="teacher-class" className="required">
                Assigned Class
              </label>
              <select id="teacher-class" required value={form.class} onChange={handleChange('class')}>
                <option value="">Select Class</option>
                <option value="10">Class 10</option>
                <option value="11">Class 11</option>
                <option value="12">Class 12</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="teacher-section" className="required">
                Assigned Section
              </label>
              <select id="teacher-section" required value={form.section} onChange={handleChange('section')}>
                <option value="">Select Section</option>
                <option value="A">Section A</option>
                <option value="B">Section B</option>
                <option value="C">Section C</option>
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="teacher-qualification" className="required">
                Qualification
              </label>
              <input
                type="text"
                id="teacher-qualification"
                required
                placeholder="e.g. M.Sc, B.Ed"
                value={form.qualification}
                onChange={handleChange('qualification')}
              />
            </div>
            <div className="form-group">
              <label htmlFor="teacher-experience" className="required">
                Experience (Years)
              </label>
              <input
                type="number"
                id="teacher-experience"
                required
                min="0"
                placeholder="e.g. 8"
                value={form.experience}
                onChange={handleChange('experience')}
              />
            </div>
            <div className="form-group">
              <label htmlFor="teacher-phone" className="required">
                Contact Number
              </label>
              <input
                type="tel"
                id="teacher-phone"
                pattern="^[6-9]\d{9}$"
                placeholder="9876543210"
                required
                value={form.phone}
                onChange={handleChange('phone')}
              />
            </div>
            <div className="form-group">
              <label htmlFor="teacher-status" className="required">
                Availability Status
              </label>
              <select id="teacher-status" required value={form.status} onChange={handleChange('status')}>
                <option value="Available">Available</option>
                <option value="Busy">Busy</option>
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" id="cancel-teacher-btn" onClick={closeTeacherModal}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" id="save-teacher-btn" disabled={saving}>
              {saving ? 'Saving...' : 'Save Teacher'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
