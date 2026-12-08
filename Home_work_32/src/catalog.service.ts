import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { GraphQLError } from 'graphql';
import type { z } from 'zod';
import type {
  courseFilterInput,
  courseInput,
  courseSortInput,
  lessonInput,
  paginationInput,
  updateCourseInput,
} from './validation.js';

type Course = z.infer<typeof courseInput> & { id: string; createdAt: Date };

export type Lesson = z.infer<typeof lessonInput> & { id: string; createdAt: Date };

type Pagination = z.infer<typeof paginationInput>;

function paginate<T>(items: T[], { page, limit }: Pagination) {
  const offset = (page - 1) * limit;
  return {
    items: items.slice(offset, offset + limit),
    pageInfo: { page, limit, total: items.length },
  };
}

@Injectable()
export class CatalogService {
  private readonly courses = new Map<string, Course>();
  private readonly lessons: Lesson[] = [];

  listCourses(
    filter: z.infer<typeof courseFilterInput>,
    pagination: Pagination,
    sort: z.infer<typeof courseSortInput>,
  ) {
    const query = filter.q?.toLowerCase();
    const courses = [...this.courses.values()].filter(
      (course) =>
        (!filter.status || course.status === filter.status) &&
        (!query || course.title.toLowerCase().includes(query)),
    );
    const direction = sort.createdAt === 'ASC' ? 1 : -1;
    courses.sort((a, b) => direction * (a.createdAt.getTime() - b.createdAt.getTime()));
    return paginate(courses, pagination);
  }

  getCourse(id: string) {
    return this.courses.get(id) ?? null;
  }

  requireCourse(id: string) {
    const course = this.getCourse(id);
    if (!course) {
      throw new GraphQLError(`Course "${id}" not found`, {
        extensions: { code: 'NOT_FOUND' },
      });
    }
    return course;
  }

  createCourse(input: z.infer<typeof courseInput>) {
    const course = { ...input, id: randomUUID(), createdAt: new Date() };
    this.courses.set(course.id, course);
    return course;
  }

  updateCourse(id: string, input: z.infer<typeof updateCourseInput>) {
    const course = { ...this.requireCourse(id), ...input };
    this.courses.set(id, course);
    return course;
  }

  createLesson(input: z.infer<typeof lessonInput>) {
    this.requireCourse(input.courseId);
    const lesson = { ...input, id: randomUUID(), createdAt: new Date() };
    this.lessons.push(lesson);
    return lesson;
  }

  listLessons(courseId: string, pagination: Pagination) {
    this.requireCourse(courseId);
    const [lessons] = this.lessonsByCourseIds([courseId]);
    return paginate(lessons, pagination);
  }

  lessonsByCourseIds(courseIds: readonly string[]) {
    const unordered = Number.MAX_SAFE_INTEGER;
    const groups = new Map<string, Lesson[]>(courseIds.map((id) => [id, []]));
    for (const lesson of this.lessons) {
      groups.get(lesson.courseId)?.push(lesson);
    }
    return courseIds.map((id) =>
      (groups.get(id) ?? []).sort(
        (a, b) => (a.order ?? unordered) - (b.order ?? unordered),
      ),
    );
  }
}
