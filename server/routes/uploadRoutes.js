import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import express from 'express';
import multer from 'multer';
import { protect, requireBusiness } from '../middleware/auth.js';

function resolveUploadDir() {
  const preferred = path.resolve(process.cwd(), 'uploads');
  try {
    if (!fs.existsSync(preferred)) {
      fs.mkdirSync(preferred, { recursive: true });
    }
    return preferred;
  } catch {
    const tmpDir = path.join(os.tmpdir(), 'charlex-uploads');
    try {
      if (!fs.existsSync(tmpDir)) {
        fs.mkdirSync(tmpDir, { recursive: true });
      }
    } catch {
      // ignore on strictly read-only runtimes
    }
    return tmpDir;
  }
}

const UPLOAD_DIR = resolveUploadDir();

const ALLOWED_MIME = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      cb(
        Object.assign(new Error('Only JPG, PNG, WebP, and GIF images are allowed.'), {
          statusCode: 400,
        })
      );
      return;
    }
    cb(null, true);
  },
});

const router = express.Router();

router.post('/', protect, requireBusiness, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No image file provided.' });
  }

  const ext = ALLOWED_MIME.get(req.file.mimetype);
  const safeName = `${crypto.randomUUID()}${ext}`;
  const targetPath = path.resolve(UPLOAD_DIR, safeName);

  if (!targetPath.startsWith(UPLOAD_DIR + path.sep)) {
    return res.status(400).json({ message: 'Invalid upload path.' });
  }

  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const dataUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
    return res.status(201).json({ url: dataUrl });
  }

  try {
    fs.writeFileSync(targetPath, req.file.buffer);
    return res.status(201).json({
      url: `/uploads/${safeName}`,
    });
  } catch {
    const dataUrl = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
    return res.status(201).json({ url: dataUrl });
  }
});

export { UPLOAD_DIR };
export default router;
