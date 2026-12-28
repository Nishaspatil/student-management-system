import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Keep SQLite database file strictly inside backend/data (or explicit SQLITE_DB_PATH)
const dataDir = path.resolve(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const resolvedEnvPath = process.env.SQLITE_DB_PATH
  ? path.resolve(process.env.SQLITE_DB_PATH)
  : null;

const dbPath =
  resolvedEnvPath && resolvedEnvPath.endsWith('.db')
    ? resolvedEnvPath
    : path.join(dataDir, 'student_management.db');

const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db: Database.Database = new Database(dbPath);

// Configure SQLite for durability, performance, and relational integrity
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

export function getDatabasePath(): string {
  return dbPath;
}

export function initializeDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL,
      department TEXT NOT NULL,
      duration_years INTEGER NOT NULL DEFAULT 4 CHECK(duration_years BETWEEN 1 AND 6),
      credits INTEGER NOT NULL DEFAULT 120 CHECK(credits BETWEEN 1 AND 300),
      description TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS students (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id TEXT NOT NULL UNIQUE COLLATE NOCASE,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      phone TEXT NOT NULL,
      department TEXT NOT NULL,
      course_id INTEGER NOT NULL,
      course TEXT NOT NULL,
      year_of_study INTEGER NOT NULL CHECK(year_of_study BETWEEN 1 AND 6),
      date_of_admission TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Active' CHECK(status IN ('Active', 'Inactive', 'Graduated')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE RESTRICT
    );

    CREATE INDEX IF NOT EXISTS idx_students_course_id ON students(course_id);
    CREATE INDEX IF NOT EXISTS idx_students_year ON students(year_of_study);
    CREATE INDEX IF NOT EXISTS idx_students_status ON students(status);
    CREATE INDEX IF NOT EXISTS idx_students_full_name ON students(full_name);
    CREATE INDEX IF NOT EXISTS idx_students_student_id ON students(student_id);
  `);

  const courseCountRow = db
    .prepare('SELECT COUNT(*) AS count FROM courses')
    .get() as { count: number };

  if (courseCountRow.count === 0) {
    seedInitialData();
  }
}

function seedInitialData(): void {
  const initialCourses = [
    {
      code: 'CS-101',
      name: 'B.Sc. Computer Science',
      department: 'Computer Science',
      duration_years: 4,
      credits: 120,
      description: 'Core software engineering, algorithms, operating systems, databases, and distributed systems.',
    },
    {
      code: 'DS-201',
      name: 'B.Sc. Data Science',
      department: 'Data & Analytics',
      duration_years: 4,
      credits: 124,
      description: 'Statistical modeling, applied machine learning, data engineering, and quantitative visualization.',
    },
    {
      code: 'BBA-105',
      name: 'Bachelor of Business Admin',
      department: 'Business',
      duration_years: 3,
      credits: 96,
      description: 'Organizational strategy, financial accounting, operations management, and marketing analytics.',
    },
    {
      code: 'ECE-301',
      name: 'B.Tech Electronics',
      department: 'Engineering',
      duration_years: 4,
      credits: 132,
      description: 'Embedded systems, digital signal processing, microelectronics, and wireless communications.',
    },
    {
      code: 'PSY-110',
      name: 'B.A. Psychology',
      department: 'Humanities',
      duration_years: 3,
      credits: 90,
      description: 'Cognitive neuroscience, developmental psychology, behavioral research, and clinical foundations.',
    },
    {
      code: 'DES-204',
      name: 'B.Des Interaction Design',
      department: 'Design',
      duration_years: 4,
      credits: 120,
      description: 'Human-centered interface design, prototyping systems, typography, and usability research.',
    },
  ];

  const initialStudents = [
    { student_id: 'STU-2026-001', full_name: 'Aarav Kulkarni', email: 'aarav.kulkarni@campus.edu', phone: '+1 (555) 234-8910', course_code: 'CS-101', year_of_study: 3, date_of_admission: '2024-08-18', status: 'Active' },
    { student_id: 'STU-2026-002', full_name: 'Maya Patel', email: 'maya.patel@campus.edu', phone: '+1 (555) 348-1129', course_code: 'DS-201', year_of_study: 2, date_of_admission: '2025-08-20', status: 'Active' },
    { student_id: 'STU-2026-003', full_name: 'Ethan Brooks', email: 'ethan.brooks@campus.edu', phone: '+1 (555) 491-7723', course_code: 'CS-101', year_of_study: 4, date_of_admission: '2023-08-14', status: 'Active' },
    { student_id: 'STU-2026-004', full_name: 'Sofia Mendoza', email: 'sofia.mendoza@campus.edu', phone: '+1 (555) 612-4091', course_code: 'DES-204', year_of_study: 1, date_of_admission: '2026-08-24', status: 'Active' },
    { student_id: 'STU-2026-005', full_name: 'Daniel Kim', email: 'daniel.kim@campus.edu', phone: '+1 (555) 703-5541', course_code: 'ECE-301', year_of_study: 3, date_of_admission: '2024-08-19', status: 'Active' },
    { student_id: 'STU-2026-006', full_name: 'Priya Nair', email: 'priya.nair@campus.edu', phone: '+1 (555) 819-3302', course_code: 'BBA-105', year_of_study: 2, date_of_admission: '2025-08-22', status: 'Active' },
    { student_id: 'STU-2026-007', full_name: 'Lucas Bennett', email: 'lucas.bennett@campus.edu', phone: '+1 (555) 284-6619', course_code: 'CS-101', year_of_study: 1, date_of_admission: '2026-08-25', status: 'Active' },
    { student_id: 'STU-2026-008', full_name: 'Hannah Osei', email: 'hannah.osei@campus.edu', phone: '+1 (555) 901-2478', course_code: 'PSY-110', year_of_study: 3, date_of_admission: '2024-08-21', status: 'Graduated' },
    { student_id: 'STU-2026-009', full_name: 'Rohan Deshmukh', email: 'rohan.deshmukh@campus.edu', phone: '+1 (555) 412-9083', course_code: 'DS-201', year_of_study: 4, date_of_admission: '2023-08-16', status: 'Active' },
    { student_id: 'STU-2026-010', full_name: 'Claire Dubois', email: 'claire.dubois@campus.edu', phone: '+1 (555) 529-1834', course_code: 'DES-204', year_of_study: 2, date_of_admission: '2025-08-19', status: 'Inactive' },
    { student_id: 'STU-2026-011', full_name: 'Noah Alvarez', email: 'noah.alvarez@campus.edu', phone: '+1 (555) 637-4490', course_code: 'ECE-301', year_of_study: 2, date_of_admission: '2025-08-21', status: 'Active' },
    { student_id: 'STU-2026-012', full_name: 'Ananya Sharma', email: 'ananya.sharma@campus.edu', phone: '+1 (555) 745-8120', course_code: 'CS-101', year_of_study: 2, date_of_admission: '2025-08-18', status: 'Active' },
    { student_id: 'STU-2026-013', full_name: 'Oliver Grant', email: 'oliver.grant@campus.edu', phone: '+1 (555) 856-3912', course_code: 'BBA-105', year_of_study: 3, date_of_admission: '2024-08-15', status: 'Active' },
    { student_id: 'STU-2026-014', full_name: 'Zara Hussain', email: 'zara.hussain@campus.edu', phone: '+1 (555) 964-7205', course_code: 'DS-201', year_of_study: 1, date_of_admission: '2026-08-26', status: 'Active' },
    { student_id: 'STU-2026-015', full_name: 'Benjamin Foster', email: 'benjamin.foster@campus.edu', phone: '+1 (555) 318-6054', course_code: 'PSY-110', year_of_study: 2, date_of_admission: '2025-08-23', status: 'Active' },
    { student_id: 'STU-2026-016', full_name: 'Kavya Iyer', email: 'kavya.iyer@campus.edu', phone: '+1 (555) 427-9143', course_code: 'DES-204', year_of_study: 3, date_of_admission: '2024-08-20', status: 'Active' },
    { student_id: 'STU-2026-017', full_name: 'Samuel Park', email: 'samuel.park@campus.edu', phone: '+1 (555) 538-2761', course_code: 'ECE-301', year_of_study: 4, date_of_admission: '2023-08-17', status: 'Graduated' },
    { student_id: 'STU-2026-018', full_name: 'Elena Nowak', email: 'elena.nowak@campus.edu', phone: '+1 (555) 649-5382', course_code: 'BBA-105', year_of_study: 1, date_of_admission: '2026-08-27', status: 'Active' },
  ];

  const insertCourse = db.prepare(`
    INSERT INTO courses (code, name, department, duration_years, credits, description)
    VALUES (@code, @name, @department, @duration_years, @credits, @description)
  `);

  const insertStudent = db.prepare(`
    INSERT INTO students (
      student_id, full_name, email, phone, department, course_id, course,
      year_of_study, date_of_admission, status
    )
    VALUES (
      @student_id, @full_name, @email, @phone, @department, @course_id, @course,
      @year_of_study, @date_of_admission, @status
    )
  `);

  const seedTransaction = db.transaction(() => {
    const courseMap = new Map<string, { id: number; name: string; department: string }>();

    for (const course of initialCourses) {
      const info = insertCourse.run(course);
      courseMap.set(course.code, {
        id: Number(info.lastInsertRowid),
        name: course.name,
        department: course.department,
      });
    }

    for (const student of initialStudents) {
      const matchedCourse = courseMap.get(student.course_code);
      if (!matchedCourse) continue;
      insertStudent.run({
        student_id: student.student_id,
        full_name: student.full_name,
        email: student.email,
        phone: student.phone,
        department: matchedCourse.department,
        course_id: matchedCourse.id,
        course: matchedCourse.name,
        year_of_study: student.year_of_study,
        date_of_admission: student.date_of_admission,
        status: student.status,
      });
    }
  });

  seedTransaction();
}

export function closeDatabase(): void {
  db.close();
}
