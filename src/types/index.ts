export type StudentStatus = 'Active' | 'Inactive' | 'Graduated';

export type ActiveView = 'dashboard' | 'students' | 'courses';

export interface Course {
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

export interface Student {
  id: number;
  student_id: string;
  full_name: string;
  email: string;
  phone: string;
  department: string;
  course_id: number;
  course: string;
  course_code?: string | null;
  year_of_study: number;
  date_of_admission: string;
  status: StudentStatus;
  created_at: string;
  updated_at: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface StudentListResponse {
  data: Student[];
  pagination: PaginationMeta;
}

export interface DashboardSummary {
  totalStudents: number;
  activeStudents: number;
  inactiveStudents: number;
  graduatedStudents: number;
  totalCourses: number;
  totalDepartments: number;
}

export interface CourseStat {
  id: number;
  code: string;
  name: string;
  department: string;
  total: number;
  active: number;
}

export interface YearStat {
  year: number;
  label: string;
  total: number;
  active: number;
}

export interface DashboardData {
  summary: DashboardSummary;
  recentStudents: Student[];
  studentsByCourse: CourseStat[];
  studentsByYear: YearStat[];
}

export interface StudentFormValues {
  student_id: string;
  full_name: string;
  email: string;
  phone: string;
  department: string;
  course_id: number | '';
  year_of_study: number;
  date_of_admission: string;
  status: StudentStatus;
}

export interface CourseFormValues {
  code: string;
  name: string;
  department: string;
  duration_years: number;
  credits: number;
  description: string;
}

export interface StudentQueryParams {
  search?: string;
  courseId?: string;
  year?: string;
  status?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  text: string;
}
