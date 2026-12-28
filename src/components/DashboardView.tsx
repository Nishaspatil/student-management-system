import {
  ArrowRight,
  BookOpen,
  Building2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDisplayDate, getInitials } from '../services/api';
import type { DashboardData, Student, StudentStatus } from '../types';

interface DashboardViewProps {
  data: DashboardData | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onViewAllStudents: () => void;
  onViewCourses: () => void;
  onSelectStudent: (student: Student) => void;
  onAddStudent: () => void;
}

type ChartMode = 'course' | 'year';

const STATUS_TEXT_CLASS: Record<StudentStatus, string> = {
  Active: 'text-emerald-700',
  Inactive: 'text-amber-700',
  Graduated: 'text-purple-700',
};

function shortenCourseLabel(name: string, code: string): string {
  if (code) return code;
  return name.length > 14 ? `${name.slice(0, 12)}…` : name;
}

export function DashboardView({
  data,
  loading,
  error,
  onRetry,
  onViewAllStudents,
  onViewCourses,
  onSelectStudent,
  onAddStudent,
}: DashboardViewProps) {
  const [chartMode, setChartMode] = useState<ChartMode>('course');

  if (loading && !data) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-28 rounded-xl bg-white border border-slate-200 p-5 animate-pulse"
            >
              <div className="h-3.5 w-24 rounded bg-slate-200" />
              <div className="mt-4 h-7 w-16 rounded bg-slate-200" />
              <div className="mt-2 h-3 w-28 rounded bg-slate-100" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 rounded-xl bg-white border border-slate-200 animate-pulse" />
          <div className="h-80 rounded-xl bg-white border border-slate-200 animate-pulse" />
        </div>
        <div className="h-72 rounded-xl bg-white border border-slate-200 animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl bg-white border border-rose-200 p-8 text-center">
        <h2 className="text-base font-semibold text-slate-900">
          Unable to load dashboard
        </h2>
        <p className="mt-1.5 text-sm text-slate-600">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!data) return null;

  const { summary, recentStudents, studentsByCourse, studentsByYear } = data;
  const activeShare =
    summary.totalStudents > 0
      ? Math.round((summary.activeStudents / summary.totalStudents) * 100)
      : 0;
  const inactiveShare =
    summary.totalStudents > 0
      ? Math.round((summary.inactiveStudents / summary.totalStudents) * 100)
      : 0;
  const graduatedShare =
    summary.totalStudents > 0
      ? Math.round((summary.graduatedStudents / summary.totalStudents) * 100)
      : 0;

  const chartData =
    chartMode === 'course'
      ? studentsByCourse.map((item) => ({
          label: shortenCourseLabel(item.name, item.code),
          fullName: item.name,
          total: item.total,
          active: item.active,
        }))
      : studentsByYear.map((item) => ({
          label: item.label,
          fullName: `Year ${item.year} of Study`,
          total: item.total,
          active: item.active,
        }));

  const summaryCards = [
    {
      label: 'Total students',
      value: summary.totalStudents,
      detail: `${summary.graduatedStudents} graduated`,
      icon: Users,
      iconClass: 'bg-blue-50 text-blue-600',
      onClick: onViewAllStudents,
    },
    {
      label: 'Active students',
      value: summary.activeStudents,
      detail: `${activeShare}% of enrollment`,
      icon: UserCheck,
      iconClass: 'bg-purple-50 text-purple-600',
      onClick: onViewAllStudents,
    },
    {
      label: 'Total courses',
      value: summary.totalCourses,
      detail: 'Offered programs',
      icon: BookOpen,
      iconClass: 'bg-blue-50 text-blue-600',
      onClick: onViewCourses,
    },
    {
      label: 'Departments',
      value: summary.totalDepartments,
      detail: 'Academic divisions',
      icon: Building2,
      iconClass: 'bg-purple-50 text-purple-600',
      onClick: onViewCourses,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Summary KPI cards */}
      <section
        aria-label="Key enrollment metrics"
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="group text-left rounded-xl bg-white border border-slate-200 p-5 hover:border-blue-300 transition-colors cursor-pointer"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm font-medium text-slate-600">
                  {card.label}
                </span>
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${card.iconClass}`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
              </div>
              <p className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500 tabular-nums">
                {card.detail}
              </p>
            </button>
          );
        })}
      </section>

      {/* Statistics chart & enrollment status breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <div className="lg:col-span-2 rounded-xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Student statistics
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Total vs active enrollment across{' '}
                {chartMode === 'course' ? 'available courses' : 'academic years'}
              </p>
            </div>
            <div
              className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100"
              role="group"
              aria-label="Chart grouping"
            >
              <button
                type="button"
                onClick={() => setChartMode('course')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartMode === 'course'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By course
              </button>
              <button
                type="button"
                onClick={() => setChartMode('year')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartMode === 'year'
                    ? 'bg-white text-purple-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                By year
              </button>
            </div>
          </div>

          <div className="flex items-center gap-5 text-xs text-slate-600 mb-4">
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-blue-600" aria-hidden="true" />
              Total enrolled
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-purple-600" aria-hidden="true" />
              Active students
            </span>
          </div>

          <div className="flex-1 min-h-[260px] w-full">
            {chartData.length === 0 ? (
              <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center px-4">
                <p className="text-sm font-medium text-slate-700">
                  No enrollment data to chart yet
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Add a course and enroll students to see live statistics.
                </p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={270}>
                <BarChart
                  data={chartData}
                  margin={{ top: 8, right: 8, left: -18, bottom: 4 }}
                  barGap={6}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#e2e8f0"
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748b', fontSize: 12 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748b', fontSize: 12 }}
                  />
                  <Tooltip
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      borderRadius: '10px',
                      boxShadow: '0 8px 24px -6px rgba(15, 23, 42, 0.12)',
                      fontSize: '12px',
                    }}
                    labelFormatter={(_value, payload) =>
                      payload && payload[0]?.payload?.fullName
                        ? String(payload[0].payload.fullName)
                        : ''
                    }
                  />
                  <Bar
                    dataKey="total"
                    name="Total Enrolled"
                    fill="#2563eb"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={28}
                  />
                  <Bar
                    dataKey="active"
                    name="Active Students"
                    fill="#7c3aed"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Status breakdown panel */}
        <div className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Enrollment status
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Current standing of all registered students
            </p>

            <div className="mt-6 space-y-5">
              <div>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-800">Active</span>
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {summary.activeStudents} ({activeShare}%)
                  </span>
                </div>
                <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-600 transition-transform origin-left"
                    style={{ width: `${activeShare}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-800">Graduated</span>
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {summary.graduatedStudents} ({graduatedShare}%)
                  </span>
                </div>
                <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-purple-600 transition-transform origin-left"
                    style={{ width: `${graduatedShare}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-800">Inactive</span>
                  <span className="font-mono text-xs text-slate-600 tabular-nums">
                    {summary.inactiveStudents} ({inactiveShare}%)
                  </span>
                </div>
                <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-transform origin-left"
                    style={{ width: `${inactiveShare}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500">Top program</p>
              <p className="text-sm font-semibold text-slate-900 mt-0.5 truncate max-w-[180px]">
                {studentsByCourse[0]?.name ?? 'No courses yet'}
              </p>
            </div>
            <button
              type="button"
              onClick={onViewCourses}
              className="text-xs font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Manage courses
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Recently added students */}
      <section className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Recently added students
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Latest student admissions stored in the database
            </p>
          </div>
          <button
            type="button"
            onClick={onViewAllStudents}
            className="text-sm font-medium text-blue-600 hover:text-blue-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            View all students
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {recentStudents.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-800">
              No students registered yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Add your first student record to start tracking enrollment.
            </p>
            <button
              type="button"
              onClick={onAddStudent}
              className="mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Add first student
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5 sm:px-6">Student</th>
                  <th className="py-3 px-4">Student ID</th>
                  <th className="py-3 px-4">Course</th>
                  <th className="py-3 px-4 hidden md:table-cell">Year</th>
                  <th className="py-3 px-4 hidden sm:table-cell">Admitted</th>
                  <th className="py-3 px-5 sm:px-6 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recentStudents.map((student, index) => (
                  <tr
                    key={student.id}
                    onClick={() => onSelectStudent(student)}
                    className="hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-5 sm:px-6">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                            index % 2 === 0
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-purple-50 text-purple-700'
                          }`}
                        >
                          {getInitials(student.full_name)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 truncate">
                            {student.full_name}
                          </p>
                          <p className="text-xs text-slate-500 truncate">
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
                    <td className="py-3 px-4 hidden md:table-cell text-slate-700 whitespace-nowrap tabular-nums">
                      Year {student.year_of_study}
                    </td>
                    <td className="py-3 px-4 hidden sm:table-cell text-slate-600 whitespace-nowrap tabular-nums">
                      {formatDisplayDate(student.date_of_admission)}
                    </td>
                    <td className="py-3 px-5 sm:px-6 text-right whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${STATUS_TEXT_CLASS[student.status]}`}
                      >
                        {student.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
