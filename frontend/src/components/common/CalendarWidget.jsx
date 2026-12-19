import React from 'react';
import { useApp } from '../../context/AppContext';
import { getKolkataDateParts, holidays } from '../../utils/dateTime';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function CalendarWidget({ isDashboard = true }) {
  const { calendarYear, setCalendarYear, calendarMonth, setCalendarMonth, currentTime } = useApp();

  const headerTitle = `${MONTH_NAMES[calendarMonth]} ${calendarYear}`;
  const firstDayIndex = new Date(calendarYear, calendarMonth, 1).getDay();
  const totalDays = new Date(calendarYear, calendarMonth + 1, 0).getDate();
  const todayParts = getKolkataDateParts(currentTime);

  const handlePrev = () => {
    if (calendarMonth === 0) {
      setCalendarMonth(11);
      setCalendarYear((y) => y - 1);
    } else {
      setCalendarMonth((m) => m - 1);
    }
  };

  const handleNext = () => {
    if (calendarMonth === 11) {
      setCalendarMonth(0);
      setCalendarYear((y) => y + 1);
    } else {
      setCalendarMonth((m) => m + 1);
    }
  };

  const emptyCells = Array.from({ length: firstDayIndex }, (_, i) => (
    <span key={`empty-${i}`} className="calendar-cell empty" />
  ));

  const dayCells = Array.from({ length: totalDays }, (_, idx) => {
    const day = idx + 1;
    const dateString = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const holidayMatch = holidays.find((h) => h.date === dateString);
    const isToday = calendarYear === todayParts.year && calendarMonth === todayParts.month - 1 && day === todayParts.day;
    const isExamDay = calendarYear === 2026 && calendarMonth === 4 && (day === 28 || day === 29);

    let cellClass = 'calendar-cell';
    let titleAttr;
    if (isToday) cellClass += ' today';
    if (holidayMatch) {
      cellClass += ' holiday';
      titleAttr = holidayMatch.name;
    } else if (isExamDay) {
      cellClass += ' exam-day';
      titleAttr = 'Term Examination';
    }

    return (
      <span key={day} className={cellClass} title={titleAttr}>
        {day}
      </span>
    );
  });

  return (
    <div className="calendar-widget">
      <div
        className="calendar-header"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingBottom: 10,
          borderBottom: '1px solid var(--color-border)',
          marginBottom: 15
        }}
      >
        <button
          type="button"
          className="calendar-nav-btn prev-month-btn"
          style={{ background: 'none', border: 'none', fontSize: '1.1rem', cursor: 'pointer', color: 'var(--color-blue)' }}
          onClick={handlePrev}
        >
          ◀
        </button>
        <strong>{headerTitle}</strong>
        <button
          type="button"
          className="calendar-nav-btn next-month-btn"
          style={{ background: 'none', border: 'none', fontSize: '1.1rem', cursor: 'pointer', color: 'var(--color-blue)' }}
          onClick={handleNext}
        >
          ▶
        </button>
      </div>

      <div className="calendar-grid">
        {WEEKDAYS.map((label) => (
          <span key={label} className="calendar-day-label">
            {label}
          </span>
        ))}
        {emptyCells}
        {dayCells}
      </div>

      {isDashboard ? (
        <div className="calendar-legend">
          <div className="legend-item">
            <span className="legend-color today" />
            <span>Today</span>
          </div>
          <div className="legend-item">
            <span className="legend-color holiday" />
            <span>Festival / Holiday</span>
          </div>
          <div className="legend-item">
            <span className="legend-color exam" />
            <span>Examinations</span>
          </div>
        </div>
      ) : (
        <div
          style={{
            marginTop: 20,
            fontSize: '0.75rem',
            borderTop: '1px solid var(--color-border)',
            paddingTop: 10,
            display: 'flex',
            flexDirection: 'column',
            gap: 8
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                display: 'inline-block',
                width: 10,
                height: 10,
                backgroundColor: '#FFEFE6',
                border: '1px solid var(--color-saffron)',
                borderRadius: 2
              }}
            />
            <span>Academic Holidays</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                display: 'inline-block',
                width: 10,
                height: 10,
                backgroundColor: 'var(--color-blue-light)',
                border: '1px solid var(--color-border)',
                borderRadius: 2
              }}
            />
            <span>Sundays (Rest Days)</span>
          </div>
        </div>
      )}
    </div>
  );
}
