const cloudinary = require('cloudinary').v2;
const config = require('../config/env');
const AppError = require('../utils/AppError');

async function resolve(instituteId, source, download = false) {
  const prefix = `institutes/${instituteId}/questions/`;
  if (
    !source.storageKey.startsWith(prefix) ||
    !/^[a-zA-Z0-9/_-]+$/.test(source.storageKey)
  )
    throw new AppError(
      'Source image must belong to your institute.',
      400,
      'INVALID_AI_IMAGE',
    );
  cloudinary.config({
    cloud_name: config.cloudinaryCloudName,
    api_key: config.cloudinaryApiKey,
    api_secret: config.cloudinaryApiSecret,
  });
  let asset;
  try {
    asset = await cloudinary.api.resource(source.storageKey, {
      resource_type: 'image',
    });
  } catch {
    throw new AppError(
      'Uploaded source image could not be found.',
      400,
      'INVALID_AI_IMAGE',
    );
  }
  const formats = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
  };
  if (
    !formats[asset.format] ||
    asset.bytes > 5 * 1024 * 1024 ||
    !asset.bytes ||
    asset.width * asset.height > 40000000
  )
    throw new AppError(
      'Use JPEG, PNG or WebP up to 5 MB and 40 megapixels.',
      400,
      'INVALID_AI_IMAGE',
    );
  const url = new URL(asset.secure_url);
  if (
    url.protocol !== 'https:' ||
    url.hostname !== 'res.cloudinary.com' ||
    !url.pathname.startsWith(`/${config.cloudinaryCloudName}/`)
  )
    throw new AppError(
      'Invalid source image location.',
      400,
      'INVALID_AI_IMAGE',
    );
  const result = {
    storageKey: source.storageKey,
    role: source.role,
    url: url.href,
    mimeType: formats[asset.format],
  };
  if (!download) return result;
  const response = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok)
    throw new AppError(
      'Could not read source image.',
      502,
      'AI_IMAGE_DOWNLOAD',
    );
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > 5 * 1024 * 1024)
      throw new AppError('Source image exceeds 5 MB.', 400, 'INVALID_AI_IMAGE');
    chunks.push(chunk);
  }
  return {
    mimeType: result.mimeType,
    data: Buffer.concat(chunks).toString('base64'),
  };
}
module.exports = { resolve };
