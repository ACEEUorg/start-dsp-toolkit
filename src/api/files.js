import { Router } from 'express';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname, join, relative, resolve, sep } from 'path';
import { requireAuth } from '../lib/auth.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..');
const ASSETS_DIR = join(PROJECT_ROOT, 'public', 'assets');

const router = Router();

// Resolve a client-supplied path ("/assets/images/1.jpg" or "images/1.jpg") to an
// absolute path. Returns null if it is malformed or points outside the assets folder.
function resolveAssetPath(input) {
  if (typeof input !== 'string' || input.includes('\0')) return null;
  const fullPath = resolve(ASSETS_DIR, input.replace(/^\/assets\//, '').replace(/^\/+/, ''));
  return fullPath === ASSETS_DIR || fullPath.startsWith(ASSETS_DIR + sep) ? fullPath : null;
}

// Same, but for operations on an entry: the assets folder itself is not a valid target.
function resolveAssetEntry(input) {
  const fullPath = resolveAssetPath(input);
  return fullPath === ASSETS_DIR ? null : fullPath;
}

function isPlainFilename(name) {
  return typeof name === 'string' && name !== '.' && name !== '..' && !/[/\\\0]/.test(name);
}

// Uploads are served from the admin's own origin, so types that can carry scripts
// (html, svg, xml, js, ...) must stay out. Keep in sync with #fileInput in tool-edit.html.
const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'xlsm', 'ppt', 'pptx'];
const TYPE_ERROR = `File type not allowed. Allowed types: ${ALLOWED_EXTENSIONS.join(', ')}`;

function hasAllowedExtension(name) {
  return ALLOWED_EXTENSIONS.includes(path.extname(name).slice(1).toLowerCase());
}

// Runs before multer, so nothing is written when the folder is invalid
function requireValidUploadFolder(req, res, next) {
  req.uploadDir = resolveAssetPath(req.query.folder || '');
  if (!req.uploadDir) {
    return res.status(400).json({ error: 'Invalid folder' });
  }
  next();
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Errors must go to cb: multer does not catch throws here, they would end the process
    try {
      fs.mkdirSync(req.uploadDir, { recursive: true });
    } catch (err) {
      return cb(err);
    }
    cb(null, req.uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

// Runs before the storage callbacks, so rejected files are never written
function checkFile(req, file, cb) {
  let message = null;
  if (!isPlainFilename(file.originalname)) message = 'Invalid file name';
  else if (!hasAllowedExtension(file.originalname)) message = TYPE_ERROR;
  
  if (message) return cb(Object.assign(new Error(message), { status: 400 }));
  cb(null, true);
}

const upload = multer({ 
  storage,
  fileFilter: checkFile,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB
});

// Answer upload errors as JSON instead of Express' HTML error page
function handleUpload(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'File too large (max. 50 MB)' });
    }
    if (err.status === 400 || err instanceof multer.MulterError) {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: 'Upload failed' });
  });
}

// List files in a directory
router.get('/files', (req, res) => {
  const dir = resolveAssetPath(req.query.folder || '');
  
  if (!dir) {
    return res.status(400).json({ error: 'Invalid folder' });
  }
  
  const folder = relative(ASSETS_DIR, dir).split(sep).join('/');
  
  if (!fs.existsSync(dir)) {
    return res.json({ files: [], folders: [] });
  }
  
  const items = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  const folders = [];
  
  for (const item of items) {
    const itemPath = join(dir, item.name);
    const relativePath = folder ? `${folder}/${item.name}` : item.name;
    
    if (item.isDirectory()) {
      folders.push({ name: item.name, path: relativePath });
    } else {
      const stats = fs.statSync(itemPath);
      files.push({
        name: item.name,
        path: `/assets/${relativePath}`.replace(/\/+/g, '/'),
        size: stats.size,
        modified: stats.mtime
      });
    }
  }
  
  res.json({ files, folders });
});

// List all assets recursively (for search)
router.get('/files/all', (req, res) => {
  function walkDir(dir, base = '') {
    const items = fs.readdirSync(dir, { withFileTypes: true });
    const result = [];
    
    for (const item of items) {
      const itemPath = join(dir, item.name);
      const relativePath = base ? `${base}/${item.name}` : item.name;
      
      if (item.isDirectory()) {
        result.push(...walkDir(itemPath, relativePath));
      } else {
        result.push({
          name: item.name,
          path: `/assets/${relativePath}`
        });
      }
    }
    return result;
  }
  
  if (!fs.existsSync(ASSETS_DIR)) {
    return res.json({ files: [] });
  }
  
  const files = walkDir(ASSETS_DIR);
  res.json({ files });
});

// Upload file
router.post('/upload', requireAuth, requireValidUploadFolder, handleUpload, (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  
  const path = `/assets/${relative(ASSETS_DIR, req.file.path).split(sep).join('/')}`;
  res.json({ 
    success: true,
    path,
    filename: req.file.filename,
    originalName: req.file.originalname
  });
});

// Delete file
router.delete('/files', requireAuth, (req, res) => {
  const filePath = req.query.path;
  
  if (!filePath) {
    return res.status(400).json({ error: 'File path required' });
  }
  
  const fullPath = resolveAssetEntry(filePath);
  
  if (!fullPath) {
    return res.status(400).json({ error: 'Invalid file path' });
  }
  
  if (!fs.existsSync(fullPath)) {
    return res.status(404).json({ error: 'File not found' });
  }
  
  try {
    fs.unlinkSync(fullPath);
    res.json({ success: true, path: filePath });
  } catch {
    res.status(500).json({ error: 'Failed to delete file' });
  }
});

// Rename file
router.put('/files/rename', requireAuth, (req, res) => {
  const { oldPath, newName } = req.body;
  
  if (!oldPath || !newName) {
    return res.status(400).json({ error: 'Old path and new name required' });
  }
  
  const oldFullPath = resolveAssetEntry(oldPath);
  
  if (!oldFullPath) {
    return res.status(400).json({ error: 'Invalid file path' });
  }
  
  if (!isPlainFilename(newName)) {
    return res.status(400).json({ error: 'Invalid file name' });
  }
  
  const dir = path.dirname(oldFullPath);
  const newFullPath = join(dir, newName);
  
  if (!fs.existsSync(oldFullPath)) {
    return res.status(404).json({ error: 'File not found' });
  }
  
  // Otherwise an allowed upload could be turned into e.g. an .html file afterwards
  if (fs.statSync(oldFullPath).isFile() && !hasAllowedExtension(newName)) {
    return res.status(400).json({ error: TYPE_ERROR });
  }
  
  if (fs.existsSync(newFullPath)) {
    return res.status(400).json({ error: 'A file with that name already exists' });
  }
  
  try {
    fs.renameSync(oldFullPath, newFullPath);
    const newPath = oldPath.replace(/[^/]+$/, newName);
    res.json({ success: true, oldPath, newPath });
  } catch {
    res.status(500).json({ error: 'Failed to rename file' });
  }
});

export default router;
