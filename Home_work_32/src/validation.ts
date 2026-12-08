import { GraphQLError } from 'graphql';
import { z } from 'zod';

export const idInput = z.string().refine((id) => id.trim().length > 0, {
  message: 'ID must not be blank',
});

export const courseInput = z.object({
  title: z.string().trim().min(1).max(100),
  description: z.string().max(500).nullish(),
  status: z.enum(['draft', 'published']),
});

export const updateCourseInput = courseInput.partial();

export const lessonInput = z.object({
  courseId: idInput,
  title: courseInput.shape.title,
  durationMin: z.number().int().nullish(),
  order: z.number().int().nullish(),
});

export const paginationInput = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(10),
});

export const courseFilterInput = z.object({
  status: courseInput.shape.status.nullish(),
  q: z.string().trim().nullish(),
});

export const courseSortInput = z.object({
  createdAt: z.enum(['ASC', 'DESC']).nullish(),
});

export function validate<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    const message = result.error.issues
      .map((issue) => [...issue.path, issue.message].join(' — '))
      .join(', ');
    throw new GraphQLError(message, { extensions: { code: 'BAD_USER_INPUT' } });
  }
  return result.data;
}
