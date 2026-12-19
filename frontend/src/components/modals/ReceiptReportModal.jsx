import React, { useEffect, useState } from 'react';
import { useApp } from '../../context/AppContext';

export default function ReceiptReportModal() {
  const { students, attendance, paymentHistory, receiptModalState, closeReceiptModal } = useApp();
  const [activeTab, setActiveTab] = useState('details');

  useEffect(() => {
    if (receiptModalState.open) {
      setActiveTab('details');
    }
  }, [receiptModalState.open, receiptModalState.studentId]);

  if (!receiptModalState.open) return null;

  const isInvoice = receiptModalState.mode === 'invoice';
  const student = !isInvoice ? students.find((s) => s.id === receiptModalState.studentId) : null;
  const historyItem = isInvoice ? receiptModalState.historyItem : null;

  if (!isInvoice && !student) return null;
  if (isInvoice && !historyItem) return null;

  const title = isInvoice
    ? 'Official GST Tax Invoice & Receipt'
    : `Student Profile: ${student.firstName} ${student.lastName}`;

  const renderInvoiceBody = () => {
    const amount = historyItem.amountPaid;
    const base = Math.round(amount / 1.18);
    const cgst = Math.round((amount - base) / 2);
    const sgst = amount - base - cgst;

    return (
      <div style={{ fontFamily: 'monospace', lineHeight: 1.4, border: '1px solid #000', padding: 20 }}>
        <div style={{ textAlign: 'center', fontWeight: 'bold', fontSize: '1.1rem', borderBottom: '1px dashed #000', paddingBottom: 10, marginBottom: 10 }}>
          VIDYASETU ACADEMIC HIGH SCHOOL
          <div style={{ fontSize: '0.75rem', fontWeight: 'normal' }}>Sector 5, Salt Lake City, Kolkata - 700091</div>
          <div style={{ fontSize: '0.75rem', fontWeight: 'normal' }}>GSTIN: 19AAATG2026F1Z8 | SAC: 999299</div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: '0.8rem' }}>
          <div>
            <strong>Invoice No:</strong> {historyItem.invoiceNo}
            <br />
            <strong>Date:</strong> {historyItem.paymentDate}
          </div>
          <div style={{ textAlign: 'right' }}>
            <strong>Student:</strong> {historyItem.studentName}
            <br />
            <strong>Roll Number:</strong> {historyItem.rollNumber}
          </div>
        </div>

        <div style={{ borderTop: '1px dashed #000', borderBottom: '1px dashed #000', padding: '8px 0', marginBottom: 10, fontSize: '0.8rem' }}>
          <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #000' }}>
                <th>Description</th>
                <th style={{ textAlign: 'right' }}>Base (₹)</th>
                <th style={{ textAlign: 'right' }}>GST (18%)</th>
                <th style={{ textAlign: 'right' }}>Total (₹)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Term Tuition Fee</td>
                <td style={{ textAlign: 'right' }}>₹{base.toLocaleString('en-IN')}</td>
                <td style={{ textAlign: 'right' }}>₹{(cgst + sgst).toLocaleString('en-IN')}</td>
                <td style={{ textAlign: 'right' }}>₹{amount.toLocaleString('en-IN')}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', fontSize: '0.8rem', marginBottom: 15 }}>
          <div>Taxable Value: ₹{base.toLocaleString('en-IN')}.00</div>
          <div>CGST @ 9%: ₹{cgst.toLocaleString('en-IN')}.00</div>
          <div>SGST @ 9%: ₹{sgst.toLocaleString('en-IN')}.00</div>
          <div style={{ fontWeight: 'bold', borderTop: '1px solid #000', paddingTop: 4, marginTop: 4 }}>
            Grand Total: ₹{amount.toLocaleString('en-IN')}.00
          </div>
        </div>

        <div style={{ fontSize: '0.75rem', borderTop: '1px dashed #000', paddingTop: 10 }}>
          <strong>Transaction Status:</strong> SUCCESSFUL (BHIM UPI)
          <br />
          <strong>UPI Ref / Bank Tx ID:</strong> {historyItem.txId}
          <br />
          <strong>Payment Gateway:</strong> SBI UPI PAY MERCHANT SERVICES
        </div>

        <div style={{ textAlign: 'center', marginTop: 20, fontSize: '0.8rem', borderTop: '1px solid #000', paddingTop: 10 }}>
          * This is a computer-generated GST tax receipt. No signature required. *
        </div>
      </div>
    );
  };

  const renderStudentProfileBody = () => {
    const attendanceKeyPrefix = `_${student.id}`;
    let present = 0;
    let absent = 0;
    let late = 0;

    const logs = Object.keys(attendance)
      .filter((key) => key.endsWith(attendanceKeyPrefix))
      .map((key) => {
        const status = attendance[key];
        if (status === 'P') present += 1;
        else if (status === 'A') absent += 1;
        else if (status === 'L') late += 1;
        return { datePart: key.split('_')[0], status };
      });

    const studentPayments = (paymentHistory || []).filter((p) => p.rollNumber === student.rollNumber);

    return (
      <div className="student-profile-container">
        <div
          style={{
            display: 'flex',
            gap: 20,
            alignItems: 'center',
            marginBottom: 20,
            borderBottom: '1px solid var(--color-border)',
            paddingBottom: 15
          }}
        >
          <div className="student-avatar-circle" style={{ width: 65, height: 65, fontSize: '1.4rem', flexShrink: 0 }}>
            {student.firstName[0]}
            {student.lastName[0]}
          </div>
          <div>
            <h3 style={{ margin: 0, color: 'var(--color-blue)', fontSize: '1.25rem' }}>
              {student.firstName} {student.middleName ? `${student.middleName} ` : ''}
              {student.lastName}
            </h3>
            <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', marginTop: 3 }}>
              Roll Number: <strong>{student.rollNumber}</strong> | Class {student.class}-{student.section}
            </div>
          </div>
        </div>

        <div className="profile-tabs-header no-print">
          {[
            { id: 'details', label: 'Personal Profile' },
            { id: 'academic', label: 'Report Card' },
            { id: 'attendance', label: 'Attendance Logs' },
            { id: 'fees', label: 'Fees & Payments' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`profile-tab-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div id="tab-details" className={`profile-tab-content ${activeTab === 'details' ? '' : 'hidden'}`}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15, fontSize: '0.9rem' }}>
            <div>
              <span style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', display: 'block', marginBottom: 2 }}>
                Full Name
              </span>
              <strong style={{ color: 'var(--color-blue)' }}>
                {student.firstName} {student.middleName} {student.lastName}
              </strong>
            </div>
            <div>
              <span style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', display: 'block', marginBottom: 2 }}>
                Student ID
              </span>
              <code>{student.id}</code>
            </div>
            <div>
              <span style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', display: 'block', marginBottom: 2 }}>
                Aadhaar Number
              </span>
              <strong>{student.aadhaar || 'Not Submitted'}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', display: 'block', marginBottom: 2 }}>
                Class & Section
              </span>
              <strong>
                Class {student.class} - Section {student.section}
              </strong>
            </div>
            <div>
              <span style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', display: 'block', marginBottom: 2 }}>
                Parent/Guardian Name
              </span>
              <strong>{student.parentName}</strong>
            </div>
            <div>
              <span style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', display: 'block', marginBottom: 2 }}>
                Parent Contact Phone
              </span>
              <strong>+91 {student.parentPhone}</strong>
            </div>
            <div style={{ gridColumn: 'span 2' }}>
              <span style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', display: 'block', marginBottom: 2 }}>
                Residential Address
              </span>
              <strong>{student.address}</strong>
            </div>
          </div>
        </div>

        <div id="tab-academic" className={`profile-tab-content ${activeTab === 'academic' ? '' : 'hidden'}`}>
          <div className="report-card-view">
            <div
              className="report-card-header"
              style={{ textAlign: 'center', borderBottom: '2px solid var(--color-blue)', paddingBottom: 10, marginBottom: 15 }}
            >
              <h3 className="report-card-title-en" style={{ margin: 0, color: 'var(--color-blue)' }}>
                VIDYASETU ACADEMIC HIGH SCHOOL
              </h3>
              <p style={{ fontSize: '0.7rem', letterSpacing: 1, marginTop: 4 }}>AFFILIATED TO CBSE BOARD NEW DELHI | ESTD 2005</p>
            </div>

            <table className="marks-table" style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 15, fontSize: '0.85rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid var(--color-blue)', textAlign: 'left' }}>
                  <th style={{ padding: '6px 0', textAlign: 'left', paddingLeft: 5 }}>Subject Name</th>
                  <th style={{ padding: '6px 0', textAlign: 'center' }}>Marks (100)</th>
                  <th style={{ padding: '6px 0', textAlign: 'center' }}>Grade</th>
                  <th style={{ padding: '6px 0', textAlign: 'right', paddingRight: 5 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { label: 'Mathematics', marks: 94, grade: student.grades?.math || 'A2' },
                  { label: 'Science', marks: 86, grade: student.grades?.science || 'A2' },
                  { label: 'English Grammar & Lit.', marks: 92, grade: student.grades?.english || 'A1' },
                  { label: 'Social Studies', marks: 81, grade: student.grades?.sst || 'B1' },
                  { label: 'Elective (Sanskrit)', marks: 95, grade: student.grades?.regional || 'A1' }
                ].map((row) => (
                  <tr key={row.label} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '6px 0', textAlign: 'left', paddingLeft: 5 }}>{row.label}</td>
                    <td style={{ padding: '6px 0', textAlign: 'center' }}>{row.marks}</td>
                    <td style={{ padding: '6px 0', textAlign: 'center' }}>
                      <strong>{row.grade}</strong>
                    </td>
                    <td style={{ padding: '6px 0', textAlign: 'right', paddingRight: 5, color: 'var(--color-green)', fontWeight: 600 }}>
                      PASSED
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600, fontSize: '0.9rem' }}>
              <span>Cumulative CGPA: {student.cgpa}</span>
              <span>Rank: #4 in Class</span>
            </div>

            <div
              className="report-signatures"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: 25,
                borderTop: '1px dashed var(--color-border)',
                paddingTop: 10,
                fontSize: '0.8rem'
              }}
            >
              <div className="sig-block" style={{ textAlign: 'center', borderTop: 'none', width: 'auto', paddingTop: 0 }}>
                <br />
                <span style={{ color: 'var(--color-text-muted)' }}>Class Teacher Signature</span>
              </div>
              <div
                className="sig-block"
                style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', borderTop: 'none', width: 'auto', paddingTop: 0 }}
              >
                <strong>DR Adarsh Babu</strong>
                <span style={{ color: 'var(--color-text-muted)' }}>Principal / Administrator</span>
              </div>
            </div>
          </div>
        </div>

        <div id="tab-attendance" className={`profile-tab-content ${activeTab === 'attendance' ? '' : 'hidden'}`}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-around',
              background: 'var(--color-bg-base)',
              padding: 15,
              borderRadius: 'var(--border-radius-md)',
              marginBottom: 20,
              fontSize: '0.9rem',
              border: '1px solid var(--color-border)'
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <span style={{ display: 'block', color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>Attendance Ratio</span>
              <strong style={{ fontSize: '1.4rem', color: 'var(--color-blue)' }}>{student.attendancePct}%</strong>
            </div>
            <div style={{ textAlign: 'center' }}>
              <span style={{ display: 'block', color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>Days Present</span>
              <strong style={{ fontSize: '1.4rem', color: 'var(--color-green)' }}>{present + late} Days</strong>
            </div>
            <div style={{ textAlign: 'center' }}>
              <span style={{ display: 'block', color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>Days Absent</span>
              <strong style={{ fontSize: '1.4rem', color: 'var(--color-danger)' }}>{absent} Days</strong>
            </div>
          </div>

          <div
            style={{
              fontSize: '0.85rem',
              maxHeight: 200,
              overflowY: 'auto',
              border: '1px solid var(--color-border)',
              borderRadius: 'var(--border-radius-sm)',
              padding: 10
            }}
          >
            <strong style={{ display: 'block', marginBottom: 8, color: 'var(--color-blue)' }}>Detailed Daily Logs:</strong>
            {logs.length === 0 ? (
              <div style={{ color: 'var(--color-text-muted)', textAlign: 'center', padding: 10 }}>
                No logs recorded in system database.
              </div>
            ) : (
              logs.map(({ datePart, status }) => {
                let label = 'Present';
                let sClass = 'present';
                if (status === 'A') {
                  label = 'Absent';
                  sClass = 'absent';
                } else if (status === 'L') {
                  label = 'Late';
                  sClass = 'late';
                } else if (status === 'HD') {
                  label = 'Half Day';
                  sClass = 'halfday';
                }
                return (
                  <div
                    key={datePart}
                    style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid var(--color-border)' }}
                  >
                    <span>{datePart}</span>
                    <span className={`attendance-status-badge ${sClass}`}>{label}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div id="tab-fees" className={`profile-tab-content ${activeTab === 'fees' ? '' : 'hidden'}`}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 20,
              padding: 15,
              borderRadius: 'var(--border-radius-md)',
              background: student.pendingFees > 0 ? 'var(--color-saffron-light)' : 'var(--color-green-light)',
              border: '1px solid var(--color-border)'
            }}
          >
            <div>
              <strong style={{ fontSize: '0.95rem', color: student.pendingFees > 0 ? 'var(--color-saffron)' : 'var(--color-green)' }}>
                {student.pendingFees > 0 ? 'Outstanding Fees Due' : 'Fees Account Fully Settled'}
              </strong>
              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: 2 }}>
                {student.pendingFees > 0 ? 'Please complete payment via UPI checkout.' : 'No outstanding balances.'}
              </div>
            </div>
            <strong style={{ fontSize: '1.4rem', color: student.pendingFees > 0 ? 'var(--color-saffron)' : 'var(--color-green)' }}>
              ₹{student.pendingFees.toLocaleString('en-IN')}.00
            </strong>
          </div>

          <div style={{ fontSize: '0.85rem' }}>
            <strong style={{ display: 'block', marginBottom: 8, color: 'var(--color-blue)' }}>Transaction Receipts Log:</strong>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left' }}>
                  <th style={{ padding: 5, color: 'var(--color-text-muted)' }}>Invoice No</th>
                  <th style={{ padding: 5, color: 'var(--color-text-muted)' }}>Payment Date</th>
                  <th style={{ padding: 5, textAlign: 'right', color: 'var(--color-text-muted)' }}>Paid</th>
                </tr>
              </thead>
              <tbody>
                {studentPayments.length === 0 ? (
                  <tr>
                    <td colSpan="3" style={{ textAlign: 'center', padding: 10, color: 'var(--color-text-muted)' }}>
                      No payment history recorded.
                    </td>
                  </tr>
                ) : (
                  studentPayments.map((p) => (
                    <tr key={p.invoiceNo} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: 5 }}>
                        <code>{p.invoiceNo}</code>
                      </td>
                      <td style={{ padding: 5 }}>{p.paymentDate}</td>
                      <td style={{ padding: 5, textAlign: 'right', fontWeight: 600, color: 'var(--color-green)' }}>
                        ₹{p.amountPaid.toLocaleString('en-IN')}.00
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div id="receipt-modal" className="modal" role="dialog" aria-modal="true" aria-labelledby="receipt-title">
      <div className="modal-content receipt-modal-content">
        <div className="modal-header no-print">
          <h2 id="receipt-title">{title}</h2>
          <button className="close-modal-btn" id="close-receipt-modal" onClick={closeReceiptModal}>
            &times;
          </button>
        </div>
        <div className="receipt-print-area" id="receipt-print-area">
          {isInvoice ? renderInvoiceBody() : renderStudentProfileBody()}
        </div>
        <div className="modal-footer no-print">
          <button type="button" className="btn btn-secondary" id="close-receipt-btn" onClick={closeReceiptModal}>
            Close
          </button>
          <button type="button" className="btn btn-primary" id="print-receipt-btn" onClick={() => window.print()}>
            🖨️ Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
