import {
  BookOpen,
  Building2,
  Calendar,
  Mail,
  Pencil,
  Phone,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect } from 'react';
import { formatDisplayDate, getInitials } from '../services/api';
import type { Student, StudentStatus } from '../types';

interface StudentDetailDrawerProps {
  student: Student | null;
  onClose: () => void;
  onEdit: (student: Student) => void;
  onDelete: (student: Student) => void;
}

const STATUS_TEXT_CLASS: Record<StudentStatus, string> = {
  Active: 'text-emerald-700',
  Inactive: 'text-amber-700',
  Graduated: 'text-purple-700',
};

export function StudentDetailDrawer({
  student,
  onClose,
  onEdit,
  onDelete,
}: StudentDetailDrawerProps) {
  useEffect(() => {
    if (!student) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [student, onClose]);

  if (!student) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="student-drawer-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md h-full bg-white shadow-2xl border-l border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 shrink-0">
          <h2
            id="student-drawer-title"
            className="text-base font-semibold text-slate-900"
          >
            Student profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors cursor-pointer"
            aria-label="Close profile drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-purple-600 text-white font-display text-lg font-bold">
              {getInitials(student.full_name)}
            </span>
            <div className="min-w-0">
              <h3 className="text-lg font-semibold text-slate-900 truncate">
                {student.full_name}
              </h3>
              <p className="text-xs text-slate-500 font-mono mt-0.5 tabular-nums">
                {student.student_id}
                <span className="mx-2 text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className={`font-sans font-semibold ${STATUS_TEXT_CLASS[student.status]}`}>
                  {student.status}
                </span>
              </p>
            </div>
          </div>

          <dl className="mt-8 divide-y divide-slate-100 text-sm">
            <div className="py-3.5 flex items-start gap-3">
              <Mail className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
              <div className="min-w-0">
                <dt className="text-xs text-slate-500">Email address</dt>
                <dd className="text-slate-900 font-medium break-all mt-0.5">
                  {student.email}
                </dd>
              </div>
            </div>
            <div className="py-3.5 flex items-start gap-3">
              <Phone className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <dt className="text-xs text-slate-500">Phone number</dt>
                <dd className="text-slate-900 font-medium font-mono text-[13px] mt-0.5 tabular-nums">
                  {student.phone}
                </dd>
              </div>
            </div>
            <div className="py-3.5 flex items-start gap-3">
              <BookOpen className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <dt className="text-xs text-slate-500">Course & year</dt>
                <dd className="text-slate-900 font-medium mt-0.5">
                  {student.course}
                </dd>
                <dd className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {student.course_code ? `${student.course_code} · ` : ''}Year{' '}
                  {student.year_of_study} of study
                </dd>
              </div>
            </div>
            <div className="py-3.5 flex items-start gap-3">
              <Building2 className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <dt className="text-xs text-slate-500">Department</dt>
                <dd className="text-slate-900 font-medium mt-0.5">
                  {student.department}
                </dd>
              </div>
            </div>
            <div className="py-3.5 flex items-start gap-3">
              <Calendar className="h-4 w-4 text-slate-400 mt-0.5 shrink-0" />
              <div>
                <dt className="text-xs text-slate-500">Date of admission</dt>
                <dd className="text-slate-900 font-medium mt-0.5 tabular-nums">
                  {formatDisplayDate(student.date_of_admission)}
                </dd>
              </div>
            </div>
          </dl>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 flex items-center gap-3 shrink-0 bg-slate-50/70">
          <button
            type="button"
            onClick={() => onEdit(student)}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
          >
            <Pencil className="h-4 w-4" />
            Edit student
          </button>
          <button
            type="button"
            onClick={() => onDelete(student)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-rose-700 bg-white border border-rose-200 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
