import { apiRequest } from '../../../services/apiClient';

export function createProfileImageUpload(fileName, mimeType, byteSize) {
  return apiRequest('/admin/uploads/profile-image', {
    auth: true,
    method: 'POST',
    body: { fileName, mimeType, byteSize },
  });
}

export function updateStudentProfileImage(imageData) {
  return apiRequest('/student/profile/image', {
    auth: true,
    method: 'PATCH',
    body: imageData,
  });
}

export function updateTeacherProfileImage(imageData) {
  return apiRequest('/teacher/profile/image', {
    auth: true,
    method: 'PATCH',
    body: imageData,
  });
}

export function updateAdminProfileImage(imageData) {
  return apiRequest('/admin/profile/image', {
    auth: true,
    method: 'PATCH',
    body: imageData,
  });
}
