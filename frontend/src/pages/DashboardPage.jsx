import React, { useEffect, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { holidays } from '../utils/dateTime';
import CalendarWidget from '../components/common/CalendarWidget';

export default function DashboardPage() {
  const { students, paymentHistory, activities, theme, navigateTo, openStudentModal } = useApp();

  const [weatherCity, setWeatherCity] = useState('Mysore');
  const [weather, setWeather] = useState({
    temperature: '28°C',
    condition: 'Sunny',
    location: 'Mysore',
    humidity: '55%',
    icon: '☀️'
  });

  const totalStudents = students.length;
  const avgAttendance =
    Math.round(students.reduce((acc, s) => acc + (s.attendancePct || 0), 0) / (totalStudents || 1)) || 0;
  const pendingFeesTotal = students.reduce((acc, s) => acc + (s.pendingFees || 0), 0);

  const [dispStudents, setDispStudents] = useState(totalStudents);
  const [dispAvg, setDispAvg] = useState(avgAttendance);
  const [dispPending, setDispPending] = useState(pendingFeesTotal);

  const financeCanvasRef = useRef(null);
  const enrollmentCanvasRef = useRef(null);
  const financeChartRef = useRef(null);
  const enrollmentChartRef = useRef(null);

  // Animated counters
  useEffect(() => {
    const steps = 20;
    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      const ratio = step / steps;
      if (step >= steps) {
        setDispStudents(totalStudents);
        setDispAvg(avgAttendance);
        setDispPending(pendingFeesTotal);
        clearInterval(timer);
      } else {
        setDispStudents(Math.round(totalStudents * ratio));
        setDispAvg(Math.round(avgAttendance * ratio));
        setDispPending(Math.round(pendingFeesTotal * ratio));
      }
    }, 15);
    return () => clearInterval(timer);
  }, [totalStudents, avgAttendance, pendingFeesTotal]);

  // Fetch weather when city changes
  useEffect(() => {
    let cancelled = false;
    setWeather((prev) => ({ ...prev, temperature: '--', condition: 'Loading weather...', humidity: '--', icon: '⏳' }));
    api
      .getWeather(weatherCity)
      .then((data) => {
        if (!cancelled && data?.success) {
          setWeather({
            temperature: data.temperature ?? '--',
            condition: data.condition ?? 'Unknown',
            location: data.location ?? weatherCity,
            humidity: data.humidity ?? '--',
            icon: data.icon ?? '☀️'
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setWeather((prev) => ({
            ...prev,
            temperature: '--',
            condition: 'Weather unavailable',
            humidity: '--',
            icon: '⚠️'
          }));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [weatherCity]);

  // Draw Chart.js charts
  useEffect(() => {
    if (financeChartRef.current) financeChartRef.current.destroy();
    if (enrollmentChartRef.current) enrollmentChartRef.current.destroy();

    const financeCtx = financeCanvasRef.current?.getContext('2d');
    const enrollmentCtx = enrollmentCanvasRef.current?.getContext('2d');

    if (financeCtx) {
      const paidFeesTotal = paymentHistory.reduce((acc, p) => acc + (p.amountPaid || 0), 0);
      const grad1 = financeCtx.createLinearGradient(0, 0, 0, 200);
      grad1.addColorStop(0, '#22c55e');
      grad1.addColorStop(1, '#16a34a');
      const grad2 = financeCtx.createLinearGradient(0, 0, 0, 200);
      grad2.addColorStop(0, '#f97316');
      grad2.addColorStop(1, '#ea580c');

      financeChartRef.current = new Chart(financeCtx, {
        type: 'doughnut',
        data: {
          labels: ['Fees Collected', 'Pending Dues'],
          datasets: [
            {
              data: [paidFeesTotal || 150000, pendingFeesTotal || 45000],
              backgroundColor: [grad1, grad2],
              borderWidth: theme === 'dark' ? 2 : 1,
              borderColor: theme === 'dark' ? '#161e31' : '#ffffff',
              hoverOffset: 4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '72%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                color: theme === 'dark' ? '#94a3b8' : '#1A2530',
                font: { family: 'Outfit', size: 11, weight: '500' }
              }
            }
          }
        }
      });
    }

    if (enrollmentCtx) {
      const calcAvg = (cls, fallback) => {
        const list = students.filter((s) => s.class === cls);
        return list.length ? Math.round(list.reduce((acc, s) => acc + s.attendancePct, 0) / list.length) : fallback;
      };
      const avg10 = calcAvg('10', 85);
      const avg11 = calcAvg('11', 88);
      const avg12 = calcAvg('12', 92);

      const grad = enrollmentCtx.createLinearGradient(0, 0, 0, 250);
      if (theme === 'dark') {
        grad.addColorStop(0, '#38bdf8');
        grad.addColorStop(1, '#0284c7');
      } else {
        grad.addColorStop(0, '#002D62');
        grad.addColorStop(1, '#001a39');
      }

      enrollmentChartRef.current = new Chart(enrollmentCtx, {
        type: 'bar',
        data: {
          labels: ['Class 10', 'Class 11', 'Class 12'],
          datasets: [
            {
              label: 'Avg Attendance %',
              data: [avg10, avg11, avg12],
              backgroundColor: grad,
              borderRadius: 8,
              barPercentage: 0.55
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
              grid: { color: theme === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)' },
              ticks: {
                color: theme === 'dark' ? '#94a3b8' : '#1A2530',
                font: { family: 'Inter', size: 10 }
              }
            },
            x: {
              grid: { display: false },
              ticks: {
                color: theme === 'dark' ? '#94a3b8' : '#1A2530',
                font: { family: 'Outfit', size: 11, weight: '500' }
              }
            }
          },
          plugins: { legend: { display: false } }
        }
      });
    }

    return () => {
      if (financeChartRef.current) financeChartRef.current.destroy();
      if (enrollmentChartRef.current) enrollmentChartRef.current.destroy();
    };
  }, [students, paymentHistory, pendingFeesTotal, theme]);

  const handleEnrollQuickAction = () => {
    navigateTo('students');
    setTimeout(() => {
      openStudentModal();
    }, 350);
  };

  return (
    <>
      <div className="view-header">
        <div className="view-title-area">
          <span className="view-subtitle-devanagari">Welcome, DR Adarsh Babu</span>
          <h2>Dashboard | Vidyasetu Digital Campus</h2>
        </div>
        <div className="view-actions">
          <span
            className="badge"
            style={{
              backgroundColor: 'var(--color-saffron-light)',
              color: 'var(--color-saffron)',
              fontWeight: 700,
              padding: '8px 12px',
              borderRadius: 8
            }}
          >
            Academic Year: 2026-27 (IST)
          </span>
        </div>
      </div>

      <div className="quick-actions-container">
        <div className="quick-actions-title-row">
          <h3 style={{ fontFamily: 'var(--font-headings)', fontWeight: 700, color: 'var(--color-blue)', fontSize: '1.1rem', marginBottom: 8 }}>
            ⚡ Quick ERP Actions
          </h3>
        </div>
        <div className="quick-actions-grid">
          <div className="quick-action-btn" id="qa-enroll-student" onClick={handleEnrollQuickAction}>
            <div className="quick-action-icon">➕</div>
            <span style={{ marginTop: 6 }}>Enroll Student</span>
          </div>
          <div className="quick-action-btn" id="qa-mark-attendance" onClick={() => navigateTo('attendance')}>
            <div className="quick-action-icon">📅</div>
            <span style={{ marginTop: 6 }}>Mark Attendance</span>
          </div>
          <div className="quick-action-btn" id="qa-collect-fees" onClick={() => navigateTo('fees')}>
            <div className="quick-action-icon">₹</div>
            <span style={{ marginTop: 6 }}>Collect Fees</span>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="stats-card saffron-border">
          <div className="stats-icon-wrapper">👨‍🎓</div>
          <div className="stats-details">
            <span className="stats-title">Total Enrolled</span>
            <span className="stats-value">{dispStudents} Students</span>
            <span className="stats-comparison">✓ Dynamic roster active</span>
          </div>
        </div>

        <div className="stats-card green-border">
          <div className="stats-icon-wrapper">📅</div>
          <div className="stats-details">
            <span className="stats-title">Avg Attendance</span>
            <span className="stats-value">{dispAvg}%</span>
            <span className="stats-comparison">↑ 1.2% this trimester</span>
          </div>
        </div>

        <div className="stats-card gold-border">
          <div className="stats-icon-wrapper">₹</div>
          <div className="stats-details">
            <span className="stats-title">Pending Fees</span>
            <span className="stats-value">₹{dispPending.toLocaleString('en-IN')}</span>
            <span className="stats-comparison" style={{ color: 'var(--color-danger)' }}>
              ⚠ Pending invoices
            </span>
          </div>
        </div>

        <div className="stats-card blue-border">
          <div className="stats-icon-wrapper">🏆</div>
          <div className="stats-details">
            <span className="stats-title">System CGPA</span>
            <span className="stats-value">A2 (8.8)</span>
            <span className="stats-comparison">Top 10% Board Average</span>
          </div>
        </div>
      </div>

      <div className="dashboard-main-row">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="panel-card">
            <div className="panel-title-row">
              <div>
                <h3 className="panel-title">Indian Festival & Academic Calendar</h3>
                <span className="panel-subtitle-hi">Academic Holidays</span>
              </div>
              <span style={{ fontSize: '1.5rem' }}>📅</span>
            </div>
            <div id="dashboard-calendar-container">
              <CalendarWidget isDashboard />
            </div>
          </div>

          <div className="weather-widget" style={{ marginTop: 0 }}>
            <div className="weather-header">
              <h3>🌤 Campus Weather Monitor</h3>
              <select
                id="weather-city-selector"
                className="weather-city-select"
                value={weatherCity}
                onChange={(e) => setWeatherCity(e.target.value)}
              >
                <option value="Mysore">Mysore</option>
                <option value="NewDelhi">New Delhi</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Bengaluru">Bengaluru</option>
                <option value="Kolkata">Kolkata</option>
                <option value="Chennai">Chennai</option>
              </select>
            </div>
            <div className="weather-info">
              <div>
                <span className="weather-temp" id="weather-temp-val">
                  {weather.temperature}
                </span>
                <div className="weather-desc" id="weather-desc-val">
                  {weather.condition}
                </div>
              </div>
              <div id="weather-icon-val" style={{ fontSize: '3rem' }}>
                {weather.icon}
              </div>
            </div>
            <div className="weather-details">
              <span>
                City: <strong id="weather-city-val">{weather.location}</strong>
              </span>
              <span>
                Humidity: <strong id="weather-humidity-val">{weather.humidity}</strong>
              </span>
              <span>
                IST Timezone: <strong>24Hr (GMT+5:30)</strong>
              </span>
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-title-row">
              <div>
                <h3 className="panel-title">System Activity Log</h3>
                <span className="panel-subtitle-hi">Recent ERP Operations</span>
              </div>
              <span style={{ fontSize: '1.5rem' }}>⚡</span>
            </div>
            <div className="activity-feed" id="dashboard-activity-feed">
              {activities.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 15, color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
                  No recent activities.
                </div>
              ) : (
                activities.map((act) => {
                  let emoji = '⚡';
                  if (act.type === 'auth') emoji = '🔑';
                  else if (act.type === 'attendance') emoji = '📅';
                  else if (act.type === 'fees') emoji = '₹';
                  else if (act.type === 'students') emoji = '👨‍🎓';
                  else if (act.type === 'ptm') emoji = '🤝';

                  return (
                    <div key={act.id} className="activity-item">
                      <div className="activity-icon-wrapper">{emoji}</div>
                      <div className="activity-details">
                        <span className="activity-title">{act.text}</span>
                        <span className="activity-time">🕒 {act.time}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div className="panel-card">
            <div className="panel-title-row">
              <div>
                <h3 className="panel-title">Subject Attendance Summary</h3>
                <span className="panel-subtitle-hi">Trimester Record</span>
              </div>
            </div>

            <div className="circular-charts-row">
              {[
                { cls: 'saffron', pct: 94, label: 'Maths' },
                { cls: 'green', pct: 87, label: 'Sanskrit' },
                { cls: 'blue', pct: 75, label: 'Science' }
              ].map((item) => (
                <div key={item.label} className="circular-chart-container">
                  <svg viewBox="0 0 36 36" className={`circular-chart ${item.cls}`}>
                    <path
                      className="circle-bg"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className="circle-progress"
                      strokeDasharray={`${item.pct}, 100`}
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <text x="18" y="20.35" className="percentage-text">
                      {item.pct}%
                    </text>
                  </svg>
                  <span className="chart-label">{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel-card">
            <div className="panel-title-row">
              <div>
                <h3 className="panel-title">Upcoming Holidays</h3>
                <span className="panel-subtitle-hi">Festival Breaks</span>
              </div>
            </div>
            <div className="festival-list">
              {holidays.map((h) => {
                const dateFormatted = new Date(h.date).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'long'
                });
                return (
                  <div key={h.date} className={`festival-item ${h.isNational ? 'national' : ''}`}>
                    <span className="festival-name">
                      {h.emoji || '🕉️'} {h.name}
                    </span>
                    <span className="festival-date">{dateFormatted}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="dashboard-main-row" style={{ marginTop: 24 }}>
        <div className="panel-card">
          <h3 className="panel-title">Institutional Finance Overview</h3>
          <span className="panel-subtitle-hi">Fees Collection Status</span>
          <div className="canvas-chart-holder" style={{ marginTop: 15 }}>
            <canvas ref={financeCanvasRef} id="finance-chart" />
          </div>
        </div>
        <div className="panel-card">
          <h3 className="panel-title">Class Roster Attendance Metrics</h3>
          <span className="panel-subtitle-hi">Trimester Comparative Analysis</span>
          <div className="canvas-chart-holder" style={{ marginTop: 15 }}>
            <canvas ref={enrollmentCanvasRef} id="enrollment-chart" />
          </div>
        </div>
      </div>
    </>
  );
}
