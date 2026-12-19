import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';

const INITIAL_FORM = {
  id: '',
  firstName: '',
  middleName: '',
  lastName: '',
  class: '',
  section: '',
  rollNumber: '',
  aadhaar: '',
  parentName: '',
  parentPhone: '',
  address: ''
};

export default function StudentModal() {
  const {
    students,
    studentModalState,
    closeStudentModal,
    alertToast,
    addNotification,
    addActivity,
    refreshStateData
  } = useApp();

  const [form, setForm] = useState(INITIAL_FORM);
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(studentModalState.studentId);

  useEffect(() => {
    if (!studentModalState.open) return;
    if (studentModalState.studentId) {
      const st = students.find((s) => s.id === studentModalState.studentId);
      if (st) {
        setForm({
          id: st.id,
          firstName: st.firstName || '',
          middleName: st.middleName || '',
          lastName: st.lastName || '',
          class: st.class || '',
          section: st.section || '',
          rollNumber: String(st.rollNumber || ''),
          aadhaar: st.aadhaar || '',
          parentName: st.parentName || '',
          parentPhone: st.parentPhone || '',
          address: st.address || ''
        });
      }
    } else {
      const maxRoll = students.reduce((max, s) => (s.rollNumber > max ? s.rollNumber : max), 100);
      setForm({ ...INITIAL_FORM, rollNumber: String(maxRoll + 1) });
    }
  }, [studentModalState, students]);

  if (!studentModalState.open) return null;

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const rollVal = parseInt(form.rollNumber, 10);
    const isDuplicateRoll = students.some((s) => s.rollNumber === rollVal && s.id !== form.id);
    if (isDuplicateRoll) {
      alertToast('⚠️ Error: Roll number already exists in registry.');
      return;
    }

    const existing = form.id ? students.find((s) => s.id === form.id) : null;
    const payload = {
      id: form.id || `stud_${Date.now()}`,
      rollNumber: rollVal,
      firstName: form.firstName.trim(),
      middleName: form.middleName.trim(),
      lastName: form.lastName.trim(),
      class: form.class,
      section: form.section,
      aadhaar: form.aadhaar.trim(),
      parentName: form.parentName.trim(),
      parentPhone: form.parentPhone.trim(),
      address: form.address.trim(),
      attendancePct: existing ? existing.attendancePct : 100,
      cgpa: existing ? existing.cgpa : 'A1 (9.0)',
      pendingFees: existing ? existing.pendingFees : 12450,
      grades: existing ? existing.grades : { math: 'A2', science: 'A2', english: 'A1', sst: 'B1', regional: 'A2' }
    };

    setSaving(true);
    try {
      if (isEdit) {
        await api.updateStudent(form.id, payload);
        alertToast('Student profile updated successfully.');
        addNotification(`Updated profile for ${payload.firstName} ${payload.lastName}`);
        addActivity(`Updated student profile: ${payload.firstName} ${payload.lastName}`, 'students');
      } else {
        await api.createStudent(payload);
        alertToast('New Student enrolled successfully!');
        addNotification(`Enrolled student ${payload.firstName} ${payload.lastName}`);
        addActivity(`Enrolled new student: ${payload.firstName} ${payload.lastName} (Roll: ${payload.rollNumber})`, 'students');
      }
      closeStudentModal();
      await refreshStateData();
    } catch (err) {
      alertToast(`⚠️ Save failed: ${err.message || 'unknown error'}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div id="student-modal" className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-content">
        <div className="modal-header">
          <h2 id="modal-title">{isEdit ? 'Edit Student Registry' : 'Enroll New Student'}</h2>
          <button className="close-modal-btn" id="close-student-modal" onClick={closeStudentModal}>
            &times;
          </button>
        </div>
        <form id="student-form" className="modal-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="student-first-name" className="required">
                First Name
              </label>
              <input type="text" id="student-first-name" required value={form.firstName} onChange={handleChange('firstName')} />
            </div>

            <div className="form-group">
              <label htmlFor="student-middle-name">Middle Name</label>
              <input type="text" id="student-middle-name" value={form.middleName} onChange={handleChange('middleName')} />
            </div>

            <div className="form-group">
              <label htmlFor="student-last-name" className="required">
                Last Name
              </label>
              <input type="text" id="student-last-name" required value={form.lastName} onChange={handleChange('lastName')} />
            </div>

            <div className="form-group">
              <label htmlFor="student-class" className="required">
                Class
              </label>
              <select id="student-class" required value={form.class} onChange={handleChange('class')}>
                <option value="">Select Class</option>
                <option value="10">Class 10</option>
                <option value="11">Class 11</option>
                <option value="12">Class 12</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="student-section" className="required">
                Section
              </label>
              <select id="student-section" required value={form.section} onChange={handleChange('section')}>
                <option value="">Select Section</option>
                <option value="A">Section A</option>
                <option value="B">Section B</option>
                <option value="C">Section C</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="student-roll" className="required">
                Roll Number
              </label>
              <input type="number" id="student-roll" required value={form.rollNumber} onChange={handleChange('rollNumber')} />
            </div>

            <div className="form-group">
              <label htmlFor="student-aadhaar">Aadhaar Number (Optional)</label>
              <input
                type="text"
                id="student-aadhaar"
                pattern="^\d{4}\s\d{4}\s\d{4}$|^\d{12}$"
                placeholder="XXXX XXXX XXXX"
                value={form.aadhaar}
                onChange={handleChange('aadhaar')}
              />
            </div>

            <div className="form-group">
              <label htmlFor="student-parent-name" className="required">
                Parent/Guardian Name
              </label>
              <input type="text" id="student-parent-name" required value={form.parentName} onChange={handleChange('parentName')} />
            </div>

            <div className="form-group">
              <label htmlFor="student-parent-phone" className="required">
                Parent Contact Number
              </label>
              <div className="phone-input-container">
                <span className="phone-prefix">+91</span>
                <input
                  type="tel"
                  id="student-parent-phone"
                  pattern="^[6-9]\d{9}$"
                  placeholder="9876543210"
                  required
                  value={form.parentPhone}
                  onChange={handleChange('parentPhone')}
                />
              </div>
            </div>

            <div className="form-group span-2">
              <label htmlFor="student-address" className="required">
                Address (Indian Format)
              </label>
              <textarea
                id="student-address"
                rows="2"
                placeholder="House No, Street, Landmark, City, State, Pincode"
                required
                value={form.address}
                onChange={handleChange('address')}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" id="cancel-student-btn" onClick={closeStudentModal}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" id="save-student-btn" disabled={saving}>
              {saving ? 'Saving...' : 'Save Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
