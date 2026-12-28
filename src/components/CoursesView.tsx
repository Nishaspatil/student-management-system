import {
  ArrowRight,
  BookOpen,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Course } from '../types';

interface CoursesViewProps {
  courses: Course[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onAddCourse: () => void;
  onEditCourse: (course: Course) => void;
  onDeleteCourse: (course: Course) => void;
  onViewCourseStudents: (courseId: number) => void;
}

export function CoursesView({
  courses,
  loading,
  error,
  onRetry,
  onAddCourse,
  onEditCourse,
  onDeleteCourse,
  onViewCourseStudents,
}: CoursesViewProps) {
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');

  const departments = useMemo(() => {
    return Array.from(new Set(courses.map((c) => c.department))).sort();
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const query = search.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesDept =
        departmentFilter === 'all' || course.department === departmentFilter;
      const matchesQuery =
        !query ||
        course.name.toLowerCase().includes(query) ||
        course.code.toLowerCase().includes(query) ||
        course.department.toLowerCase().includes(query) ||
        course.description.toLowerCase().includes(query);
      return matchesDept && matchesQuery;
    });
  }, [courses, search, departmentFilter]);

  const maxEnrolled = useMemo(() => {
    return Math.max(1, ...courses.map((c) => c.student_count));
  }, [courses]);

  if (error) {
    return (
      <div className="rounded-xl bg-white border border-rose-200 p-8 text-center">
        <h2 className="text-base font-semibold text-slate-900">
          Unable to load courses
        </h2>
        <p className="mt-1 text-sm text-slate-600">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors cursor-pointer"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="rounded-xl bg-white border border-slate-200 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search
              className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses by name, code, or department..."
              aria-label="Search courses"
              className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-100"
            />
          </div>
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            aria-label="Filter courses by department"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-700 focus:border-purple-600 focus:outline-none focus:ring-2 focus:ring-purple-100 min-w-[180px]"
          >
            <option value="all">All departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Course cards grid */}
      {loading && courses.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {[0, 1, 2, 3, 4, 5].map((idx) => (
            <div
              key={idx}
              className="h-56 rounded-xl bg-white border border-slate-200 p-5 animate-pulse"
            >
              <div className="h-4 w-20 bg-slate-200 rounded" />
              <div className="mt-3 h-5 w-44 bg-slate-200 rounded" />
              <div className="mt-3 h-12 w-full bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="rounded-xl bg-white border border-slate-200 px-6 py-14 text-center">
          <p className="text-base font-semibold text-slate-900">
            {courses.length === 0
              ? 'No courses available yet'
              : 'No courses match your search'}
          </p>
          <p className="mt-1.5 text-sm text-slate-500">
            {courses.length === 0
              ? 'Create your first academic program so you can enroll students.'
              : 'Try clearing your search term or switching the department filter.'}
          </p>
          <button
            type="button"
            onClick={onAddCourse}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add course
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredCourses.map((course, index) => {
            const fillPct = Math.round((course.student_count / maxEnrolled) * 100);
            const isBlueAccent = index % 2 === 0;
            return (
              <article
                key={course.id}
                className="flex flex-col rounded-xl bg-white border border-slate-200 p-5 hover:border-slate-300 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                        isBlueAccent
                          ? 'bg-blue-50 text-blue-600'
                          : 'bg-purple-50 text-purple-600'
                      }`}
                    >
                      <BookOpen className="h-[18px] w-[18px]" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-slate-500">
                        {course.code}
                      </p>
                      <h3 className="text-[15px] font-semibold text-slate-900 truncate">
                        {course.name}
                      </h3>
                    </div>
                  </div>
                  <div className="inline-flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditCourse(course)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                      aria-label={`Edit ${course.name}`}
                      title="Edit course"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCourse(course)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                      aria-label={`Delete ${course.name}`}
                      title="Delete course"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-xs text-slate-500">
                  {course.department}
                  <span className="mx-2 text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="tabular-nums">
                    {course.duration_years}{' '}
                    {course.duration_years === 1 ? 'year' : 'years'}
                  </span>
                  <span className="mx-2 text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="tabular-nums">{course.credits} credits</span>
                </p>

                <p className="mt-3 text-sm text-slate-600 leading-relaxed flex-1">
                  {course.description || 'No description provided for this program.'}
                </p>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <Users className="h-3.5 w-3.5 text-slate-400" />
                      <strong className="font-semibold text-slate-900">
                        {course.student_count}
                      </strong>{' '}
                      enrolled ({course.active_student_count} active)
                    </span>
                    <button
                      type="button"
                      onClick={() => onViewCourseStudents(course.id)}
                      className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700 cursor-pointer whitespace-nowrap"
                    >
                      View
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        isBlueAccent ? 'bg-blue-600' : 'bg-purple-600'
                      }`}
                      style={{ width: `${fillPct}%` }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
