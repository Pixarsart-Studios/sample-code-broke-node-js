import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { NextFunction, Request, Response } from 'express';
import { existsSync, mkdirSync } from 'fs';
import { join, resolve } from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true,
  });

  const corsOrigin = process.env.CORS_ORIGIN;
  const allowedOrigins = corsOrigin
    ? corsOrigin
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean)
    : [];

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }

      if (!allowedOrigins.length || allowedOrigins.includes('*')) {
        callback(null, true);
        return;
      }

      callback(null, allowedOrigins.includes(origin));
    },
    credentials: true,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'X-Requested-With'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.setGlobalPrefix('api');

  const uploadsDir = resolve(process.cwd(), 'uploads');
  if (!existsSync(uploadsDir)) {
    mkdirSync(uploadsDir, { recursive: true });
  }
  app.useStaticAssets(uploadsDir, { prefix: '/uploads' });

  const frontendBuildDir = process.env.FRONTEND_BUILD_DIR ?? 'Fortune600-webappV2/build';
  const frontendDirCandidates = [
    resolve(process.cwd(), frontendBuildDir),
    resolve(__dirname, '..', frontendBuildDir),
    resolve(__dirname, '..', '..', frontendBuildDir),
  ];

  const resolvedFrontendBuildDir = frontendDirCandidates.find((candidate) =>
    existsSync(resolve(candidate, 'index.html')),
  );

  if (resolvedFrontendBuildDir) {
    const frontendIndexPath = resolve(resolvedFrontendBuildDir, 'index.html');

    app.useStaticAssets(resolvedFrontendBuildDir);
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }

      res.sendFile(frontendIndexPath);
    });

    console.log(`[Frontend] Serving static app from: ${resolvedFrontendBuildDir}`);
  } else {
    console.warn(
      `[Frontend] React build not found. Checked: ${frontendDirCandidates.join(', ')}. Root route will return 404.`,
    );
  }

  const port = process.env.PORT ?? 3000;
  const server = await app.listen(port);

  const requestTimeoutMs = Number(process.env.API_REQUEST_TIMEOUT_MS ?? 900000);
  const headersTimeoutMs = Number(process.env.API_HEADERS_TIMEOUT_MS ?? requestTimeoutMs + 10000);
  const socketTimeoutMs = Number(process.env.API_SOCKET_TIMEOUT_MS ?? requestTimeoutMs);

  if (Number.isFinite(requestTimeoutMs) && requestTimeoutMs > 0) {
    server.requestTimeout = requestTimeoutMs;
  }

  if (Number.isFinite(headersTimeoutMs) && headersTimeoutMs > 0) {
    server.headersTimeout = headersTimeoutMs;
  }

  if (Number.isFinite(socketTimeoutMs) && socketTimeoutMs > 0) {
    server.setTimeout(socketTimeoutMs);
  }
}

bootstrap();
