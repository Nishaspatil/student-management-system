import { Router, type Request, type Response } from 'express';
import { db } from '../database.ts';

const router = Router();

// GET /api/dashboard - Aggregated college administration statistics from SQLite
router.get('/', (_req: Request, res: Response) => {
  try {
    const studentTotals = db
      .prepare(
        `
        SELECT
          COUNT(*) AS totalStudents,
          SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS activeStudents,
          SUM(CASE WHEN status = 'Inactive' THEN 1 ELSE 0 END) AS inactiveStudents,
          SUM(CASE WHEN status = 'Graduated' THEN 1 ELSE 0 END) AS graduatedStudents
        FROM students
        `
      )
      .get() as {
      totalStudents: number;
      activeStudents: number;
      inactiveStudents: number;
      graduatedStudents: number;
    };

    const courseTotals = db
      .prepare('SELECT COUNT(*) AS totalCourses FROM courses')
      .get() as { totalCourses: number };

    const departmentTotals = db
      .prepare('SELECT COUNT(DISTINCT department) AS totalDepartments FROM courses')
      .get() as { totalDepartments: number };

    const recentStudents = db
      .prepare(
        `
        SELECT
          s.id,
          s.student_id,
          s.full_name,
          s.email,
          s.department,
          s.course_id,
          s.course,
          c.code AS course_code,
          s.year_of_study,
          s.date_of_admission,
          s.status,
          s.created_at
        FROM students s
        LEFT JOIN courses c ON c.id = s.course_id
        ORDER BY s.date_of_admission DESC, s.id DESC
        LIMIT 6
        `
      )
      .all();

    const studentsByCourse = db
      .prepare(
        `
        SELECT
          c.id,
          c.code,
          c.name,
          c.department,
          COUNT(s.id) AS total,
          SUM(CASE WHEN s.status = 'Active' THEN 1 ELSE 0 END) AS active
        FROM courses c
        LEFT JOIN students s ON s.course_id = c.id
        GROUP BY c.id
        ORDER BY total DESC, c.name ASC
        `
      )
      .all()
      .map((row) => {
        const r = row as {
          id: number;
          code: string;
          name: string;
          department: string;
          total: number;
          active: number;
        };
        return {
          ...r,
          total: Number(r.total || 0),
          active: Number(r.active || 0),
        };
      });

    const studentsByYear = db
      .prepare(
        `
        SELECT
          year_of_study AS year,
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END) AS active
        FROM students
        GROUP BY year_of_study
        ORDER BY year_of_study ASC
        `
      )
      .all()
      .map((row) => {
        const r = row as { year: number; total: number; active: number };
        return {
          year: r.year,
          label: `Year ${r.year}`,
          total: Number(r.total || 0),
          active: Number(r.active || 0),
        };
      });

    res.json({
      summary: {
        totalStudents: Number(studentTotals.totalStudents || 0),
        activeStudents: Number(studentTotals.activeStudents || 0),
        inactiveStudents: Number(studentTotals.inactiveStudents || 0),
        graduatedStudents: Number(studentTotals.graduatedStudents || 0),
        totalCourses: Number(courseTotals.totalCourses || 0),
        totalDepartments: Number(departmentTotals.totalDepartments || 0),
      },
      recentStudents,
      studentsByCourse,
      studentsByYear,
    });
  } catch (err) {
    console.error('Failed to load dashboard stats:', err);
    res.status(500).json({ error: 'Unable to load dashboard statistics.' });
  }
});

export default router;
