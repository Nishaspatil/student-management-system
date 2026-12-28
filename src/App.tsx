import { Menu, Plus } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { CourseModal } from './components/CourseModal';
import { CoursesView } from './components/CoursesView';
import { DashboardView } from './components/DashboardView';
import { Sidebar } from './components/Sidebar';
import { StudentDetailDrawer } from './components/StudentDetailDrawer';
import { StudentModal } from './components/StudentModal';
import { StudentsView } from './components/StudentsView';
import { ToastContainer } from './components/Toast';
import {
  ApiError,
  createCourse,
  createStudent,
  deleteCourse,
  deleteStudent,
  exportStudentsToCsv,
  fetchCourses,
  fetchDashboard,
  fetchStudents,
  updateCourse,
  updateStudent,
} from './services/api';
import type {
  ActiveView,
  Course,
  CourseFormValues,
  DashboardData,
  PaginationMeta,
  Student,
  StudentFormValues,
  ToastMessage,
} from './types';

const DEFAULT_PAGINATION: PaginationMeta = {
  page: 1,
  limit: 8,
  total: 0,
  totalPages: 1,
};

const VIEW_HEADERS: Record<ActiveView, { title: string; ctaLabel: string }> = {
  dashboard: { title: 'Dashboard', ctaLabel: 'Add student' },
  students: { title: 'Students', ctaLabel: 'Add student' },
  courses: { title: 'Courses', ctaLabel: 'Add course' },
};

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Dashboard state
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  // Courses state
  const [courses, setCourses] = useState<Course[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [coursesError, setCoursesError] = useState<string | null>(null);

  // Students table & filters state
  const [students, setStudents] = useState<Student[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>(DEFAULT_PAGINATION);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentsError, setStudentsError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(8);

  // Modals & drawers
  const [studentModalOpen, setStudentModalOpen] = useState(false);
  const [studentModalMode, setStudentModalMode] = useState<'create' | 'edit'>('create');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [viewingStudent, setViewingStudent] = useState<Student | null>(null);

  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [courseModalMode, setCourseModalMode] = useState<'create' | 'edit'>('create');
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<
    { type: 'student'; item: Student } | { type: 'course'; item: Course } | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastSeq = useRef(0);

  const pushToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = ++toastSeq.current;
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Debounce search query so typing feels smooth without spamming the API
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadDashboard = useCallback(async () => {
    setDashboardLoading(true);
    setDashboardError(null);
    try {
      const result = await fetchDashboard();
      setDashboard(result);
    } catch (err) {
      setDashboardError(
        err instanceof ApiError
          ? err.message
          : 'Could not reach the backend server.'
      );
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  const loadCourses = useCallback(async () => {
    setCoursesLoading(true);
    setCoursesError(null);
    try {
      const result = await fetchCourses();
      setCourses(result);
    } catch (err) {
      setCoursesError(
        err instanceof ApiError
          ? err.message
          : 'Could not load courses from the backend server.'
      );
    } finally {
      setCoursesLoading(false);
    }
  }, []);

  const loadStudents = useCallback(async () => {
    setStudentsLoading(true);
    setStudentsError(null);
    try {
      const result = await fetchStudents({
        search: debouncedSearch,
        courseId: courseFilter,
        year: yearFilter,
        status: statusFilter,
        page,
        limit,
        sortBy,
        sortDir,
      });
      setStudents(result.data);
      setPagination(result.pagination);
      if (result.pagination.page !== page) {
        setPage(result.pagination.page);
      }
    } catch (err) {
      setStudentsError(
        err instanceof ApiError
          ? err.message
          : 'Could not load students from the backend server.'
      );
    } finally {
      setStudentsLoading(false);
    }
  }, [debouncedSearch, courseFilter, yearFilter, statusFilter, page, limit, sortBy, sortDir]);

  // Initial boot load
  useEffect(() => {
    void loadDashboard();
    void loadCourses();
  }, [loadDashboard, loadCourses]);

  // Reload students whenever filters, pagination, or sorting change
  useEffect(() => {
    void loadStudents();
  }, [loadStudents]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadDashboard(), loadCourses(), loadStudents()]);
  }, [loadDashboard, loadCourses, loadStudents]);

  // Suggest next sequential Student ID for convenience
  const suggestedStudentId = useMemo(() => {
    const year = new Date().getFullYear();
    const totalCount = dashboard?.summary.totalStudents ?? students.length;
    const nextNum = String(totalCount + 1).padStart(3, '0');
    return `STU-${year}-${nextNum}`;
  }, [dashboard, students.length]);

  const openCreateStudent = () => {
    setStudentModalMode('create');
    setEditingStudent(null);
    setStudentModalOpen(true);
  };

  const openEditStudent = (student: Student) => {
    setViewingStudent(null);
    setStudentModalMode('edit');
    setEditingStudent(student);
    setStudentModalOpen(true);
  };

  const openCreateCourse = () => {
    setCourseModalMode('create');
    setEditingCourse(null);
    setCourseModalOpen(true);
  };

  const openEditCourse = (course: Course) => {
    setCourseModalMode('edit');
    setEditingCourse(course);
    setCourseModalOpen(true);
  };

  const handleStudentSubmit = async (values: StudentFormValues) => {
    if (studentModalMode === 'create') {
      const res = await createStudent(values);
      pushToast('success', res.message);
    } else if (editingStudent) {
      const res = await updateStudent(editingStudent.id, values);
      pushToast('success', res.message);
    }
    await refreshAll();
  };

  const handleCourseSubmit = async (values: CourseFormValues) => {
    if (courseModalMode === 'create') {
      const res = await createCourse(values);
      pushToast('success', res.message);
    } else if (editingCourse) {
      const res = await updateCourse(editingCourse.id, values);
      pushToast('success', res.message);
    }
    await refreshAll();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'student') {
        const res = await deleteStudent(deleteTarget.item.id);
        pushToast('success', res.message);
        if (viewingStudent?.id === deleteTarget.item.id) {
          setViewingStudent(null);
        }
      } else {
        const res = await deleteCourse(deleteTarget.item.id);
        pushToast('success', res.message);
        if (courseFilter === String(deleteTarget.item.id)) {
          setCourseFilter('all');
        }
      }
      setDeleteTarget(null);
      await refreshAll();
    } catch (err) {
      pushToast(
        'error',
        err instanceof ApiError
          ? err.message
          : 'Unable to delete the selected record.'
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await fetchStudents({
        search: debouncedSearch,
        courseId: courseFilter,
        year: yearFilter,
        status: statusFilter,
        page: 1,
        limit: 100,
        sortBy,
        sortDir,
      });
      if (res.data.length === 0) {
        pushToast('error', 'No student records match the current filters.');
        return;
      }
      exportStudentsToCsv(res.data);
      pushToast('success', `Exported ${res.data.length} student records to CSV.`);
    } catch {
      pushToast('error', 'Unable to export student records.');
    }
  };

  const handleSortChange = (column: string) => {
    if (sortBy === column) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortDir('asc');
    }
    setPage(1);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCourseFilter('all');
    setYearFilter('all');
    setStatusFilter('all');
    setPage(1);
  };

  const handleViewCourseStudents = (courseId: number) => {
    setSearchInput('');
    setDebouncedSearch('');
    setYearFilter('all');
    setStatusFilter('all');
    setCourseFilter(String(courseId));
    setPage(1);
    setActiveView('students');
  };

  const headerInfo = VIEW_HEADERS[activeView];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeView={activeView}
        mobileOpen={mobileMenuOpen}
        onSelectView={setActiveView}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onQuickAddStudent={openCreateStudent}
        onQuickAddCourse={openCreateCourse}
      />

      <div className="lg:pl-64 flex flex-col min-h-screen">
        {/* Clean single-row top header */}
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900 truncate">
              {headerInfo.title}
            </h1>
          </div>

          <button
            type="button"
            onClick={activeView === 'courses' ? openCreateCourse : openCreateStudent}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'courses'
                ? 'bg-purple-600 hover:bg-purple-700'
                : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            <Plus className="h-4 w-4" />
            <span>{headerInfo.ctaLabel}</span>
          </button>
        </header>

        {/* Main workspace viewport */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeView === 'dashboard' && (
            <DashboardView
              data={dashboard}
              loading={dashboardLoading}
              error={dashboardError}
              onRetry={() => void loadDashboard()}
              onViewAllStudents={() => setActiveView('students')}
              onViewCourses={() => setActiveView('courses')}
              onSelectStudent={(student) => setViewingStudent(student)}
              onAddStudent={openCreateStudent}
            />
          )}

          {activeView === 'students' && (
            <StudentsView
              students={students}
              courses={courses}
              pagination={pagination}
              loading={studentsLoading}
              error={studentsError}
              search={searchInput}
              courseFilter={courseFilter}
              yearFilter={yearFilter}
              statusFilter={statusFilter}
              sortBy={sortBy}
              sortDir={sortDir}
              onSearchChange={setSearchInput}
              onCourseFilterChange={(val) => {
                setCourseFilter(val);
                setPage(1);
              }}
              onYearFilterChange={(val) => {
                setYearFilter(val);
                setPage(1);
              }}
              onStatusFilterChange={(val) => {
                setStatusFilter(val);
                setPage(1);
              }}
              onResetFilters={handleResetFilters}
              onSortChange={handleSortChange}
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
              onRetry={() => void loadStudents()}
              onAddStudent={openCreateStudent}
              onViewStudent={(student) => setViewingStudent(student)}
              onEditStudent={openEditStudent}
              onDeleteStudent={(student) =>
                setDeleteTarget({ type: 'student', item: student })
              }
              onExportCsv={() => void handleExportCsv()}
            />
          )}

          {activeView === 'courses' && (
            <CoursesView
              courses={courses}
              loading={coursesLoading}
              error={coursesError}
              onRetry={() => void loadCourses()}
              onAddCourse={openCreateCourse}
              onEditCourse={openEditCourse}
              onDeleteCourse={(course) =>
                setDeleteTarget({ type: 'course', item: course })
              }
              onViewCourseStudents={handleViewCourseStudents}
            />
          )}
        </main>
      </div>

      {/* Modals & drawers */}
      <StudentModal
        open={studentModalOpen}
        mode={studentModalMode}
        initialStudent={editingStudent}
        courses={courses}
        suggestedStudentId={suggestedStudentId}
        onClose={() => setStudentModalOpen(false)}
        onSubmit={handleStudentSubmit}
      />

      <CourseModal
        open={courseModalOpen}
        mode={courseModalMode}
        initialCourse={editingCourse}
        onClose={() => setCourseModalOpen(false)}
        onSubmit={handleCourseSubmit}
      />

      <StudentDetailDrawer
        student={viewingStudent}
        onClose={() => setViewingStudent(null)}
        onEdit={openEditStudent}
        onDelete={(student) => setDeleteTarget({ type: 'student', item: student })}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.type === 'student'
            ? 'Delete student record?'
            : 'Delete course?'
        }
        description={
          deleteTarget?.type === 'student'
            ? `Are you sure you want to permanently delete "${deleteTarget.item.full_name}" (${deleteTarget.item.student_id}) from the database? This action cannot be undone.`
            : deleteTarget?.type === 'course'
            ? `Are you sure you want to delete "${deleteTarget.item.name}" (${deleteTarget.item.code})? Courses with enrolled students cannot be deleted until students are reassigned.`
            : ''
        }
        confirmLabel={
          deleteTarget?.type === 'student' ? 'Delete student' : 'Delete course'
        }
        isSubmitting={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
