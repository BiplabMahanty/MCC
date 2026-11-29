# Academic Session Auto-Population Implementation

## Overview
Implemented automatic academic session year input across module forms. The current year session is now automatically populated in the format `YYYY-YY` (e.g., 2026-27).

## Changes Made

### 1. Created Utility Function
**File:** `admin-web/src/utils/academicSession.js`

```javascript
export function getCurrentAcademicSession() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  // Academic session typically starts in June/July
  // If current month is before June, session is from previous year
  const startYear = currentMonth < 6 ? currentYear - 1 : currentYear;
  const endYear = startYear + 1;
  const endYearShort = String(endYear).slice(-2);

  return `${startYear}-${endYearShort}`;
}
```

**Logic:**
- If current month is January-May: session is from previous year (e.g., Jan 2026 → 2025-26)
- If current month is June-December: session is from current year (e.g., Aug 2026 → 2026-27)

### 2. Updated Forms

#### ExamFormPage
**File:** `admin-web/src/pages/exams/ExamFormPage.jsx`

- Added import: `import { getCurrentAcademicSession } from '../../utils/academicSession';`
- Updated useForm defaultValues to include: `academicSession: getCurrentAcademicSession()`
- The field now auto-populates when creating a new exam

#### BatchesPage (BatchForm)
**File:** `admin-web/src/pages/batches/BatchesPage.jsx`

- Added import: `import { getCurrentAcademicSession } from '../../utils/academicSession';`
- Updated useForm defaultValues to include: `academicSession: getCurrentAcademicSession()`
- The field now auto-populates when creating a new batch

## How It Works

1. When a user opens a form to create a new record (Exam or Batch), the academic session field is automatically populated with the current academic year
2. Users can still manually edit the field if needed
3. When editing existing records, the stored academic session value is preserved
4. The format is always `YYYY-YY` (e.g., 2026-27, 2025-26)

## Testing

To verify the implementation:

1. Navigate to Exams → Create New Exam
2. Navigate to Batches → Add Batch
3. Confirm the Academic Session field is pre-filled with the current year session
4. Verify the format matches `YYYY-YY`
5. Confirm you can still manually edit the field if needed
6. Verify editing existing records preserves their original session value

## Future Enhancements

If other modules need this feature, simply:
1. Import the utility: `import { getCurrentAcademicSession } from '../../utils/academicSession';`
2. Add to useForm defaultValues: `academicSession: getCurrentAcademicSession()`
