import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import express from 'express';
import multer from 'multer';
import { protect, requireBusiness } from '../middleware/auth.js';

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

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
      cb(Object.assign(new Error('Only JPG, PNG, WebP, and GIF images are allowed.'), { statusCode: 400 }));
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

  fs.writeFileSync(targetPath, req.file.buffer);

  return res.status(201).json({
    url: `/uploads/${safeName}`,
  });
});

export { UPLOAD_DIR };
export default router;
