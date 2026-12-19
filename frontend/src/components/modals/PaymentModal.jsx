import React, { useState } from 'react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';

export default function PaymentModal() {
  const {
    students,
    paymentModalState,
    closePaymentGate,
    openInvoiceReceipt,
    alertToast,
    addNotification,
    addActivity,
    refreshStateData
  } = useApp();

  const [processing, setProcessing] = useState(false);

  if (!paymentModalState.open) return null;

  const student = students.find((s) => s.id === paymentModalState.studentId);
  if (!student) return null;

  const handleConfirmPayment = async () => {
    setProcessing(true);
    try {
      const data = await api.payFees(student.id);
      closePaymentGate();
      alertToast('UPI payment approved! Printing tax invoice receipt...');
      addNotification(
        `Received fee payment: ₹${data.receipt.amountPaid.toLocaleString('en-IN')} for ${data.receipt.studentName}`
      );
      addActivity(`Collected fees payment for ${data.receipt.studentName} (Invoice: ${data.receipt.invoiceNo}).`, 'fees');
      await refreshStateData();
      openInvoiceReceipt(data.receipt);
    } catch (err) {
      alertToast(`⚠️ Payment failed: ${err.message || 'unknown error'}`);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div id="payment-modal" className="modal" role="dialog" aria-modal="true" aria-labelledby="payment-modal-title">
      <div className="modal-content payment-modal-content">
        <div className="modal-header">
          <h2 id="payment-modal-title">Complete Digital UPI Payment</h2>
          <button className="close-modal-btn" id="close-payment-modal" onClick={closePaymentGate}>
            &times;
          </button>
        </div>
        <div className="payment-body">
          <div className="upi-branding">
            <span className="upi-logo-text">BHIM UPI</span>
            <div className="app-logos">
              <span className="pay-app">Paytm</span>
              <span className="pay-app">PhonePe</span>
              <span className="pay-app">GPay</span>
            </div>
          </div>

          <div className="payment-details-card">
            <div className="detail-row">
              <span>Payee:</span>
              <strong>Vidyasetu Academy Ltd.</strong>
            </div>
            <div className="detail-row">
              <span>Student Name:</span>
              <strong id="pay-student-name">
                {student.firstName} {student.lastName}
              </strong>
            </div>
            <div className="detail-row">
              <span>Pending Fees Type:</span>
              <strong id="pay-fee-type">Term Tuition Fees (SAC: 999299)</strong>
            </div>
            <div className="detail-row total-row">
              <span>Amount Payable (incl. GST):</span>
              <span className="amount-val" id="pay-amount">
                ₹{paymentModalState.amount.toLocaleString('en-IN')}.00
              </span>
            </div>
          </div>

          <div className="qr-code-section">
            <p className="qr-instruction">Scan this QR code using any UPI app to pay</p>
            <div className="qr-code-container">
              <svg className="qr-code-placeholder" viewBox="0 0 100 100">
                <rect x="5" y="5" width="25" height="25" fill="#003366" stroke="#FF9933" strokeWidth="2" />
                <rect x="10" y="10" width="15" height="15" fill="#FFFFFF" />
                <rect x="13" y="13" width="9" height="9" fill="#003366" />

                <rect x="70" y="5" width="25" height="25" fill="#003366" stroke="#FF9933" strokeWidth="2" />
                <rect x="75" y="10" width="15" height="15" fill="#FFFFFF" />
                <rect x="78" y="13" width="9" height="9" fill="#003366" />

                <rect x="5" y="70" width="25" height="25" fill="#003366" stroke="#FF9933" strokeWidth="2" />
                <rect x="10" y="75" width="15" height="15" fill="#FFFFFF" />
                <rect x="13" y="78" width="9" height="9" fill="#003366" />

                <g fill="#0A2540">
                  <rect x="40" y="10" width="5" height="5" />
                  <rect x="50" y="5" width="5" height="10" />
                  <rect x="60" y="15" width="5" height="5" />
                  <rect x="45" y="25" width="10" height="5" />
                  <rect x="10" y="40" width="10" height="5" />
                  <rect x="5" y="50" width="5" height="5" />
                  <rect x="25" y="45" width="5" height="15" />
                  <rect x="40" y="40" width="20" height="20" />
                  <rect x="45" y="45" width="10" height="10" fill="#FFFFFF" />
                  <circle cx="50" cy="50" r="3" fill="#138808" />
                  <rect x="70" y="40" width="5" height="10" />
                  <rect x="85" y="45" width="10" height="5" />
                  <rect x="80" y="55" width="5" height="10" />
                  <rect x="40" y="70" width="5" height="15" />
                  <rect x="50" y="80" width="15" height="5" />
                  <rect x="55" y="70" width="5" height="5" />
                  <rect x="80" y="75" width="10" height="10" />
                </g>
              </svg>
            </div>
            <span className="qr-upi-id">VPA: vidyasetuacademy@sbi</span>
          </div>

          <div className="alternative-methods">
            <p className="section-title">Or Pay Via Mobile App Link:</p>
            <div className="upi-app-buttons">
              <button type="button" className="app-btn paytm-btn">
                Paytm
              </button>
              <button type="button" className="app-btn phonepe-btn">
                PhonePe
              </button>
              <button type="button" className="app-btn gpay-btn">
                Google Pay
              </button>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary" id="cancel-payment-btn" onClick={closePaymentGate}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-primary"
            id="confirm-payment-btn"
            disabled={processing}
            onClick={handleConfirmPayment}
          >
            {processing ? 'Processing...' : 'Simulate Payment Success'}
          </button>
        </div>
      </div>
    </div>
  );
}
