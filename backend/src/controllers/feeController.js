const { pool } = require('../config/db');

function mapPaymentRow(r) {
  return {
    invoiceNo: r.invoice_no,
    studentName: r.student_name,
    rollNumber: r.roll_number,
    feeType: r.fee_type,
    amountPaid: r.amount_paid,
    paymentDate: r.payment_date,
    txId: r.tx_id,
    status: r.status
  };
}

function getKolkataTodayString() {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(new Date());
}

async function getFeesHistory(_req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT invoice_no, student_name, roll_number, fee_type, amount_paid,
              TO_CHAR(payment_date, 'YYYY-MM-DD') AS payment_date, tx_id, status
       FROM payment_history
       ORDER BY payment_date DESC, invoice_no DESC`
    );
    return res.json(rows.map(mapPaymentRow));
  } catch (err) {
    return next(err);
  }
}

async function payFees(req, res, next) {
  const { studentId } = req.body || {};
  if (!studentId) {
    return res.status(400).json({ message: 'Missing student ID' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: studentRows } = await client.query(
      'SELECT * FROM students WHERE id = $1 FOR UPDATE',
      [studentId]
    );
    const student = studentRows[0];

    if (!student) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Student not found' });
    }

    const paidAmount = student.pending_fees || 0;
    if (paidAmount <= 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'No pending fees for this student' });
    }

    await client.query('UPDATE students SET pending_fees = 0 WHERE id = $1', [studentId]);

    const rand4 = Math.floor(1000 + Math.random() * 9000);
    const rand12 = Math.floor(100000000000 + Math.random() * 900000000000);
    const invoiceNo = `VDS/2026-27/FT-${rand4}`;
    const txId = `UPI${rand12}`;
    const paymentDate = getKolkataTodayString();
    const studentName = `${student.first_name} ${student.last_name}`;

    await client.query(
      `INSERT INTO payment_history
         (invoice_no, student_name, roll_number, fee_type, amount_paid, payment_date, tx_id, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [invoiceNo, studentName, student.roll_number, 'Term Tuition Fees', paidAmount, paymentDate, txId, 'SUCCESSFUL']
    );

    const { rows: insertedRows } = await client.query(
      `SELECT invoice_no, student_name, roll_number, fee_type, amount_paid,
              TO_CHAR(payment_date, 'YYYY-MM-DD') AS payment_date, tx_id, status
       FROM payment_history WHERE invoice_no = $1`,
      [invoiceNo]
    );

    await client.query('COMMIT');
    return res.json({ success: true, receipt: mapPaymentRow(insertedRows[0]) });
  } catch (err) {
    await client.query('ROLLBACK');
    return next(err);
  } finally {
    client.release();
  }
}

module.exports = {
  getFeesHistory,
  payFees
};
