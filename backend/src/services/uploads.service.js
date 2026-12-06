const { randomUUID } = require('node:crypto');
const cloudinary = require('cloudinary').v2;
const env = require('../config/env');
const AppError = require('../utils/AppError');

function storageConfigured() {
  return Boolean(
    env.cloudinaryCloudName &&
    env.cloudinaryApiKey &&
    env.cloudinaryApiSecret,
  );
}

function getCloudinary() {
  if (!storageConfigured()) {
    throw new AppError(
      'Object storage is not configured.',
      503,
      'STORAGE_NOT_CONFIGURED',
    );
  }

  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
  });

  return cloudinary;
}

async function createFileUpload(instituteId, input, category, resourceType = 'image') {
  const client = getCloudinary();
  const folder = `institutes/${instituteId}/${category}`;
  const extension = resourceType === 'raw'
    ? `.${String(input.fileName || '').split('.').pop().toLowerCase() || 'pdf'}`
    : '';
  const publicId = `${randomUUID()}${extension}`;
  const storageKey = `${folder}/${publicId}`;
  const timestamp = Math.floor(Date.now() / 1000);

  const paramsToSign = {
    folder,
    public_id: publicId,
    timestamp,
    overwrite: false,
  };

  const signature = client.utils.api_sign_request(
    paramsToSign,
    env.cloudinaryApiSecret,
  );

  const uploadUrl = `https://api.cloudinary.com/v1_1/${env.cloudinaryCloudName}/${resourceType}/upload`;
  const publicUrl = `https://res.cloudinary.com/${env.cloudinaryCloudName}/${resourceType}/upload/${storageKey}`;

  const result = {
    uploadUrl,
    url: publicUrl,
    storageKey,
    expiresIn: env.cloudinarySignedUrlTtlSeconds,
    headers: {
      'Content-Type': input.mimeType,
    },
    fields: {
      api_key: env.cloudinaryApiKey,
      timestamp: String(timestamp),
      signature,
      public_id: publicId,
      folder,
      overwrite: 'false',
    },
  };

  return result;
}

async function createImageUpload(instituteId, input, category) {
  return createFileUpload(instituteId, input, category, 'image');
}

function createQuestionImageUpload(instituteId, input) {
  return createImageUpload(instituteId, input, 'questions');
}

function createProfileImageUpload(instituteId, input) {
  return createImageUpload(instituteId, input, 'profiles');
}

function createAssignmentFileUpload(instituteId, input) {
  const resourceType = input.mimeType === 'application/pdf' ? 'raw' : 'image';
  return createFileUpload(instituteId, input, 'assignments', resourceType);
}

async function verifyQuestionImage(image) {
  console.log('[UPLOAD] verifyQuestionImage called', { storageKey: image.storageKey });
  const client = getCloudinary();

  let result;
  try {
    result = await client.api.resource(image.storageKey, { resource_type: 'image' });
    console.log('[UPLOAD] Cloudinary resource found', { bytes: result.bytes, public_id: result.public_id });
  } catch (err) {
    console.log('[UPLOAD] Cloudinary resource NOT found', { storageKey: image.storageKey, error: err?.message, http_code: err?.http_code });
    throw new AppError(
      'Question image was not found in object storage.',
      400,
      'INVALID_IMAGE_UPLOAD',
    );
  }

  const actualSize = result.bytes;
  console.log('[UPLOAD] verifying size', { actualSize });
  if (
    !Number.isFinite(actualSize) ||
    actualSize <= 0 ||
    actualSize > 5 * 1024 * 1024
  ) {
    console.log('[UPLOAD] size check failed', { actualSize });
    throw new AppError(
      'Question image metadata is invalid.',
      400,
      'INVALID_IMAGE_UPLOAD',
    );
  }
  console.log('[UPLOAD] verifyQuestionImage passed');
}

module.exports = {
  createQuestionImageUpload,
  createProfileImageUpload,
  createAssignmentFileUpload,
  storageConfigured,
  verifyQuestionImage,
};
