import React, { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { useApp } from '../context/AppContext';

export default function FeesPage() {
  const { students, paymentHistory, theme, openPaymentGate, openInvoiceReceipt } = useApp();

  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [searchFilter, setSearchFilter] = useState('');

  const canvasRef = useRef(null);
  const chartRef = useRef(null);

  const debtors = useMemo(() => students.filter((s) => s.pendingFees > 0), [students]);

  const filteredHistory = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    return (paymentHistory || []).filter((item) => {
      if (statusFilter && item.status !== statusFilter) return false;
      if (typeFilter && !item.feeType.toLowerCase().includes(typeFilter.toLowerCase())) return false;
      if (q) {
        return (
          item.studentName.toLowerCase().includes(q) ||
          String(item.rollNumber).includes(q) ||
          item.invoiceNo.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [paymentHistory, statusFilter, typeFilter, searchFilter]);

  useEffect(() => {
    if (chartRef.current) chartRef.current.destroy();
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return undefined;

    const pendingFeesTotal = students.reduce((acc, s) => acc + (s.pendingFees || 0), 0);
    const paidFeesTotal = (paymentHistory || []).reduce((acc, p) => acc + (p.amountPaid || 0), 0);

    chartRef.current = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Fees Collected', 'Pending Dues'],
        datasets: [
          {
            data: [paidFeesTotal || 150000, pendingFeesTotal || 45000],
            backgroundColor: ['#22c55e', '#f97316'],
            borderWidth: theme === 'dark' ? 2 : 1,
            borderColor: theme === 'dark' ? '#0f172a' : '#ffffff'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: {
              color: theme === 'dark' ? '#94a3b8' : '#1A2530',
              font: { family: 'Poppins', size: 10 }
            }
          }
        }
      }
    });

    return () => {
      if (chartRef.current) chartRef.current.destroy();
    };
  }, [students, paymentHistory, theme]);

  return (
    <>
      <div className="view-header">
        <div className="view-title-area">
          <span className="view-subtitle-devanagari">Finance & Accounts Ledger</span>
          <h2>Fees Management Portal</h2>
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
            Financial Year: 2026-27
          </span>
        </div>
      </div>

      <div className="fees-grid" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <h3 style={{ fontSize: '1.1rem', color: 'var(--color-blue)', marginBottom: 10 }}>Pending Fee Invoices</h3>
          {debtors.length === 0 ? (
            <div style={{ gridColumn: 'span 2', textAlign: 'center', padding: 30, background: 'var(--color-bg-card)', borderRadius: 'var(--border-radius-md)' }}>
              All student fees accounts are fully paid. Jai Hind!
            </div>
          ) : (
            debtors.map((st) => (
              <div
                key={st.id}
                className="fee-due-card due-warning-alert"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: 15,
                  borderRadius: 12,
                  background: 'var(--color-bg-card)',
                  border: '1px solid var(--color-border)',
                  marginBottom: 12
                }}
              >
                <div className="fee-due-info">
                  <span className="fee-due-title" style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--color-blue)' }}>
                    Quarterly Tuition Fees: {st.firstName} {st.lastName}
                  </span>
                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
                    Roll No: {st.rollNumber} | Parent: {st.parentName}
                  </div>
                  <div className="fee-due-amount" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-saffron)', marginTop: 5 }}>
                    ₹{st.pendingFees.toLocaleString('en-IN')}
                  </div>
                  <div className="fee-due-date" style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
                    Due Date: 10th June 2026 (Pay before Monsoon Break)
                  </div>
                </div>
                <button className="btn btn-saffron pay-btn" onClick={() => openPaymentGate(st.id, st.pendingFees)}>
                  💸 Pay via Digital UPI
                </button>
              </div>
            ))
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="panel-card">
            <h3 className="panel-title">Fees Collection Analytics</h3>
            <span className="panel-subtitle-hi">Paid vs Outstanding Breakdown</span>
            <div className="canvas-chart-holder" style={{ height: 140, marginTop: 15 }}>
              <canvas ref={canvasRef} id="fees-analytics-chart" />
            </div>
          </div>

          <div className="panel-card">
            <h3 className="panel-title">Merit Scholarship Schemes</h3>
            <span className="panel-subtitle-hi">Exemptions Active</span>

            <div style={{ marginTop: 15, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div
                style={{
                  backgroundColor: 'var(--color-green-light)',
                  padding: 12,
                  borderRadius: 'var(--border-radius-md)',
                  borderLeft: '4px solid var(--color-green)'
                }}
              >
                <strong style={{ color: 'var(--color-green)' }}>1. Swami Vivekananda Scholarship (A1 Achievers)</strong>
                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-main)', marginTop: 4 }}>
                  Students with A1 grade averages receive 50% Tuition Waiver. Applied automatically.
                </p>
              </div>

              <div
                style={{
                  backgroundColor: 'var(--color-blue-light)',
                  padding: 12,
                  borderRadius: 'var(--border-radius-md)',
                  borderLeft: '4px solid var(--color-blue)'
                }}
              >
                <strong style={{ color: 'var(--color-blue)' }}>2. National Merit Board Stipend</strong>
                <p style={{ fontSize: '0.8rem', color: 'var(--color-text-main)', marginTop: 4 }}>
                  Stipend of ₹2,500/month disbursed to top percentile CBSE students.
                </p>
              </div>
            </div>

            <h4 style={{ marginTop: 25, fontWeight: 600, paddingBottom: 5, borderBottom: '1px solid var(--color-border)' }}>
              Tax Invoice Details (GST Standard)
            </h4>
            <div style={{ marginTop: 10, fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
              <div className="student-field-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                <span>GST rate:</span>
                <span>18% (9% CGST + 9% SGST)</span>
              </div>
              <div className="student-field-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                <span>Education Cess:</span>
                <span>Exempted under Section 10(23C)</span>
              </div>
              <div className="student-field-row" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                <span>Institution SAC Code:</span>
                <span>999299 (Education Services)</span>
              </div>
            </div>
          </div>
        </div>

        <div className="panel-card" style={{ gridColumn: 'span 2', marginTop: 20 }}>
          <h3 className="panel-title">Payment History Ledger</h3>

          <div
            className="filters-row"
            style={{
              marginTop: 15,
              marginBottom: 10,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
              gap: 15,
              padding: 12,
              boxShadow: 'none',
              borderColor: 'var(--color-border)'
            }}
          >
            <div className="filter-group">
              <label htmlFor="fees-ledger-status-filter" style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                Status
              </label>
              <select
                id="fees-ledger-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ padding: 6, fontSize: '0.85rem', width: '100%' }}
              >
                <option value="">All Statuses</option>
                <option value="SUCCESSFUL">SUCCESSFUL</option>
                <option value="PENDING">PENDING</option>
              </select>
            </div>
            <div className="filter-group">
              <label htmlFor="fees-ledger-type-filter" style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                Fee Category
              </label>
              <select
                id="fees-ledger-type-filter"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                style={{ padding: 6, fontSize: '0.85rem', width: '100%' }}
              >
                <option value="">All Categories</option>
                <option value="Tuition">Tuition Fees</option>
              </select>
            </div>
            <div className="filter-group" style={{ gridColumn: 'span 2' }}>
              <label htmlFor="fees-ledger-search" style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                Search Transactions
              </label>
              <input
                type="text"
                id="fees-ledger-search"
                placeholder="Search by name, roll, or invoice..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                style={{ padding: 6, fontSize: '0.85rem', width: '100%' }}
              />
            </div>
          </div>

          <div style={{ overflowX: 'auto', marginTop: 15 }}>
            <table className="attendance-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--color-blue)', textAlign: 'left' }}>
                  <th style={{ padding: 8 }}>Invoice No</th>
                  <th style={{ padding: 8 }}>Student Name</th>
                  <th style={{ padding: 8, textAlign: 'center' }}>Roll Number</th>
                  <th style={{ padding: 8 }}>Fee Category</th>
                  <th style={{ padding: 8, textAlign: 'right' }}>Amount Paid</th>
                  <th style={{ padding: 8, textAlign: 'center' }}>Payment Date</th>
                  <th style={{ padding: 8, textAlign: 'center' }}>Status</th>
                  <th style={{ textAlign: 'right', padding: 8 }}>Action</th>
                </tr>
              </thead>
              <tbody id="fees-ledger-tbody">
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan="8" style={{ textAlign: 'center', padding: 30, color: 'var(--color-text-muted)' }}>
                      No transaction invoices found.
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((item) => (
                    <tr key={item.invoiceNo} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: 8 }}>
                        <strong>{item.invoiceNo}</strong>
                      </td>
                      <td style={{ padding: 8 }}>{item.studentName}</td>
                      <td style={{ padding: 8, textAlign: 'center' }}>{item.rollNumber}</td>
                      <td style={{ padding: 8 }}>{item.feeType}</td>
                      <td style={{ padding: 8, textAlign: 'right' }}>
                        <strong>₹{item.amountPaid.toLocaleString('en-IN')}.00</strong>
                      </td>
                      <td style={{ padding: 8, textAlign: 'center' }}>{item.paymentDate}</td>
                      <td style={{ padding: 8, textAlign: 'center' }}>
                        <span className="attendance-status-badge present" style={{ textTransform: 'uppercase' }}>
                          {item.status}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', padding: 8 }}>
                        <button
                          className="btn btn-secondary print-hist-btn"
                          style={{ padding: '4px 8px', fontSize: '0.75rem' }}
                          onClick={() => openInvoiceReceipt(item)}
                        >
                          📄 Receipt
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
