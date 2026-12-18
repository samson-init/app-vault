import { createUserRoleSchema, updateUserRoleSchema } from './user-role.dto';

describe('user role DTOs', () => {
  it('trims and validates required create fields', () => {
    expect(
      createUserRoleSchema.parse({
        name: '  moderator ',
        description: '  Can moderate content. ',
        scope: 'workspace',
      }),
    ).toEqual({
      name: 'moderator',
      description: 'Can moderate content.',
      scope: 'workspace',
    });

    expect(
      createUserRoleSchema.safeParse({
        name: ' ',
        description: 'Description',
        scope: 'workspace',
        unexpected: true,
      }).success,
    ).toBe(false);
    expect(
      createUserRoleSchema.safeParse({
        name: 'moderator',
        description: 'Description',
      }).success,
    ).toBe(false);
  });

  it('requires at least one valid field for updates', () => {
    expect(updateUserRoleSchema.safeParse({}).success).toBe(false);
    expect(
      updateUserRoleSchema.safeParse({ description: 'Updated role' }).success,
    ).toBe(true);
    expect(
      updateUserRoleSchema.safeParse({ name: 'admin', unexpected: true })
        .success,
    ).toBe(false);
  });
});
