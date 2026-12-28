import { Router, type Request, type Response } from 'express';
import { db } from '../database.ts';
import {
  createCourseSchema,
  formatZodErrors,
  parsePositiveIntId,
  updateCourseSchema,
} from '../validation.ts';

const router = Router();

interface CourseWithCounts {
  id: number;
  code: string;
  name: string;
  department: string;
  duration_years: number;
  credits: number;
  description: string;
  student_count: number;
  active_student_count: number;
  created_at: string;
  updated_at: string;
}

// GET /api/courses - List all courses with live student counts
router.get('/', (req: Request, res: Response) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const department =
      typeof req.query.department === 'string' ? req.query.department.trim() : '';

    const conditions: string[] = [];
    const params: Array<string | number> = [];

    if (search) {
      const likeTerm = `%${search}%`;
      conditions.push('(c.name LIKE ? OR c.code LIKE ? OR c.department LIKE ?)');
      params.push(likeTerm, likeTerm, likeTerm);
    }

    if (department && department !== 'all') {
      conditions.push('c.department = ?');
      params.push(department);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const courses = db
      .prepare(
        `
        SELECT
          c.id,
          c.code,
          c.name,
          c.department,
          c.duration_years,
          c.credits,
          c.description,
          c.created_at,
          c.updated_at,
          COUNT(s.id) AS student_count,
          SUM(CASE WHEN s.status = 'Active' THEN 1 ELSE 0 END) AS active_student_count
        FROM courses c
        LEFT JOIN students s ON s.course_id = c.id
        ${whereClause}
        GROUP BY c.id
        ORDER BY c.name ASC
        `
      )
      .all(...params) as CourseWithCounts[];

    const normalized = courses.map((course) => ({
      ...course,
      student_count: Number(course.student_count || 0),
      active_student_count: Number(course.active_student_count || 0),
    }));

    res.json({ data: normalized });
  } catch (err) {
    console.error('Failed to list courses:', err);
    res.status(500).json({ error: 'Unable to load courses from the database.' });
  }
});

// GET /api/courses/:id - Fetch single course
router.get('/:id', (req: Request, res: Response) => {
  const id = parsePositiveIntId(String(req.params.id));
  if (!id) {
    res.status(400).json({ error: 'Invalid course identifier.' });
    return;
  }

  try {
    const course = db
      .prepare(
        `
        SELECT
          c.id,
          c.code,
          c.name,
          c.department,
          c.duration_years,
          c.credits,
          c.description,
          c.created_at,
          c.updated_at,
          COUNT(s.id) AS student_count,
          SUM(CASE WHEN s.status = 'Active' THEN 1 ELSE 0 END) AS active_student_count
        FROM courses c
        LEFT JOIN students s ON s.course_id = c.id
        WHERE c.id = ?
        GROUP BY c.id
        `
      )
      .get(id) as CourseWithCounts | undefined;

    if (!course) {
      res.status(404).json({ error: 'Course not found.' });
      return;
    }

    res.json({
      data: {
        ...course,
        student_count: Number(course.student_count || 0),
        active_student_count: Number(course.active_student_count || 0),
      },
    });
  } catch (err) {
    console.error('Failed to fetch course:', err);
    res.status(500).json({ error: 'Unable to fetch course details.' });
  }
});

// POST /api/courses - Create course
router.post('/', (req: Request, res: Response) => {
  const parsed = createCourseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please check the course details and fix the highlighted fields.',
      fieldErrors: formatZodErrors(parsed.error),
    });
    return;
  }

  const data = parsed.data;

  try {
    const existing = db
      .prepare('SELECT id FROM courses WHERE code = ? COLLATE NOCASE')
      .get(data.code) as { id: number } | undefined;

    if (existing) {
      res.status(409).json({
        error: `A course with code "${data.code}" already exists.`,
        fieldErrors: { code: 'This course code is already in use.' },
      });
      return;
    }

    const result = db
      .prepare(
        `
        INSERT INTO courses (code, name, department, duration_years, credits, description)
        VALUES (?, ?, ?, ?, ?, ?)
        `
      )
      .run(
        data.code,
        data.name,
        data.department,
        data.duration_years,
        data.credits,
        data.description
      );

    const created = db
      .prepare(
        `
        SELECT id, code, name, department, duration_years, credits, description,
               created_at, updated_at, 0 AS student_count, 0 AS active_student_count
        FROM courses
        WHERE id = ?
        `
      )
      .get(result.lastInsertRowid);

    res.status(201).json({
      message: `Course "${data.name}" added successfully.`,
      data: created,
    });
  } catch (err) {
    console.error('Failed to create course:', err);
    res.status(500).json({ error: 'Unable to save course to the database.' });
  }
});

