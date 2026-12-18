import { z } from 'zod';

const userRoleFields = {
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().min(1).max(256),
  scope: z.enum(['system', 'workspace']),
};

export const createUserRoleSchema = z.object(userRoleFields).strict();
export type CreateUserRoleDto = z.infer<typeof createUserRoleSchema>;

export const updateUserRoleSchema = z
  .object({
    name: userRoleFields.name.optional(),
    description: userRoleFields.description.optional(),
    scope: userRoleFields.scope.optional(),
  })
  .strict()
  .refine((input) => Object.keys(input).length > 0, {
    message: 'At least one field must be provided',
  });
export type UpdateUserRoleDto = z.infer<typeof updateUserRoleSchema>;

export const userRoleIdSchema = z.string().uuid();
