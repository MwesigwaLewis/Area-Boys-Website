import { z } from 'zod';

const orderIndexSchema = z.number().int().min(0);

export const CreateStorySectionSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional(),
  isActive: z.boolean().default(true),
  orderIndex: orderIndexSchema.default(0),
});

export const UpdateStorySectionSchema = CreateStorySectionSchema.partial()
  .refine((data) => Object.keys(data).length > 0, 'At least one field is required.');

const timelineEntryFields = {
  date: z.string().trim().max(64).refine(
    (value) => value === '' || !Number.isNaN(Date.parse(value)),
    'Enter a valid date.'
  ).optional(),
  title: z.string().trim().min(1).max(200),
  description: z.string().max(5000),
  location: z.string().max(200).optional(),
  isActive: z.boolean(),
  orderIndex: orderIndexSchema,
  photographId: z.string().optional(),
};

export const CreateTimelineEntrySchema = z.object({
  ...timelineEntryFields,
  isActive: timelineEntryFields.isActive.default(true),
  orderIndex: timelineEntryFields.orderIndex.default(0),
});

export const UpdateTimelineEntrySchema = CreateTimelineEntrySchema.partial()
  .extend({ photographId: z.string().nullable().optional() })
  .refine((data) => Object.keys(data).length > 0, 'At least one field is required.');
