import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { useApp } from '../context/AppContext';
import { getLiveTimetableStatus, PERIOD_SLOTS } from '../utils/dateTime';
import { getScheduleData } from '../utils/timetableData';
import { SubjectIcon } from '../utils/subjectIcons';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const PERIODS = PERIOD_SLOTS;

function getSubjectClass(type) {
  if (type === 'math') return 'subject-math';
  if (type === 'science') return 'subject-science';
  if (type === 'english') return 'subject-english';
  if (type === 'lab') return 'subject-lab';
  if (type === 'co-curricular') return 'subject-cocurricular';
  if (type === 'social-studies') return 'subject-social-studies';
  return 'subject-other';
}

function getSubjectCssVars(type) {
  const colorMap = {
    math: ['#2563eb', '37,99,235'],
    science: ['#16a34a', '22,163,74'],
    english: ['#ea580c', '234,88,12'],
    lab: ['#9333ea', '147,51,234'],
    'co-curricular': ['#0d9488', '13,148,136'],
    'social-studies': ['#06b6d4', '6,182,212']
  };
  const [color, rgb] = colorMap[type] || ['#4f46e5', '79,70,229'];
  return { '--subj-color': color, '--subj-glow-rgb': rgb };
}

export default function TimetablePage() {
  const { teachers, currentTime } = useApp();
  const [teacherCount, setTeacherCount] = useState(teachers.length);

  useEffect(() => {
    let active = true;
    setTeacherCount(teachers.length);
    api
      .getTeacherCount()
      .then((res) => {
        if (active && typeof res?.count === 'number') {
          setTeacherCount(res.count);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [teachers.length]);

  const [selectedClass, setSelectedClass] = useState('12');
  const [selectedSection, setSelectedSection] = useState('A');
  const [searchText, setSearchText] = useState('');
  const [layout, setLayout] = useState('grid');
  const [skeletonLoading, setSkeletonLoading] = useState(false);

  const schedule = useMemo(() => getScheduleData(selectedClass, selectedSection), [selectedClass, selectedSection]);
  const liveStatus = useMemo(() => getLiveTimetableStatus(schedule, currentTime), [schedule, currentTime]);
  const highlight = liveStatus;
  const [timelineDay, setTimelineDay] = useState(() => (DAYS.includes(liveStatus.dayName) ? liveStatus.dayName : 'Monday'));

  const searchLower = searchText.trim().toLowerCase();

  const triggerSkeleton = () => {
    setSkeletonLoading(true);
    setTimeout(() => setSkeletonLoading(false), 250);
  };

  // Compute stats
  const activeDay = DAYS.includes(highlight.dayName) ? highlight.dayName : 'Monday';
  let totalClasses = 0;
  const subjectsToday = new Set();
  let freePeriodsToday = 0;
  let totalMatches = 0;

  for (const day of DAYS) {
    const daySlots = schedule[day] || {};
    for (const periodId of [1, 2, 3, 4, 5, 6]) {
      const slot = daySlots[periodId];
      if (slot) {
        const matches =
          !searchLower ||
          slot.name.toLowerCase().includes(searchLower) ||
          slot.code.toLowerCase().includes(searchLower) ||
          slot.teacher.toLowerCase().includes(searchLower);

        if (matches) {
          totalClasses += 1;
          totalMatches += 1;
          if (day === activeDay) subjectsToday.add(slot.name);
        } else if (day === activeDay) {
          freePeriodsToday += 1;
        }
      } else if (day === activeDay) {
        freePeriodsToday += 1;
      }
    }
  }

  return (
    <div className="timetable-view-container">
      <div className="view-header">
        <div className="view-title-area">
          <span className="view-subtitle-devanagari">Academic Schedule Portal</span>
          <h2>Weekly Academic & Cultural Schedule</h2>
        </div>
        <div className="view-actions">
          <span
            className="badge"
            style={{
              backgroundColor: 'var(--color-green-light)',
              color: 'var(--color-green)',
              fontWeight: 700,
              padding: '8px 12px',
              borderRadius: 8
            }}
          >
            Timezone: Indian Standard Time (GMT+5:30)
          </span>
        </div>
      </div>

      <div id="timetable-stats-row-container" className="timetable-stats-row">
        <div className="timetable-stats-card">
          <div className="timetable-stats-icon">📋</div>
          <div className="timetable-stats-info">
            <span className="timetable-stats-title">Total Weekly Classes</span>
            <span className="timetable-stats-val">{totalClasses} Slots</span>
          </div>
        </div>
        <div className="timetable-stats-card">
          <div className="timetable-stats-icon">📚</div>
          <div className="timetable-stats-info">
            <span className="timetable-stats-title">Subjects Today ({activeDay.substring(0, 3)})</span>
            <span className="timetable-stats-val">{subjectsToday.size} Subjects</span>
          </div>
        </div>
        <div className="timetable-stats-card">
          <div className="timetable-stats-icon">☕</div>
          <div className="timetable-stats-info">
            <span className="timetable-stats-title">Free Periods Today</span>
            <span className="timetable-stats-val">{freePeriodsToday} Periods</span>
          </div>
        </div>
        <div className="timetable-stats-card">
          <div className="timetable-stats-icon">🧑‍🏫</div>
          <div className="timetable-stats-info">
            <span className="timetable-stats-title">Teacher Count</span>
            <span className="timetable-stats-val">{teacherCount} Mentors</span>
          </div>
        </div>
      </div>

      <div className="timetable-controls">
        <div className="timetable-controls-left">
          <div className="timetable-control-group">
            <label htmlFor="tb-filter-class">Select Class</label>
            <select
              id="tb-filter-class"
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                triggerSkeleton();
              }}
            >
              <option value="10">Class 10</option>
              <option value="11">Class 11</option>
              <option value="12">Class 12</option>
            </select>
          </div>
          <div className="timetable-control-group">
            <label htmlFor="tb-filter-section">Section</label>
            <select
              id="tb-filter-section"
              value={selectedSection}
              onChange={(e) => {
                setSelectedSection(e.target.value);
                triggerSkeleton();
              }}
            >
              <option value="A">Section A</option>
              <option value="B">Section B</option>
              <option value="C">Section C</option>
            </select>
          </div>
          <div className="timetable-control-group timetable-control-search">
            <label htmlFor="tb-search">Search Schedule</label>
            <input
              type="text"
              id="tb-search"
              placeholder="Search subject, teacher..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>
        </div>

        <div className="timetable-controls-right">
          <div
            id="tb-live-indicator"
            className="btn-simulate active"
            style={{ cursor: 'default' }}
            title="Live timetable tracking in Asia/Bangalore (IST)"
          >
            <span className="indicator-dot" />
            <span>LIVE • {liveStatus.formattedTime} IST</span>
          </div>

          <div className="segmented-control">
            <button
              id="tb-layout-grid"
              className={`segmented-btn ${layout === 'grid' ? 'active' : ''}`}
              onClick={() => {
                if (layout !== 'grid') {
                  setLayout('grid');
                  triggerSkeleton();
                }
              }}
            >
              <span>📅</span> Weekly Grid
            </button>
            <button
              id="tb-layout-timeline"
              className={`segmented-btn ${layout === 'timeline' ? 'active' : ''}`}
              onClick={() => {
                if (layout !== 'timeline') {
                  setLayout('timeline');
                  triggerSkeleton();
                }
              }}
            >
              <span>⏰</span> Daily Timeline
            </button>
          </div>
        </div>
      </div>

      <div
        id="live-timetable-status-card"
        className="panel-card"
        style={{
          marginBottom: 20,
          padding: '16px 20px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 16,
          alignItems: 'center'
        }}
      >
        <div>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-text-muted)', letterSpacing: '0.05em' }}>
            🕒 Live Time (Asia/Bangalore)
          </div>
          <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-blue)', marginTop: 4 }}>
            {liveStatus.formattedDate}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--color-saffron)', fontWeight: 600, marginTop: 2 }}>
            {liveStatus.formattedTime} IST • Class {selectedClass}-{selectedSection}
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-text-muted)', letterSpacing: '0.05em' }}>
              Current Status
            </span>
            <span
              id="live-status-badge"
              className={`attendance-status-badge ${
                liveStatus.status === 'ACTIVE' ? 'present' : liveStatus.status === 'NO_CLASSES_TODAY' ? 'absent' : 'halfday'
              }`}
              style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px' }}
            >
              {liveStatus.statusText}
            </span>
          </div>

          {liveStatus.status === 'ACTIVE' && liveStatus.activeClass ? (
            <div id="live-active-class-info">
              <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-blue)' }}>
                {liveStatus.activeClass.name} ({liveStatus.activeClass.code})
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
                👤 {liveStatus.activeClass.teacher} • {liveStatus.activeClass.period.label} ({liveStatus.activeClass.period.time}) • 🏢 {liveStatus.activeClass.room}
              </div>
            </div>
          ) : (
            <div id="live-inactive-status-info">
              <div style={{ fontSize: '1rem', fontWeight: 700, color: liveStatus.status === 'NO_CLASSES_TODAY' ? 'var(--color-danger)' : 'var(--color-saffron)' }}>
                {liveStatus.statusText}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
                {liveStatus.reason}
              </div>
            </div>
          )}
        </div>

        <div>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-text-muted)', letterSpacing: '0.05em', marginBottom: 4 }}>
            ⏭️ Next Upcoming Class
          </div>
          {liveStatus.nextClass ? (
            <div id="live-next-class-info">
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--color-blue)' }}>
                {liveStatus.nextClass.name} ({liveStatus.nextClass.code})
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
                👤 {liveStatus.nextClass.teacher} • {liveStatus.nextClass.period.label} ({liveStatus.nextClass.period.time})
              </div>
            </div>
          ) : (
            <div id="live-next-class-info" style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', fontWeight: 500 }}>
              {liveStatus.status === 'NO_CLASSES_TODAY' ? 'NO CLASSES TODAY' : 'No more classes scheduled today'}
            </div>
          )}
        </div>
      </div>

      <div id="timetable-main-panel">
        {skeletonLoading ? (
          <div className="grid-container-card" style={{ padding: 20 }}>
            <div className="skeleton-timetable-grid">
              {Array.from({ length: 10 }, (_, idx) => (
                <div key={idx} className="skeleton-timetable-card skeleton-pulse-element" />
              ))}
            </div>
          </div>
        ) : layout === 'grid' ? (
          totalMatches === 0 && searchLower ? (
            <div className="timetable-empty-state">
              <div className="empty-state-icon">📭</div>
              <div className="empty-state-title">No Classes Scheduled</div>
              <div className="empty-state-desc">
                We couldn&apos;t find any sessions matching your filter criteria or search query. Try clearing filters or typing another term.
              </div>
            </div>
          ) : (
            <div className="grid-container-card">
              <div className="timetable-grid-wrapper">
                <div className="premium-timetable-grid">
                  <div className="timetable-cell header-cell" style={{ backgroundColor: 'var(--color-blue-hover)' }}>
                    Time / Period
                  </div>
                  {DAYS.map((day) => {
                    const isCurrentDay = day === highlight.dayName;
                    return (
                      <div key={day} className={`timetable-cell header-cell ${isCurrentDay ? 'is-current-day' : ''}`}>
                        {day}
                        {isCurrentDay && (
                          <span style={{ fontSize: '0.6rem', display: 'block', color: 'var(--color-accent-gold)' }}>TODAY</span>
                        )}
                      </div>
                    );
                  })}

                  {PERIODS.map((p) => {
                    if (p.id === 'recess') {
                      return (
                        <React.Fragment key="recess">
                          <div className="timetable-cell time-cell" style={{ fontWeight: 700 }}>
                            {p.time}
                          </div>
                          <div className="timetable-cell break-row-cell" style={{ gridColumn: 'span 5' }}>
                            <div
                              className="timetable-slot break-slot"
                              style={{
                                background: 'none',
                                border: 'none',
                                boxShadow: 'none',
                                padding: 0,
                                display: 'flex',
                                justifyContent: 'center',
                                alignItems: 'center',
                                width: '100%',
                                color: 'var(--color-saffron)',
                                fontWeight: 700,
                                gap: 8
                              }}
                            >
                              🍱 RECESS | Mid-Day Meal Break
                            </div>
                          </div>
                        </React.Fragment>
                      );
                    }

                    return (
                      <React.Fragment key={p.id}>
                        <div className="timetable-cell time-cell">
                          <strong>{p.label}</strong>
                          <span style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)', display: 'block', marginTop: 2 }}>
                            {p.time}
                          </span>
                        </div>

                        {DAYS.map((day) => {
                          const slot = schedule[day]?.[p.id];
                          const isCurrentDay = day === highlight.dayName;
                          const isCurrentPeriod = isCurrentDay && p.id === highlight.currentPeriodId;
                          const isNextClass = isCurrentDay && p.id === highlight.nextPeriodId;

                          if (!slot) {
                            return (
                              <div key={`${p.id}-${day}`} className="timetable-cell" style={{ background: 'rgba(100, 116, 139, 0.02)' }}>
                                <div className="timetable-slot" style={{ display: 'none' }} />
                                <div
                                  style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    height: '100%',
                                    minHeight: 85,
                                    color: 'var(--color-text-muted)',
                                    fontSize: '0.75rem'
                                  }}
                                >
                                  <span>☕ Free Period</span>
                                </div>
                              </div>
                            );
                          }

                          const matchesSearch =
                            !searchLower ||
                            slot.name.toLowerCase().includes(searchLower) ||
                            slot.code.toLowerCase().includes(searchLower) ||
                            slot.teacher.toLowerCase().includes(searchLower);

                          if (!matchesSearch) {
                            return (
                              <div key={`${p.id}-${day}`} className="timetable-cell" style={{ opacity: 0.25, filter: 'grayscale(1)' }}>
                                <div
                                  style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'center',
                                    height: '100%',
                                    minHeight: 85,
                                    padding: 6,
                                    fontSize: '0.7rem',
                                    color: 'var(--color-text-muted)'
                                  }}
                                >
                                  <strong>{slot.name}</strong>
                                  <span>{slot.teacher}</span>
                                </div>
                              </div>
                            );
                          }

                          const highlightClass = isCurrentPeriod ? 'is-current-period' : isNextClass ? 'is-next-class' : '';
                          const subjectClass = getSubjectClass(slot.type);

                          return (
                            <div
                              key={`${p.id}-${day}`}
                              className={`timetable-cell ${isCurrentDay ? 'timetable-grid-col is-current-day' : ''}`}
                            >
                              <div
                                className={`timetable-slot subject-card ${subjectClass} ${highlightClass} ${
                                  slot.type === 'co-curricular' ? 'co-curricular' : ''
                                }`}
                              >
                                {isCurrentPeriod && <span className="card-highlight-badge current">ACTIVE</span>}
                                {!isCurrentPeriod && isNextClass && <span className="card-highlight-badge next">NEXT</span>}
                                <div className="subject-card-header">
                                  <div className="subject-title-area">
                                    <span className="subject-card-name">{slot.name}</span>
                                    <span className="subject-card-code">{slot.code}</span>
                                  </div>
                                  <div className="subject-card-icon">
                                    <SubjectIcon subjectName={slot.name} />
                                  </div>
                                </div>
                                <div className="subject-card-teacher">
                                  <span>👤</span> {slot.teacher}
                                </div>
                                <div className="subject-card-meta">
                                  <div className="subject-meta-item">
                                    <span className="subject-meta-icon">🏢</span>
                                    <span>{slot.room}</span>
                                  </div>
                                  <div className="subject-meta-item">
                                    <span className="subject-meta-icon">🕒</span>
                                    <span>{p.time.split(' - ')[0]}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            </div>
          )
        ) : (
          <div className="timeline-view-wrapper">
            <div className="timeline-day-selector">
              {DAYS.map((day) => {
                const isActive = day === timelineDay;
                const isCurrentDay = day === highlight.dayName;
                return (
                  <button
                    key={day}
                    className={`timeline-day-btn ${isActive ? 'active' : ''}`}
                    onClick={() => setTimelineDay(day)}
                  >
                    {day} {isCurrentDay ? ' (Today)' : ''}
                  </button>
                );
              })}
            </div>
            <div className="timeline-list">
              {(() => {
                const daySchedule = schedule[timelineDay] || {};
                const items = [];
                let dayMatches = 0;

                PERIODS.forEach((p) => {
                  if (p.id === 'recess') {
                    items.push(
                      <div key="recess" className="timeline-item">
                        <div className="timeline-badge" style={{ borderColor: 'var(--color-saffron)', color: 'var(--color-saffron)' }}>
                          🍱
                        </div>
                        <div className="timeline-time-info">
                          <span className="timeline-period-label" style={{ color: 'var(--color-saffron)' }}>
                            Recess Break
                          </span>
                          <span className="timeline-time-range">{p.time}</span>
                        </div>
                        <div className="timeline-card-wrapper">
                          <div className="timetable-slot break-slot timeline-break-card">
                            🍱 Lunch Break (Mid-Day Meal & Social Recreation)
                          </div>
                        </div>
                      </div>
                    );
                    return;
                  }

                  const slot = daySchedule[p.id];
                  if (!slot) {
                    items.push(
                      <div key={p.id} className="timeline-item">
                        <div className="timeline-badge">☕</div>
                        <div className="timeline-time-info">
                          <span className="timeline-period-label" style={{ color: 'var(--color-text-muted)' }}>
                            {p.label}
                          </span>
                          <span className="timeline-time-range">{p.time}</span>
                        </div>
                        <div className="timeline-card-wrapper">
                          <div className="timetable-slot" style={{ display: 'none' }} />
                          <div
                            style={{
                              background: 'rgba(100, 116, 139, 0.02)',
                              border: '1px dashed var(--color-border)',
                              borderRadius: 'var(--border-radius-md)',
                              padding: 15,
                              color: 'var(--color-text-muted)',
                              fontSize: '0.8rem',
                              fontWeight: 500
                            }}
                          >
                            ☕ Free Period scheduled. Rest or self-study in library.
                          </div>
                        </div>
                      </div>
                    );
                    return;
                  }

                  const matchesSearch =
                    !searchLower ||
                    slot.name.toLowerCase().includes(searchLower) ||
                    slot.code.toLowerCase().includes(searchLower) ||
                    slot.teacher.toLowerCase().includes(searchLower);

                  if (!matchesSearch) return;
                  dayMatches += 1;

                  const isCurrentDay = timelineDay === highlight.dayName;
                  const isCurrentPeriod = isCurrentDay && p.id === highlight.currentPeriodId;
                  const isNextClass = isCurrentDay && p.id === highlight.nextPeriodId;
                  const highlightClass = isCurrentPeriod ? 'is-current-period' : isNextClass ? 'is-next-class' : '';
                  const activeItemClass = isCurrentPeriod ? 'active' : isNextClass ? 'next' : '';
                  const subjectClass = getSubjectClass(slot.type);

                  items.push(
                    <div key={p.id} className={`timeline-item ${activeItemClass}`} style={getSubjectCssVars(slot.type)}>
                      <div className="timeline-badge">{p.id}</div>
                      <div className="timeline-time-info">
                        <span className="timeline-period-label">{p.label}</span>
                        <span className="timeline-time-range">{p.time}</span>
                      </div>
                      <div className="timeline-card-wrapper">
                        <div
                          className={`timetable-slot subject-card ${subjectClass} ${highlightClass} ${
                            slot.type === 'co-curricular' ? 'co-curricular' : ''
                          }`}
                          style={{ minHeight: 105 }}
                        >
                          {isCurrentPeriod && <span className="card-highlight-badge current">ACTIVE</span>}
                          {!isCurrentPeriod && isNextClass && <span className="card-highlight-badge next">NEXT CLASS</span>}
                          <div className="subject-card-header">
                            <div className="subject-title-area">
                              <span className="subject-card-name" style={{ fontSize: '0.95rem' }}>
                                {slot.name}
                              </span>
                              <span className="subject-card-code" style={{ fontSize: '0.72rem' }}>
                                Code: {slot.code}
                              </span>
                            </div>
                            <div className="subject-card-icon" style={{ width: 32, height: 32, fontSize: '1.15rem' }}>
                              <SubjectIcon subjectName={slot.name} />
                            </div>
                          </div>
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              marginTop: 'auto',
                              fontSize: '0.8rem',
                              fontWeight: 500
                            }}
                          >
                            <span className="subject-card-teacher">
                              <span>👤</span> Mentor: {slot.teacher}
                            </span>
                            <span style={{ color: 'var(--color-text-muted)' }}>
                              🏢 Hall: <strong>{slot.room}</strong>
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                });

                if (dayMatches === 0 && searchLower) {
                  return (
                    <div style={{ textAlign: 'center', padding: 30, color: 'var(--color-text-muted)' }}>
                      No classes match the search query on {timelineDay}.
                    </div>
                  );
                }
                return items;
              })()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
