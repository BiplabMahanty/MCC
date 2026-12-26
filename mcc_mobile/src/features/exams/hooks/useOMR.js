import { useMutation, useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../../services/apiClient';

/**
 * Get Cloudinary upload signature for OMR image
 */
export function useOMRUploadSignature(examId) {
  return useQuery({
    queryKey: ['omr-upload-signature', examId],
    queryFn: async () => {
      const response = await apiRequest(`/student/omr/${examId}/upload-signature`, { auth: true });
      return response.data;
    },
    enabled: !!examId,
  });
}
console.log('useOMRUploadSignature called with examId:',);

/**
 * Submit OMR sheet for processing
 */
export function useSubmitOMR() {
  return useMutation({
    mutationFn: async ({ examId, imageBase64 }) => {
      // First, upload image to Cloudinary
      const signatureRes = await apiRequest(`/student/omr/${examId}/upload-signature`, { auth: true });

      const { timestamp, signature, apiKey, cloudName, folder, uploadUrl } =
        signatureRes.data;

      // Prepare form data for Cloudinary
      const formData = new FormData();
      formData.append('file', {
        uri: `data:image/jpeg;base64,${imageBase64}`,
        type: 'image/jpeg',
        name: `omr-${Date.now()}.jpg`,
      });
      formData.append('api_key', apiKey);
      formData.append('timestamp', timestamp);
      formData.append('signature', signature);
      formData.append('folder', folder);

      // Upload to Cloudinary
      const uploadRes = await fetch(uploadUrl, {
        method: 'POST',
        body: formData,
      });

      if (!uploadRes.ok) {
        throw new Error('Failed to upload image to Cloudinary');
      }

      const uploadData = await uploadRes.json();
      const imageUrl = uploadData.secure_url;

      // Submit OMR sheet to backend
      const submitRes = await apiRequest(`/student/omr/${examId}/submit`, {
        method: 'POST',
        body: { imageUrl },
        auth: true,
      });

      return submitRes.data;
    },
  });
}

/**
 * Get OMR attempt details
 */
export function useOMRAttempt(examId) {
  return useQuery({
    queryKey: ['omr-attempt', examId],
    queryFn: async () => {
      const response = await apiRequest(`/student/omr/${examId}/attempt`, { auth: true });
      return response.data;
    },
    enabled: !!examId,
  });
}
