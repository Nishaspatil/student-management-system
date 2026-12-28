import { X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ApiError } from '../services/api';
import type { Course, CourseFormValues } from '../types';

interface CourseModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialCourse: Course | null;
  onClose: () => void;
  onSubmit: (values: CourseFormValues) => Promise<void>;
}

const COURSE_CODE_REGEX = /^[A-Za-z0-9\-_]{2,20}$/;

export function CourseModal({
  open,
  mode,
  initialCourse,
  onClose,
  onSubmit,
}: CourseModalProps) {
  const [values, setValues] = useState<CourseFormValues>({
    code: '',
    name: '',
    department: '',
    duration_years: 4,
    credits: 120,
    description: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setFormError(null);
    if (mode === 'edit' && initialCourse) {
      setValues({
        code: initialCourse.code,
        name: initialCourse.name,
        department: initialCourse.department,
        duration_years: initialCourse.duration_years,
        credits: initialCourse.credits,
        description: initialCourse.description || '',
      });
    } else {
      setValues({
        code: '',
        name: '',
        department: '',
        duration_years: 4,
        credits: 120,
        description: '',
      });
    }
  }, [open, mode, initialCourse]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const updateField = <K extends keyof CourseFormValues>(
    key: K,
    value: CourseFormValues[K]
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

  const validate = (): boolean => {
    const nextErrors: Record<string, string> = {};
    const code = values.code.trim();
    if (!code) {
      nextErrors.code = 'Course code is required.';
    } else if (!COURSE_CODE_REGEX.test(code)) {
      nextErrors.code = 'Use 2–20 letters, numbers, hyphens, or underscores.';
    }
    if (values.name.trim().length < 2) {
      nextErrors.name = 'Course name must be at least 2 characters.';
    }
    if (values.department.trim().length < 2) {
      nextErrors.department = 'Department is required.';
    }
    const duration = Number(values.duration_years);
    if (!Number.isInteger(duration) || duration < 1 || duration > 6) {
      nextErrors.duration_years = 'Duration must be between 1 and 6 years.';
    }
    const credits = Number(values.credits);
    if (!Number.isInteger(credits) || credits < 1 || credits > 300) {
      nextErrors.credits = 'Credits must be between 1 and 300.';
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
        code: values.code.trim().toUpperCase(),
        name: values.name.trim(),
        department: values.department.trim(),
        duration_years: Number(values.duration_years),
        credits: Number(values.credits),
        description: values.description.trim(),
      });
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.fieldErrors) setErrors(err.fieldErrors);
        setFormError(err.message);
      } else {
        setFormError('Unable to save course. Please try again.');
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
        : 'border-slate-300 focus:border-purple-600 focus:ring-purple-100'
    }`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="animate-modal-in w-full max-w-lg max-h-[90vh] flex flex-col rounded-xl bg-white border border-slate-200 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
          <div>
            <h2
              id="course-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              {mode === 'create' ? 'Add new course' : 'Edit course details'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Changes automatically sync with enrolled student records.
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="course-code"
                className="block text-sm font-medium text-slate-700"
              >
                Course code *
              </label>
              <input
                id="course-code"
                type="text"
                value={values.code}
                onChange={(e) => updateField('code', e.target.value)}
                placeholder="e.g. AI-302"
                className={`${getInputClass('code')} font-mono uppercase`}
                aria-invalid={Boolean(errors.code)}
              />
              {errors.code && (
                <p className="mt-1 text-xs text-rose-600">{errors.code}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="course-department"
                className="block text-sm font-medium text-slate-700"
              >
                Department *
              </label>
              <input
                id="course-department"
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

            <div className="sm:col-span-2">
              <label
                htmlFor="course-name"
                className="block text-sm font-medium text-slate-700"
              >
                Course name *
              </label>
              <input
                id="course-name"
                type="text"
                value={values.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="e.g. B.Sc. Artificial Intelligence"
                className={getInputClass('name')}
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && (
                <p className="mt-1 text-xs text-rose-600">{errors.name}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="course-duration"
                className="block text-sm font-medium text-slate-700"
              >
                Duration (years) *
              </label>
              <input
                id="course-duration"
                type="number"
                min={1}
                max={6}
                value={values.duration_years}
                onChange={(e) =>
                  updateField('duration_years', Number(e.target.value))
                }
                className={`${getInputClass('duration_years')} tabular-nums`}
                aria-invalid={Boolean(errors.duration_years)}
              />
              {errors.duration_years && (
                <p className="mt-1 text-xs text-rose-600">
                  {errors.duration_years}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="course-credits"
                className="block text-sm font-medium text-slate-700"
              >
                Total credits *
              </label>
              <input
                id="course-credits"
                type="number"
                min={1}
                max={300}
                value={values.credits}
                onChange={(e) => updateField('credits', Number(e.target.value))}
                className={`${getInputClass('credits')} tabular-nums`}
                aria-invalid={Boolean(errors.credits)}
              />
              {errors.credits && (
                <p className="mt-1 text-xs text-rose-600">{errors.credits}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="course-description"
                className="block text-sm font-medium text-slate-700"
              >
                Description
              </label>
              <textarea
                id="course-description"
                rows={3}
                value={values.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Brief overview of core subjects and program outcomes..."
                className={`${getInputClass('description')} resize-none`}
              />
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
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 transition-colors cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? 'Saving...'
                : mode === 'create'
                ? 'Add course'
                : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
