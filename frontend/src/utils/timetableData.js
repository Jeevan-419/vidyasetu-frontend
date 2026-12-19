export function getScheduleData(classVal, sectionVal) {
  const baseSchedule = {
    Monday: {
      1: { code: 'YOGA-01', name: 'Yoga & Mindfulness', teacher: 'Acharya Dev', room: 'Yoga Shala', type: 'co-curricular' },
      2: { code: 'MAT-12', name: 'Mathematics', teacher: 'Dr. A. Sen', room: 'Room 302', type: 'math' },
      3: { code: 'SAN-12', name: 'Sanskrit Elective', teacher: 'Shastri Ji', room: 'Room 204', type: 'other' },
      4: { code: 'SST-12', name: 'Social Studies', teacher: 'Mr. Dixit', room: 'Room 305', type: 'social-studies' },
      5: { code: 'CARN-12', name: 'Carnatic Vocal (Varnam & Kritis)', teacher: 'Mrs. R. Vedavalli', room: 'Music Room', type: 'co-curricular' },
      6: { code: 'SPT-01', name: 'Kabaddi / Kho-Kho Field Practice', teacher: 'Coach Rawat', room: 'Playfield', type: 'co-curricular' }
    },
    Tuesday: {
      1: { code: 'YOGA-01', name: 'Yoga & Mindfulness', teacher: 'Acharya Dev', room: 'Yoga Shala', type: 'co-curricular' },
      2: { code: 'SCI-12', name: 'Physics Recitation', teacher: 'Prof. Bose', room: 'Room 304', type: 'science' },
      3: { code: 'MAT-12', name: 'Mathematics', teacher: 'Dr. A. Sen', room: 'Room 302', type: 'math' },
      4: { code: 'ENG-12', name: 'English Literature', teacher: 'Mrs. Joshi', room: 'Room 301', type: 'english' },
      5: { code: 'BHAR-12', name: 'Bharatanatyam / Nattuvangam', teacher: 'Guru Radha', room: 'Dance Hall', type: 'co-curricular' },
      6: { code: 'EXM-09', name: 'Weekly Board Prep Test', teacher: 'Invigilators', room: 'Assembly Hall', type: 'other' }
    },
    Wednesday: {
      1: { code: 'YOGA-01', name: 'Yoga & Mindfulness', teacher: 'Acharya Dev', room: 'Yoga Shala', type: 'co-curricular' },
      2: { code: 'MAT-12', name: 'Mathematics', teacher: 'Dr. A. Sen', room: 'Room 302', type: 'math' },
      3: { code: 'SAN-12', name: 'Sanskrit Elective', teacher: 'Shastri Ji', room: 'Room 204', type: 'other' },
      4: { code: 'SST-12', name: 'Social Studies', teacher: 'Mr. Dixit', room: 'Room 305', type: 'social-studies' },
      5: { code: 'VEEN-12', name: 'Veena Strings Recital', teacher: 'Sri Ananthakrishnan', room: 'Music Room', type: 'co-curricular' },
      6: { code: 'SPT-01', name: 'Kabaddi / Kho-Kho Field Practice', teacher: 'Coach Rawat', room: 'Playfield', type: 'co-curricular' }
    },
    Thursday: {
      1: { code: 'YOGA-01', name: 'Yoga & Mindfulness', teacher: 'Acharya Dev', room: 'Yoga Shala', type: 'co-curricular' },
      2: { code: 'SCI-12', name: 'Physics Recitation', teacher: 'Prof. Bose', room: 'Room 304', type: 'science' },
      3: { code: 'MAT-12', name: 'Mathematics', teacher: 'Dr. A. Sen', room: 'Room 302', type: 'math' },
      4: { code: 'ENG-12', name: 'English Literature', teacher: 'Mrs. Joshi', room: 'Room 301', type: 'english' },
      5: { code: 'BHAR-12', name: 'Bharatanatyam / Nattuvangam', teacher: 'Guru Radha', room: 'Dance Hall', type: 'co-curricular' },
      6: { code: 'EXM-09', name: 'Weekly Board Prep Test', teacher: 'Invigilators', room: 'Assembly Hall', type: 'other' }
    },
    Friday: {
      1: { code: 'YOGA-01', name: 'Yoga & Mindfulness', teacher: 'Acharya Dev', room: 'Yoga Shala', type: 'co-curricular' },
      2: { code: 'ENG-12', name: 'English Grammar', teacher: 'Mrs. Joshi', room: 'Room 301', type: 'english' },
      3: { code: 'SCI-12', name: 'Chemistry Lab', teacher: 'Dr. Khurana', room: 'Lab B', type: 'lab' },
      4: { code: 'REG-12', name: 'Hindi Literature', teacher: 'Kavi Ji', room: 'Room 102', type: 'other' },
      5: { code: 'MARG-12', name: 'Margazhi Assembly & Thiruppavai Recitation', teacher: 'All Gurus', room: 'Central Courtyard', type: 'co-curricular' },
      6: { code: 'SPT-02', name: 'Yoga & Prānāyāma', teacher: 'Acharya Dev', room: 'Yoga Shala', type: 'co-curricular' }
    }
  };

  if (classVal === '12' && sectionVal === 'A') {
    return baseSchedule;
  }

  const modifiedSchedule = {};
  for (const day of Object.keys(baseSchedule)) {
    modifiedSchedule[day] = {};
    for (const period of Object.keys(baseSchedule[day])) {
      const original = baseSchedule[day][period];
      let { code, name, teacher, room, type } = original;

      if (classVal === '11' && day === 'Thursday' && period === '6') {
        modifiedSchedule[day][period] = null;
        continue;
      }
      if (classVal === '10' && day === 'Wednesday' && period === '5') {
        modifiedSchedule[day][period] = null;
        continue;
      }

      if (classVal === '11') {
        code = code.replace('-12', '-11').replace('EXM-09', 'EXM-11');
        if (name === 'Mathematics') {
          name = 'Applied Mathematics';
          teacher = 'Mrs. R. Sharma';
          room = 'Room 201';
        } else if (name === 'Physics Recitation') {
          name = 'Chemistry Recitation';
          teacher = 'Dr. Khurana';
          room = 'Room 202';
        } else if (name === 'Sanskrit Elective') {
          name = 'Hindi Elective';
          teacher = 'Kavi Ji';
          room = 'Room 102';
        } else if (name === 'Social Studies') {
          name = 'History & Civics';
          teacher = 'Mr. Joshi';
          room = 'Room 205';
        }
      } else if (classVal === '10') {
        code = code.replace('-12', '-10').replace('EXM-09', 'EXM-10');
        if (name === 'Mathematics') {
          name = 'General Mathematics';
          teacher = 'Mr. Jha';
          room = 'Room 101';
        } else if (name === 'Physics Recitation') {
          name = 'General Science';
          teacher = 'Mrs. Ray';
          room = 'Room 103';
        } else if (name === 'Chemistry Lab') {
          name = 'Science Practicals';
          room = 'Lab A';
        } else if (name === 'Sanskrit Elective') {
          name = 'Regional Language';
          teacher = 'Shastri Ji';
          room = 'Room 204';
        }
      }

      if (sectionVal === 'B') {
        room = room.replace('302', '303').replace('304', '306').replace('301', '307').replace('201', '203');
        if (teacher === 'Dr. A. Sen') teacher = 'Prof. Rao';
        if (teacher === 'Mrs. Joshi') teacher = 'Mrs. Nair';
      } else if (sectionVal === 'C') {
        room = room.replace('302', '308').replace('304', '309').replace('301', '310').replace('201', '207');
        if (teacher === 'Dr. A. Sen') teacher = 'Mr. Saxena';
        if (teacher === 'Mrs. Joshi') teacher = 'Miss Sen';
      }

      modifiedSchedule[day][period] = { code, name, teacher, room, type };
    }
  }
  return modifiedSchedule;
}
