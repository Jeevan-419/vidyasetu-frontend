const { pool } = require('../config/db');

function mapStudentRow(r) {
  let parsedGrades = {};
  if (r.grades) {
    try {
      parsedGrades = typeof r.grades === 'string' ? JSON.parse(r.grades) : r.grades;
    } catch {
      parsedGrades = {};
    }
  }
  return {
    id: r.id,
    rollNumber: r.roll_number,
    firstName: r.first_name,
    middleName: r.middle_name || '',
    lastName: r.last_name,
    class: r.class,
    section: r.section,
    aadhaar: r.aadhaar || '',
    parentName: r.parent_name || '',
    parentPhone: r.parent_phone || '',
    address: r.address || '',
    attendancePct: r.attendance_pct ?? 100,
    cgpa: r.cgpa || 'A1 (9.0)',
    pendingFees: r.pending_fees ?? 0,
    grades: parsedGrades
  };
}

async function getStudents(_req, res, next) {
  try {
    const { rows } = await pool.query('SELECT * FROM students ORDER BY roll_number');
    return res.json(rows.map(mapStudentRow));
  } catch (err) {
    return next(err);
  }
}

async function createStudent(req, res, next) {
  const data = req.body || {};
  const studentId = data.id || `stud_${Date.now()}`;
  const rollNumber = parseInt(data.rollNumber, 10);
  const firstName = data.firstName;
  const middleName = data.middleName || '';
  const lastName = data.lastName;
  const studentClass = data.class;
  const section = data.section;
  const aadhaar = data.aadhaar || '';
  const parentName = data.parentName || '';
  const parentPhone = data.parentPhone || '';
  const address = data.address || '';
  const attendancePct = data.attendancePct !== undefined ? parseInt(data.attendancePct, 10) : 100;
  const cgpa = data.cgpa || 'A1 (9.0)';
  const pendingFees = data.pendingFees !== undefined ? parseInt(data.pendingFees, 10) : 12450;
  const grades = data.grades || { math: 'A2', science: 'A2', english: 'A1', sst: 'B1', regional: 'A2' };

  if (!rollNumber || !firstName || !lastName || !studentClass || !section) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    const dup = await pool.query(
      'SELECT COUNT(*)::int AS count FROM students WHERE roll_number = $1',
      [rollNumber]
    );
    if (dup.rows[0].count > 0) {
      return res.status(409).json({ message: 'Duplicate roll number' });
    }

    await pool.query(
      `INSERT INTO students (
        id, roll_number, first_name, middle_name, last_name,
        class, section, aadhaar, parent_name, parent_phone,
        address, attendance_pct, cgpa, pending_fees, grades
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
      [
        studentId, rollNumber, firstName, middleName, lastName,
        studentClass, section, aadhaar, parentName, parentPhone,
        address, attendancePct, cgpa, pendingFees, JSON.stringify(grades)
      ]
    );

    return res.status(201).json({ success: true, student_id: studentId });
  } catch (err) {
    return next(err);
  }
}

async function updateStudent(req, res, next) {
  const { id } = req.params;
  const data = req.body || {};
  const rollNumber = parseInt(data.rollNumber, 10);
  const firstName = data.firstName;
  const middleName = data.middleName || '';
  const lastName = data.lastName;
  const studentClass = data.class;
  const section = data.section;
  const aadhaar = data.aadhaar || '';
  const parentName = data.parentName || '';
  const parentPhone = data.parentPhone || '';
  const address = data.address || '';

  if (!rollNumber || !firstName || !lastName || !studentClass || !section) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    const dup = await pool.query(
      'SELECT COUNT(*)::int AS count FROM students WHERE roll_number = $1 AND id != $2',
      [rollNumber, id]
    );
    if (dup.rows[0].count > 0) {
      return res.status(409).json({ message: 'Duplicate roll number' });
    }

    const result = await pool.query(
      `UPDATE students
       SET roll_number = $1, first_name = $2, middle_name = $3, last_name = $4,
           class = $5, section = $6, aadhaar = $7, parent_name = $8, parent_phone = $9, address = $10
       WHERE id = $11`,
      [
        rollNumber, firstName, middleName, lastName,
        studentClass, section, aadhaar, parentName, parentPhone, address, id
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }

    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

async function deleteStudent(req, res, next) {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM students WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Student not found' });
    }
    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getStudents,
  createStudent,
  updateStudent,
  deleteStudent
};
