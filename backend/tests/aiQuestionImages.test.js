jest.mock('../src/config/env', () => ({ cloudinaryCloudName: 'test-cloud' }));
jest.mock('cloudinary', () => ({
  v2: { config: jest.fn(), api: { resource: jest.fn() } },
}));
const cloudinary = require('cloudinary').v2;
const images = require('../src/services/aiQuestionImages.service');
const instituteId = '66f000000000000000000010';
const source = {
  storageKey: `institutes/${instituteId}/questions/test-image`,
  role: 'page',
  mimeType: 'image/jpeg',
};
test('rejects another institute image before storage lookup', async () => {
  await expect(images.resolve('other-institute', source)).rejects.toMatchObject(
    { code: 'INVALID_AI_IMAGE' },
  );
  expect(cloudinary.api.resource).not.toHaveBeenCalled();
});
test('never downloads arbitrary or redirected source URLs', async () => {
  cloudinary.api.resource.mockResolvedValue({
    format: 'jpg',
    bytes: 1000,
    width: 100,
    height: 100,
    secure_url: 'https://example.com/private-image',
  });
  await expect(images.resolve(instituteId, source, true)).rejects.toMatchObject(
    { code: 'INVALID_AI_IMAGE' },
  );
});
test('rejects oversized assets even when the upload claims to be small', async () => {
  cloudinary.api.resource.mockResolvedValue({
    format: 'jpg',
    bytes: 6 * 1024 * 1024,
    width: 100,
    height: 100,
  });
  await expect(images.resolve(instituteId, source)).rejects.toMatchObject({
    code: 'INVALID_AI_IMAGE',
  });
});
test('uses storage metadata rather than a client-supplied URL or MIME type', async () => {
  cloudinary.api.resource.mockResolvedValue({
    format: 'png',
    bytes: 1000,
    width: 100,
    height: 100,
    secure_url: 'https://res.cloudinary.com/test-cloud/image/upload/real-image',
  });
  const result = await images.resolve(instituteId, {
    ...source,
    url: 'https://example.com/fake',
  });
  expect(result.mimeType).toBe('image/png');
  expect(result.url).toBe(
    'https://res.cloudinary.com/test-cloud/image/upload/real-image',
  );
});
