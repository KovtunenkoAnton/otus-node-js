import { Args, Context, Mutation, Parent, Query, ResolveField, Resolver } from '@nestjs/graphql';
import type DataLoader from 'dataloader';
import { CatalogService, type Lesson } from './catalog.service.js';
import {
  courseFilterInput,
  courseInput,
  courseSortInput,
  idInput,
  lessonInput,
  paginationInput,
  updateCourseInput,
  validate,
} from './validation.js';

type LessonsLoader = DataLoader<string, Lesson[]>;

@Resolver('Course')
export class CourseResolver {
  constructor(private readonly catalog: CatalogService) {}

  @Query()
  courses(
    @Args('filter') filter: unknown,
    @Args('pagination') pagination: unknown,
    @Args('sort') sort: unknown,
  ) {
    return this.catalog.listCourses(
      validate(courseFilterInput, filter ?? {}),
      validate(paginationInput, pagination ?? {}),
      validate(courseSortInput, sort ?? {}),
    );
  }

  @Query()
  course(@Args('id') id: string) {
    return this.catalog.getCourse(validate(idInput, id));
  }

  @Mutation()
  createCourse(@Args('input') input: unknown) {
    return this.catalog.createCourse(validate(courseInput, input));
  }

  @Mutation()
  updateCourse(@Args('id') id: string, @Args('input') input: unknown) {
    return this.catalog.updateCourse(validate(idInput, id), validate(updateCourseInput, input));
  }

  @ResolveField()
  lessons(@Parent() course: { id: string }, @Context('lessonsByCourse') loader: LessonsLoader) {
    return loader.load(course.id);
  }
}

@Resolver('Lesson')
export class LessonResolver {
  constructor(private readonly catalog: CatalogService) {}

  @Query()
  lessons(@Args('courseId') courseId: string, @Args('pagination') pagination: unknown) {
    return this.catalog.listLessons(
      validate(idInput, courseId),
      validate(paginationInput, pagination ?? {}),
    );
  }

  @Mutation()
  createLesson(@Args('input') input: unknown, @Context('lessonsByCourse') loader: LessonsLoader) {
    const lesson = this.catalog.createLesson(validate(lessonInput, input));
    loader.clear(lesson.courseId);
    return lesson;
  }

  @ResolveField()
  course(@Parent() lesson: Lesson) {
    return this.catalog.requireCourse(lesson.courseId);
  }
}
