import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import { getKolkataDateString } from '../utils/dateTime';

function getCgpaValue(cgpaStr) {
  if (!cgpaStr) return 0;
  const parenMatch = cgpaStr.match(/\((\d+(?:\.\d+)?)\)/);
  if (parenMatch) return parseFloat(parenMatch[1]);
  const allMatches = cgpaStr.match(/\d+(?:\.\d+)?/g);
  if (allMatches && allMatches.length > 0) return parseFloat(allMatches[allMatches.length - 1]);
  return 0;
}

export default function GradesPage() {
  const { students, ptms, openReportCard, alertToast, addNotification, addActivity, refreshStateData } = useApp();

  const [classFilter, setClassFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('');
  const [page, setPage] = useState(1);

  const [ptmStudentId, setPtmStudentId] = useState('');
  const [ptmDate, setPtmDate] = useState('');
  const [ptmTime, setPtmTime] = useState('10:00');
  const [ptmNotes, setPtmNotes] = useState('');
  const [parentContact, setParentContact] = useState({ parentName: '', parentPhone: '', loading: false });
  const [ptmSubmitting, setPtmSubmitting] = useState(false);
  const [busyPtmId, setBusyPtmId] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState({ id: null, date: '', time: '10:00' });

  const selectedPtmStudentId = ptmStudentId || students[0]?.id || '';

  useEffect(() => {
    if (!selectedPtmStudentId) {
      setParentContact({ parentName: '', parentPhone: '', loading: false });
      return undefined;
    }
    let active = true;
    const localMatch = students.find((s) => s.id === selectedPtmStudentId);
    setParentContact({
      parentName: localMatch?.parentName || '',
      parentPhone: localMatch?.parentPhone || '',
      loading: true
    });

    api
      .getPtmParentContact(selectedPtmStudentId)
      .then((res) => {
        if (active) {
          setParentContact({
            parentName: res.parentName || '',
            parentPhone: res.parentPhone || '',
            loading: false
          });
        }
      })
      .catch(() => {
        if (active) {
          setParentContact((prev) => ({ ...prev, loading: false }));
        }
      });

    return () => {
      active = false;
    };
  }, [selectedPtmStudentId, students]);

  const rankedStudents = useMemo(
    () =>
      [...students]
        .map((s) => ({ id: s.id, cgpaVal: getCgpaValue(s.cgpa) }))
        .sort((a, b) => b.cgpaVal - a.cgpaVal),
    [students]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = students.filter((s) => {
      if (classFilter && s.class !== classFilter) return false;
      if (sectionFilter && s.section !== sectionFilter) return false;
      if (q) {
        const name = `${s.firstName} ${s.lastName}`.toLowerCase();
        return name.includes(q) || String(s.rollNumber).includes(q);
      }
      return true;
    });

    if (sortBy === 'cgpa-desc') list.sort((a, b) => getCgpaValue(b.cgpa) - getCgpaValue(a.cgpa));
    else if (sortBy === 'cgpa-asc') list.sort((a, b) => getCgpaValue(a.cgpa) - getCgpaValue(b.cgpa));
    else if (sortBy === 'attendance') list.sort((a, b) => b.attendancePct - a.attendancePct);
    else if (sortBy === 'name') {
      list.sort((a, b) => `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`));
    }
    return list;
  }, [students, classFilter, sectionFilter, searchQuery, sortBy]);

  const itemsPerPage = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedItems = filtered.slice(startIndex, endIndex);

  const handleReset = () => {
    setClassFilter('');
    setSectionFilter('');
    setSearchQuery('');
    setSortBy('');
    setPage(1);
  };

  const handlePtmSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPtmStudentId) return;
    const stud = students.find((s) => s.id === selectedPtmStudentId);
    if (!stud) return;

    setPtmSubmitting(true);
    try {
      await api.schedulePtm({
        studentId: selectedPtmStudentId,
        scheduledDate: ptmDate,
        scheduledTime: ptmTime,
        notes: ptmNotes.trim()
      });
      const studentName = `${stud.firstName} ${stud.lastName}`;
      alertToast(`PTM scheduled for ${studentName} on ${ptmDate} at ${ptmTime}.`);
      addNotification(`PTM scheduled for ${studentName} on ${ptmDate}`);
      addActivity(`Scheduled PTM with parent ${stud.parentName || 'Parent'} for ${studentName}.`, 'ptm');
      setPtmNotes('');
      await refreshStateData();
    } catch (err) {
      alertToast(`⚠️ Could not schedule PTM: ${err.message || 'Server error'}`);
    } finally {
      setPtmSubmitting(false);
    }
  };

  const handleApprovePtm = async (ptm) => {
    setBusyPtmId(ptm.id);
    try {
      await api.approvePtm(ptm.id);
      alertToast(`PTM approved for ${ptm.studentName}.`);
      addNotification(`PTM approved for ${ptm.studentName}`);
      addActivity(`Approved PTM for ${ptm.studentName}.`, 'ptm');
      await refreshStateData();
    } catch (err) {
      alertToast(`⚠️ Approval failed: ${err.message || 'Server error'}`);
    } finally {
      setBusyPtmId(null);
    }
  };

  const handleRescheduleSubmit = async (e) => {
    e.preventDefault();
    if (!rescheduleTarget.id || !rescheduleTarget.date) return;
    const targetPtm = ptms.find((p) => p.id === rescheduleTarget.id);
    const studentName = targetPtm?.studentName || 'Student';
    setBusyPtmId(rescheduleTarget.id);
    try {
      await api.reschedulePtm(rescheduleTarget.id, {
        scheduledDate: rescheduleTarget.date,
        scheduledTime: rescheduleTarget.time
      });
      alertToast(`PTM rescheduled for ${studentName} to ${rescheduleTarget.date} at ${rescheduleTarget.time}.`);
      addNotification(`PTM rescheduled for ${studentName} to ${rescheduleTarget.date}`);
      addActivity(`Rescheduled PTM for ${studentName} to ${rescheduleTarget.date}.`, 'ptm');
      setRescheduleTarget({ id: null, date: '', time: '10:00' });
      await refreshStateData();
    } catch (err) {
      alertToast(`⚠️ Reschedule failed: ${err.message || 'Server error'}`);
    } finally {
      setBusyPtmId(null);
    }
  };

  const handleCancelPtm = async (ptm) => {
    setBusyPtmId(ptm.id);
    try {
      await api.cancelPtm(ptm.id);
      alertToast(`PTM cancelled for ${ptm.studentName}.`);
      addNotification(`PTM cancelled for ${ptm.studentName}`);
      addActivity(`Cancelled PTM for ${ptm.studentName}.`, 'ptm');
      await refreshStateData();
    } catch (err) {
      alertToast(`⚠️ Cancellation failed: ${err.message || 'Server error'}`);
    } finally {
      setBusyPtmId(null);
    }
  };

  return (
    <>
      <div className="view-header">
        <div className="view-title-area">
          <span className="view-subtitle-devanagari">Marksheet Benchmarks</span>
          <h2>Grades & Academic Comparison Board</h2>
        </div>
      </div>

      <div className="grades-layout">
        <div className="panel-card grades-panel">
          <div className="panel-title-row" style={{ marginBottom: 10 }}>
            <div>
              <h3 className="panel-title">Student Merit List & Percentiles</h3>
              <span className="panel-subtitle-hi">Merit Board Directory</span>
            </div>
            <span id="grades-count" style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--color-saffron)' }}>
              Showing {filtered.length} student{filtered.length === 1 ? '' : 's'}
            </span>
          </div>

          <div
            className="filters-row grades-filters-sticky"
            style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 15, borderRadius: 'var(--border-radius-md)' }}
          >
            <div className="filter-group" style={{ flex: 1, minWidth: 100 }}>
              <label htmlFor="grades-class-filter" style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                Class
              </label>
              <select
                id="grades-class-filter"
                value={classFilter}
                onChange={(e) => {
                  setClassFilter(e.target.value);
                  setPage(1);
                }}
                style={{ padding: 6, fontSize: '0.8rem', width: '100%' }}
              >
                <option value="">All Classes</option>
                <option value="10">Class 10</option>
                <option value="11">Class 11</option>
                <option value="12">Class 12</option>
              </select>
            </div>

            <div className="filter-group" style={{ flex: 1, minWidth: 100 }}>
              <label htmlFor="grades-section-filter" style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                Section
              </label>
              <select
                id="grades-section-filter"
                value={sectionFilter}
                onChange={(e) => {
                  setSectionFilter(e.target.value);
                  setPage(1);
                }}
                style={{ padding: 6, fontSize: '0.8rem', width: '100%' }}
              >
                <option value="">All Sections</option>
                <option value="A">Section A</option>
                <option value="B">Section B</option>
                <option value="C">Section C</option>
              </select>
            </div>

            <div className="filter-group" style={{ flex: 2, minWidth: 150 }}>
              <label htmlFor="grades-search-filter" style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                Search Student
              </label>
              <div className="search-input-wrapper">
                <input
                  type="text"
                  id="grades-search-filter"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Name or Roll..."
                  style={{
                    padding: 6,
                    fontSize: '0.8rem',
                    width: '100%',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--border-radius-sm)',
                    background: 'var(--color-bg-base)',
                    color: 'var(--color-text-main)'
                  }}
                />
                {searchQuery && (
                  <span
                    id="grades-search-clear"
                    onClick={() => {
                      setSearchQuery('');
                      setPage(1);
                    }}
                    style={{
                      position: 'absolute',
                      right: 8,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      cursor: 'pointer',
                      color: 'var(--color-text-muted)',
                      fontSize: '1rem',
                      fontWeight: 'bold'
                    }}
                  >
                    &times;
                  </span>
                )}
              </div>
            </div>

            <div className="filter-group" style={{ flex: 1.5, minWidth: 120 }}>
              <label htmlFor="grades-sort-filter" style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                Sort By
              </label>
              <select
                id="grades-sort-filter"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
                style={{ padding: 6, fontSize: '0.8rem', width: '100%' }}
              >
                <option value="">Default</option>
                <option value="cgpa-desc">CGPA High→Low</option>
                <option value="cgpa-asc">CGPA Low→High</option>
                <option value="attendance">Attendance (High-Low)</option>
                <option value="name">Name (A-Z)</option>
              </select>
            </div>

            <div className="filter-group" style={{ display: 'flex', alignItems: 'flex-end', minWidth: 80 }}>
              <button id="grades-reset-btn" className="btn btn-secondary" style={{ padding: '6px 12px', fontSize: '0.8rem', width: '100%' }} onClick={handleReset}>
                Reset
              </button>
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className="attendance-table" style={{ marginTop: 5, width: '100%' }}>
              <thead>
                <tr>
                  <th style={{ padding: 8 }}>Roll</th>
                  <th style={{ padding: 8 }}>Student Name</th>
                  <th style={{ padding: 8, textAlign: 'center' }}>Class/Sec</th>
                  <th style={{ padding: 8, textAlign: 'center' }}>CBSE Grade</th>
                  <th style={{ padding: 8, textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody id="grades-tbody">
                {paginatedItems.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                      <div style={{ fontSize: '2rem', marginBottom: 10 }}>🔍</div>
                      No students found
                    </td>
                  </tr>
                ) : (
                  paginatedItems.map((s) => {
                    const rankIndex = rankedStudents.findIndex((r) => r.id === s.id);
                    let badge = null;
                    if (rankIndex === 0) {
                      badge = (
                        <span className="rank-badge gold" title="1st Rank (Gold Medalist)">
                          🥇
                        </span>
                      );
                    } else if (rankIndex === 1) {
                      badge = (
                        <span className="rank-badge silver" title="2nd Rank (Silver Medalist)">
                          🥈
                        </span>
                      );
                    } else if (rankIndex === 2) {
                      badge = (
                        <span className="rank-badge bronze" title="3rd Rank (Bronze Medalist)">
                          🥉
                        </span>
                      );
                    }

                    return (
                      <tr key={s.id} style={{ borderBottom: '1px solid var(--color-border)' }} onClick={() => openReportCard(s.id)}>
                        <td style={{ padding: '6px 12px' }}>{s.rollNumber}</td>
                        <td style={{ padding: '6px 12px' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center' }}>
                            {badge}
                            <strong>
                              {s.firstName} {s.lastName}
                            </strong>
                          </span>
                        </td>
                        <td style={{ padding: '6px 12px', textAlign: 'center' }}>
                          Class {s.class}-{s.section}
                        </td>
                        <td style={{ padding: '6px 12px', textAlign: 'center' }}>
                          <span style={{ fontWeight: 700, color: 'var(--color-green)' }}>{s.cgpa}</span>
                        </td>
                        <td style={{ padding: '6px 12px', textAlign: 'right' }}>
                          <button
                            className="btn btn-secondary gen-report-btn"
                            style={{ padding: '4px 8px', fontSize: '0.7rem', borderRadius: 4, display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 500 }}
                            onClick={(e) => {
                              e.stopPropagation();
                              openReportCard(s.id);
                            }}
                          >
                            📄 Report
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {filtered.length > 0 && (
            <div id="grades-pagination">
              <div
                className="pagination-row"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: 15,
                  paddingTop: 12,
                  borderTop: '1px solid var(--color-border)'
                }}
              >
                <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                  Showing {startIndex + 1}-{Math.min(endIndex, filtered.length)} of {filtered.length} students
                </span>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button
                    id="grades-prev-page"
                    className="btn btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '0.75rem', fontWeight: 500 }}
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-main)' }}>
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    id="grades-next-page"
                    className="btn btn-secondary"
                    style={{ padding: '4px 10px', fontSize: '0.75rem', fontWeight: 500 }}
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="panel-card">
          <h3 className="panel-title">CBSE vs. State Board Percentile Benchmarking</h3>
          <span className="panel-subtitle-hi">Comparative Analysis Chart</span>

          <div className="comparison-chart-simulated">
            <div className="chart-bar-container">
              <span className="bar-val">9.6 CGPA</span>
              <div className="chart-bar student-bar" style={{ height: '90%' }} />
              <span className="bar-label">Current Student</span>
            </div>

            <div className="chart-bar-container">
              <span className="bar-val">8.2 CGPA</span>
              <div className="chart-bar state-bar" style={{ height: '75%' }} />
              <span className="bar-label">State Board Avg</span>
            </div>

            <div className="chart-bar-container">
              <span className="bar-val">8.9 CGPA</span>
              <div className="chart-bar cbse-bar" style={{ height: '82%' }} />
              <span className="bar-label">CBSE National Avg</span>
            </div>
          </div>

          <h4 style={{ marginTop: 25, fontWeight: 600, paddingBottom: 5, borderBottom: '1px solid var(--color-border)' }}>
            📅 Schedule Parent-Teacher Meeting (PTM)
          </h4>
          <form id="ptm-form" onSubmit={handlePtmSubmit} style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15 }}>
              <div className="form-group">
                <label htmlFor="ptm-student">Select Student</label>
                <select
                  id="ptm-student"
                  required
                  value={selectedPtmStudentId}
                  onChange={(e) => setPtmStudentId(e.target.value)}
                  style={{ width: '100%', padding: 8, border: '1px solid var(--color-border)', borderRadius: 6 }}
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.firstName} {s.lastName} (Roll {s.rollNumber})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="ptm-parent-phone">Parent Phone (Auto-fetched)</label>
                <input
                  type="text"
                  id="ptm-parent-phone"
                  readOnly
                  value={
                    parentContact.loading
                      ? 'Fetching...'
                      : parentContact.parentPhone
                        ? `+91 ${parentContact.parentPhone} (${parentContact.parentName || 'Parent'})`
                        : 'No parent phone on record'
                  }
                  style={{
                    width: '100%',
                    padding: 8,
                    border: '1px solid var(--color-border)',
                    borderRadius: 6,
                    fontWeight: 600,
                    opacity: 0.9
                  }}
                />
              </div>
              <div className="form-group">
                <label htmlFor="ptm-date">Proposed Date</label>
                <input
                  type="date"
                  id="ptm-date"
                  min={getKolkataDateString()}
                  required
                  value={ptmDate}
                  onChange={(e) => setPtmDate(e.target.value)}
                  style={{ width: '100%', padding: 8, border: '1px solid var(--color-border)', borderRadius: 6 }}
                />
              </div>
              <div className="form-group">
                <label htmlFor="ptm-time">Meeting Time</label>
                <input
                  type="time"
                  id="ptm-time"
                  required
                  value={ptmTime}
                  onChange={(e) => setPtmTime(e.target.value)}
                  style={{ width: '100%', padding: 8, border: '1px solid var(--color-border)', borderRadius: 6 }}
                />
              </div>
            </div>
            <div className="form-group">
              <label htmlFor="ptm-notes">Agenda / Notes (Optional)</label>
              <input
                type="text"
                id="ptm-notes"
                placeholder="e.g. Midterm academic review"
                value={ptmNotes}
                onChange={(e) => setPtmNotes(e.target.value)}
                style={{ width: '100%', padding: 8, border: '1px solid var(--color-border)', borderRadius: 6 }}
              />
            </div>
            <button
              type="submit"
              className="btn btn-saffron"
              style={{ alignSelf: 'flex-end' }}
              disabled={ptmSubmitting || !selectedPtmStudentId}
            >
              {ptmSubmitting ? 'Scheduling...' : 'Schedule Meeting'}
            </button>
          </form>

          <h4 style={{ marginTop: 22, fontWeight: 600, paddingBottom: 5, borderBottom: '1px solid var(--color-border)' }}>
            📋 Scheduled PTMs
          </h4>
          <div id="ptm-meetings-list" style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 320, overflowY: 'auto' }}>
            {ptms.length === 0 ? (
              <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', textAlign: 'center', padding: 14 }}>
                No PTMs scheduled yet.
              </div>
            ) : (
              ptms.map((ptm) => {
                const isBusy = busyPtmId === ptm.id;
                const isCancelled = ptm.status === 'CANCELLED';
                const isRescheduling = rescheduleTarget.id === ptm.id;

                return (
                  <div
                    key={ptm.id}
                    style={{
                      padding: 12,
                      borderRadius: 'var(--border-radius-sm)',
                      border: '1px solid var(--color-border)',
                      background: 'var(--color-bg-base)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, flexWrap: 'wrap' }}>
                      <div>
                        <strong style={{ color: 'var(--color-blue)', fontSize: '0.9rem' }}>{ptm.studentName}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                          Parent: {ptm.parentName} {ptm.parentPhone ? `(+91 ${ptm.parentPhone})` : ''} • {ptm.scheduledDate} at {ptm.scheduledTime}
                        </div>
                        {ptm.notes && <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: 2 }}>{ptm.notes}</div>}
                      </div>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                        <span
                          className={`attendance-status-badge ${
                            ptm.status === 'APPROVED'
                              ? 'present'
                              : ptm.status === 'CANCELLED'
                                ? 'absent'
                                : ptm.status === 'RESCHEDULED'
                                  ? 'late'
                                  : 'halfday'
                          }`}
                          style={{ fontSize: '0.68rem' }}
                        >
                          {ptm.status}
                        </span>
                      </div>
                    </div>

                    {isRescheduling ? (
                      <form onSubmit={handleRescheduleSubmit} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 4 }}>
                        <input
                          type="date"
                          required
                          min={getKolkataDateString()}
                          value={rescheduleTarget.date}
                          onChange={(e) => setRescheduleTarget((prev) => ({ ...prev, date: e.target.value }))}
                          style={{ padding: 5, fontSize: '0.78rem', border: '1px solid var(--color-border)', borderRadius: 4 }}
                        />
                        <input
                          type="time"
                          required
                          value={rescheduleTarget.time}
                          onChange={(e) => setRescheduleTarget((prev) => ({ ...prev, time: e.target.value }))}
                          style={{ padding: 5, fontSize: '0.78rem', border: '1px solid var(--color-border)', borderRadius: 4 }}
                        />
                        <button type="submit" className="btn btn-primary" style={{ padding: '4px 10px', fontSize: '0.75rem' }} disabled={isBusy}>
                          {isBusy ? 'Saving...' : 'Confirm Reschedule'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                          onClick={() => setRescheduleTarget({ id: null, date: '', time: '10:00' })}
                        >
                          Close
                        </button>
                      </form>
                    ) : (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-green"
                          style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                          disabled={isBusy || isCancelled || ptm.status === 'APPROVED'}
                          onClick={() => handleApprovePtm(ptm)}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                          disabled={isBusy || isCancelled}
                          onClick={() =>
                            setRescheduleTarget({
                              id: ptm.id,
                              date: ptm.scheduledDate,
                              time: ptm.scheduledTime || '10:00'
                            })
                          }
                        >
                          Reschedule
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary"
                          style={{ padding: '4px 10px', fontSize: '0.72rem' }}
                          disabled={isBusy || isCancelled}
                          onClick={() => handleCancelPtm(ptm)}
                        >
                          Cancel PTM
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </>
  );
}
