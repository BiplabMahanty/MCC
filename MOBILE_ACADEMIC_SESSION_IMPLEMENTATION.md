# Mobile App - Academic Session Auto-Population Implementation

## Overview
Implemented automatic academic session year input for mobile app forms. The current year session is now automatically populated in the format `YYYY-YY` (e.g., 2026-27).

## Changes Made

### 1. Created Utility Function
**File:** `mcc_mobile/src/utils/academicSession.js`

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

### 2. Updated ExamDraftContext
**File:** `mcc_mobile/src/features/exams/context/ExamDraftContext.js`

- Added import: `import { getCurrentAcademicSession } from '../../utils/academicSession';`
- Updated DEFAULTS to include: `academicSession: getCurrentAcademicSession()`
- Now when creating a new exam, the academic session field is pre-filled with the current year

### 3. Updated EntityFormScreen
**File:** `mcc_mobile/src/features/admin/screens/EntityFormScreen.js`

- Added import: `import { getCurrentAcademicSession } from '../../../utils/academicSession';`
- Modified `initialValues` function to accept `entityType` parameter
- Added logic to auto-populate `academicSession` for batches on create:
  ```javascript
  if (field.key === 'academicSession' && entityType === 'batches' && !record) {
    value = getCurrentAcademicSession();
  }
  ```
- Updated the useState call to pass `entityType` to `initialValues`

## How It Works

### For Exams
1. When creating a new exam, the `ExamDraftContext` initializes with the current academic session
2. The field is pre-filled and can be manually edited if needed
3. When editing existing exams, the stored session value is preserved

### For Batches
1. When creating a new batch, the `initialValues` function checks if it's a batch creation
2. If creating (no record exists), the academic session is auto-populated
3. When editing existing batches, the stored session value is preserved

## Testing

To verify the implementation:

### Mobile App - Exams
1. Navigate to Exams → Create New Exam
2. Confirm the Academic Session field is pre-filled with the current year session
3. Verify the format matches `YYYY-YY`
4. Confirm you can still manually edit the field if needed

### Mobile App - Batches
1. Navigate to Admin → Batches → Add Batch
2. Confirm the Academic Session field is pre-filled with the current year session
3. Verify the format matches `YYYY-YY`
4. Confirm you can still manually edit the field if needed

## Format Logic

The academic session is calculated based on the current date:
- **January - May**: Returns previous year session (e.g., Jan 2026 → 2025-26)
- **June - December**: Returns current year session (e.g., Aug 2026 → 2026-27)

This aligns with the typical academic calendar where sessions start in June/July.

## Files Modified

1. `mcc_mobile/src/utils/academicSession.js` - Created
2. `mcc_mobile/src/features/exams/context/ExamDraftContext.js` - Updated
3. `mcc_mobile/src/features/admin/screens/EntityFormScreen.js` - Updated
