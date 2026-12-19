const { pool } = require('../config/db');

function mapPtmRow(r) {
  return {
    id: r.id,
    studentId: r.student_id,
    studentName: r.student_name,
    parentName: r.parent_name || '',
    parentPhone: r.parent_phone || '',
    scheduledDate: r.scheduled_date,
    scheduledTime: r.scheduled_time || '10:00',
    notes: r.notes || '',
    status: r.status,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

async function getParentContact(req, res, next) {
  const { studentId } = req.params;
  try {
    const { rows } = await pool.query(
      'SELECT id, first_name, middle_name, last_name, parent_name, parent_phone FROM students WHERE id = $1',
      [studentId]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }
    const s = rows[0];
    const studentName = [s.first_name, s.middle_name, s.last_name].filter(Boolean).join(' ');
    return res.json({
      studentId: s.id,
      studentName,
      parentName: s.parent_name || '',
      parentPhone: s.parent_phone || ''
    });
  } catch (err) {
    return next(err);
  }
}

async function getPtms(_req, res, next) {
  try {
    const { rows } = await pool.query(
      `SELECT id, student_id, student_name, parent_name, parent_phone,
              TO_CHAR(scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
              scheduled_time, notes, status, created_at, updated_at
       FROM ptm_meetings
       ORDER BY updated_at DESC, created_at DESC`
    );
    return res.json(rows.map(mapPtmRow));
  } catch (err) {
    return next(err);
  }
}

async function schedulePtm(req, res, next) {
  const { studentId, scheduledDate, scheduledTime = '10:00', notes = '' } = req.body || {};

  if (!studentId || !scheduledDate) {
    return res.status(400).json({ message: 'Missing studentId or scheduledDate' });
  }

  try {
    const { rows: studentRows } = await pool.query(
      'SELECT id, first_name, middle_name, last_name, parent_name, parent_phone FROM students WHERE id = $1',
      [studentId]
    );
    if (studentRows.length === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const s = studentRows[0];
    const studentName = `${s.first_name} ${s.last_name}`.trim();
    const parentName = s.parent_name || 'Parent';
    const parentPhone = s.parent_phone || '';
    const ptmId = `ptm_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;

    const { rows: insertedRows } = await pool.query(
      `INSERT INTO ptm_meetings (
        id, student_id, student_name, parent_name, parent_phone,
        scheduled_date, scheduled_time, notes, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'SCHEDULED')
      RETURNING id, student_id, student_name, parent_name, parent_phone,
                TO_CHAR(scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
                scheduled_time, notes, status, created_at, updated_at`,
      [ptmId, s.id, studentName, parentName, parentPhone, scheduledDate, scheduledTime, notes]
    );

    return res.status(201).json({ success: true, meeting: mapPtmRow(insertedRows[0]) });
  } catch (err) {
    return next(err);
  }
}

async function approvePtm(req, res, next) {
  const { id } = req.params;
  try {
    const { rows } = await pool.query(
      `UPDATE ptm_meetings
       SET status = 'APPROVED', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND status != 'CANCELLED'
       RETURNING id, student_id, student_name, parent_name, parent_phone,
                 TO_CHAR(scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
                 scheduled_time, notes, status, created_at, updated_at`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'PTM not found or already cancelled' });
    }

    return res.json({ success: true, meeting: mapPtmRow(rows[0]) });
  } catch (err) {
    return next(err);
  }
}

async function reschedulePtm(req, res, next) {
  const { id } = req.params;
  const { scheduledDate, scheduledTime, notes } = req.body || {};

  if (!scheduledDate) {
    return res.status(400).json({ message: 'Missing new scheduledDate' });
  }

  try {
    const { rows: existing } = await pool.query('SELECT * FROM ptm_meetings WHERE id = $1', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'PTM not found' });
    }

    const nextTime = scheduledTime || existing[0].scheduled_time || '10:00';
    const nextNotes = notes !== undefined ? notes : existing[0].notes || '';

    const { rows } = await pool.query(
      `UPDATE ptm_meetings
       SET scheduled_date = $1, scheduled_time = $2, notes = $3, status = 'RESCHEDULED', updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
       RETURNING id, student_id, student_name, parent_name, parent_phone,
                 TO_CHAR(scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
                 scheduled_time, notes, status, created_at, updated_at`,
      [scheduledDate, nextTime, nextNotes, id]
    );

    return res.json({ success: true, meeting: mapPtmRow(rows[0]) });
  } catch (err) {
    return next(err);
  }
}

async function cancelPtm(req, res, next) {
  const { id } = req.params;
  try {
    const { rows } = await pool.query(
      `UPDATE ptm_meetings
       SET status = 'CANCELLED', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING id, student_id, student_name, parent_name, parent_phone,
                 TO_CHAR(scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
                 scheduled_time, notes, status, created_at, updated_at`,
      [id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ message: 'PTM not found' });
    }

    return res.json({ success: true, meeting: mapPtmRow(rows[0]) });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getParentContact,
  getPtms,
  schedulePtm,
  approvePtm,
  reschedulePtm,
  cancelPtm
};
