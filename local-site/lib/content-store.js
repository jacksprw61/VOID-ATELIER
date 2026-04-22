const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'site-content.json');
const MEDIA_FOLDERS = {
  images: path.join('assets', 'images'),
  videos: path.join('assets', 'videos'),
  fonts: path.join('assets', 'fonts'),
  logos: path.join('assets', 'logos')
};

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function writeJson(filePath, value) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function sortByName(entries = []) {
  return [...entries].sort((left, right) => {
    if (left.kind !== right.kind) {
      return left.kind.localeCompare(right.kind);
    }

    return left.name.localeCompare(right.name);
  });
}

function inferProjectCategory(project = {}) {
  const explicitCategory = String(project.category || '').trim().toLowerCase();

  if (explicitCategory === 'commercial' || explicitCategory === 'residential') {
    return explicitCategory;
  }

  const type = String(project.type || '').trim().toLowerCase();
  const residentialHints = ['residential', 'house', 'home', 'villa', 'apartment', 'housing', 'private'];

  if (residentialHints.some((hint) => type.includes(hint))) {
    return 'residential';
  }

  return 'commercial';
}

function normalizeHomeEntrySection(section = {}) {
  return {
    featuredImage: '',
    featuredAlt: '',
    projectIds: [],
    ...section,
    projectIds: Array.isArray(section.projectIds)
      ? section.projectIds.map((value) => String(value || '').trim()).filter(Boolean)
      : []
  };
}

function normalizeContent(content) {
  const next = structuredClone(content);

  next.site ||= {};
  next.site.navigation ||= [];
  next.site.footer ||= {};
  next.site.typography ||= {};
  next.site.typography.sans = {
    family: 'Inter',
    file: '',
    weight: '100 900',
    style: 'normal',
    ...next.site.typography.sans
  };
  next.site.typography.serif = {
    family: 'Playfair Display',
    file: '',
    weight: '400 900',
    style: 'normal',
    ...next.site.typography.serif
  };
  next.home ||= {};
  next.home.heroSlides ||= [];
  next.home.ctaBand ||= {};
  next.home.entry ||= {};
  next.home.entry.commercial = normalizeHomeEntrySection(next.home.entry.commercial);
  next.home.entry.residential = normalizeHomeEntrySection(next.home.entry.residential);
  next.worksPage ||= {};
  next.studioPage ||= { blocks: [] };
  next.contactPage ||= { form: { fields: [] } };
  next.contactPage.form ||= { fields: [] };
  next.contactPage.form.fields ||= [];
  next.projects ||= [];

  next.projects = next.projects.map((project, index) => ({
    status: 'draft',
    showOnHome: true,
    showOnWorks: true,
    order: index + 1,
    category: inferProjectCategory(project),
    tags: [],
    gallery: [],
    hero: { type: 'image', src: '', poster: '', loop: false },
    ...project,
    category: inferProjectCategory(project),
    order: Number(project.order ?? index + 1)
  }));

  return next;
}

function loadContent() {
  return normalizeContent(readJson(DATA_FILE));
}

function saveContent(content) {
  const normalized = normalizeContent(content);
  writeJson(DATA_FILE, normalized);
  return normalized;
}

function sanitizeFileName(fileName = 'asset') {
  const ext = path.extname(fileName);
  const base = path.basename(fileName, ext);
  const safeBase = base
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'asset';

  const safeExt = ext
    .toLowerCase()
    .replace(/[^a-z0-9.]/g, '') || '';

  return `${safeBase}${safeExt}`;
}

function findAvailableFilePath(rootDir, relativeFolder, fileName) {
  const folderPath = path.join(rootDir, relativeFolder);
  const ext = path.extname(fileName);
  const base = path.basename(fileName, ext);
  let candidate = sanitizeFileName(fileName);
  let attempt = 1;

  fs.mkdirSync(folderPath, { recursive: true });

  while (fs.existsSync(path.join(folderPath, candidate))) {
    attempt += 1;
    candidate = `${base}-${attempt}${ext}`;
  }

  return {
    fileName: candidate,
    absolutePath: path.join(folderPath, candidate),
    relativePath: path.posix.join(relativeFolder.replace(/\\/g, '/'), candidate)
  };
}

