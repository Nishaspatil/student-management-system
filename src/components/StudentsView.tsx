import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { formatDisplayDate, getInitials } from '../services/api';
import type {
  Course,
  PaginationMeta,
  Student,
  StudentStatus,
} from '../types';

interface StudentsViewProps {
  students: Student[];
  courses: Course[];
  pagination: PaginationMeta;
  loading: boolean;
  error: string | null;
  search: string;
  courseFilter: string;
  yearFilter: string;
  statusFilter: string;
  sortBy: string;
  sortDir: 'asc' | 'desc';
  onSearchChange: (value: string) => void;
  onCourseFilterChange: (value: string) => void;
  onYearFilterChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onResetFilters: () => void;
  onSortChange: (column: string) => void;
  onPageChange: (page: number) => void;
  onLimitChange: (limit: number) => void;
  onRetry: () => void;
  onAddStudent: () => void;
  onViewStudent: (student: Student) => void;
  onEditStudent: (student: Student) => void;
  onDeleteStudent: (student: Student) => void;
  onExportCsv: () => void;
}

const STATUS_TEXT_CLASS: Record<StudentStatus, string> = {
  Active: 'text-emerald-700',
  Inactive: 'text-amber-700',
  Graduated: 'text-purple-700',
};

function getPageNumbers(current: number, total: number): number[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const start = Math.max(1, Math.min(current - 2, total - 4));
  return Array.from({ length: 5 }, (_, idx) => start + idx);
}

