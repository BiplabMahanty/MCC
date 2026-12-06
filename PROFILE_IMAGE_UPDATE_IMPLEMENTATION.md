# Profile Image Update Implementation

## Overview
Added profile image upload functionality for Student, Teacher, and Admin users across the mobile app and backend API.

## Backend Changes

### 1. User Model (`backend/src/models/User.js`)
- Added `adminProfileSchema` with `profileImage` field
- Added `adminProfile` field to User schema
- Student and Teacher profiles already had `profileImage` support

### 2. Controllers
- **Student Controller** (`backend/src/controllers/portal/student.controller.js`): Added `updateProfileImage` method
- **Teacher Controller** (`backend/src/controllers/portal/teacher.controller.js`): Added `updateProfileImage` method
- **Admin Controller** (`backend/src/controllers/admin/profile.controller.js`): New file with `updateProfileImage` method

### 3. Services
- **Student Service** (`backend/src/services/portal/student.service.js`): Added `updateProfileImage` method
- **Teacher Service** (`backend/src/services/portal/teacher.service.js`): Added `updateProfileImage` method
- **Admin Service** (`backend/src/services/admin/profile.service.js`): New file with `updateProfileImage` method

### 4. Routes
- **Student Routes** (`backend/src/routes/portal/student.routes.js`): Added `PATCH /profile/image`
- **Teacher Routes** (`backend/src/routes/portal/teacher.routes.js`): Added `PATCH /profile/image`
- **Admin Routes** (`backend/src/routes/admin/profile.routes.js`): New file with `PATCH /image`
- **Admin Index** (`backend/src/routes/admin/index.js`): Added profile routes

### 5. Uploads
- Existing `createProfileImageUpload` in `backend/src/services/uploads.service.js` handles image signing
- Route already exists at `POST /admin/uploads/profile-image`

## Mobile Changes

### 1. API Service (`mcc_mobile/src/features/portal/services/profileApi.js`)
New file with functions:
- `createProfileImageUpload()`: Request signed upload URL
- `updateStudentProfileImage()`: Save image metadata for student
- `updateTeacherProfileImage()`: Save image metadata for teacher
- `updateAdminProfileImage()`: Save image metadata for admin

### 2. Student Profile Screen (`mcc_mobile/src/features/portal/screens/StudentProfileScreen.js`)
- Added image picker integration
- Added upload functionality with progress indicator
- Avatar now shows camera emoji when image exists
- Tap avatar to change photo
- Shows "Tap to change photo" hint

### 3. Teacher/Admin Profile Screen (`mcc_mobile/src/features/portal/screens/PortalProfileScreen.js`)
- Added image picker integration
- Added upload functionality
- Avatar clickable to change photo
- Shows upload progress

### 4. Admin More Screen (`mcc_mobile/src/features/admin/screens/AdminMoreScreen.js`)
- Profile card now clickable to change photo
- Shows upload progress indicator
- Refetches user data after upload

## API Endpoints

### Student
- `PATCH /api/student/profile/image` - Update student profile image

### Teacher
- `PATCH /api/teacher/profile/image` - Update teacher profile image

### Admin
- `POST /api/admin/uploads/profile-image` - Get signed upload URL
- `PATCH /api/admin/profile/image` - Update admin profile image

## Upload Flow

1. User taps avatar/profile card
2. Image picker opens
3. User selects and crops image (1:1 aspect ratio)
4. App requests signed upload URL from backend
5. App uploads image directly to Cloudinary
6. App sends image metadata to backend
7. Backend saves metadata to user profile
8. UI refreshes to show updated profile

## Image Storage
- Images stored on Cloudinary in `institutes/{instituteId}/profiles/` folder
- Metadata stored in MongoDB (url, storageKey, mimeType)
- Max file size: 5 MB
- Supported formats: JPEG, PNG, WebP

## Testing Checklist

1. **Student Profile**
   - Navigate to student profile
   - Tap avatar to pick image
   - Verify image uploads successfully
   - Refresh profile to confirm persistence

2. **Teacher Profile**
   - Navigate to teacher profile
   - Tap avatar to pick image
   - Verify image uploads successfully
   - Refresh profile to confirm persistence

3. **Admin Profile**
   - Navigate to admin more screen
   - Tap profile card to pick image
   - Verify image uploads successfully
   - Verify user data refetches

4. **Error Handling**
   - Test with invalid image formats
   - Test with oversized images
   - Test with network errors
   - Verify error messages display correctly

## Notes
- Image picker requires `expo-image-picker` (already in dependencies)
- Cloudinary credentials must be configured in backend `.env`
- Images are cropped to 1:1 aspect ratio for consistency
- Upload quality set to 0.8 to balance quality and file size