function dataUrlToBuffer(dataUrl) {
  const match = /^data:([^;,]+)?(?:;charset=[^;,]+)?;base64,(.+)$/i.exec(String(dataUrl || ''));

  if (!match) {
    throw new Error('Invalid data URL payload');
  }

  return {
    mimeType: match[1] || 'application/octet-stream',
    buffer: Buffer.from(match[2], 'base64')
  };
}

function buildMediaEntry(rootDir, kind, absolutePath) {
  const stats = fs.statSync(absolutePath);
  const relativePath = path.relative(rootDir, absolutePath).replace(/\\/g, '/');

  return {
    kind,
    name: path.basename(absolutePath),
    relativePath,
    url: `/${relativePath}`,
    sizeBytes: stats.size,
    modifiedAt: stats.mtime.toISOString()
  };
}

function walkFiles(folderPath) {
  const entries = [];

  if (!fs.existsSync(folderPath)) {
    return entries;
  }

  for (const name of fs.readdirSync(folderPath)) {
    const entryPath = path.join(folderPath, name);
    const stats = fs.statSync(entryPath);

    if (stats.isDirectory()) {
      entries.push(...walkFiles(entryPath));
      continue;
    }

    entries.push(entryPath);
  }

  return entries;
}

function listMediaAssets(rootDir) {
  const items = [];

  Object.entries(MEDIA_FOLDERS).forEach(([kind, relativeFolder]) => {
    const folderPath = path.join(rootDir, relativeFolder);
    const files = walkFiles(folderPath);
    files.forEach((filePath) => {
      items.push(buildMediaEntry(rootDir, kind, filePath));
    });
  });

  return sortByName(items);
}

function resolveMediaPath(rootDir, relativePath) {
  const normalizedPath = String(relativePath || '')
    .trim()
    .replace(/\\/g, '/')
    .replace(/^\/+/, '');

  if (!normalizedPath) {
    throw new Error('Media path is required');
  }

  const absolutePath = path.resolve(rootDir, normalizedPath);
  const allowedRoots = Object.values(MEDIA_FOLDERS).map((folder) => path.resolve(rootDir, folder));
  const insideAllowedRoot = allowedRoots.some((allowedRoot) => absolutePath.startsWith(`${allowedRoot}${path.sep}`));

  if (!insideAllowedRoot) {
    throw new Error('Media path must stay inside the managed asset folders');
  }

  return {
    normalizedPath,
    absolutePath
  };
}

function saveUploadedAsset(rootDir, payload) {
  const folder = String(payload.folder || '').trim().toLowerCase();
  const relativeFolder = MEDIA_FOLDERS[folder];

  if (!relativeFolder) {
    throw new Error('Unsupported media folder');
  }

  const fileName = sanitizeFileName(payload.fileName || 'asset');
  const { buffer } = dataUrlToBuffer(payload.dataUrl);
  const target = findAvailableFilePath(rootDir, relativeFolder, fileName);
  fs.writeFileSync(target.absolutePath, buffer);

  return buildMediaEntry(rootDir, folder, target.absolutePath);
}

function deleteMediaAssets(rootDir, relativePaths = []) {
  const deleted = [];
  const missing = [];
  const seen = new Set();

  for (const relativePath of relativePaths) {
    const { normalizedPath, absolutePath } = resolveMediaPath(rootDir, relativePath);

    if (seen.has(normalizedPath)) {
      continue;
    }

    seen.add(normalizedPath);

    if (!fs.existsSync(absolutePath)) {
      missing.push(normalizedPath);
      continue;
    }

    const stats = fs.statSync(absolutePath);

    if (!stats.isFile()) {
      throw new Error('Only files can be deleted from the media library');
    }

    deleted.push(buildMediaEntry(rootDir, 'deleted', absolutePath));
    fs.unlinkSync(absolutePath);
  }

  return {
    deleted,
    missing
  };
}

module.exports = {
  DATA_FILE,
  MEDIA_FOLDERS,
  deleteMediaAssets,
  listMediaAssets,
  loadContent,
  saveContent,
  saveUploadedAsset
};
