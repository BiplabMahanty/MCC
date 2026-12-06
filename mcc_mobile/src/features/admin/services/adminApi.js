import { ApiError, apiRequest } from '../../../services/apiClient';

function queryString(params) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();
  return query ? `?${query}` : '';
}

export function getAdminDashboard({ signal } = {}) {
  return apiRequest('/admin/dashboard', { auth: true, signal });
}

export function getAdminDashboardHome({ signal } = {}) {
  return apiRequest('/admin/dashboard-home', { auth: true, signal });
}

export function getAdminAnalytics(params = {}, { signal } = {}) {
  return apiRequest(`/admin/analytics${queryString(params)}`, {
    auth: true,
    signal,
  });
}

export function listEntities(entityType, params, signal) {
  return apiRequest(`/admin/${entityType}${queryString(params)}`, {
    auth: true,
    signal,
  });
}

export function getEntity(entityType, id, signal) {
  return apiRequest(`/admin/${entityType}/${id}`, { auth: true, signal });
}

export function getEntityPassword(entityType, id, signal) {
  return apiRequest(`/admin/${entityType}/${id}/password`, {
    auth: true,
    signal,
  });
}

export function createEntity(entityType, input) {
  return apiRequest(`/admin/${entityType}`, {
    method: 'POST',
    body: input,
    auth: true,
  });
}

export function updateEntity(entityType, id, input) {
  return apiRequest(`/admin/${entityType}/${id}`, {
    method: 'PATCH',
    body: input,
    auth: true,
  });
}

export function deleteEntity(entityType, id) {
  return apiRequest(`/admin/${entityType}/${id}`, {
    method: 'DELETE',
    auth: true,
  });
}

export function getTeacherPermissions(id, signal) {
  return apiRequest(`/admin/teachers/${id}/permissions`, { auth: true, signal });
}

export function updateTeacherPermissions(id, permissions) {
  return apiRequest(`/admin/teachers/${id}/permissions`, {
    method: 'PATCH',
    body: { permissions },
    auth: true,
  });
}

export async function uploadProfileImage(asset) {
  const sourceResponse = await fetch(asset.uri);
  if (!sourceResponse.ok) {
    throw new ApiError('Could not read the selected image.', {
      code: 'IMAGE_READ_FAILED',
    });
  }
  const blob = await sourceResponse.blob();
  const detectedMimeType = asset.mimeType || blob.type || 'image/jpeg';
  const mimeType =
    detectedMimeType === 'image/jpg' ? 'image/jpeg' : detectedMimeType;
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(mimeType)) {
    throw new ApiError('Use a PNG, JPG, or WEBP image.', {
      code: 'INVALID_FILE_TYPE',
    });
  }
  const size = asset.fileSize || blob.size;
  if (size > 5 * 1024 * 1024) {
    throw new ApiError('Image must be 5 MB or smaller.', {
      code: 'FILE_TOO_LARGE',
    });
  }
  const fileName = asset.fileName || `profile.${mimeType.split('/')[1]}`;
  const signed = await apiRequest('/admin/uploads/profile-image', {
    method: 'POST',
    body: { fileName, mimeType, size },
    auth: true,
  });
  const formData = new FormData();
  Object.entries(signed.data.fields).forEach(([k, v]) => formData.append(k, v));
  formData.append('file', blob, fileName);
  const upload = await fetch(signed.data.uploadUrl, {
    method: 'POST',
    body: formData,
  });
  if (!upload.ok) {
    throw new ApiError('The image upload failed.', {
      status: upload.status,
      code: 'UPLOAD_FAILED',
    });
  }
  return { url: signed.data.url, storageKey: signed.data.storageKey, mimeType };
}
