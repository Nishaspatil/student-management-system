import type {
  Course,
  CourseFormValues,
  DashboardData,
  Student,
  StudentFormValues,
  StudentListResponse,
  StudentQueryParams,
} from '../types';

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options?.headers ?? {}),
    },
  });

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    const message =
      (payload && typeof payload.error === 'string' && payload.error) ||
      `Request failed with status ${response.status}.`;
    const fieldErrors =
      payload && payload.fieldErrors && typeof payload.fieldErrors === 'object'
        ? (payload.fieldErrors as Record<string, string>)
        : undefined;
    throw new ApiError(message, response.status, fieldErrors);
  }

  return payload as T;
}

export async function fetchDashboard(): Promise<DashboardData> {
  return request<DashboardData>('/api/dashboard');
}

export async function fetchCourses(params?: {
  search?: string;
  department?: string;
}): Promise<Course[]> {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.department && params.department !== 'all') {
    query.set('department', params.department);
  }
  const suffix = query.toString() ? `?${query.toString()}` : '';
  const res = await request<{ data: Course[] }>(`/api/courses${suffix}`);
  return res.data;
}

export async function createCourse(
  values: CourseFormValues
): Promise<{ message: string; data: Course }> {
  return request<{ message: string; data: Course }>('/api/courses', {
    method: 'POST',
    body: JSON.stringify(values),
  });
}

export async function updateCourse(
  id: number,
  values: CourseFormValues
): Promise<{ message: string; data: Course }> {
  return request<{ message: string; data: Course }>(`/api/courses/${id}`, {
    method: 'PUT',
    body: JSON.stringify(values),
  });
}

export async function deleteCourse(id: number): Promise<{ message: string }> {
  return request<{ message: string }>(`/api/courses/${id}`, {
    method: 'DELETE',
  });
}

export async function fetchStudents(
  params: StudentQueryParams
): Promise<StudentListResponse> {
  const query = new URLSearchParams();
  if (params.search) query.set('search', params.search);
  if (params.courseId && params.courseId !== 'all') query.set('courseId', params.courseId);
  if (params.year && params.year !== 'all') query.set('year', params.year);
  if (params.status && params.status !== 'all') query.set('status', params.status);
  if (params.page) query.set('page', String(params.page));
  if (params.limit) query.set('limit', String(params.limit));
  if (params.sortBy) query.set('sortBy', params.sortBy);
  if (params.sortDir) query.set('sortDir', params.sortDir);

  const suffix = query.toString() ? `?${query.toString()}` : '';
  return request<StudentListResponse>(`/api/students${suffix}`);
}

export async function createStudent(
  values: StudentFormValues
): Promise<{ message: string; data: Student }> {
  return request<{ message: string; data: Student }>('/api/students', {
    method: 'POST',
    body: JSON.stringify(values),
  });
}

export async function updateStudent(
  id: number,
  values: StudentFormValues
): Promise<{ message: string; data: Student }> {
  return request<{ message: string; data: Student }>(`/api/students/${id}`, {
    method: 'PUT',
    body: JSON.stringify(values),
  });
}

export async function deleteStudent(id: number): Promise<{ message: string }> {
  return request<{ message: string }>(`/api/students/${id}`, {
    method: 'DELETE',
  });
}

// Neutralize spreadsheet formula prefixes before escaping CSV cells
function escapeCsvCell(value: string | number | null | undefined): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportStudentsToCsv(students: Student[]): void {
  const headers = [
    'Student ID',
    'Full Name',
    'Email',
    'Phone',
    'Department',
    'Course',
    'Year of Study',
    'Date of Admission',
    'Status',
  ];

  const rows = students.map((s) => [
    s.student_id,
    s.full_name,
    s.email,
    s.phone,
    s.department,
    s.course,
    `Year ${s.year_of_study}`,
    s.date_of_admission,
    s.status,
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `students_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  const date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
