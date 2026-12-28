import { z } from 'zod';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const PHONE_REGEX = /^[+()\-.\s0-9]{7,25}$/;
const COURSE_CODE_REGEX = /^[A-Za-z0-9\-_]{2,20}$/;
const STUDENT_ID_REGEX = /^[A-Za-z0-9\-_]{3,30}$/;

function isValidCalendarDate(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const studentStatusEnum = z.enum(['Active', 'Inactive', 'Graduated']);

export const createCourseSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, 'Course code must be at least 2 characters.')
    .max(20, 'Course code must be at most 20 characters.')
    .regex(
      COURSE_CODE_REGEX,
      'Course code may only contain letters, numbers, hyphens, and underscores.'
    )
    .transform((val) => val.toUpperCase()),
  name: z
    .string()
    .trim()
    .min(2, 'Course name must be at least 2 characters.')
    .max(120, 'Course name must be at most 120 characters.'),
  department: z
    .string()
    .trim()
    .min(2, 'Department must be at least 2 characters.')
    .max(80, 'Department must be at most 80 characters.'),
  duration_years: z.coerce
    .number()
    .int('Duration must be a whole number of years.')
    .min(1, 'Duration must be at least 1 year.')
    .max(6, 'Duration cannot exceed 6 years.'),
  credits: z.coerce
    .number()
    .int('Credits must be a whole number.')
    .min(1, 'Credits must be at least 1.')
    .max(300, 'Credits cannot exceed 300.'),
  description: z
    .string()
    .trim()
    .max(500, 'Description must be at most 500 characters.')
    .optional()
    .default(''),
});

export const updateCourseSchema = createCourseSchema;

export const createStudentSchema = z.object({
  student_id: z
    .string()
    .trim()
    .min(3, 'Student ID must be at least 3 characters.')
    .max(30, 'Student ID must be at most 30 characters.')
    .regex(
      STUDENT_ID_REGEX,
      'Student ID may only contain letters, numbers, hyphens, and underscores.'
    )
    .transform((val) => val.toUpperCase()),
  full_name: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters.')
    .max(120, 'Full name must be at most 120 characters.'),
  email: z
    .string()
    .trim()
    .min(1, 'Email address is required.')
    .email('Please enter a valid email address.')
    .max(160, 'Email address is too long.')
    .transform((val) => val.toLowerCase()),
  phone: z
    .string()
    .trim()
    .min(7, 'Phone number must be at least 7 characters.')
    .max(25, 'Phone number must be at most 25 characters.')
    .regex(PHONE_REGEX, 'Please enter a valid phone number.'),
  department: z
    .string()
    .trim()
    .min(2, 'Department must be at least 2 characters.')
    .max(80, 'Department must be at most 80 characters.'),
  course_id: z.coerce
    .number()
    .int('Please select a valid course.')
    .positive('Please select a valid course.'),
  year_of_study: z.coerce
    .number()
    .int('Year of study must be a whole number.')
    .min(1, 'Year of study must be between 1 and 6.')
    .max(6, 'Year of study must be between 1 and 6.'),
  date_of_admission: z
    .string()
    .trim()
    .refine(isValidCalendarDate, 'Please enter a valid admission date (YYYY-MM-DD).'),
  status: studentStatusEnum.optional().default('Active'),
});

export const updateStudentSchema = createStudentSchema;

export function formatZodErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form';
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export function parsePositiveIntId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const parsed = Number(raw);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) return null;
  return parsed;
}
