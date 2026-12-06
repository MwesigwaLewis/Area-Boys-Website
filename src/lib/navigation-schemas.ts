import { z } from 'zod';

const orderIndexSchema = z.number().int().min(0);

export const CreateNavigationSchema = z.object({
  name: z.string().trim().min(1).max(50),
  label: z.string().trim().min(1).max(100),
  isActive: z.boolean().default(true),
  orderIndex: orderIndexSchema.default(0),
});

export const UpdateNavigationSchema = CreateNavigationSchema.partial()
  .refine((data) => Object.keys(data).length > 0, 'At least one field is required.');

const navigationItemFields = {
  label: z.string().trim().min(1).max(100),
  path: z.string().trim().min(1).max(500),
  isExternal: z.boolean(),
  isActive: z.boolean(),
  orderIndex: orderIndexSchema,
  parentId: z.string().nullable().optional(),
  featureToggleId: z.string().nullable().optional(),
};

export function getNavigationPathError(path: string, isExternal: boolean): string | null {
  if (isExternal && !/^https?:\/\/[^\s]+$/i.test(path)) {
    return 'External links must use an http or https URL.';
  }
  if (!isExternal && (!path.startsWith('/') || path.startsWith('//') || path.includes('\\'))) {
    return 'Internal links must start with a single slash.';
  }
  return null;
}

const navigationItemSchema = z.object({
  ...navigationItemFields,
  isExternal: navigationItemFields.isExternal.default(false),
  isActive: navigationItemFields.isActive.default(true),
  orderIndex: navigationItemFields.orderIndex.default(0),
}).superRefine((data, context) => {
  const pathError = getNavigationPathError(data.path, data.isExternal);
  if (pathError) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['path'],
      message: pathError,
    });
  }
});

export const CreateNavigationItemSchema = navigationItemSchema;

export const UpdateNavigationItemSchema = z.object(navigationItemFields)
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'At least one field is required.');