// PUT /api/courses/:id - Update course and keep enrolled student course/department names synced
router.put('/:id', (req: Request, res: Response) => {
  const id = parsePositiveIntId(String(req.params.id));
  if (!id) {
    res.status(400).json({ error: 'Invalid course identifier.' });
    return;
  }

  const parsed = updateCourseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: 'Please check the course details and fix the highlighted fields.',
      fieldErrors: formatZodErrors(parsed.error),
    });
    return;
  }

  const data = parsed.data;

  try {
    const existing = db.prepare('SELECT id FROM courses WHERE id = ?').get(id);
    if (!existing) {
      res.status(404).json({ error: 'Course not found.' });
      return;
    }

    const duplicateCode = db
      .prepare('SELECT id FROM courses WHERE code = ? COLLATE NOCASE AND id != ?')
      .get(data.code, id);

    if (duplicateCode) {
      res.status(409).json({
        error: `Another course already uses code "${data.code}".`,
        fieldErrors: { code: 'This course code is already in use.' },
      });
      return;
    }

    const updateTransaction = db.transaction(() => {
      db.prepare(
        `
        UPDATE courses
        SET code = ?, name = ?, department = ?, duration_years = ?, credits = ?,
            description = ?, updated_at = datetime('now')
        WHERE id = ?
        `
      ).run(
        data.code,
        data.name,
        data.department,
        data.duration_years,
        data.credits,
        data.description,
        id
      );

      db.prepare(
        `
        UPDATE students
        SET course = ?, department = ?, updated_at = datetime('now')
        WHERE course_id = ?
        `
      ).run(data.name, data.department, id);
    });

    updateTransaction();

    const updated = db
      .prepare(
        `
        SELECT
          c.id, c.code, c.name, c.department, c.duration_years, c.credits,
          c.description, c.created_at, c.updated_at,
          COUNT(s.id) AS student_count,
          SUM(CASE WHEN s.status = 'Active' THEN 1 ELSE 0 END) AS active_student_count
        FROM courses c
        LEFT JOIN students s ON s.course_id = c.id
        WHERE c.id = ?
        GROUP BY c.id
        `
      )
      .get(id) as CourseWithCounts;

    res.json({
      message: `Course "${data.name}" updated successfully.`,
      data: {
        ...updated,
        student_count: Number(updated.student_count || 0),
        active_student_count: Number(updated.active_student_count || 0),
      },
    });
  } catch (err) {
    console.error('Failed to update course:', err);
    res.status(500).json({ error: 'Unable to update course in the database.' });
  }
});

// DELETE /api/courses/:id - Delete course if no students are enrolled
router.delete('/:id', (req: Request, res: Response) => {
  const id = parsePositiveIntId(String(req.params.id));
  if (!id) {
    res.status(400).json({ error: 'Invalid course identifier.' });
    return;
  }

  try {
    const existing = db
      .prepare('SELECT id, name FROM courses WHERE id = ?')
      .get(id) as { id: number; name: string } | undefined;

    if (!existing) {
      res.status(404).json({ error: 'Course not found.' });
      return;
    }

    const enrollment = db
      .prepare('SELECT COUNT(*) AS count FROM students WHERE course_id = ?')
      .get(id) as { count: number };

    if (enrollment.count > 0) {
      const noun = enrollment.count === 1 ? 'student is' : 'students are';
      res.status(409).json({
        error: `Cannot delete "${existing.name}" because ${enrollment.count} ${noun} currently enrolled. Reassign or remove those students first.`,
      });
      return;
    }

    db.prepare('DELETE FROM courses WHERE id = ?').run(id);
    res.json({ message: `Course "${existing.name}" deleted successfully.` });
  } catch (err) {
    console.error('Failed to delete course:', err);
    res.status(500).json({ error: 'Unable to delete course from the database.' });
  }
});

export default router;
