const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');
const { ensureSchema, pool } = require('../src/config/db');

let server;
let baseUrl;
let authToken;

test.before(async () => {
  await ensureSchema();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
});

async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }
  const res = await fetch(`${baseUrl}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined
  });
  const data = await res.json();
  return { status: res.status, data };
}

test('GET /api/health returns ok', async () => {
  const { status, data } = await api('/api/health');
  assert.equal(status, 200);
  assert.equal(data.success, true);
});

test('Protected routes reject unauthenticated requests with 401', async () => {
  const resNoToken = await api('/api/students');
  assert.equal(resNoToken.status, 401);

  const resBadToken = await api('/api/students', { token: 'invalid.jwt.token' });
  assert.equal(resBadToken.status, 401);
});

test('POST /api/login authenticates existing admin and issues valid JWT', async () => {
  const badLogin = await api('/api/login', {
    method: 'POST',
    body: { username: 'admin', password: 'wrongpassword' }
  });
  assert.equal(badLogin.status, 401);

  const goodLogin = await api('/api/login', {
    method: 'POST',
    body: { username: 'admin', password: 'admin123' }
  });
  assert.equal(goodLogin.status, 200);
  assert.equal(goodLogin.data.success, true);
  assert.ok(goodLogin.data.token);
  assert.equal(goodLogin.data.username, 'admin');
  authToken = goodLogin.data.token;

  const me = await api('/api/auth/me', { token: authToken });
  assert.equal(me.status, 200);
  assert.equal(me.data.user.username, 'admin');
});

test('Admin CRUD works with hashed passwords and protects default admin', async () => {
  const tempUser = `test_admin_${Date.now()}`;
  const createRes = await api('/api/admins', {
    method: 'POST',
    token: authToken,
    body: { username: tempUser, password: 'SecretPassword123', role: 'Coordinator' }
  });
  assert.equal(createRes.status, 201);

  try {
    const loginNew = await api('/api/login', {
      method: 'POST',
      body: { username: tempUser, password: 'SecretPassword123' }
    });
    assert.equal(loginNew.status, 200);
    assert.equal(loginNew.data.role, 'Coordinator');

    const updateRes = await api(`/api/admins/${tempUser}`, {
      method: 'PUT',
      token: authToken,
      body: { role: 'Vice Principal' }
    });
    assert.equal(updateRes.status, 200);

    const protectDefault = await api('/api/admins/admin', {
      method: 'DELETE',
      token: authToken
    });
    assert.equal(protectDefault.status, 403);
  } finally {
    const delRes = await api(`/api/admins/${tempUser}`, {
      method: 'DELETE',
      token: authToken
    });
    assert.equal(delRes.status, 200);
  }
});

test('Students CRUD, Attendance recalculation, and Fee Payment preserve existing records', async () => {
  const initialStudents = await api('/api/students', { token: authToken });
  assert.equal(initialStudents.status, 200);
  assert.ok(Array.isArray(initialStudents.data));
  assert.ok(initialStudents.data.length >= 1);

  const initialCount = initialStudents.data.length;
  const maxRoll = initialStudents.data.reduce((m, s) => Math.max(m, s.rollNumber), 100);
  const tempId = `stud_test_${Date.now()}`;
  const tempRoll = maxRoll + 101;
  let createdInvoiceNo = null;

  try {
    // 1. Create Student
    const createRes = await api('/api/students', {
      method: 'POST',
      token: authToken,
      body: {
        id: tempId,
        rollNumber: tempRoll,
        firstName: 'Test',
        middleName: '',
        lastName: 'Student',
        class: '12',
        section: 'A',
        parentName: 'Test Parent',
        parentPhone: '9876543210',
        address: 'Bengaluru, Karnataka',
        pendingFees: 5000
      }
    });
    assert.equal(createRes.status, 201);

    // 2. Duplicate roll rejected
    const dupRes = await api('/api/students', {
      method: 'POST',
      token: authToken,
      body: {
        id: `${tempId}_dup`,
        rollNumber: tempRoll,
        firstName: 'Dup',
        lastName: 'Student',
        class: '12',
        section: 'A'
      }
    });
    assert.equal(dupRes.status, 409);

    // 3. Update Student
    const updateRes = await api(`/api/students/${tempId}`, {
      method: 'PUT',
      token: authToken,
      body: {
        rollNumber: tempRoll,
        firstName: 'Updated',
        middleName: 'K',
        lastName: 'Student',
        class: '11',
        section: 'B',
        parentName: 'Test Parent',
        parentPhone: '9876543210',
        address: 'Mysore, Karnataka'
      }
    });
    assert.equal(updateRes.status, 200);

    // 4. Attendance save + percentage recalculation (P=1, HD=0.5 => 1.5/2 = 75%)
    const att1 = await api('/api/attendance', {
      method: 'POST',
      token: authToken,
      body: { date: '2026-05-02', records: { [tempId]: 'P' } }
    });
    assert.equal(att1.status, 200);

    const att2 = await api('/api/attendance', {
      method: 'POST',
      token: authToken,
      body: { date: '2026-05-03', records: { [tempId]: 'HD' } }
    });
    assert.equal(att2.status, 200);

    const attMap = await api('/api/attendance', { token: authToken });
    assert.equal(attMap.status, 200);
    assert.equal(attMap.data[`2026-05-02_${tempId}`], 'P');
    assert.equal(attMap.data[`2026-05-03_${tempId}`], 'HD');

    const afterAttStudents = await api('/api/students', { token: authToken });
    const updatedStudent = afterAttStudents.data.find((s) => s.id === tempId);
    assert.equal(updatedStudent.attendancePct, 75);

    // 5. Fees payment
    const payRes = await api('/api/fees/pay', {
      method: 'POST',
      token: authToken,
      body: { studentId: tempId }
    });
    assert.equal(payRes.status, 200);
    assert.equal(payRes.data.receipt.amountPaid, 5000);
    createdInvoiceNo = payRes.data.receipt.invoiceNo;

    const historyRes = await api('/api/fees/history', { token: authToken });
    assert.equal(historyRes.status, 200);
    assert.ok(historyRes.data.some((p) => p.invoiceNo === createdInvoiceNo));
  } finally {
    if (createdInvoiceNo) {
      await pool.query('DELETE FROM payment_history WHERE invoice_no = $1', [createdInvoiceNo]);
    }
    await api(`/api/students/${tempId}`, { method: 'DELETE', token: authToken });

    const finalStudents = await api('/api/students', { token: authToken });
    assert.equal(finalStudents.data.length, initialCount);
  }
});

test('Teachers CRUD preserves existing DB records', async () => {
  const initial = await api('/api/teachers', { token: authToken });
  assert.equal(initial.status, 200);
  assert.ok(initial.data.length >= 1);
  const initialCount = initial.data.length;

  const initialCountRes = await api('/api/teachers/count', { token: authToken });
  assert.equal(initialCountRes.status, 200);
  assert.equal(initialCountRes.data.count, initialCount);

  const tempTeacherId = `TCH9${Date.now().toString().slice(-4)}`;

  try {
    const createRes = await api('/api/teachers', {
      method: 'POST',
      token: authToken,
      body: {
        id: tempTeacherId,
        firstName: 'Meenakshi',
        lastName: 'Rao',
        subject: 'Science',
        class: '10',
        section: 'A',
        qualification: 'M.Sc.',
        experience: 5,
        phone: '9876501234',
        status: 'Available'
      }
    });
    assert.equal(createRes.status, 201);

    const incrementedCountRes = await api('/api/teachers/count', { token: authToken });
    assert.equal(incrementedCountRes.status, 200);
    assert.equal(incrementedCountRes.data.count, initialCount + 1);

    const updateRes = await api(`/api/teachers/${tempTeacherId}`, {
      method: 'PUT',
      token: authToken,
      body: { class: '12', section: 'C', status: 'Busy' }
    });
    assert.equal(updateRes.status, 200);
  } finally {
    await api(`/api/teachers/${tempTeacherId}`, { method: 'DELETE', token: authToken });
    const finalTeachers = await api('/api/teachers', { token: authToken });
    assert.equal(finalTeachers.data.length, initialCount);
    const finalCountRes = await api('/api/teachers/count', { token: authToken });
    assert.equal(finalCountRes.data.count, initialCount);
  }
});

test('GET /api/weather returns structured weather payload', async () => {
  const res = await api('/api/weather?city=Mysore', { token: authToken });
  assert.equal(res.status, 200);
  assert.equal(res.data.success, true);
  assert.equal(res.data.location, 'Mysore');
  assert.ok(res.data.temperature);
});

test('PTM auto-fetches parent phone and supports scheduling, viewing, approving, rescheduling and cancelling without SMS/MSG91', async () => {
  const studentsRes = await api('/api/students', { token: authToken });
  assert.equal(studentsRes.status, 200);
  const sampleStudent = studentsRes.data.find((s) => Boolean(s.parentPhone));
  assert.ok(sampleStudent, 'Expected at least one student with parentPhone');

  // 1. Auto-fetch parent phone from PostgreSQL
  const contactRes = await api(`/api/ptm/parent-contact/${encodeURIComponent(sampleStudent.id)}`, { token: authToken });
  assert.equal(contactRes.status, 200);
  assert.equal(contactRes.data.parentPhone, sampleStudent.parentPhone);
  assert.equal(contactRes.data.parentName, sampleStudent.parentName);

  const createdPtmIds = [];
  try {
    // 2. Schedule PTM
    const schedRes = await api('/api/ptm', {
      method: 'POST',
      token: authToken,
      body: {
        studentId: sampleStudent.id,
        scheduledDate: '2026-12-22',
        scheduledTime: '11:00',
        notes: 'Term progress review'
      }
    });
    assert.equal(schedRes.status, 201);
    const ptmId = schedRes.data.meeting.id;
    createdPtmIds.push(ptmId);
    assert.equal(schedRes.data.meeting.status, 'SCHEDULED');
    assert.equal(schedRes.data.meeting.parentPhone, sampleStudent.parentPhone);
    assert.equal(schedRes.data.sms, undefined);

    // 3. View PTMs
    const listRes = await api('/api/ptm', { token: authToken });
    assert.equal(listRes.status, 200);
    assert.ok(listRes.data.some((m) => m.id === ptmId));

    // 4. Approve PTM
    const approveRes = await api(`/api/ptm/${ptmId}/approve`, { method: 'PATCH', token: authToken });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.data.meeting.status, 'APPROVED');

    // 5. Reschedule PTM
    const reschedRes = await api(`/api/ptm/${ptmId}/reschedule`, {
      method: 'PATCH',
      token: authToken,
      body: { scheduledDate: '2026-12-24', scheduledTime: '14:30' }
    });
    assert.equal(reschedRes.status, 200);
    assert.equal(reschedRes.data.meeting.status, 'RESCHEDULED');
    assert.equal(reschedRes.data.meeting.scheduledDate, '2026-12-24');

    // 6. Cancel PTM
    const cancelRes = await api(`/api/ptm/${ptmId}/cancel`, { method: 'PATCH', token: authToken });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.data.meeting.status, 'CANCELLED');
  } finally {
    for (const id of createdPtmIds) {
      await pool.query('DELETE FROM ptm_meetings WHERE id = $1', [id]);
    }
  }
});
