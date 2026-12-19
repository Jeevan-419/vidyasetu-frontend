const { pool } = require('../config/db');

async function getAttendance(_req, res, next) {
  try {
    const { rows } = await pool.query(
      "SELECT TO_CHAR(attendance_date, 'YYYY-MM-DD') AS attendance_date, student_id, status FROM attendance"
    );
    const attendanceMap = {};
    for (const r of rows) {
      attendanceMap[`${r.attendance_date}_${r.student_id}`] = r.status;
    }
    return res.json(attendanceMap);
  } catch (err) {
    return next(err);
  }
}

async function saveAttendance(req, res, next) {
  const { date, records } = req.body || {};

  if (!date || !records || typeof records !== 'object' || Object.keys(records).length === 0) {
    return res.status(400).json({ message: 'Missing date or records' });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    for (const [studentId, status] of Object.entries(records)) {
      if (!status) continue;
      await client.query(
        `INSERT INTO attendance (attendance_date, student_id, status)
         VALUES ($1, $2, $3)
         ON CONFLICT (attendance_date, student_id)
         DO UPDATE SET status = EXCLUDED.status`,
        [date, studentId, status]
      );
    }

    // Recalculate cumulative attendance percentages for affected/all students with attendance rows
    const { rows: studentRows } = await client.query('SELECT DISTINCT student_id FROM attendance');
    for (const { student_id: studentId } of studentRows) {
      const { rows: statusRows } = await client.query(
        'SELECT status FROM attendance WHERE student_id = $1',
        [studentId]
      );
      const totalDays = statusRows.length;
      let attendedDays = 0;
      for (const { status } of statusRows) {
        if (status === 'P' || status === 'L') attendedDays += 1.0;
        else if (status === 'HD') attendedDays += 0.5;
      }
      const attendancePct = totalDays > 0 ? Math.round((attendedDays / totalDays) * 100) : 100;
      await client.query(
        'UPDATE students SET attendance_pct = $1 WHERE id = $2',
        [attendancePct, studentId]
      );
    }

    await client.query('COMMIT');
    return res.json({ success: true });
  } catch (err) {
    await client.query('ROLLBACK');
    return next(err);
  } finally {
    client.release();
  }
}

module.exports = {
  getAttendance,
  saveAttendance
};
