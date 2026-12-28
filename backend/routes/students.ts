import { Router, type Request, type Response } from 'express';
import { db } from '../database.ts';
import {
  createStudentSchema,
  formatZodErrors,
  parsePositiveIntId,
  updateStudentSchema,
} from '../validation.ts';

const router = Router();

interface CourseRow {
  id: number;
  name: string;
  department: string;
}

const SORT_COLUMNS: Record<string, string> = {
  full_name: 's.full_name',
  student_id: 's.student_id',
  date_of_admission: 's.date_of_admission',
  year_of_study: 's.year_of_study',
  course: 's.course',
  created_at: 's.created_at',
};

// GET /api/students - Paginated, searchable, filterable list of students
router.get('/', (req: Request, res: Response) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const courseIdRaw =
      typeof req.query.courseId === 'string' ? req.query.courseId.trim() : '';
    const yearRaw = typeof req.query.year === 'string' ? req.query.year.trim() : '';
    const statusRaw = typeof req.query.status === 'string' ? req.query.status.trim() : '';

    const rawPage = typeof req.query.page === 'string' ? Number(req.query.page) : 1;
    const rawLimit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 8;
    const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
    const limit =
      Number.isFinite(rawLimit) && rawLimit >= 1
        ? Math.min(Math.floor(rawLimit), 100)
        : 8;

    const sortByKey =
      typeof req.query.sortBy === 'string' && req.query.sortBy in SORT_COLUMNS
        ? req.query.sortBy
        : 'created_at';
    const sortDir =
      typeof req.query.sortDir === 'string' && req.query.sortDir.toLowerCase() === 'asc'
        ? 'ASC'
        : 'DESC';

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (search) {
      const likeTerm = `%${search}%`;
      conditions.push(
        '(s.full_name LIKE ? OR s.student_id LIKE ? OR s.email LIKE ? OR s.department LIKE ?)'
      );
      params.push(likeTerm, likeTerm, likeTerm, likeTerm);
    }

    if (courseIdRaw && courseIdRaw !== 'all') {
      const parsedCourseId = parsePositiveIntId(courseIdRaw);
      if (parsedCourseId) {
        conditions.push('s.course_id = ?');
        params.push(parsedCourseId);
      }
    }

    if (yearRaw && yearRaw !== 'all') {
      const parsedYear = Number(yearRaw);
      if (Number.isInteger(parsedYear) && parsedYear >= 1 && parsedYear <= 6) {
        conditions.push('s.year_of_study = ?');
        params.push(parsedYear);
      }
    }

    if (statusRaw && statusRaw !== 'all') {
      if (['Active', 'Inactive', 'Graduated'].includes(statusRaw)) {
        conditions.push('s.status = ?');
        params.push(statusRaw);
      }
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const countRow = db
      .prepare(`SELECT COUNT(*) AS total FROM students s ${whereClause}`)
      .get(...params) as { total: number };

    const total = Number(countRow.total || 0);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const offset = (safePage - 1) * limit;

    const orderColumn = SORT_COLUMNS[sortByKey];

    const students = db
      .prepare(
        `
        SELECT
          s.id,
          s.student_id,
          s.full_name,
          s.email,
          s.phone,
          s.department,
          s.course_id,
          s.course,
          c.code AS course_code,
          s.year_of_study,
          s.date_of_admission,
          s.status,
          s.created_at,
          s.updated_at
        FROM students s
        LEFT JOIN courses c ON c.id = s.course_id
        ${whereClause}
        ORDER BY ${orderColumn} ${sortDir}, s.id DESC
        LIMIT ? OFFSET ?
        `
      )
      .all(...params, limit, offset);

    res.json({
      data: students,
      pagination: {
        page: safePage,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    console.error('Failed to list students:', err);
    res.status(500).json({ error: 'Unable to load students from the database.' });
  }
});

// GET /api/students/:id - Get a single student
router.get('/:id', (req: Request, res: Response) => {
  const id = parsePositiveIntId(String(req.params.id));
  if (!id) {
    res.status(400).json({ error: 'Invalid student identifier.' });
    return;
  }

  try {
    const student = db
      .prepare(
        `
        SELECT
          s.id,
          s.student_id,
          s.full_name,
          s.email,
          s.phone,
          s.department,
          s.course_id,
          s.course,
          c.code AS course_code,
          s.year_of_study,
          s.date_of_admission,
          s.status,
          s.created_at,
          s.updated_at
        FROM students s
        LEFT JOIN courses c ON c.id = s.course_id
        WHERE s.id = ?
        `
      )
      .get(id);

    if (!student) {
      res.status(404).json({ error: 'Student record not found.' });
      return;
    }

    res.json({ data: student });
  } catch (err) {
    console.error('Failed to get student:', err);
    res.status(500).json({ error: 'Unable to retrieve student record.' });
  }
});

// POST /api/students - Add a new student
router.post('/', (req: Request, res: Response) => {
  const parsed = createStudentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please check the student form and fix the highlighted fields.',
      fieldErrors: formatZodErrors(parsed.error),
    });
    return;
  }

  const data = parsed.data;

  try {
    const course = db
      .prepare('SELECT id, name, department FROM courses WHERE id = ?')
      .get(data.course_id) as CourseRow | undefined;

    if (!course) {
      res.status(400).json({
        error: 'The selected course does not exist.',
        fieldErrors: { course_id: 'Please select an existing course.' },
      });
      return;
    }

    const dupStudentId = db
      .prepare('SELECT id FROM students WHERE student_id = ? COLLATE NOCASE')
      .get(data.student_id);
    if (dupStudentId) {
      res.status(409).json({
        error: `Student ID "${data.student_id}" is already registered.`,
        fieldErrors: { student_id: 'This Student ID is already in use.' },
      });
      return;
    }

    const dupEmail = db
      .prepare('SELECT id FROM students WHERE email = ? COLLATE NOCASE')
      .get(data.email);
    if (dupEmail) {
      res.status(409).json({
        error: `Email address "${data.email}" is already registered.`,
        fieldErrors: { email: 'This email address is already in use.' },
      });
      return;
    }

    const result = db
      .prepare(
        `
        INSERT INTO students (
          student_id, full_name, email, phone, department, course_id, course,
          year_of_study, date_of_admission, status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .run(
        data.student_id,
        data.full_name,
        data.email,
        data.phone,
        data.department,
        course.id,
        course.name,
        data.year_of_study,
        data.date_of_admission,
        data.status
      );

    const created = db
      .prepare(
        `
        SELECT
          s.id, s.student_id, s.full_name, s.email, s.phone, s.department,
          s.course_id, s.course, c.code AS course_code, s.year_of_study,
          s.date_of_admission, s.status, s.created_at, s.updated_at
        FROM students s
        LEFT JOIN courses c ON c.id = s.course_id
        WHERE s.id = ?
        `
      )
      .get(result.lastInsertRowid);

    res.status(201).json({
      message: `Student "${data.full_name}" added successfully.`,
      data: created,
    });
  } catch (err) {
    console.error('Failed to create student:', err);
    res.status(500).json({ error: 'Unable to save student record.' });
  }
});

// PUT /api/students/:id - Edit student record
router.put('/:id', (req: Request, res: Response) => {
  const id = parsePositiveIntId(String(req.params.id));
  if (!id) {
    res.status(400).json({ error: 'Invalid student identifier.' });
    return;
  }

  const parsed = updateStudentSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please check the student form and fix the highlighted fields.',
      fieldErrors: formatZodErrors(parsed.error),
    });
    return;
  }

  const data = parsed.data;

  try {
    const existing = db.prepare('SELECT id FROM students WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Student record not found.' });
      return;
    }

    const course = db
      .prepare('SELECT id, name, department FROM courses WHERE id = ?')
      .get(data.course_id) as CourseRow | undefined;

    if (!course) {
      res.status(400).json({
        error: 'The selected course does not exist.',
        fieldErrors: { course_id: 'Please select an existing course.' },
      });
      return;
    }

    const dupStudentId = db
      .prepare('SELECT id FROM students WHERE student_id = ? COLLATE NOCASE AND id != ?')
      .get(data.student_id, id);
    if (dupStudentId) {
      res.status(409).json({
        error: `Student ID "${data.student_id}" belongs to another student.`,
        fieldErrors: { student_id: 'This Student ID is already in use.' },
      });
      return;
    }

    const dupEmail = db
      .prepare('SELECT id FROM students WHERE email = ? COLLATE NOCASE AND id != ?')
      .get(data.email, id);
    if (dupEmail) {
      res.status(409).json({
        error: `Email address "${data.email}" belongs to another student.`,
        fieldErrors: { email: 'This email address is already in use.' },
      });
      return;
    }

    db.prepare(
      `
      UPDATE students
      SET student_id = ?, full_name = ?, email = ?, phone = ?, department = ?,
          course_id = ?, course = ?, year_of_study = ?, date_of_admission = ?,
          status = ?, updated_at = datetime('now')
      WHERE id = ?
      `
    ).run(
      data.student_id,
      data.full_name,
      data.email,
      data.phone,
      data.department,
      course.id,
      course.name,
      data.year_of_study,
      data.date_of_admission,
      data.status,
      id
    );

    const updated = db
      .prepare(
        `
        SELECT
          s.id, s.student_id, s.full_name, s.email, s.phone, s.department,
          s.course_id, s.course, c.code AS course_code, s.year_of_study,
          s.date_of_admission, s.status, s.created_at, s.updated_at
        FROM students s
        LEFT JOIN courses c ON c.id = s.course_id
        WHERE s.id = ?
        `
      )
      .get(id);

    res.json({
      message: `Student "${data.full_name}" updated successfully.`,
      data: updated,
    });
  } catch (err) {
    console.error('Failed to update student:', err);
    res.status(500).json({ error: 'Unable to update student record.' });
  }
});

// DELETE /api/students/:id - Delete student record
router.delete('/:id', (req: Request, res: Response) => {
  const id = parsePositiveIntId(String(req.params.id));
  if (!id) {
    res.status(400).json({ error: 'Invalid student identifier.' });
    return;
  }

  try {
    const existing = db
      .prepare('SELECT id, full_name FROM students WHERE id = ?')
      .get(id) as { id: number; full_name: string } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Student record not found.' });
      return;
    }

    db.prepare('DELETE FROM students WHERE id = ?').run(id);
    res.json({ message: `Student "${existing.full_name}" deleted successfully.` });
  } catch (err) {
    console.error('Failed to delete student:', err);
    res.status(500).json({ error: 'Unable to delete student record.' });
  }
});

export default router;
