import { Logger } from '@nestjs/common';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { register } from 'tsconfig-paths';
import { ApiExceptionFilter } from './presentation/http/api-exception.filter';
import { ApiResultInterceptor } from './presentation/http/api-result.interceptor';

async function bootstrap() {
  register({ baseUrl: __dirname, paths: { '@/*': ['*'] } });
  const appModulePath = pathToFileURL(
    createRequire(__filename).resolve('@/app.module'),
  ).href;
  const { NestFactory } = await import('@nestjs/core');
  const { SwaggerModule, DocumentBuilder } = await import('@nestjs/swagger');
  const { apiReference } = await import('@scalar/nestjs-api-reference');
  const appModule = (await import(
    appModulePath
  )) as typeof import('@/app.module');
  const app = await NestFactory.create(appModule.AppModule);
  app.useGlobalInterceptors(new ApiResultInterceptor());
  app.useGlobalFilters(new ApiExceptionFilter());
  const openApiConfig = new DocumentBuilder()
    .setTitle('Dev Vault API')
    .setDescription('Dev Vault backend API documentation.')
    .setVersion('1.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'bearer',
    )
    .build();
  const openApiDocument = SwaggerModule.createDocument(app, openApiConfig);
  SwaggerModule.setup('docs', app, openApiDocument, {
    jsonDocumentUrl: 'openapi.json',
  });
  app.use('/reference', apiReference({ content: openApiDocument }));
  const allowedOrigins = (
    process.env.FRONTEND_ORIGINS ??
    'http://localhost:210,http://127.0.0.1:210,http://localhost:4210,http://127.0.0.1:4210'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.enableCors({ origin: allowedOrigins });
  await app.listen(process.env.PORT ?? 3000);
  const address = new URL(await app.getUrl());
  const port = address.port || process.env.PORT || '80';
  const logger = new Logger('Bootstrap');
  logger.log(`Backend is running on port ${port}`);
  logger.log(`API docs: ${new URL('/docs', address)}`);
  logger.log(`API reference: ${new URL('/reference', address)}`);
}
void bootstrap();
