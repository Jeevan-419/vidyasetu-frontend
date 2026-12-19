import React, { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import { getKolkataDateString, getLivePeriodDetails } from '../utils/dateTime';
import CalendarWidget from '../components/common/CalendarWidget';

export default function AttendancePage() {
  const { students, attendance, currentTime, theme, alertToast, addNotification, addActivity, refreshStateData } = useApp();

  const [subView, setSubView] = useState('rollcall');
  const [selectedDate, setSelectedDate] = useState(() => getKolkataDateString());
  const [selectedClass, setSelectedClass] = useState('12');
  const [selectedSection, setSelectedSection] = useState('A');
  const [searchQuery, setSearchQuery] = useState('');
  const [tempAttendance, setTempAttendance] = useState({});
  const [saving, setSaving] = useState(false);

  const insightsCanvasRef = useRef(null);
  const insightsChartRef = useRef(null);

  // Sync tempAttendance when date or server attendance changes
  useEffect(() => {
    const map = {};
    students.forEach((student) => {
      const key = `${selectedDate}_${student.id}`;
      if (attendance[key]) {
        map[student.id] = attendance[key];
      }
    });
    setTempAttendance(map);
  }, [selectedDate, students, attendance]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((student) => {
      if (selectedClass && student.class !== selectedClass) return false;
      if (selectedSection && student.section !== selectedSection) return false;
      if (q) {
        const fullName = `${student.firstName} ${student.lastName}`.toLowerCase();
        return fullName.includes(q) || String(student.rollNumber).includes(q) || student.id.toLowerCase().includes(q);
      }
      return true;
    });
  }, [students, selectedClass, selectedSection, searchQuery]);

  // Live grace period logic using Asia/Bangalore (IST) time
  const periodInfo = getLivePeriodDetails(currentTime);
  const isToday = selectedDate === getKolkataDateString(currentTime);

  let isLocked = false;
  let autoMarkStatus = null;
  let bannerText = '';
  let bannerStyle = '';

  if (!isToday) {
    bannerText = '📅 Viewing historical/future sheet. Standard manual attendance editing enabled.';
    bannerStyle = 'background: rgba(0,0,0,0.04); color: var(--color-text-muted); border: 1px dashed var(--color-border);';
  } else if (periodInfo.isWeekend || periodInfo.holiday) {
    bannerText = periodInfo.holiday
      ? `📅 Campus Closed (${periodInfo.holiday.name}). Attendance registration locked.`
      : '📅 Campus Closed (Weekend). Attendance registration locked.';
    bannerStyle = 'background: rgba(211, 47, 47, 0.08); color: var(--color-danger); border: 1px solid rgba(211, 47, 47, 0.2);';
    isLocked = true;
  } else if (periodInfo.activePeriod) {
    const active = periodInfo.activePeriod;
    const [startH, startM] = active.start.split(':').map(Number);
    const startMins = startH * 60 + startM;
    const elapsed = periodInfo.minsOfDay - startMins;

    if (elapsed >= 0 && elapsed <= 10) {
      autoMarkStatus = 'P';
      bannerText = `🕒 Active Period: ${active.label}. Grace Period (0-10m): Auto-marking as Present (P).`;
      bannerStyle = 'background: rgba(19, 136, 8, 0.08); color: var(--color-green); border: 1px solid rgba(19, 136, 8, 0.2);';
    } else if (elapsed > 10 && elapsed <= 20) {
      autoMarkStatus = 'L';
      bannerText = `🕒 Active Period: ${active.label}. Grace Period (10-20m): Auto-marking as Late (L).`;
      bannerStyle = 'background: rgba(230, 81, 0, 0.08); color: var(--color-saffron); border: 1px solid rgba(230, 81, 0, 0.2);';
    } else {
      isLocked = true;
      bannerText = `🔒 Attendance Locked. More than 20 minutes have elapsed since ${active.label} started (${elapsed}m elapsed).`;
      bannerStyle = 'background: rgba(211, 47, 47, 0.08); color: var(--color-danger); border: 1px solid rgba(211, 47, 47, 0.2);';
    }
  } else {
    bannerText = '☕ Recess/Break or Free Time. Standard manual attendance editing enabled.';
    bannerStyle = 'background: rgba(0,0,0,0.04); color: var(--color-text-muted); border: 1px dashed var(--color-border);';
  }

  // Apply auto-mark for unmarked filtered students if inside grace period
  useEffect(() => {
    if (!autoMarkStatus) return;
    setTempAttendance((prev) => {
      let changed = false;
      const next = { ...prev };
      filteredStudents.forEach((s) => {
        if (!next[s.id]) {
          next[s.id] = autoMarkStatus;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [autoMarkStatus, filteredStudents]);

  // Insights chart
  useEffect(() => {
    if (subView !== 'insights') return undefined;
    if (insightsChartRef.current) insightsChartRef.current.destroy();
    const ctx = insightsCanvasRef.current?.getContext('2d');
    if (!ctx) return undefined;

    const calcAvg = (cls, fallback) => {
      const list = students.filter((s) => s.class === cls);
      return list.length ? Math.round(list.reduce((acc, s) => acc + s.attendancePct, 0) / list.length) : fallback;
    };

    insightsChartRef.current = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Class 10', 'Class 11', 'Class 12'],
        datasets: [
          {
            data: [calcAvg('10', 85), calcAvg('11', 88), calcAvg('12', 92)],
            backgroundColor: ['#f97316', '#22c55e', '#38bdf8'],
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            grid: { color: theme === 'dark' ? '#1e293b' : '#E2D7C3' },
            ticks: { color: theme === 'dark' ? '#94a3b8' : '#1A2530', font: { family: 'Poppins', size: 8 } }
          },
          x: {
            grid: { display: false },
            ticks: { color: theme === 'dark' ? '#94a3b8' : '#1A2530', font: { family: 'Poppins', size: 9 } }
          }
        },
        plugins: { legend: { display: false } }
      }
    });

    return () => {
      if (insightsChartRef.current) insightsChartRef.current.destroy();
    };
  }, [subView, students, theme]);

  let presentCount = 0;
  let lateCount = 0;
  let halfdayCount = 0;
  let absentCount = 0;

  filteredStudents.forEach((student) => {
    const status = tempAttendance[student.id];
    if (status === 'P') presentCount += 1;
    else if (status === 'L') lateCount += 1;
    else if (status === 'HD') halfdayCount += 1;
    else if (status === 'A') absentCount += 1;
  });

  const classSize = filteredStudents.length;
  const sumOfValues = presentCount * 1.0 + lateCount * 1.0 + halfdayCount * 0.5;
  const totalMarked = presentCount + lateCount + halfdayCount + absentCount;
  const avgPct = totalMarked > 0 ? Math.round((sumOfValues / totalMarked) * 100) : 0;

  let sheetTitle = 'Active Roll Call Sheet';
  if (selectedClass || selectedSection) {
    const cls = selectedClass ? `Class ${selectedClass}` : '';
    const sec = selectedSection ? `Section ${selectedSection}` : '';
    sheetTitle += ` - ${cls} ${sec}`.trim();
  } else {
    sheetTitle += ' - All Students';
  }

  const handleStartRollCall = () => {
    let markedCount = 0;
    setTempAttendance((prev) => {
      const next = { ...prev };
      filteredStudents.forEach((s) => {
        if (!next[s.id]) {
          next[s.id] = 'P';
          markedCount += 1;
        }
      });
      return next;
    });
    alertToast(`Roll call started: marked ${markedCount} unmarked students as Present.`);
  };

  const handleUpdateRollCall = () => {
    const map = {};
    students.forEach((student) => {
      const key = `${selectedDate}_${student.id}`;
      if (attendance[key]) map[student.id] = attendance[key];
    });
    setTempAttendance(map);
    alertToast('Roll call roster loaded/updated from memory.');
  };

  const handleSaveAttendance = async () => {
    if (Object.keys(tempAttendance).length === 0) {
      alertToast('⚠️ Mark at least one student before saving.');
      return;
    }
    setSaving(true);
    try {
      await api.saveAttendance(selectedDate, tempAttendance);
      alertToast('Attendance saved successfully! Cumulative records updated.');
      addNotification(`Saved attendance roster for date: ${selectedDate}`);
      addActivity(
        `Updated attendance for Class ${selectedClass || 'All'}-${selectedSection || 'All'} (Date: ${selectedDate}).`,
        'attendance'
      );
      await refreshStateData();
    } catch {
      alertToast('⚠️ Failed to save attendance.');
    } finally {
      setSaving(false);
    }
  };

  const setStudentStatus = (studentId, status) => {
    if (isLocked) return;
    setTempAttendance((prev) => ({ ...prev, [studentId]: status }));
  };

  return (
    <>
      <div className="view-header">
        <div className="view-title-area">
          <span className="view-subtitle-devanagari">Active Tracking</span>
          <h2>Attendance Tracker</h2>
        </div>
        <div className="view-actions">
          <div
            className="tab-button-group"
            style={{
              display: 'inline-flex',
              gap: 5,
              background: 'var(--color-blue-light)',
              padding: 4,
              borderRadius: 'var(--border-radius-md)'
            }}
          >
            <button
              className={`btn ${subView === 'rollcall' ? 'btn-primary' : 'btn-secondary'}`}
              id="subtab-rollcall"
              style={{ padding: '6px 12px', fontSize: '0.8rem', borderRadius: 'calc(var(--border-radius-md) - 2px)' }}
              onClick={() => setSubView('rollcall')}
            >
              Roll Call
            </button>
            <button
              className={`btn ${subView === 'insights' ? 'btn-primary' : 'btn-secondary'}`}
              id="subtab-insights"
              style={{ padding: '6px 12px', fontSize: '0.8rem', borderRadius: 'calc(var(--border-radius-md) - 2px)' }}
              onClick={() => setSubView('insights')}
            >
              Insights & Calendar
            </button>
          </div>
        </div>
      </div>

      {subView === 'rollcall' ? (
        <>
          <div className="panel-card" style={{ marginBottom: 20 }}>
            <div
              className="filters-row"
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 15 }}
            >
              <div className="filter-group">
                <label htmlFor="attendance-date-val" style={{ fontWeight: 500, fontSize: '0.85rem' }}>
                  Select Date
                </label>
                <input
                  type="date"
                  id="attendance-date-val"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  style={{ width: '100%', padding: 8, border: '1px solid var(--color-border)', borderRadius: 6 }}
                />
              </div>
              <div className="filter-group">
                <label htmlFor="attendance-class-val" style={{ fontWeight: 500, fontSize: '0.85rem' }}>
                  Class
                </label>
                <select
                  id="attendance-class-val"
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  style={{ width: '100%', padding: 8, border: '1px solid var(--color-border)', borderRadius: 6 }}
                >
                  <option value="">All Classes</option>
                  <option value="10">Class 10</option>
                  <option value="11">Class 11</option>
                  <option value="12">Class 12</option>
                </select>
              </div>
              <div className="filter-group">
                <label htmlFor="attendance-section-val" style={{ fontWeight: 500, fontSize: '0.85rem' }}>
                  Section
                </label>
                <select
                  id="attendance-section-val"
                  value={selectedSection}
                  onChange={(e) => setSelectedSection(e.target.value)}
                  style={{ width: '100%', padding: 8, border: '1px solid var(--color-border)', borderRadius: 6 }}
                >
                  <option value="">All Sections</option>
                  <option value="A">Section A</option>
                  <option value="B">Section B</option>
                  <option value="C">Section C</option>
                </select>
              </div>
              <div className="filter-group">
                <label htmlFor="attendance-search-name" style={{ fontWeight: 500, fontSize: '0.85rem' }}>
                  Search Student
                </label>
                <input
                  type="text"
                  id="attendance-search-name"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Name or Roll..."
                  style={{ width: '100%', padding: 8, border: '1px solid var(--color-border)', borderRadius: 6 }}
                />
              </div>
              <div className="filter-group" style={{ display: 'flex', alignItems: 'flex-end' }}>
                <button
                  className="btn btn-saffron"
                  id="btn-start-rollcall"
                  style={{ width: '100%', padding: 9, fontWeight: 600 }}
                  onClick={handleStartRollCall}
                >
                  📢 Start Roll Call
                </button>
              </div>
            </div>
          </div>

          <div
            className="dashboard-grid"
            style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 15, marginBottom: 20 }}
          >
            <div className="stats-card blue-border" style={{ padding: 12, gap: 8 }}>
              <div style={{ fontSize: '1.5rem' }}>👨‍🎓</div>
              <div className="stats-details">
                <span className="stats-title" style={{ fontSize: '0.75rem' }}>
                  Class Size
                </span>
                <span className="stats-value" id="summary-class-size" style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                  {classSize}
                </span>
              </div>
            </div>
            <div className="stats-card green-border" style={{ padding: 12, gap: 8 }}>
              <div style={{ fontSize: '1.5rem' }}>✅</div>
              <div className="stats-details">
                <span className="stats-title" style={{ fontSize: '0.75rem' }}>
                  Present
                </span>
                <span className="stats-value" id="summary-present" style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                  {presentCount}
                </span>
              </div>
            </div>
            <div className="stats-card gold-border" style={{ padding: 12, gap: 8 }}>
              <div style={{ fontSize: '1.5rem' }}>🕒</div>
              <div className="stats-details">
                <span className="stats-title" style={{ fontSize: '0.75rem' }}>
                  Late
                </span>
                <span className="stats-value" id="summary-late" style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                  {lateCount}
                </span>
              </div>
            </div>
            <div className="stats-card saffron-border" style={{ padding: 12, gap: 8 }}>
              <div style={{ fontSize: '1.5rem' }}>🌗</div>
              <div className="stats-details">
                <span className="stats-title" style={{ fontSize: '0.75rem' }}>
                  Half-Day
                </span>
                <span className="stats-value" id="summary-halfday" style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                  {halfdayCount}
                </span>
              </div>
            </div>
            <div className="stats-card red-border" style={{ padding: 12, gap: 8 }}>
              <div style={{ fontSize: '1.5rem' }}>❌</div>
              <div className="stats-details">
                <span className="stats-title" style={{ fontSize: '0.75rem' }}>
                  Absent
                </span>
                <span className="stats-value" id="summary-absent" style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                  {absentCount}
                </span>
              </div>
            </div>
            <div className="stats-card green-border" style={{ padding: 12, gap: 8 }}>
              <div style={{ fontSize: '1.5rem' }}>📈</div>
              <div className="stats-details">
                <span className="stats-title" style={{ fontSize: '0.75rem' }}>
                  Avg Attend %
                </span>
                <span className="stats-value" id="summary-avg" style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                  {avgPct}%
                </span>
              </div>
            </div>
          </div>

          <div className="attendance-layout" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20 }}>
            <div className="panel-card" style={{ display: 'flex', flexDirection: 'column' }}>
              <div className="panel-title-row">
                <h3 className="panel-title" id="attendance-sheet-title">
                  {sheetTitle}
                </h3>
                <div id="attendance-sheet-date" style={{ fontWeight: 600 }}>
                  Date: {selectedDate}
                </div>
              </div>

              <div
                id="attendance-live-time-banner"
                style={{
                  marginBottom: 15,
                  padding: '10px 14px',
                  borderRadius: 8,
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  ...Object.fromEntries(
                    bannerStyle
                      .split(';')
                      .filter(Boolean)
                      .map((rule) => {
                        const [k, v] = rule.split(':').map((x) => x.trim());
                        const camel = k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
                        return [camel, v];
                      })
                  )
                }}
              >
                {bannerText}
              </div>

              <div style={{ overflowX: 'auto' }}>
                <table className="attendance-table">
                  <thead>
                    <tr>
                      <th>Student ID</th>
                      <th>Roll Number</th>
                      <th>Student Name</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Update Attendance</th>
                    </tr>
                  </thead>
                  <tbody id="attendance-rows">
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan="5" style={{ textAlign: 'center', padding: 30, color: 'var(--color-text-muted)' }}>
                          No students match the current filters.
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((student) => {
                        const status = tempAttendance[student.id];
                        let statusClass = 'unmarked';
                        let statusText = 'Unmarked';
                        if (status === 'P') {
                          statusClass = 'present';
                          statusText = 'Present';
                        } else if (status === 'L') {
                          statusClass = 'late';
                          statusText = 'Late';
                        } else if (status === 'HD') {
                          statusClass = 'halfday';
                          statusText = 'Half-Day';
                        } else if (status === 'A') {
                          statusClass = 'absent';
                          statusText = 'Absent';
                        }

                        return (
                          <tr key={student.id}>
                            <td>
                              <code>{student.id}</code>
                            </td>
                            <td>
                              <strong>{student.rollNumber}</strong>
                            </td>
                            <td>
                              <div>
                                <strong>
                                  {student.firstName} {student.lastName}
                                </strong>
                              </div>
                            </td>
                            <td>
                              <span className={`attendance-status-badge ${statusClass}`}>{statusText}</span>
                            </td>
                            <td style={{ textAlign: 'right' }}>
                              <div style={{ display: 'inline-flex', gap: 5 }}>
                                <button
                                  className="btn btn-green p-change"
                                  style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                                  disabled={isLocked}
                                  onClick={() => setStudentStatus(student.id, 'P')}
                                >
                                  Present
                                </button>
                                <button
                                  className="btn btn-primary l-change"
                                  style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                                  disabled={isLocked}
                                  onClick={() => setStudentStatus(student.id, 'L')}
                                >
                                  Late
                                </button>
                                <button
                                  className="btn btn-saffron h-change"
                                  style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                                  disabled={isLocked}
                                  onClick={() => setStudentStatus(student.id, 'HD')}
                                >
                                  Half-Day
                                </button>
                                <button
                                  className="btn btn-secondary a-change"
                                  style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                                  disabled={isLocked}
                                  onClick={() => setStudentStatus(student.id, 'A')}
                                >
                                  Absent
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div style={{ marginTop: 20, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button className="btn btn-secondary" id="btn-update-rollcall" disabled={isLocked} onClick={handleUpdateRollCall}>
                  Update Roll Call
                </button>
                <button
                  className="btn btn-primary"
                  id="btn-save-attendance"
                  disabled={isLocked || saving}
                  onClick={handleSaveAttendance}
                >
                  {saving ? 'Saving...' : 'Save Attendance'}
                </button>
              </div>
            </div>

            <div className="panel-card">
              <h3 className="panel-title">Monthly Roll Summary</h3>
              <span className="panel-subtitle-hi">Trimester Aggregates</span>

              <div style={{ marginTop: 15, display: 'flex', flexDirection: 'column', gap: 12, fontSize: '0.9rem' }}>
                <div className="student-field-row" style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Total Operational Days:</span>
                  <strong>22 Days</strong>
                </div>
                <div className="student-field-row" style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Approved Holiday Breaks:</span>
                  <strong style={{ color: 'var(--color-green)' }}>3 Days</strong>
                </div>
                <div className="student-field-row" style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Inclement Weather Closures:</span>
                  <strong style={{ color: 'var(--color-saffron)' }}>0 Days</strong>
                </div>
              </div>

              <h4 style={{ marginTop: 20, fontWeight: 600, borderBottom: '1px solid var(--color-border)', paddingBottom: 5 }}>
                Legend Guide
              </h4>
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.85rem' }}>
                <div className="legend-item">
                  <span className="attendance-status-badge present">P</span> <span>Present (1.0)</span>
                </div>
                <div className="legend-item">
                  <span className="attendance-status-badge late">L</span> <span>Late (1.0)</span>
                </div>
                <div className="legend-item">
                  <span className="attendance-status-badge halfday">HD</span> <span>Half Day (0.5)</span>
                </div>
                <div className="legend-item">
                  <span className="attendance-status-badge absent">A</span> <span>Absent (0.0)</span>
                </div>
                <div className="legend-item">
                  <span className="attendance-status-badge unmarked">Unmarked</span> <span>Not yet recorded</span>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="attendance-layout" style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 20 }}>
          <div className="panel-card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div className="panel-title-row">
              <h3 className="panel-title">Attendance Insights</h3>
              <span className="panel-subtitle-hi">Term Statistics</span>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-around',
                padding: 15,
                background: 'var(--color-bg-base)',
                borderRadius: 'var(--border-radius-md)',
                border: '1px solid var(--color-border)'
              }}
            >
              <div style={{ textAlign: 'center', position: 'relative', width: 100, height: 100 }}>
                <svg viewBox="0 0 36 36" style={{ width: 100, height: 100 }}>
                  <path
                    stroke="var(--color-border)"
                    strokeWidth="3"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    stroke="var(--color-green)"
                    strokeWidth="3"
                    strokeDasharray="87, 100"
                    strokeLinecap="round"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    fontWeight: 700,
                    fontSize: '1.2rem',
                    color: 'var(--color-blue)'
                  }}
                >
                  87%
                </div>
              </div>
              <div>
                <h4 style={{ fontWeight: 600, marginBottom: 5 }}>Average System Attendance</h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                  Current cumulative index for this term. Target is 90%.
                </p>
              </div>
            </div>

            <div>
              <h4 style={{ fontWeight: 600, marginBottom: 10 }}>Subject-wise Attendance Breakdown</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {[
                  { name: 'Mathematics', pct: 92 },
                  { name: 'Science', pct: 86 },
                  { name: 'Languages', pct: 89 },
                  { name: 'Carnatic Vocal & Veena Recitals', pct: 94 }
                ].map((item) => (
                  <div key={item.name}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 2 }}>
                      <span>{item.name}</span>
                      <strong>{item.pct}%</strong>
                    </div>
                    <div style={{ height: 6, background: 'var(--color-blue-light)', borderRadius: 3 }}>
                      <div style={{ height: '100%', width: `${item.pct}%`, background: 'var(--color-green)', borderRadius: 3 }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <h4 style={{ marginTop: 20, fontWeight: 600, paddingBottom: 5, borderBottom: '1px solid var(--color-border)' }}>
              Class Attendance Rates
            </h4>
            <div className="canvas-chart-holder" style={{ height: 120, marginTop: 10 }}>
              <canvas ref={insightsCanvasRef} id="class-attendance-chart" />
            </div>

            <h4 style={{ marginTop: 20, fontWeight: 600, paddingBottom: 5, borderBottom: '1px solid var(--color-border)' }}>
              Critical Roster Alerts
            </h4>
            <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="latency-alert-item">
                <span>Kabir Singh Dhillon (Roll 103)</span>
                <span>Lateness Warning (3 Days) ⚠️</span>
              </div>
              <div className="latency-alert-item">
                <span>Arjun Nair (Roll 107)</span>
                <span>Low Attendance Index (78%) ⚠️</span>
              </div>
            </div>
          </div>

          <div className="panel-card">
            <div id="attendance-calendar-container">
              <CalendarWidget isDashboard={false} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
