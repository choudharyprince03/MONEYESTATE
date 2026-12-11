import { z } from 'zod';

/**
 * Normalizes a phone string by stripping non-digit characters and validates 10-15 digits.
 */
export function normalizePhone(raw: string): string {
  return raw.replace(/\D/g, '');
}

const phoneSchema = z
  .string()
  .transform((val) => normalizePhone(val))
  .refine((digits) => /^\d{10,15}$/.test(digits), {
    message: 'Enter a valid 10 to 15 digit phone number',
  });

export const leadFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(120, 'Name is too long'),
  phone: phoneSchema,
  message: z
    .string()
    .trim()
    .max(2000, 'Message cannot exceed 2000 characters')
    .optional()
    .default(''),
  honeypot: z.literal(''),
});

export type LeadFormInput = z.input<typeof leadFormSchema>;
export type LeadFormOutput = z.output<typeof leadFormSchema>;

export const sellPropertyFormSchema = leadFormSchema.extend({
  sector: z.string().trim().min(2, 'Sector or locality is required').max(120),
  propertyType: z.enum(['RESIDENTIAL', 'COMMERCIAL', 'PLOT', 'BUILDER_FLOOR']),
  areaSize: z.coerce.number().positive('Area size must be greater than 0'),
  areaUnit: z.enum(['sq.yd', 'sq.ft']),
  expectedPriceInr: z.coerce
    .number()
    .positive('Expected price must be greater than 0')
    .optional(),
});

export type SellPropertyFormInput = z.input<typeof sellPropertyFormSchema>;
export type SellPropertyFormOutput = z.output<typeof sellPropertyFormSchema>;

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Enter a valid admin email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password'),
});

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name').max(80),
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(8, 'Use at least 8 characters').max(72),
});

export const propertyFormSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(160),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(180)
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens'),
  status: z.enum(['DRAFT', 'PUBLISHED', 'SOLD']),
  transaction_type: z.enum(['BUY', 'RENT']),
  property_type: z.enum(['RESIDENTIAL', 'COMMERCIAL', 'PLOT', 'BUILDER_FLOOR']),
  price_amount: z.coerce.number().positive('Price must be greater than 0'),
  sector: z.string().trim().min(2, 'Sector is required').max(100),
  location: z.string().trim().min(2, 'Location is required').max(200),
  bedrooms: z.coerce.number().int().min(0).max(20).default(0),
  bathrooms: z.coerce.number().int().min(0).max(20).default(0),
  area_size: z.coerce.number().positive('Area must be greater than 0'),
  area_unit: z.enum(['sq.yd', 'sq.ft']),
  possession_status: z.string().trim().min(2).max(80).default('Ready to Move'),
  rera_id: z
    .string()
    .trim()
    .max(80)
    .nullable()
    .transform((val) => (val === '' ? null : val)),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
  amenities: z.array(z.string().trim().min(1)).default([]),
  images: z.array(z.string().min(1)).default([]),
  video_url: z
    .string()
    .trim()
    .url('Enter a valid video URL')
    .nullable()
    .or(z.literal(''))
    .transform((val) => (val === '' ? null : val)),
  featured: z.boolean().default(false),
  is_sample: z.boolean().default(false),
});

export type PropertyFormInput = z.input<typeof propertyFormSchema>;
export type PropertyFormOutput = z.output<typeof propertyFormSchema>;

export const siteSettingsSchema = z.object({
  business_name: z.string().trim().min(2).max(120),
  director_name: z.string().trim().min(2).max(100),
  phone: phoneSchema,
  whatsapp: phoneSchema,
  email: z.string().trim().email('Enter a valid contact email'),
  office_address: z.string().trim().min(5).max(300),
  business_hours: z.string().trim().min(3).max(120),
  rera_note: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .transform((val) => (val === '' ? null : val)),
});

export type SiteSettingsInput = z.input<typeof siteSettingsSchema>;
export type SiteSettingsOutput = z.output<typeof siteSettingsSchema>;
