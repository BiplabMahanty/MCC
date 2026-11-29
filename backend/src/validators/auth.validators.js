const { z } = require('zod');

const phone = z
  .string()
  .trim()
  .transform((value) => value.replace(/\D/g, ''))
  .refine((value) => /^\d{10,15}$/.test(value), 'Enter a valid mobile number.');
const refreshToken = z.string().trim().min(64).max(256);

const loginSchema = z
  .object({
    phone,
    password: z.string().min(8).max(128),
  })
  .strict();

const refreshSchema = z
  .object({
    refreshToken,
  })
  .strict();

module.exports = {
  loginSchema,
  refreshSchema,
};
