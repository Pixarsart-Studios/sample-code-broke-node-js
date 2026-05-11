import { BadRequestException } from '@nestjs/common';
import { diskStorage } from 'multer';
import { existsSync, mkdirSync } from 'fs';
import { extname, join } from 'path';
import { randomUUID } from 'crypto';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]);

const ALLOWED_ZIP_MIME_TYPES = new Set([
  'application/zip',
  'application/x-zip-compressed',
  'application/octet-stream',
]);

const ALLOWED_XML_MIME_TYPES = new Set([
  'application/xml',
  'text/xml',
  'application/octet-stream',
  'text/plain',
]);

const ALLOWED_TICKET_ATTACHMENT_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'application/zip',
]);

export const imageUploadRoot = join(process.cwd(), 'uploads');

export function ensureImageUploadDir(subFolder: string) {
  const dir = join(imageUploadRoot, subFolder);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }

  return dir;
}

export function createImageMulterOptions(subFolder: string) {
  return {
    storage: diskStorage({
      destination: (_req, _file, cb) => {
        cb(null, ensureImageUploadDir(subFolder));
      },
      filename: (_req, file, cb) => {
        const extension = extname(file.originalname || '').toLowerCase();
        const fallbackExtension = file.mimetype === 'image/svg+xml' ? '.svg' : '.png';
        cb(null, `${Date.now()}-${randomUUID()}${extension || fallbackExtension}`);
      },
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req: unknown, file: Express.Multer.File, cb: (error: Error | null, acceptFile: boolean) => void) => {
      if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        cb(new BadRequestException('Only image files are allowed') as unknown as Error, false);
        return;
      }

      cb(null, true);
    },
  };
}

export function createTicketAttachmentMulterOptions() {
  return {
    storage: diskStorage({
      destination: (_req, _file, cb) => {
        cb(null, ensureImageUploadDir('ticket-attachments'));
      },
      filename: (_req, file, cb) => {
        const extension = extname(file.originalname || '').toLowerCase();
        cb(null, `${Date.now()}-${randomUUID()}${extension || ''}`);
      },
    }),
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (
      _req: unknown,
      file: Express.Multer.File,
      cb: (error: Error | null, acceptFile: boolean) => void,
    ) => {
      if (!ALLOWED_TICKET_ATTACHMENT_MIME_TYPES.has(file.mimetype)) {
        cb(
          new BadRequestException('Only images, documents, and PDFs are allowed for ticket attachments') as unknown as Error,
          false,
        );
        return;
      }

      cb(null, true);
    },
  };
}

export function toPublicUploadPath(subFolder: string, fileName: string) {
  return `/uploads/${subFolder}/${fileName}`;
}

export function createThemeCreateMulterOptions() {
  return {
    storage: diskStorage({
      destination: (_req, file, cb) => {
        if (file.fieldname === 'imageFile') {
          cb(null, ensureImageUploadDir('theme-images'));
          return;
        }

        if (file.fieldname === 'themeFile') {
          cb(null, ensureImageUploadDir('theme-zips'));
          return;
        }

        cb(new BadRequestException('Invalid upload field') as unknown as Error, '');
      },
      filename: (_req, file, cb) => {
        const extension = extname(file.originalname || '').toLowerCase();

        if (file.fieldname === 'themeFile') {
          cb(null, `${Date.now()}-${randomUUID()}${extension || '.zip'}`);
          return;
        }

        const fallbackExtension = file.mimetype === 'image/svg+xml' ? '.svg' : '.png';
        cb(null, `${Date.now()}-${randomUUID()}${extension || fallbackExtension}`);
      },
    }),
    limits: { fileSize: 50 * 1024 * 1024 },
    fileFilter: (
      _req: unknown,
      file: Express.Multer.File,
      cb: (error: Error | null, acceptFile: boolean) => void,
    ) => {
      if (file.fieldname === 'imageFile') {
        if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
          cb(new BadRequestException('Only image files are allowed for imageFile') as unknown as Error, false);
          return;
        }

        cb(null, true);
        return;
      }

      if (file.fieldname === 'themeFile') {
        const isZipByMime = ALLOWED_ZIP_MIME_TYPES.has(file.mimetype);
        const isZipByName = (file.originalname || '').toLowerCase().endsWith('.zip');
        if (!isZipByMime && !isZipByName) {
          cb(new BadRequestException('Only .zip files are allowed for themeFile') as unknown as Error, false);
          return;
        }

        cb(null, true);
        return;
      }

      cb(new BadRequestException('Invalid upload field') as unknown as Error, false);
    },
  };
}

export function createDemoFilesMulterOptions() {
  return {
    storage: diskStorage({
      destination: (_req, file, cb) => {
        if (file.fieldname === 'demoXmlFile') {
          cb(null, ensureImageUploadDir('demo-xml'));
          return;
        }

        if (file.fieldname === 'screenshotFile') {
          cb(null, ensureImageUploadDir('demo-screenshots'));
          return;
        }

        cb(new BadRequestException('Invalid upload field') as unknown as Error, '');
      },
      filename: (_req, file, cb) => {
        const extension = extname(file.originalname || '').toLowerCase();

        if (file.fieldname === 'demoXmlFile') {
          cb(null, `${Date.now()}-${randomUUID()}${extension || '.xml'}`);
          return;
        }

        const fallbackExtension = file.mimetype === 'image/svg+xml' ? '.svg' : '.png';
        cb(null, `${Date.now()}-${randomUUID()}${extension || fallbackExtension}`);
      },
    }),
    limits: { fileSize: 20 * 1024 * 1024 },
    fileFilter: (
      _req: unknown,
      file: Express.Multer.File,
      cb: (error: Error | null, acceptFile: boolean) => void,
    ) => {
      if (file.fieldname === 'demoXmlFile') {
        const isXmlByMime = ALLOWED_XML_MIME_TYPES.has(file.mimetype);
        const isXmlByName = (file.originalname || '').toLowerCase().endsWith('.xml');
        if (!isXmlByMime && !isXmlByName) {
          cb(new BadRequestException('Only XML files are allowed for demoXmlFile') as unknown as Error, false);
          return;
        }

        cb(null, true);
        return;
      }

      if (file.fieldname === 'screenshotFile') {
        if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
          cb(new BadRequestException('Only image files are allowed for screenshotFile') as unknown as Error, false);
          return;
        }

        cb(null, true);
        return;
      }

      cb(new BadRequestException('Invalid upload field') as unknown as Error, false);
    },
  };
}

export function createDemoImagesMulterOptions() {
  return {
    storage: diskStorage({
      destination: (_req, _file, cb) => {
        cb(null, ensureImageUploadDir('demo-images'));
      },
      filename: (_req, file, cb) => {
        const extension = extname(file.originalname || '').toLowerCase();
        const fallbackExtension = file.mimetype === 'image/svg+xml' ? '.svg' : '.png';
        cb(null, `${Date.now()}-${randomUUID()}${extension || fallbackExtension}`);
      },
    }),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (
      _req: unknown,
      file: Express.Multer.File,
      cb: (error: Error | null, acceptFile: boolean) => void,
    ) => {
      if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        cb(new BadRequestException('Only image files are allowed for demo images') as unknown as Error, false);
        return;
      }

      cb(null, true);
    },
  };
}
