const { pool } = require('../config/db');

function buildDefaultSchedule(subject) {
  return {
    Monday: [subject, 'Free', subject, 'Free', subject],
    Tuesday: ['Free', subject, 'Free', subject, 'Free'],
    Wednesday: [subject, subject, 'Free', 'Free', subject],
    Thursday: ['Free', 'Free', subject, subject, 'Free'],
    Friday: [subject, 'Free', 'Free', subject, subject]
  };
}

function mapTeacherRow(r) {
  const parts = (r.teacher_name || '').trim().split(/\s+/);
  const firstName = r.first_name || parts[0] || '';
  const lastName = r.last_name || parts.slice(1).join(' ') || '';

  return {
    id: r.teacher_id,
    firstName,
    lastName,
    teacherName: r.teacher_name,
    subject: r.subject,
    class: r.assigned_class,
    section: r.section,
    email: r.email || '',
    phone: r.phone,
    qualification: r.qualification || '',
    experience: r.experience ?? 0,
    status: r.status || 'Available',
    schedule: buildDefaultSchedule(r.subject)
  };
}

async function getTeachers(_req, res, next) {
  try {
    const { rows } = await pool.query('SELECT * FROM teachers ORDER BY teacher_id');
    return res.json(rows.map(mapTeacherRow));
  } catch (err) {
    return next(err);
  }
}

async function getTeacherCount(_req, res, next) {
  try {
    const { rows } = await pool.query('SELECT COUNT(*)::int AS count FROM teachers');
    return res.json({ count: rows[0].count });
  } catch (err) {
    return next(err);
  }
}

async function createTeacher(req, res, next) {
  const data = req.body || {};
  const id = (data.id || '').trim().toUpperCase();
  const firstName = (data.firstName || '').trim();
  const lastName = (data.lastName || '').trim();
  const subject = data.subject;
  const assignedClass = data.class;
  const section = data.section;
  const qualification = (data.qualification || '').trim();
  const experience = parseInt(data.experience, 10) || 0;
  const phone = (data.phone || '').trim();
  const status = data.status || 'Available';
  const email = (data.email || '').trim();

  if (!id || !firstName || !lastName || !subject || !assignedClass || !section || !phone) {
    return res.status(400).json({ message: 'Missing required teacher fields' });
  }

  try {
    const dup = await pool.query(
      'SELECT COUNT(*)::int AS count FROM teachers WHERE teacher_id = $1',
      [id]
    );
    if (dup.rows[0].count > 0) {
      return res.status(409).json({ message: 'Teacher ID already exists' });
    }

    const teacherName = `${firstName} ${lastName}`.trim();
    await pool.query(
      `INSERT INTO teachers (
        teacher_id, teacher_name, first_name, last_name, subject,
        assigned_class, section, email, phone, qualification, experience, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        id, teacherName, firstName, lastName, subject,
        assignedClass, section, email, phone, qualification, experience, status
      ]
    );

    return res.status(201).json({ success: true, teacher_id: id });
  } catch (err) {
    return next(err);
  }
}

async function updateTeacher(req, res, next) {
  const { id } = req.params;
  const data = req.body || {};

  try {
    const { rows: existingRows } = await pool.query('SELECT * FROM teachers WHERE teacher_id = $1', [id]);
    if (existingRows.length === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    const current = existingRows[0];

    const firstName = data.firstName !== undefined ? String(data.firstName).trim() : (current.first_name || '');
    const lastName = data.lastName !== undefined ? String(data.lastName).trim() : (current.last_name || '');
    const teacherName = `${firstName} ${lastName}`.trim() || current.teacher_name;
    const subject = data.subject !== undefined ? data.subject : current.subject;
    const assignedClass = data.class !== undefined ? data.class : current.assigned_class;
    const section = data.section !== undefined ? data.section : current.section;
    const qualification = data.qualification !== undefined ? String(data.qualification).trim() : (current.qualification || '');
    const experience = data.experience !== undefined ? parseInt(data.experience, 10) : (current.experience || 0);
    const phone = data.phone !== undefined ? String(data.phone).trim() : current.phone;
    const status = data.status !== undefined ? data.status : (current.status || 'Available');

    await pool.query(
      `UPDATE teachers
       SET teacher_name = $1, first_name = $2, last_name = $3, subject = $4,
           assigned_class = $5, section = $6, qualification = $7, experience = $8,
           phone = $9, status = $10
       WHERE teacher_id = $11`,
      [
        teacherName, firstName, lastName, subject,
        assignedClass, section, qualification, experience,
        phone, status, id
      ]
    );

    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

async function deleteTeacher(req, res, next) {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM teachers WHERE teacher_id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Teacher not found' });
    }
    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getTeachers,
  getTeacherCount,
  createTeacher,
  updateTeacher,
  deleteTeacher
};
