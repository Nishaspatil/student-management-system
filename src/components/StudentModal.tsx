import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../services/api';
import type { Course, Student, StudentFormValues, StudentStatus } from '../types';

interface StudentModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialStudent: Student | null;
  courses: Course[];
  suggestedStudentId: string;
  onClose: () => void;
  onSubmit: (values: StudentFormValues) => Promise<void>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+()\-.\s0-9]{7,25}$/;
const STUDENT_ID_REGEX = /^[A-Za-z0-9\-_]{3,30}$/;

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function StudentModal({
  open,
  mode,
  initialStudent,
  courses,
  suggestedStudentId,
  onClose,
  onSubmit,
}: StudentModalProps) {
  const [values, setValues] = useState<StudentFormValues>({
    student_id: '',
    full_name: '',
    email: '',
    phone: '',
    department: '',
    course_id: '',
    year_of_study: 1,
    date_of_admission: getTodayIso(),
    status: 'Active',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setFormError(null);
    if (mode === 'edit' && initialStudent) {
      setValues({
        student_id: initialStudent.student_id,
        full_name: initialStudent.full_name,
        email: initialStudent.email,
        phone: initialStudent.phone,
        department: initialStudent.department,
        course_id: initialStudent.course_id,
        year_of_study: initialStudent.year_of_study,
        date_of_admission: initialStudent.date_of_admission,
        status: initialStudent.status,
      });
    } else {
      const defaultCourse = courses[0];
      setValues({
        student_id: suggestedStudentId,
        full_name: '',
        email: '',
        phone: '',
        department: defaultCourse ? defaultCourse.department : '',
        course_id: defaultCourse ? defaultCourse.id : '',
        year_of_study: 1,
        date_of_admission: getTodayIso(),
        status: 'Active',
      });
    }
  }, [open, mode, initialStudent, courses, suggestedStudentId]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const updateField = <K extends keyof StudentFormValues>(
    key: K,
    value: StudentFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (formError) setFormError(null);
  };

  const handleCourseChange = (courseIdValue: string) => {
    if (!courseIdValue) {
      updateField('course_id', '');
      return;
    }
    const parsedId = Number(courseIdValue);
    const matched = courses.find((c) => c.id === parsedId);
    setValues((prev) => ({
      ...prev,
      course_id: parsedId,
      department: matched ? matched.department : prev.department,
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.course_id;
      if (matched) delete next.department;
      return next;
    });
  };

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};

    const trimmedId = values.student_id.trim();
    if (!trimmedId) {
      nextErrors.student_id = 'Student ID is required.';
    } else if (!STUDENT_ID_REGEX.test(trimmedId)) {
      nextErrors.student_id = 'Use 3–30 letters, numbers, hyphens, or underscores.';
    }

    if (values.full_name.trim().length < 2) {
      nextErrors.full_name = 'Full name must be at least 2 characters.';
    }

    const trimmedEmail = values.email.trim();
    if (!trimmedEmail) {
      nextErrors.email = 'Email address is required.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    const trimmedPhone = values.phone.trim();
    if (!trimmedPhone) {
      nextErrors.phone = 'Phone number is required.';
    } else if (!PHONE_REGEX.test(trimmedPhone)) {
      nextErrors.phone = 'Please enter a valid phone number.';
    }

    if (!values.course_id) {
      nextErrors.course_id = 'Please select a course.';
    }

    if (values.department.trim().length < 2) {
      nextErrors.department = 'Department is required.';
    }

    if (
      !Number.isInteger(Number(values.year_of_study)) ||
      Number(values.year_of_study) < 1 ||
      Number(values.year_of_study) > 6
    ) {
      nextErrors.year_of_study = 'Select a valid year of study (1–6).';
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date_of_admission)) {
      nextErrors.date_of_admission = 'Please select a valid admission date.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setFormError(null);
    try {
      await onSubmit({
        ...values,
        student_id: values.student_id.trim().toUpperCase(),
        full_name: values.full_name.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.trim(),
        department: values.department.trim(),
        year_of_study: Number(values.year_of_study),
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) setErrors(err.fieldErrors);
        setFormError(err.message);
      } else {
        setFormError('Unable to save student record. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const inputBase =
    'mt-1.5 w-full rounded-lg border px-3.5 py-2.5 text-sm text-slate-900 bg-white placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2';

  const getInputClass = (field: string) =>
    `${inputBase} ${
      errors[field]
        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-100'
        : 'border-slate-300 focus:border-blue-600 focus:ring-blue-100'
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="animate-modal-in w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl bg-white border border-slate-200 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
          <div>
            <h2
              id="student-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              {mode === 'create' ? 'Add new student' : 'Edit student record'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              All fields marked with * are required.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5" noValidate>
          {formError && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {formError}
            </div>
          )}

          {courses.length === 0 && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              No courses exist yet. Please add at least one course before enrolling a student.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="student-id"
                className="block text-sm font-medium text-slate-700"
              >
                Student ID *
              </label>
              <input
                id="student-id"
                type="text"
                value={values.student_id}
                onChange={(e) => updateField('student_id', e.target.value)}
                placeholder="STU-2026-019"
                className={`${getInputClass('student_id')} font-mono uppercase`}
                aria-invalid={Boolean(errors.student_id)}
              />
              {errors.student_id && (
                <p className="mt-1 text-xs text-rose-600">{errors.student_id}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="student-full-name"
                className="block text-sm font-medium text-slate-700"
              >
                Full name *
              </label>
              <input
                id="student-full-name"
                type="text"
                value={values.full_name}
                onChange={(e) => updateField('full_name', e.target.value)}
                placeholder="e.g. Jordan Rivera"
                className={getInputClass('full_name')}
                aria-invalid={Boolean(errors.full_name)}
              />
              {errors.full_name && (
                <p className="mt-1 text-xs text-rose-600">{errors.full_name}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="student-email"
                className="block text-sm font-medium text-slate-700"
              >
                Email address *
              </label>
              <input
                id="student-email"
                type="email"
                value={values.email}
                onChange={(e) => updateField('email', e.target.value)}
                placeholder="jordan.rivera@campus.edu"
                className={getInputClass('email')}
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-rose-600">{errors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="student-phone"
                className="block text-sm font-medium text-slate-700"
              >
                Phone number *
              </label>
              <input
                id="student-phone"
                type="tel"
                value={values.phone}
                onChange={(e) => updateField('phone', e.target.value)}
                placeholder="+1 (555) 234-5678"
                className={getInputClass('phone')}
                aria-invalid={Boolean(errors.phone)}
              />
              {errors.phone && (
                <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="student-course"
                className="block text-sm font-medium text-slate-700"
              >
                Course *
              </label>
              <select
                id="student-course"
                value={values.course_id}
                onChange={(e) => handleCourseChange(e.target.value)}
                className={getInputClass('course_id')}
                aria-invalid={Boolean(errors.course_id)}
              >
                <option value="">Select a course</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name} ({course.code})
                  </option>
                ))}
              </select>
              {errors.course_id && (
                <p className="mt-1 text-xs text-rose-600">{errors.course_id}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="student-department"
                className="block text-sm font-medium text-slate-700"
              >
                Department *
              </label>
              <input
                id="student-department"
                type="text"
                value={values.department}
                onChange={(e) => updateField('department', e.target.value)}
                placeholder="e.g. Computer Science"
                className={getInputClass('department')}
                aria-invalid={Boolean(errors.department)}
              />
              {errors.department && (
                <p className="mt-1 text-xs text-rose-600">{errors.department}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="student-year"
                className="block text-sm font-medium text-slate-700"
              >
                Year of study *
              </label>
              <select
                id="student-year"
                value={values.year_of_study}
                onChange={(e) => updateField('year_of_study', Number(e.target.value))}
                className={getInputClass('year_of_study')}
                aria-invalid={Boolean(errors.year_of_study)}
              >
                {[1, 2, 3, 4, 5, 6].map((year) => (
                  <option key={year} value={year}>
                    Year {year}
                  </option>
                ))}
              </select>
              {errors.year_of_study && (
                <p className="mt-1 text-xs text-rose-600">{errors.year_of_study}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="student-admission"
                className="block text-sm font-medium text-slate-700"
              >
                Date of admission *
              </label>
              <input
                id="student-admission"
                type="date"
                value={values.date_of_admission}
                onChange={(e) => updateField('date_of_admission', e.target.value)}
                className={getInputClass('date_of_admission')}
                aria-invalid={Boolean(errors.date_of_admission)}
              />
              {errors.date_of_admission && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.date_of_admission}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="student-status"
                className="block text-sm font-medium text-slate-700"
              >
                Enrollment status
              </label>
              <select
                id="student-status"
                value={values.status}
                onChange={(e) =>
                  updateField('status', e.target.value as StudentStatus)
                }
                className={getInputClass('status')}
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Graduated">Graduated</option>
              </select>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || courses.length === 0}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? 'Saving...'
                : mode === 'create'
                ? 'Add student'
                : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