export function StudentsView({
  students,
  courses,
  pagination,
  loading,
  error,
  search,
  courseFilter,
  yearFilter,
  statusFilter,
  sortBy,
  sortDir,
  onSearchChange,
  onCourseFilterChange,
  onYearFilterChange,
  onStatusFilterChange,
  onResetFilters,
  onSortChange,
  onPageChange,
  onLimitChange,
  onRetry,
  onAddStudent,
  onViewStudent,
  onEditStudent,
  onDeleteStudent,
  onExportCsv,
}: StudentsViewProps) {
  const hasFilters =
    search.trim() !== '' ||
    courseFilter !== 'all' ||
    yearFilter !== 'all' ||
    statusFilter !== 'all';

  const startItem =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endItem = Math.min(
    pagination.page * pagination.limit,
    pagination.total
  );
  const pageNumbers = getPageNumbers(pagination.page, pagination.totalPages);

  const renderSortButton = (column: string, label: string) => {
    const active = sortBy === column;
    return (
      <button
        type="button"
        onClick={() => onSortChange(column)}
        className={`inline-flex items-center gap-1 font-medium hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap ${
          active ? 'text-blue-700' : 'text-slate-500'
        }`}
        aria-label={`Sort by ${label} (${active && sortDir === 'asc' ? 'descending' : 'ascending'})`}
      >
        <span>{label}</span>
        <ArrowUpDown
          className={`h-3 w-3 ${active ? 'text-blue-600' : 'text-slate-400'}`}
        />
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* Search & filter bar */}
      <div className="rounded-xl bg-white border border-slate-200 p-4">
        <div className="flex flex-col xl:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search
              className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search by student name, ID, email, or department..."
              aria-label="Search students by name or ID"
              className="w-full rounded-lg border border-slate-300 bg-white pl-10 pr-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={courseFilter}
              onChange={(e) => onCourseFilterChange(e.target.value)}
              aria-label="Filter by course"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100 min-w-[160px]"
            >
              <option value="all">All courses</option>
              {courses.map((course) => (
                <option key={course.id} value={String(course.id)}>
                  {course.name}
                </option>
              ))}
            </select>

            <select
              value={yearFilter}
              onChange={(e) => onYearFilterChange(e.target.value)}
              aria-label="Filter by year"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="all">All years</option>
              {[1, 2, 3, 4, 5, 6].map((year) => (
                <option key={year} value={String(year)}>
                  Year {year}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => onStatusFilterChange(e.target.value)}
              aria-label="Filter by status"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              <option value="all">All statuses</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Graduated">Graduated</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}

            <button
              type="button"
              onClick={onExportCsv}
              disabled={pagination.total === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <Download className="h-4 w-4 text-slate-500" />
              Export CSV
            </button>
          </div>
        </div>
      </div>

      {/* Data table card */}
      <div className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        {error ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-slate-900">
              Could not load students
            </p>
            <p className="mt-1 text-sm text-slate-600">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Try again
            </button>
          </div>
        ) : loading && students.length === 0 ? (
          <div className="p-5 space-y-3" aria-busy="true" aria-label="Loading students">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="h-12 rounded-lg bg-slate-100 animate-pulse"
              />
            ))}
          </div>
        ) : students.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-base font-semibold text-slate-900">
              {hasFilters ? 'No matching students found' : 'No students added yet'}
            </p>
            <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
              {hasFilters
                ? 'Try adjusting your search query, course, year, or status filter.'
                : 'Start building your student directory by adding your first student record.'}
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              {hasFilters ? (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  Clear filters
                </button>
              ) : null}
              <button
                type="button"
                onClick={onAddStudent}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add student
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop / tablet table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 px-5">
                      {renderSortButton('full_name', 'Student')}
                    </th>
                    <th className="py-3 px-4">
                      {renderSortButton('student_id', 'Student ID')}
                    </th>
                    <th className="py-3 px-4">
                      {renderSortButton('course', 'Course & Dept')}
                    </th>
                    <th className="py-3 px-4">
                      {renderSortButton('year_of_study', 'Year')}
                    </th>
                    <th className="py-3 px-4">
                      {renderSortButton('date_of_admission', 'Admitted')}
                    </th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody
                  className={`divide-y divide-slate-100 text-sm transition-opacity ${
                    loading ? 'opacity-60' : 'opacity-100'
                  }`}
                >
                  {students.map((student, index) => (
                    <tr
                      key={student.id}
                      className="hover:bg-slate-50/90 transition-colors"
                    >
                      <td className="py-3 px-5">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                              index % 2 === 0
                                ? 'bg-blue-50 text-blue-700'
                                : 'bg-purple-50 text-purple-700'
                            }`}
                          >
                            {getInitials(student.full_name)}
                          </span>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onViewStudent(student)}
                              className="font-medium text-slate-900 hover:text-blue-700 truncate block max-w-[210px] text-left cursor-pointer"
                            >
                              {student.full_name}
                            </button>
                            <p className="text-xs text-slate-500 truncate max-w-[210px]">
                              {student.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap tabular-nums">
                        {student.student_id}
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-slate-800 whitespace-nowrap">
                          {student.course}
                        </p>
                        <p className="text-xs text-slate-500 whitespace-nowrap">
                          {student.department}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap tabular-nums">
                        Year {student.year_of_study}
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap tabular-nums">
                        {formatDisplayDate(student.date_of_admission)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${STATUS_TEXT_CLASS[student.status]}`}
                        >
                          {student.status}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onViewStudent(student)}
                            className="p-2 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                            aria-label={`View ${student.full_name}`}
                            title="View profile"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditStudent(student)}
                            className="p-2 rounded-lg text-slate-500 hover:text-purple-700 hover:bg-purple-50 transition-colors cursor-pointer"
                            aria-label={`Edit ${student.full_name}`}
                            title="Edit student"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteStudent(student)}
                            className="p-2 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                            aria-label={`Delete ${student.full_name}`}
                            title="Delete student"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile card list */}
            <div className="md:hidden divide-y divide-slate-100">
              {students.map((student, index) => (
                <div key={student.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                          index % 2 === 0
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-purple-50 text-purple-700'
                        }`}
                      >
                        {getInitials(student.full_name)}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-slate-900 truncate">
                          {student.full_name}
                        </p>
                        <p className="text-xs font-mono text-slate-500 tabular-nums">
                          {student.student_id}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-semibold shrink-0 ${STATUS_TEXT_CLASS[student.status]}`}
                    >
                      {student.status}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 space-y-1">
                    <p className="truncate">{student.email}</p>
                    <p>
                      {student.course}
                      <span className="mx-1.5 text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      Year {student.year_of_study}
                      <span className="mx-1.5 text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      {formatDisplayDate(student.date_of_admission)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onViewStudent(student)}
                      className="flex-1 py-2 px-3 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer"
                    >
                      View
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditStudent(student)}
                      className="flex-1 py-2 px-3 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-100 rounded-lg hover:bg-blue-100 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteStudent(student)}
                      className="py-2 px-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-100 rounded-lg hover:bg-rose-100 cursor-pointer"
                      aria-label={`Delete ${student.full_name}`}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination footer */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-200 bg-slate-50/50">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 tabular-nums">
                <span>
                  Showing <strong className="font-semibold text-slate-900">{startItem}</strong>–
                  <strong className="font-semibold text-slate-900">{endItem}</strong> of{' '}
                  <strong className="font-semibold text-slate-900">{pagination.total}</strong>{' '}
                  students
                </span>
                <label className="inline-flex items-center gap-1.5 text-slate-500">
                  <span>Rows:</span>
                  <select
                    value={pagination.limit}
                    onChange={(e) => onLimitChange(Number(e.target.value))}
                    className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 focus:border-blue-600 focus:outline-none"
                    aria-label="Rows per page"
                  >
                    <option value={8}>8</option>
                    <option value={12}>12</option>
                    <option value={25}>25</option>
                  </select>
                </label>
              </div>

              <nav
                aria-label="Student pagination"
                className="flex items-center gap-1"
              >
                <button
                  type="button"
                  onClick={() => onPageChange(pagination.page - 1)}
                  disabled={pagination.page <= 1}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>

                {pageNumbers.map((pageNum) => {
                  const isCurrent = pageNum === pagination.page;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => onPageChange(pageNum)}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={`min-w-[32px] h-8 px-2 text-xs font-medium rounded-lg transition-colors tabular-nums cursor-pointer ${
                        isCurrent
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-700 hover:bg-slate-200/70'
                      }`}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => onPageChange(pagination.page + 1)}
                  disabled={pagination.page >= pagination.totalPages}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </nav>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
