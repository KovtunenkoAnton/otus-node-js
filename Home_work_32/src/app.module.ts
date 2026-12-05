import { join } from 'node:path';
import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { Module } from '@nestjs/common';
import { GraphQLISODateTime, GraphQLModule } from '@nestjs/graphql';
import DataLoader from 'dataloader';
import { CourseResolver, LessonResolver } from './catalog.resolvers.js';
import { CatalogService, type Lesson } from './catalog.service.js';

@Module({
  providers: [CatalogService],
  exports: [CatalogService],
})
class CatalogModule {}

@Module({
  imports: [
    CatalogModule,
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      imports: [CatalogModule],
      inject: [CatalogService],
      useFactory: (catalog: CatalogService) => ({
        typePaths: [join(import.meta.dirname, '../schema.graphql')],
        resolvers: { DateTime: GraphQLISODateTime },
        includeStacktraceInErrorResponses: false,
        context: () => ({
          lessonsByCourse: new DataLoader<string, Lesson[]>(async (courseIds) =>
            catalog.lessonsByCourseIds(courseIds),
          ),
        }),
      }),
    }),
  ],
  providers: [CourseResolver, LessonResolver],
})
export class AppModule {}
