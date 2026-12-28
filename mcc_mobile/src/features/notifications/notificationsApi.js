import { apiRequest } from '../../services/apiClient';

export const request = (path = '', options = {}) =>
  apiRequest(`/notifications${path}`, { auth: true, ...options });
