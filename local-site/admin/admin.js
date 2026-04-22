(function () {
  const app = document.getElementById('app');

  const sectionMeta = {
    dashboard: {
      title: 'Dashboard',
      description: 'Site geneline ait ozet, hizli durum ve yonetim akislarini buradan gorursun.'
    },
    home: {
      title: 'Home Page',
      description: 'Split giris ekranini, hero videolarini ve anasayfa alt CTA bolumunu duzenle.'
    },
    works: {
      title: 'Works & Projects',
      description: 'Projeleri sirala, yayin durumlarini degistir ve galeri/hero icerigini yonet.'
    },
    studio: {
      title: 'Studio Page',
      description: 'Studio kahraman gorselini ve icerik bloklarini guncelle.'
    },
    contact: {
      title: 'Contact Page',
      description: 'Iletisim sayfasi basligi, form alanlari ve kart metinlerini yonet.'
    },
    settings: {
      title: 'Site Settings',
      description: 'Logo, navigation ve footer alanlari dahil ortak site ayarlarini duzenle.'
    },
    media: {
      title: 'Media Library',
      description: 'Local asset klasorlerini tara, dosya yukle ve pathleri formlara yerlestir.'
    }
  };

  const state = {
    loading: true,
    saving: false,
    uploading: false,
    deletingMedia: false,
    pendingHomeEntrySave: false,
    dirty: false,
    content: null,
    media: [],
    activeSection: 'dashboard',
    selectedProjectId: null,
    lastFocusedBind: '',
    ui: {
      mediaFilter: 'all',
      uploadFolder: 'images',
      selectedMediaPaths: [],
      dragProjectId: '',
      dropProjectId: '',
      dropProjectPosition: '',
      assetPickerOpen: false,
      assetPickerBind: '',
      assetPickerScope: 'content',
      assetPickerKind: 'images',
      assetPickerTitle: '',
      assetPickerMultiple: false,
      assetPickerSelection: [],
      pendingAssetUploadBind: '',
      pendingAssetUploadScope: 'content',
      pendingAssetUploadKind: 'images'
    },
    message: '',
    error: '',
    apiBase: ''
  };

  const HOME_ENTRY_CATEGORIES = ['commercial', 'residential'];

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeCssString(value) {
    return String(value ?? '')
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"');
  }

  function slugify(value) {
    return String(value || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'new-project';
  }

  function prettifyFontFamilyFromPath(filePath) {
    const rawName = String(filePath || '')
      .split('/')
      .pop()
      .replace(/\.[^.]+$/, '')
      .replace(/[-_]+/g, ' ')
      .replace(/\bregular\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!rawName) {
      return '';
    }

    return rawName.replace(/\b\w/g, (character) => character.toUpperCase());
  }

  function normalizeProjectCategory(project = {}) {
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

  function projectCategoryLabel(category) {
    return normalizeProjectCategory({ category }) === 'residential' ? 'Residential' : 'Commercial';
  }

  function homeProjectPickerKey(category) {
    const normalizedCategory = normalizeProjectCategory({ category });
    return `homeProjectPicker${normalizedCategory.charAt(0).toUpperCase()}${normalizedCategory.slice(1)}`;
  }

  function normalizeHomeEntryConfig(entry = {}) {
    return {
      featuredImage: '',
      featuredAlt: '',
      projectIds: [],
      ...entry,
      projectIds: Array.isArray(entry.projectIds)
        ? entry.projectIds.map((value) => String(value || '').trim()).filter(Boolean)
        : []
    };
  }

  function toPublicAssetPath(filePath) {
    const normalized = String(filePath || '')
      .trim()
      .replace(/\\/g, '/')
      .replace(/^\/+/, '');

    return normalized ? `/${normalized}` : '';
  }

  function renderAdminTypographyPreviewStyles() {
    const typography = state.content?.site?.typography || {};
    const sans = typography.sans || {};
    const serif = typography.serif || {};
    const blocks = [];

    if (sans.file) {
      blocks.push(`@font-face {
  font-family: "__AdminSelectedSans";
  src: url("${escapeCssString(toPublicAssetPath(sans.file))}");
  font-style: ${escapeCssString(sans.style || 'normal')};
  font-weight: ${escapeCssString(sans.weight || '400')};
  font-display: swap;
}`);
    }

    if (serif.file) {
      blocks.push(`@font-face {
  font-family: "__AdminSelectedSerif";
  src: url("${escapeCssString(toPublicAssetPath(serif.file))}");
  font-style: ${escapeCssString(serif.style || 'normal')};
  font-weight: ${escapeCssString(serif.weight || '400')};
  font-display: swap;
}`);
    }

    blocks.push(`.typography-preview-grid {
  --preview-sans-family: ${sans.file ? '"__AdminSelectedSans"' : '"AdminInter"'}, "Segoe UI", sans-serif;
  --preview-serif-family: ${serif.file ? '"__AdminSelectedSerif"' : '"AdminPlayfair"'}, Georgia, serif;
}`);

    return blocks.join('\n');
  }

  function contentPathTokens(path) {
    return String(path || '')
      .split('.')
      .filter(Boolean)
      .map((token) => (/^\d+$/.test(token) ? Number(token) : token));
  }

  function getByPath(source, path) {
    return contentPathTokens(path).reduce((result, token) => (result == null ? result : result[token]), source);
  }

  function setByPath(source, path, nextValue) {
    const tokens = contentPathTokens(path);
    if (!tokens.length) return;

    let cursor = source;
    for (let index = 0; index < tokens.length - 1; index += 1) {
      cursor = cursor[tokens[index]];
    }

    cursor[tokens[tokens.length - 1]] = nextValue;
  }

  function normalizeProjects(sortByOrder = false) {
    if (!state.content) return;
    const sourceProjects = Array.isArray(state.content.projects) ? state.content.projects : [];
    const orderedProjects = sortByOrder
      ? [...sourceProjects].sort((left, right) => Number(left.order || 0) - Number(right.order || 0))
      : [...sourceProjects];

    state.content.projects = orderedProjects
      .map((project, index) => ({
        status: 'draft',
        showOnHome: true,
        showOnWorks: true,
        category: normalizeProjectCategory(project),
        tags: [],
        gallery: [],
        hero: { type: 'image', src: '', poster: '', loop: false },
        ...project,
        category: normalizeProjectCategory(project),
        order: index + 1
      }));

    if (!state.selectedProjectId && state.content.projects[0]) {
      state.selectedProjectId = state.content.projects[0].id;
    }

    if (state.selectedProjectId && !state.content.projects.some((project) => project.id === state.selectedProjectId)) {
      state.selectedProjectId = state.content.projects[0]?.id || null;
    }
  }

  function normalizeHomeConfiguration() {
    if (!state.content) return;

    state.content.home ||= {};
    state.content.home.heroSlides ||= [];
    state.content.home.ctaBand ||= {};
    state.content.home.entry ||= {};
    HOME_ENTRY_CATEGORIES.forEach((category) => {
      state.content.home.entry[category] = normalizeHomeEntryConfig(state.content.home.entry[category]);
      const validProjectIds = new Set(getProjectsByCategory(category).map((project) => project.id));
      state.content.home.entry[category].projectIds = state.content.home.entry[category].projectIds
        .filter((projectId) => validProjectIds.has(projectId));
      const pickerKey = homeProjectPickerKey(category);
      if (typeof state.ui[pickerKey] !== 'string') {
        state.ui[pickerKey] = '';
      }
    });
  }

  function isHomeEntryBinding(bind) {
    return String(bind || '').startsWith('home.entry.');
  }

  function getProjects() {
    return state.content?.projects || [];
  }

  function getProjectsByCategory(category) {
    const normalizedCategory = normalizeProjectCategory({ category });
    return getProjects().filter((project) => normalizeProjectCategory(project) === normalizedCategory);
  }

  function getHomeEntry(category) {
    normalizeHomeConfiguration();
    const normalizedCategory = normalizeProjectCategory({ category });
    return state.content.home.entry[normalizedCategory];
  }

  function getHomeEntrySelectedProjects(category) {
    const categoryProjects = getProjectsByCategory(category);
    const selectedIds = getHomeEntry(category).projectIds || [];
    const projectsById = new Map(categoryProjects.map((project) => [project.id, project]));
    return selectedIds
      .map((projectId) => projectsById.get(projectId))
      .filter(Boolean);
  }

  function getImageChoices(currentValue = '') {
    const choices = [{ label: 'Auto (use first matching project cover)', value: '' }];
    const imageItems = state.media
      .filter((item) => item.kind === 'images')
      .map((item) => ({
        label: item.name,
        value: item.relativePath
      }));

    if (currentValue && !imageItems.some((item) => item.value === currentValue)) {
      imageItems.unshift({
        label: `Current: ${currentValue}`,
        value: currentValue
      });
    }

    return [...choices, ...imageItems];
  }

  function getFilteredMediaItems() {
    return state.ui.mediaFilter === 'all'
      ? state.media
      : state.media.filter((item) => item.kind === state.ui.mediaFilter);
  }

  function getLatestDashboardMediaItems(limit = 6) {
    return [...(state.media || [])]
      .filter((item) => item.kind !== 'fonts')
      .sort((left, right) => {
        const leftTime = Date.parse(left.modifiedAt || '') || 0;
        const rightTime = Date.parse(right.modifiedAt || '') || 0;

        if (leftTime !== rightTime) {
          return rightTime - leftTime;
        }

        return String(right.relativePath || '').localeCompare(String(left.relativePath || ''));
      })
      .slice(0, limit);
  }

  function setSelectedMediaPaths(paths = []) {
    const availablePaths = new Set((state.media || []).map((item) => item.relativePath));
    const nextSelection = [];

    paths.forEach((itemPath) => {
      const normalizedPath = String(itemPath || '').trim();
      if (!normalizedPath || !availablePaths.has(normalizedPath) || nextSelection.includes(normalizedPath)) {
        return;
      }
      nextSelection.push(normalizedPath);
    });

    state.ui.selectedMediaPaths = nextSelection;
  }

  function isProjectVisualSequenceBind(bind = '') {
    return /^projects\.\d+\.__visualSequence$/.test(String(bind || ''));
  }

  function getProjectVisualSequenceIndex(bind = '') {
    const match = /^projects\.(\d+)\.__visualSequence$/.exec(String(bind || ''));
    return match ? Number(match[1]) : -1;
  }

  function getProjectVisualSequence(project = {}) {
    const items = [];
    const hero = project.hero || {};

    if (hero.type !== 'video' && hero.src) {
      items.push({
        src: hero.src,
        alt: project.coverAlt || project.title || ''
      });
    }

    (project.gallery || []).forEach((item) => {
      if (item?.src) {
        items.push({
          src: item.src,
          alt: item.alt || ''
        });
      }
    });

    return items;
  }

  function dedupeVisualSequenceItems(items = []) {
    const seen = new Set();
    const result = [];

    items.forEach((item) => {
      const source = typeof item === 'string' ? item : item?.src;
      const normalizedSource = String(source || '').trim();

      if (!normalizedSource || seen.has(normalizedSource)) {
        return;
      }

      seen.add(normalizedSource);
      result.push({
        src: normalizedSource,
        alt: typeof item === 'string' ? '' : String(item?.alt || '').trim()
      });
    });

    return result;
  }

  function applyProjectVisualSequence(projectIndex, items = []) {
    const project = state.content?.projects?.[projectIndex];
    if (!project) return;

    const previousAltByPath = new Map(
      getProjectVisualSequence(project).map((item) => [item.src, String(item.alt || '').trim()])
    );
    const nextItems = dedupeVisualSequenceItems(items).map((item, index) => {
      const fallbackAlt = previousAltByPath.get(item.src)
        || (index === 0 ? String(project.coverAlt || '').trim() : '')
        || String(project.title || '').trim();

      return {
        src: item.src,
        alt: String(item.alt || fallbackAlt).trim()
      };
    });
    const heroItem = nextItems[0] || null;

    project.hero ||= {
      type: 'image',
      src: '',
      poster: '',
      loop: false
    };

    project.hero.type = 'image';
    project.hero.src = heroItem?.src || '';
    project.hero.poster = '';
    project.hero.loop = false;
    project.gallery = nextItems.slice(1).map((item) => ({
      src: item.src,
      alt: item.alt
    }));

    if (heroItem && !String(project.coverAlt || '').trim()) {
      project.coverAlt = heroItem.alt || String(project.title || '').trim();
    }

    normalizeProjects();
    setDirty(true);
  }

  function getProjectVisualSelection(bind = '') {
    const projectIndex = getProjectVisualSequenceIndex(bind);
    const project = state.content?.projects?.[projectIndex];
    return project ? getProjectVisualSequence(project).map((item) => item.src) : [];
  }

  function setAssetPickerSelection(paths = [], kind = state.ui.assetPickerKind || 'images') {
    const availablePaths = new Set(getAssetPickerItems(kind).map((item) => item.relativePath));
    const nextSelection = [];

    paths.forEach((itemPath) => {
      const normalizedPath = String(itemPath || '').trim();
      if (!normalizedPath || !availablePaths.has(normalizedPath) || nextSelection.includes(normalizedPath)) {
        return;
      }

      nextSelection.push(normalizedPath);
    });

    state.ui.assetPickerSelection = nextSelection;
  }

  function toggleAssetPickerSelection(itemPath) {
    const normalizedPath = String(itemPath || '').trim();
    if (!normalizedPath) return;

    if ((state.ui.assetPickerSelection || []).includes(normalizedPath)) {
      setAssetPickerSelection(
        (state.ui.assetPickerSelection || []).filter((path) => path !== normalizedPath),
        state.ui.assetPickerKind || 'images'
      );
      return;
    }

    setAssetPickerSelection(
      [...(state.ui.assetPickerSelection || []), normalizedPath],
      state.ui.assetPickerKind || 'images'
    );
  }

  function toggleSelectedMediaPath(itemPath, shouldSelect) {
    const nextSelection = new Set(state.ui.selectedMediaPaths || []);

    if (shouldSelect) {
      nextSelection.add(itemPath);
    } else {
      nextSelection.delete(itemPath);
    }

    setSelectedMediaPaths(Array.from(nextSelection));
  }

  function getReferencedMediaPaths(value = state.content, result = new Set()) {
    if (Array.isArray(value)) {
      value.forEach((item) => getReferencedMediaPaths(item, result));
      return result;
    }

    if (value && typeof value === 'object') {
      Object.values(value).forEach((item) => getReferencedMediaPaths(item, result));
      return result;
    }

    if (typeof value === 'string') {
      const normalized = value.trim().replace(/\\/g, '/').replace(/^\/+/, '');
      if (normalized.startsWith('assets/')) {
        result.add(normalized);
      }
    }

    return result;
  }

  function getSelectedProjectIndex() {
    return getProjects().findIndex((project) => project.id === state.selectedProjectId);
  }

  function getSelectedProject() {
    const index = getSelectedProjectIndex();
    return index >= 0 ? getProjects()[index] : null;
  }

  function getProjectListItemTarget(event) {
    const target = event.target?.closest?.('.project-list-item[data-project-id]');
    return target && app.contains(target) ? target : null;
  }

  function moveArrayItem(items, index, delta) {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= items.length) return;
    const [item] = items.splice(index, 1);
    items.splice(nextIndex, 0, item);
  }

  function moveProjectToIndex(fromIndex, toIndex) {
    const projects = state.content?.projects;
    if (!Array.isArray(projects)) return false;
    if (fromIndex < 0 || toIndex < 0 || fromIndex >= projects.length || toIndex >= projects.length) return false;
    if (fromIndex === toIndex) return false;

    const [project] = projects.splice(fromIndex, 1);
    projects.splice(toIndex, 0, project);
    normalizeProjects();
    state.selectedProjectId = project.id;
    return true;
  }

  function moveProjectRelative(index, direction) {
    return moveProjectToIndex(index, index + direction);
  }

  function moveProjectAroundTarget(sourceId, targetId, placeAfter = false) {
    const projects = state.content?.projects || [];
    const fromIndex = projects.findIndex((project) => project.id === sourceId);
    const targetIndex = projects.findIndex((project) => project.id === targetId);

    if (fromIndex < 0 || targetIndex < 0 || fromIndex === targetIndex) {
      return false;
    }

    let insertIndex = targetIndex;

    if (fromIndex < targetIndex) {
      insertIndex -= 1;
    }

    if (placeAfter) {
      insertIndex += 1;
    }

    return moveProjectToIndex(fromIndex, insertIndex);
  }

  function resetProjectDragState() {
    state.ui.dragProjectId = '';
    state.ui.dropProjectId = '';
    state.ui.dropProjectPosition = '';
  }

  function clearProjectDropIndicators() {
    app.querySelectorAll('.project-list-item.is-drop-before, .project-list-item.is-drop-after')
      .forEach((node) => {
        node.classList.remove('is-drop-before', 'is-drop-after');
      });
  }

  function setProjectDropIndicator(target, position) {
    clearProjectDropIndicators();

    if (!target || !position) {
      state.ui.dropProjectId = '';
      state.ui.dropProjectPosition = '';
      return;
    }

    target.classList.add(position === 'after' ? 'is-drop-after' : 'is-drop-before');
    state.ui.dropProjectId = target.dataset.projectId || '';
    state.ui.dropProjectPosition = position;
  }

  function focusInfo() {
    const active = document.activeElement;
    if (active && active.dataset && active.dataset.bind) {
      return {
        bind: active.dataset.bind,
        start: typeof active.selectionStart === 'number' ? active.selectionStart : null,
        end: typeof active.selectionEnd === 'number' ? active.selectionEnd : null
      };
    }

    if (state.lastFocusedBind) {
      return { bind: state.lastFocusedBind };
    }

    return null;
  }

  function restoreFocus(info) {
    if (!info || !info.bind) return;
    const fields = Array.from(app.querySelectorAll('[data-bind]'));
    const target = fields.find((node) => node.dataset.bind === info.bind);

    if (!target) return;

    target.focus({ preventScroll: true });
    if (typeof info.start === 'number' && typeof target.setSelectionRange === 'function') {
      try {
        target.setSelectionRange(info.start, info.end ?? info.start);
      } catch (error) {
        // Ignore setSelectionRange failures for unsupported field types.
      }
    }
  }

  function setDirty(nextDirty = true) {
    state.dirty = nextDirty;
  }

  function setMessage(message, isError = false) {
    if (isError) {
      state.error = message;
      state.message = '';
      return;
    }

    state.error = '';
    state.message = message;
  }

  function formatValue(value) {
    return escapeHtml(String(value ?? ''));
  }

  function getAssetUploadFolder(kind = 'images') {
    if (kind === 'videos' || kind === 'fonts' || kind === 'logos') {
      return kind;
    }

    return 'images';
  }

  function getAssetAccept(kind = 'images') {
    switch (kind) {
      case 'videos':
        return 'video/*,.mp4,.webm,.mov,.m4v';
      case 'fonts':
        return '.woff,.woff2,.ttf,.otf,.eot';
      case 'logos':
      case 'images':
      default:
        return 'image/*,.png,.jpg,.jpeg,.webp,.gif,.svg';
    }
  }

  function getAssetPickerItems(kind = 'images') {
    return state.media.filter((item) => item.kind === kind);
  }

  function getMediaItemByPath(filePath = '') {
    const normalized = String(filePath || '').trim().replace(/\\/g, '/');
    if (!normalized) return null;
    return state.media.find((item) => item.relativePath === normalized) || null;
  }

  function getAssetDisplayName(value = '', fallback = 'No file selected') {
    const mediaItem = getMediaItemByPath(value);
    if (mediaItem?.name) {
      return mediaItem.name;
    }

    const normalized = String(value || '').trim().replace(/\\/g, '/');
    if (!normalized) {
      return fallback;
    }

    return normalized.split('/').filter(Boolean).pop() || normalized;
  }

  function getAssetQuickPickItems(kind = 'images', selectedValue = '', limit = 8) {
    const items = getAssetPickerItems(kind);
    const selectedItem = getMediaItemByPath(selectedValue);
    const remaining = items.filter((item) => item.relativePath !== selectedValue);
    const safeLimit = Math.max(1, Number(limit) || 8);

    if (selectedItem) {
      return [selectedItem, ...remaining.slice(0, safeLimit - 1)];
    }

    return remaining.slice(0, safeLimit);
  }

  function renderInlineAssetChoices(bind, scope, kind, value, title, options = {}) {
    if (options.quickPick === false || kind === 'fonts') {
      return '';
    }

    const items = getAssetQuickPickItems(kind, value, options.quickPickLimit || 8);

    if (!items.length) {
      return `<div class="asset-choice-empty">Bu turde henuz medya yok. Upload ile yeni dosya ekleyebilirsin.</div>`;
    }

    return `<div class="asset-choice-grid">
      ${items.map((item) => {
        const selectedClass = item.relativePath === value ? ' is-selected' : '';
        return `<button
          type="button"
          class="asset-choice-card${selectedClass}"
          data-action="pick-media-item"
          data-bind="${escapeHtml(bind)}"
          data-scope="${escapeHtml(scope)}"
          data-kind="${escapeHtml(kind)}"
          data-path="${escapeHtml(item.relativePath)}"
          title="${escapeHtml(`${title}: ${item.name}`)}"
        >
          <div class="media-preview asset-choice-preview">${renderMediaPreview(item)}</div>
          <div class="asset-choice-meta">
            <strong class="asset-choice-name">${escapeHtml(item.name)}</strong>
            <span class="asset-choice-kind">${escapeHtml(item.kind)}</span>
          </div>
        </button>`;
      }).join('')}
    </div>`;
  }

  function renderAssetPreview(value, kind, label) {
    const publicPath = toPublicAssetPath(value);

    if (!publicPath) {
      return '<div class="asset-preview is-empty"><span>No file selected</span></div>';
    }

    if (kind === 'videos') {
      return `<div class="asset-preview"><video src="${escapeHtml(publicPath)}" muted playsinline preload="metadata"></video></div>`;
    }

    if (kind === 'images' || kind === 'logos') {
      return `<div class="asset-preview"><img src="${escapeHtml(publicPath)}" alt="${escapeHtml(label)}"></div>`;
    }

    return `<div class="asset-preview"><code>${escapeHtml(value)}</code></div>`;
  }

  function renderAssetField(label, path, value, options = {}) {
    const scope = options.scope || 'content';
    const kind = options.assetKind || 'images';
    const placeholder = options.placeholder || 'No file selected';
    const help = options.help ? `<div class="helper-text">${escapeHtml(options.help)}</div>` : '';
    const preview = options.preview === false ? '' : renderAssetPreview(value, kind, label);
    const selectedName = getAssetDisplayName(value, placeholder);
    const selectedItem = getMediaItemByPath(value);
    const selectedMeta = selectedItem
      ? `${selectedItem.kind} • ${(selectedItem.sizeBytes / 1024).toFixed(1)} KB`
      : (value ? 'Custom file' : 'No file selected');
    const quickChoices = renderInlineAssetChoices(path, scope, kind, value, label, options);

    return `<div class="field">
      <label for="${escapeHtml(path)}">${escapeHtml(label)}</label>
      <div class="asset-field">
        <button type="button" id="${escapeHtml(path)}" class="asset-current" data-bind="${escapeHtml(path)}" data-scope="${scope}">
          <strong>${escapeHtml(selectedName)}</strong>
          <span>${escapeHtml(selectedMeta)}</span>
        </button>
        <div class="asset-action-row">
          <button type="button" class="admin-button-secondary" data-action="open-media-picker" data-bind="${escapeHtml(path)}" data-scope="${escapeHtml(scope)}" data-kind="${escapeHtml(kind)}" data-title="${escapeHtml(label)}">Gallery</button>
          <button type="button" class="admin-button-ghost" data-action="upload-media-for-field" data-bind="${escapeHtml(path)}" data-scope="${escapeHtml(scope)}" data-kind="${escapeHtml(kind)}" data-title="${escapeHtml(label)}">Upload</button>
          ${value ? `<button type="button" class="mini-button" data-action="clear-media-field" data-bind="${escapeHtml(path)}" data-scope="${escapeHtml(scope)}" data-title="${escapeHtml(label)}">Clear</button>` : ''}
        </div>
        ${preview}
        ${quickChoices}
      </div>
      ${help}
    </div>`;
  }

  function inputField(label, path, value, options = {}) {
    const type = options.type || 'text';
    const placeholder = options.placeholder ? ` placeholder="${escapeHtml(options.placeholder)}"` : '';
    const help = options.help ? `<div class="helper-text">${escapeHtml(options.help)}</div>` : '';
    const scope = options.scope || 'content';
    const format = options.format ? ` data-format="${escapeHtml(options.format)}"` : '';

    return `<div class="field">
      <label for="${escapeHtml(path)}">${escapeHtml(label)}</label>
      <input id="${escapeHtml(path)}" class="text-input" data-scope="${scope}" data-bind="${escapeHtml(path)}"${format} type="${escapeHtml(type)}" value="${formatValue(value)}"${placeholder}>
      ${help}
    </div>`;
  }

  function textAreaField(label, path, value, options = {}) {
    const placeholder = options.placeholder ? ` placeholder="${escapeHtml(options.placeholder)}"` : '';
    const help = options.help ? `<div class="helper-text">${escapeHtml(options.help)}</div>` : '';
    const scope = options.scope || 'content';
    const format = options.format ? ` data-format="${escapeHtml(options.format)}"` : '';

    return `<div class="field">
      <label for="${escapeHtml(path)}">${escapeHtml(label)}</label>
      <textarea id="${escapeHtml(path)}" class="text-area" data-scope="${scope}" data-bind="${escapeHtml(path)}"${format}${placeholder}>${formatValue(value)}</textarea>
      ${help}
    </div>`;
  }

  function selectField(label, path, value, choices, options = {}) {
    const scope = options.scope || 'content';
    const optionMarkup = choices
      .map((choice) => {
        const selected = String(choice.value) === String(value) ? ' selected' : '';
        return `<option value="${escapeHtml(choice.value)}"${selected}>${escapeHtml(choice.label)}</option>`;
      })
      .join('');

    return `<div class="field">
      <label for="${escapeHtml(path)}">${escapeHtml(label)}</label>
      <select id="${escapeHtml(path)}" class="select-input" data-scope="${scope}" data-bind="${escapeHtml(path)}">
        ${optionMarkup}
      </select>
    </div>`;
  }

  function checkboxField(label, path, checked, options = {}) {
    const scope = options.scope || 'content';

    return `<label class="checkbox-chip">
      <input type="checkbox" data-scope="${scope}" data-bind="${escapeHtml(path)}" ${checked ? 'checked' : ''}>
      <span>${escapeHtml(label)}</span>
    </label>`;
  }

  function renderSidebar() {
    const projects = getProjects();
    const publishedProjects = projects.filter((project) => project.status === 'published').length;

    const items = [
      { key: 'dashboard', label: 'Dashboard', count: projects.length },
      { key: 'home', label: 'Home', count: state.content?.home?.heroSlides?.length || 0 },
      { key: 'works', label: 'Works', count: publishedProjects },
      { key: 'studio', label: 'Studio', count: state.content?.studioPage?.blocks?.length || 0 },
      { key: 'contact', label: 'Contact', count: state.content?.contactPage?.form?.fields?.length || 0 },
      { key: 'settings', label: 'Settings', count: state.content?.site?.navigation?.length || 0 },
      { key: 'media', label: 'Media', count: state.media.length }
    ];

    return `<aside class="admin-sidebar">
      <div class="admin-brand">
        <img src="../${escapeHtml(state.content?.site?.logoPath || 'assets/logos/logo-dark.png')}" alt="Void Studio">
        <p>Local content desk for the static rebuild. Save ettigin her sey public HTML dosyalarina tekrar yazilir.</p>
      </div>
      <nav class="admin-nav">
        ${items.map((item) => {
          const activeClass = state.activeSection === item.key ? ' is-active' : '';
          return `<button type="button" data-action="set-section" data-section="${item.key}" class="${activeClass}">
            <span class="admin-nav-label">${item.label}</span>
            <span class="admin-nav-count">${item.count}</span>
          </button>`;
        }).join('')}
      </nav>
      <div class="admin-sidebar-footer">
        <strong>Live path</strong><br>
        <a href="/" target="_blank" rel="noopener noreferrer">http://localhost:5500/</a><br><br>
        <strong>Admin path</strong><br>
        <a href="/admin/" target="_blank" rel="noopener noreferrer">http://localhost:5500/admin/</a>
      </div>
    </aside>`;
  }

  function renderTopbar() {
    const meta = sectionMeta[state.activeSection] || sectionMeta.dashboard;
    return `<div class="admin-topbar">
      <div>
        <h1>${escapeHtml(meta.title)}</h1>
        <p>${escapeHtml(meta.description)}</p>
        ${state.apiBase ? `<p class="helper-text">API source: ${escapeHtml(state.apiBase)}</p>` : ''}
      </div>
      <div class="admin-toolbar">
        <span class="admin-status ${state.dirty ? 'is-dirty' : ''}">${state.dirty ? 'Unsaved' : 'Synced'}</span>
        <button type="button" class="admin-button-ghost" data-action="reload">Reload</button>
        <button type="button" class="admin-button-secondary" data-action="rebuild">Rebuild HTML</button>
        <a class="admin-button-ghost" href="/" target="_blank" rel="noopener noreferrer">Open site</a>
        <button type="button" class="admin-button" data-action="save" ${state.saving ? 'disabled' : ''}>${state.saving ? 'Saving...' : 'Save changes'}</button>
      </div>
    </div>`;
  }

  function renderDashboard() {
    const projects = getProjects();
    const published = projects.filter((project) => project.status === 'published').length;
    const drafts = projects.filter((project) => project.status !== 'published').length;
    const homeVideos = state.content.home.heroSlides.length;
    const recentFiles = getLatestDashboardMediaItems(6);

    return `<section class="panel-grid">
      <div class="stat-grid">
        <div class="stat-card">
          <span>Projects</span>
          <strong>${projects.length}</strong>
        </div>
        <div class="stat-card">
          <span>Published</span>
          <strong>${published}</strong>
        </div>
        <div class="stat-card">
          <span>Drafts</span>
          <strong>${drafts}</strong>
        </div>
        <div class="stat-card">
          <span>Hero Slides</span>
          <strong>${homeVideos}</strong>
        </div>
      </div>

      <div class="panel-grid two-up">
        <div class="panel-card">
          <div class="card-header">
            <div>
              <h2>Quick Look</h2>
              <p>Simdi yayinlanan iceriklerin cogu Works &amp; Projects panelinden yonetiliyor.</p>
            </div>
            <span class="pill">${published} live</span>
          </div>
          <div class="stack">
            ${projects.map((project) => `
              <div class="array-item">
                <div class="array-item-head">
                  <strong>${escapeHtml(project.title)}</strong>
                  <span class="pill ${project.status === 'published' ? '' : 'is-draft'}">${escapeHtml(project.status)}</span>
                </div>
                <p>${escapeHtml(project.location)} / ${escapeHtml(project.year)} / ${escapeHtml(project.type)}</p>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="panel-card">
          <div class="card-header">
            <div>
              <h2>Latest Assets</h2>
              <p>Media kutuphanesindeki en son eklenen gorsel, video ve logo dosyalari. Fontlar burada gosterilmez.</p>
            </div>
            <button type="button" class="admin-button-secondary" data-action="set-section" data-section="media">Go to media</button>
          </div>
          ${recentFiles.length ? `
            <div class="media-grid">
              ${recentFiles.map((item) => `
                <article class="media-card">
                  <div class="media-preview">${renderMediaPreview(item)}</div>
                  <div class="media-card-body">
                    <div class="array-item-head">
                      <strong>${escapeHtml(item.name)}</strong>
                      <span class="pill">${escapeHtml(item.kind)}</span>
                    </div>
                    <code>${escapeHtml(item.relativePath)}</code>
                    <div class="muted-text">${(item.sizeBytes / 1024).toFixed(1)} KB</div>
                    <div class="media-actions">
                      <button type="button" class="mini-button" data-action="copy-media-path" data-path="${escapeHtml(item.relativePath)}">Copy path</button>
                      <a class="mini-button" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">Open</a>
                    </div>
                  </div>
                </article>
              `).join('')}
            </div>
          ` : '<div class="empty-state">Henuz taranan bir media kaydi yok.</div>'}
        </div>
      </div>
    </section>`;
  }

  function renderHomeSection() {
    const slides = state.content.home.heroSlides || [];
    const entryCards = HOME_ENTRY_CATEGORIES.map((category) => {
      const entry = getHomeEntry(category);
      const categoryProjects = getProjectsByCategory(category);
      const selectedProjects = getHomeEntrySelectedProjects(category);
      const availableProjectChoices = [
        { label: 'Select a project', value: '' },
        ...categoryProjects
          .filter((project) => !entry.projectIds.includes(project.id))
          .map((project) => ({
            label: `${project.title}${project.status !== 'published' ? ' (draft)' : ''}`,
            value: project.id
          }))
      ];
      const pickerKey = homeProjectPickerKey(category);
      const previewProject = selectedProjects[0] || categoryProjects[0] || null;
      const previewImagePath = entry.featuredImage || previewProject?.coverImage || '';
      const previewAlt = entry.featuredAlt || previewProject?.coverAlt || previewProject?.title || projectCategoryLabel(category);

      return `
        <div class="array-item home-entry-card">
          <div class="array-item-head">
            <div>
              <strong>${escapeHtml(projectCategoryLabel(category))}</strong>
              <p>${escapeHtml(`${categoryProjects.length} category project${categoryProjects.length === 1 ? '' : 's'}`)}</p>
            </div>
            <span class="pill">${escapeHtml(`${selectedProjects.length} selected`)}</span>
          </div>
          <div class="field-grid two-up">
            ${renderAssetField('Split photo', `home.entry.${category}.featuredImage`, entry.featuredImage, {
              assetKind: 'images',
              preview: false
            })}
            ${inputField('Photo alt', `home.entry.${category}.featuredAlt`, entry.featuredAlt, {
              help: 'Bos kalirsa secili projenin basligi/alt metni kullanilir.'
            })}
          </div>
          <div class="media-preview home-entry-preview">
            ${previewImagePath
              ? `<img src="${escapeHtml(toPublicAssetPath(previewImagePath))}" alt="${escapeHtml(previewAlt)}">`
              : '<code>No image selected</code>'}
          </div>
          <div class="field-grid two-up home-entry-selector-row">
            ${selectField('Add project', pickerKey, state.ui[pickerKey] || '', availableProjectChoices, { scope: 'ui' })}
            <div class="field home-entry-selector-actions">
              <label class="inline-label">Selection</label>
              <button type="button" class="admin-button-secondary" data-action="add-home-entry-project" data-category="${category}" ${(state.ui[pickerKey] || '') ? '' : 'disabled'}>Add selected project</button>
            </div>
          </div>
          <div class="helper-text">Sectigin projeler homepage kartinin altinda bu sirayla gorunur. Bu split secimleri otomatik kaydolur ve anasayfa yeniden uretilir.</div>
          <div class="array-list">
            ${selectedProjects.map((project, index) => `
              <div class="array-item">
                <div class="array-item-head">
                  <div>
                    <strong>${escapeHtml(project.title)}</strong>
                    <p>${escapeHtml(project.type || projectCategoryLabel(category))}</p>
                  </div>
                  <div class="array-actions">
                    <button type="button" class="mini-button" data-action="move-home-entry-project" data-category="${category}" data-index="${index}" data-direction="-1">Up</button>
                    <button type="button" class="mini-button" data-action="move-home-entry-project" data-category="${category}" data-index="${index}" data-direction="1">Down</button>
                    <button type="button" class="danger-button" data-action="remove-home-entry-project" data-category="${category}" data-project-id="${escapeHtml(project.id)}">Remove</button>
                  </div>
                </div>
                <div class="pill-row">
                  <span class="pill ${project.status === 'published' ? '' : 'is-draft'}">${escapeHtml(project.status)}</span>
                  <span class="pill">${escapeHtml(project.type || projectCategoryLabel(category))}</span>
                </div>
              </div>
            `).join('') || '<div class="empty-state">Bu panel icin henuz secili proje yok.</div>'}
          </div>
        </div>`;
    }).join('');

    return `<section class="panel-grid">
      <div class="notice">Homepage giriste ikiye bolunen bir secim ekrani olarak kurgulaniyor. Buradan split kartlarin fotografini ve altinda gorunecek projeleri tek tek belirleyebilirsin.</div>

      <div class="panel-card">
        <div class="card-header-inline">
          <div>
            <h2>Split Entry</h2>
            <p>Commercial ve Residential kartlarinin buyuk arka plan gorselini ve altindaki proje secimlerini yonet.</p>
          </div>
          <button type="button" class="admin-button-secondary" data-action="set-section" data-section="media">Open media</button>
        </div>
        <div class="panel-grid two-up">
          ${entryCards}
        </div>
      </div>

      <div class="panel-card">
        <div class="card-header">
          <div>
            <h2>Hero</h2>
            <p>Alt category sayfalarinda kullanabilecegin mevcut baslik ve video icerikleri burada duruyor.</p>
          </div>
        </div>
        <div class="field-grid two-up">
          ${inputField('Meta title', 'home.metaTitle', state.content.home.metaTitle)}
          ${inputField('Meta description', 'home.metaDescription', state.content.home.metaDescription)}
          ${inputField('Main title', 'home.title', state.content.home.title)}
          ${inputField('Subtitle', 'home.subtitle', state.content.home.subtitle)}
          ${inputField('CTA label', 'home.ctaLabel', state.content.home.ctaLabel)}
          ${inputField('CTA href', 'home.ctaHref', state.content.home.ctaHref)}
        </div>
      </div>

      <div class="panel-card">
        <div class="card-header-inline">
          <div>
            <h2>Hero Slides</h2>
            <p>Siralamayi degistirebilir, video ve poster pathlerini local media kutuphanesinden ekleyebilirsin.</p>
          </div>
          <button type="button" class="admin-button-secondary" data-action="add-hero-slide">Add slide</button>
        </div>
        <div class="array-list">
          ${slides.map((slide, index) => `
            <div class="array-item">
              <div class="array-item-head">
                <strong>Slide ${index + 1}</strong>
                <div class="array-actions">
                  <button type="button" class="mini-button" data-action="move-hero-slide" data-index="${index}" data-direction="-1">Up</button>
                  <button type="button" class="mini-button" data-action="move-hero-slide" data-index="${index}" data-direction="1">Down</button>
                  <button type="button" class="danger-button" data-action="remove-hero-slide" data-index="${index}">Remove</button>
                </div>
              </div>
              <div class="field-grid two-up">
                ${renderAssetField('Video src', `home.heroSlides.${index}.videoSrc`, slide.videoSrc, {
                  assetKind: 'videos',
                  help: 'Video kutuphanesinden sec veya yeni bir video yukle.'
                })}
                ${renderAssetField('Poster image', `home.heroSlides.${index}.poster`, slide.poster, {
                  assetKind: 'images'
                })}
                ${inputField('Aria label', `home.heroSlides.${index}.label`, slide.label)}
              </div>
            </div>
          `).join('') || '<div class="empty-state">Hero slide yok. En az bir tane ekle.</div>'}
        </div>
      </div>

      <div class="panel-card">
        <div class="card-header">
          <div>
            <h2>CTA Band</h2>
            <p>Anasayfa altindaki cagri bolumu.</p>
          </div>
        </div>
        <div class="field-grid">
          ${inputField('Works section heading', 'home.worksHeading', state.content.home.worksHeading)}
          ${inputField('CTA title', 'home.ctaBand.title', state.content.home.ctaBand.title)}
          ${textAreaField('CTA copy', 'home.ctaBand.copy', state.content.home.ctaBand.copy)}
          <div class="field-grid two-up">
            ${inputField('CTA button label', 'home.ctaBand.buttonLabel', state.content.home.ctaBand.buttonLabel)}
            ${inputField('CTA button href', 'home.ctaBand.buttonHref', state.content.home.ctaBand.buttonHref)}
          </div>
        </div>
      </div>
    </section>`;
  }

  function renderProjectList(projects) {
    return `<div class="panel-card">
      <div class="card-header-inline">
        <div>
          <h2>Projects</h2>
          <p>Bir projeyi secip detaylarini sag tarafta duzenle. Up/down ya da surukle-birak ile sirayi degistirebilirsin.</p>
        </div>
        <button type="button" class="admin-button-secondary" data-action="add-project">Add project</button>
      </div>
      <div class="project-list">
        ${projects.map((project, index) => `
          <button type="button" class="project-list-item ${project.id === state.selectedProjectId ? 'is-active' : ''}" data-action="select-project" data-project-id="${escapeHtml(project.id)}" data-project-index="${index}" draggable="true">
            <strong>${escapeHtml(project.title)}</strong>
            <p>${escapeHtml(project.location)} / ${escapeHtml(project.year)}</p>
            <div class="pill-row">
              <span class="pill ${project.status === 'published' ? '' : 'is-draft'}">${escapeHtml(project.status)}</span>
              <span class="pill">${escapeHtml(projectCategoryLabel(project.category))}</span>
              <span class="pill">#${index + 1}</span>
            </div>
            <span class="project-list-hint">Drag to reorder</span>
          </button>
        `).join('')}
      </div>
    </div>`;
  }

  function renderProjectVisualSequenceEditor(project, projectIndex) {
    const visualItems = getProjectVisualSequence(project);

    return `<div class="panel-card">
      <div class="card-header-inline">
        <div>
          <h2>Project Visuals</h2>
          <p>Gorselleri toplu sec, sirala. Ilk gorsel otomatik hero image olur, kalanlar gallery olarak kullanilir.</p>
        </div>
        <div class="card-header-actions">
          <button
            type="button"
            class="admin-button-secondary"
            data-action="open-media-picker"
            data-bind="projects.${projectIndex}.__visualSequence"
            data-scope="content"
            data-kind="images"
            data-title="Project visuals"
            data-multiple="true"
          >Select images</button>
          <button
            type="button"
            class="admin-button-ghost"
            data-action="upload-media-for-field"
            data-bind="projects.${projectIndex}.__visualSequence"
            data-scope="content"
            data-kind="images"
            data-title="Project visuals"
          >Upload images</button>
          ${visualItems.length ? `<button
            type="button"
            class="mini-button"
            data-action="clear-media-field"
            data-bind="projects.${projectIndex}.__visualSequence"
            data-scope="content"
            data-title="Project visuals"
          >Clear all</button>` : ''}
        </div>
      </div>
      <div class="helper-text">Siralama burada gordugun gibi uygulanir. 1. gorsel hero, 2. ve sonrasindaki gorseller proje galerisine gider.</div>
      <div class="array-list visual-sequence-list">
        ${visualItems.map((item, index) => {
          const mediaItem = getMediaItemByPath(item.src);
          const roleLabel = index === 0 ? 'Hero image' : `Gallery ${index}`;
          const displayName = mediaItem?.name || getAssetDisplayName(item.src, 'Selected image');
          const previewPath = toPublicAssetPath(item.src);

          return `<div class="array-item visual-sequence-item">
            <div class="visual-sequence-preview">
              ${previewPath ? `<img src="${escapeHtml(previewPath)}" alt="${escapeHtml(displayName)}">` : '<code>No preview</code>'}
            </div>
            <div class="visual-sequence-body">
              <div class="array-item-head">
                <div>
                  <strong>${escapeHtml(displayName)}</strong>
                  <p>${escapeHtml(roleLabel)}</p>
                </div>
                <div class="array-actions">
                  <button type="button" class="mini-button" data-action="move-project-visual" data-project-index="${projectIndex}" data-index="${index}" data-direction="-1">Up</button>
                  <button type="button" class="mini-button" data-action="move-project-visual" data-project-index="${projectIndex}" data-index="${index}" data-direction="1">Down</button>
                  <button type="button" class="danger-button" data-action="remove-project-visual" data-project-index="${projectIndex}" data-index="${index}">Remove</button>
                </div>
              </div>
              <div class="pill-row">
                <span class="pill">${escapeHtml(roleLabel)}</span>
                ${mediaItem ? `<span class="pill">${escapeHtml((mediaItem.sizeBytes / 1024).toFixed(1))} KB</span>` : ''}
              </div>
              <code>${escapeHtml(item.src)}</code>
            </div>
          </div>`;
        }).join('') || '<div class="empty-state">Bu proje icin henuz gorsel secilmemis.</div>'}
      </div>
    </div>`;
  }

  function renderWorksSection() {
    const projects = getProjects();
    const project = getSelectedProject();
    const projectIndex = getSelectedProjectIndex();

    return `<section class="project-layout">
      ${renderProjectList(projects)}
      <div class="project-editor">
        ${project ? `
          <div class="panel-card">
            <div class="card-header">
              <div>
                <h2>${escapeHtml(project.title)}</h2>
                <p>Local page file: ${escapeHtml(project.pageFile)}</p>
              </div>
              <div class="array-actions">
                <button type="button" class="mini-button" data-action="move-project" data-index="${projectIndex}" data-direction="-1">Move up</button>
                <button type="button" class="mini-button" data-action="move-project" data-index="${projectIndex}" data-direction="1">Move down</button>
                <button type="button" class="danger-button" data-action="remove-project" data-index="${projectIndex}">Remove</button>
              </div>
            </div>
            <div class="notice">Anasayfadaki bolunmus giris ve category subpage akisi bu alandaki <strong>Category</strong> secimine gore calisir.</div>
            <div class="field-grid two-up">
              ${inputField('Project id', `projects.${projectIndex}.id`, project.id, { help: 'Panel icindeki kalici kimlik. Bosluk yerine tire kullan.' })}
              ${inputField('Page file', `projects.${projectIndex}.pageFile`, project.pageFile, { help: 'Ornek: project-country.html' })}
              ${inputField('Title', `projects.${projectIndex}.title`, project.title)}
              ${inputField('Meta title', `projects.${projectIndex}.metaTitle`, project.metaTitle)}
              ${inputField('Meta description', `projects.${projectIndex}.metaDescription`, project.metaDescription)}
              ${selectField('Status', `projects.${projectIndex}.status`, project.status, [
                { label: 'Published', value: 'published' },
                { label: 'Draft', value: 'draft' }
              ])}
              ${selectField('Category', `projects.${projectIndex}.category`, normalizeProjectCategory(project), [
                { label: 'Commercial', value: 'commercial' },
                { label: 'Residential', value: 'residential' }
              ])}
              ${inputField('Location', `projects.${projectIndex}.location`, project.location)}
              ${inputField('Year', `projects.${projectIndex}.year`, project.year)}
              ${inputField('Type', `projects.${projectIndex}.type`, project.type)}
              ${inputField('Tags', `projects.${projectIndex}.tags`, (project.tags || []).join(', '), {
                format: 'csv',
                help: 'Virgulle ayir: Restaurant, Bar, Cafe'
              })}
              ${renderAssetField('Cover image', `projects.${projectIndex}.coverImage`, project.coverImage, {
                assetKind: 'images'
              })}
              ${inputField('Cover alt', `projects.${projectIndex}.coverAlt`, project.coverAlt)}
            </div>
            <div class="checkbox-row">
              ${checkboxField('Show on home', `projects.${projectIndex}.showOnHome`, project.showOnHome !== false)}
              ${checkboxField('Show on works', `projects.${projectIndex}.showOnWorks`, project.showOnWorks !== false)}
            </div>
          </div>

          <div class="panel-card">
            <div class="card-header">
              <div>
                <h2>Project Copy</h2>
                <p>Proje sayfasindaki lead ve aciklama metni.</p>
              </div>
            </div>
            ${inputField('Lead text', `projects.${projectIndex}.lead`, project.lead || '')}
            ${textAreaField('Description', `projects.${projectIndex}.description`, project.description || '')}
          </div>

          ${renderProjectVisualSequenceEditor(project, projectIndex)}
        ` : '<div class="panel-card"><div class="empty-state">Duzenlemek icin soldan bir proje sec.</div></div>'}
      </div>
    </section>`;
  }

  function renderStudioSection() {
    const blocks = state.content.studioPage.blocks || [];

    return `<section class="panel-grid">
      <div class="panel-card">
        <div class="card-header">
          <div>
            <h2>Hero</h2>
            <p>Studio sayfasinin ust gorseli ve basligi.</p>
          </div>
        </div>
        <div class="field-grid two-up">
          ${inputField('Meta title', 'studioPage.metaTitle', state.content.studioPage.metaTitle)}
          ${inputField('Meta description', 'studioPage.metaDescription', state.content.studioPage.metaDescription)}
          ${inputField('Hero title', 'studioPage.heroTitle', state.content.studioPage.heroTitle)}
          ${renderAssetField('Hero image', 'studioPage.heroImage', state.content.studioPage.heroImage, {
            assetKind: 'images'
          })}
        </div>
      </div>

      <div class="panel-card">
        <div class="card-header-inline">
          <div>
            <h2>Content Blocks</h2>
            <p>About, Process gibi editor bloklari.</p>
          </div>
          <button type="button" class="admin-button-secondary" data-action="add-studio-block">Add block</button>
        </div>
        <div class="array-list">
          ${blocks.map((block, index) => `
            <div class="array-item">
              <div class="array-item-head">
                <strong>Block ${index + 1}</strong>
                <div class="array-actions">
                  <button type="button" class="mini-button" data-action="move-studio-block" data-index="${index}" data-direction="-1">Up</button>
                  <button type="button" class="mini-button" data-action="move-studio-block" data-index="${index}" data-direction="1">Down</button>
                  <button type="button" class="danger-button" data-action="remove-studio-block" data-index="${index}">Remove</button>
                </div>
              </div>
              <div class="field-grid">
                ${inputField('Heading', `studioPage.blocks.${index}.heading`, block.heading)}
                ${textAreaField('Text', `studioPage.blocks.${index}.text`, block.text)}
              </div>
            </div>
          `).join('') || '<div class="empty-state">Studio content block yok.</div>'}
        </div>
      </div>
    </section>`;
  }

  function renderContactSection() {
    const fields = state.content.contactPage.form.fields || [];

    return `<section class="panel-grid">
      <div class="panel-card">
        <div class="card-header">
          <div>
            <h2>Page Content</h2>
            <p>Iletisim sayfasi ust metinleri ve kart basligi.</p>
          </div>
        </div>
        <div class="field-grid two-up">
          ${inputField('Meta title', 'contactPage.metaTitle', state.content.contactPage.metaTitle)}
          ${inputField('Meta description', 'contactPage.metaDescription', state.content.contactPage.metaDescription)}
          ${inputField('Hero title', 'contactPage.heroTitle', state.content.contactPage.heroTitle)}
          ${inputField('Card title', 'contactPage.cardTitle', state.content.contactPage.cardTitle)}
          ${inputField('Submit label', 'contactPage.form.submitLabel', state.content.contactPage.form.submitLabel)}
        </div>
      </div>

      <div class="panel-card">
        <div class="card-header-inline">
          <div>
            <h2>Form Fields</h2>
            <p>Formdaki alanlarin sirasini ve tipini guncelle.</p>
          </div>
          <button type="button" class="admin-button-secondary" data-action="add-contact-field">Add field</button>
        </div>
        <div class="array-list">
          ${fields.map((field, index) => `
            <div class="array-item">
              <div class="array-item-head">
                <strong>Field ${index + 1}</strong>
                <div class="array-actions">
                  <button type="button" class="mini-button" data-action="move-contact-field" data-index="${index}" data-direction="-1">Up</button>
                  <button type="button" class="mini-button" data-action="move-contact-field" data-index="${index}" data-direction="1">Down</button>
                  <button type="button" class="danger-button" data-action="remove-contact-field" data-index="${index}">Remove</button>
                </div>
              </div>
              <div class="field-grid two-up">
                ${inputField('Field id', `contactPage.form.fields.${index}.id`, field.id)}
                ${inputField('Label', `contactPage.form.fields.${index}.label`, field.label)}
                ${selectField('Type', `contactPage.form.fields.${index}.type`, field.type, [
                  { label: 'Text', value: 'text' },
                  { label: 'Email', value: 'email' },
                  { label: 'Telephone', value: 'tel' },
                  { label: 'Textarea', value: 'textarea' }
                ])}
              </div>
            </div>
          `).join('') || '<div class="empty-state">Form field eklenmemis.</div>'}
        </div>
      </div>
    </section>`;
  }

  function renderSettingsSection() {
    const navigation = state.content.site.navigation || [];
    const footer = state.content.site.footer || {};
    const typography = state.content.site.typography || {};
    const sans = typography.sans || {};
    const serif = typography.serif || {};
    const uploadedFontChoices = state.media
      .filter((item) => item.kind === 'fonts')
      .map((item) => ({
        label: item.name,
        value: item.relativePath
      }));
    const sansFontChoices = [
      { label: 'Inter (live site default)', value: '' },
      ...uploadedFontChoices
    ];
    const serifFontChoices = [
      { label: 'Playfair Display (live site default)', value: '' },
      ...uploadedFontChoices
    ];
    const sansSourceLabel = sans.file || 'Built-in Inter';
    const serifSourceLabel = serif.file || 'Built-in Playfair Display';
    const liveSiteMatch = !sans.file && !serif.file;
    const previewStyles = renderAdminTypographyPreviewStyles();
    const liveSitePairLabel = liveSiteMatch ? 'Live site pair aktif' : 'Canli sitede Inter + Playfair Display kullaniliyor';
    const liveSiteNote = liveSiteMatch
      ? 'Su an birebir canli site fontlarini kullaniyorsun.'
      : 'Montserrat secili olsa bile canli sitenin orijinal font ciftlisi Inter ve Playfair Display.';
    const typographyNotice = sans.file || serif.file
      ? 'Canli sitedeki orijinal font seti Inter + Playfair Display. O nedenle 1e1 goruntu icin built-in secenekleri kullan.'
      : 'Su an canli sitedeki orijinal font ciftlisi secili. Ozel font secersen goruntu bilincli olarak degisir.';
    const locationLines = footer.locationLines || [];
    const contactLinks = footer.contactLinks || [];
    const socialLinks = footer.socialLinks || [];

    return `<section class="panel-grid">
      <div class="panel-card">
        <div class="card-header">
          <div>
            <h2>Core Settings</h2>
            <p>Site genelinde tekrar eden ad, aciklama ve logo ayarlari.</p>
          </div>
        </div>
        <div class="field-grid two-up">
          ${inputField('Site name', 'site.siteName', state.content.site.siteName)}
          ${renderAssetField('Logo path', 'site.logoPath', state.content.site.logoPath, {
            assetKind: 'logos'
          })}
          ${inputField('Default description', 'site.defaultDescription', state.content.site.defaultDescription)}
        </div>
      </div>

      <div class="panel-card">
        <div class="card-header">
          <div>
            <h2>Typography</h2>
            <p>Font dosyalarini once Media Library icinde Fonts klasorune yukle. Sonra burada dropdown’dan direkt sec.</p>
          </div>
          <div class="card-header-actions">
            <button type="button" class="admin-button-ghost" data-action="apply-live-fonts">Use live defaults</button>
            <button type="button" class="admin-button-secondary" data-action="set-section" data-section="media">Open media</button>
          </div>
        </div>
        ${previewStyles ? `<style>${previewStyles}</style>` : ''}
        <div class="notice">${typographyNotice}</div>
        <div class="typography-preview-grid">
          <div class="typography-preview-card">
            <div class="array-item-head">
              <strong>Sans preview</strong>
              <span class="pill ${!sans.file ? 'is-live-default' : ''}">${escapeHtml(!sans.file ? 'Inter aktif' : 'Custom sans')}</span>
            </div>
            <p class="typography-preview-meta">Current family: ${escapeHtml(sans.family || 'Inter')}</p>
            <p class="typography-preview-sans">VOID Studio builds calm, contemporary spaces with strong material presence.</p>
            <code class="typography-preview-path">${escapeHtml(sansSourceLabel)}</code>
          </div>
          <div class="typography-preview-card">
            <div class="array-item-head">
              <strong>Serif preview</strong>
              <span class="pill ${!serif.file ? 'is-live-default' : ''}">${escapeHtml(!serif.file ? 'Playfair aktif' : 'Custom serif')}</span>
            </div>
            <p class="typography-preview-meta">Current family: ${escapeHtml(serif.family || 'Playfair Display')}</p>
            <p class="typography-preview-serif">Country House</p>
            <code class="typography-preview-path">${escapeHtml(serifSourceLabel)}</code>
          </div>
          <div class="typography-preview-card typography-preview-card-wide">
            <div class="array-item-head">
              <strong>Live site note</strong>
              <span class="pill ${liveSiteMatch ? 'is-live-default' : ''}">${escapeHtml(liveSitePairLabel)}</span>
            </div>
            <p class="typography-preview-meta">${escapeHtml(liveSiteNote)}</p>
            <p class="typography-preview-sans">Body default on the live site is Inter.</p>
            <p class="typography-preview-serif">Heading default on the live site is Playfair Display.</p>
          </div>
        </div>
        <div class="panel-grid two-up">
          <div class="array-item">
            <div class="array-item-head">
              <strong>Sans Font</strong>
            </div>
            <div class="field-grid">
              ${selectField('Selected font', 'site.typography.sans.file', sans.file || '', sansFontChoices)}
              <div class="helper-text">Current family alias: ${escapeHtml(sans.family || 'Inter')}</div>
              <div class="field-grid two-up">
                ${inputField('Weight', 'site.typography.sans.weight', sans.weight || '', { help: 'Genelde 400 veya 100 900 yeterli.' })}
                ${selectField('Style', 'site.typography.sans.style', sans.style || 'normal', [
                  { label: 'Normal', value: 'normal' },
                  { label: 'Italic', value: 'italic' }
                ])}
              </div>
            </div>
          </div>

          <div class="array-item">
            <div class="array-item-head">
              <strong>Serif Font</strong>
            </div>
            <div class="field-grid">
              ${selectField('Selected font', 'site.typography.serif.file', serif.file || '', serifFontChoices)}
              <div class="helper-text">Current family alias: ${escapeHtml(serif.family || 'Playfair Display')}</div>
              <div class="field-grid two-up">
                ${inputField('Weight', 'site.typography.serif.weight', serif.weight || '', { help: 'Genelde 400 veya 400 900 yeterli.' })}
                ${selectField('Style', 'site.typography.serif.style', serif.style || 'normal', [
                  { label: 'Normal', value: 'normal' },
                  { label: 'Italic', value: 'italic' }
                ])}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="panel-card">
        <div class="card-header-inline">
          <div>
            <h2>Navigation</h2>
            <p>Header menu linkleri.</p>
          </div>
          <button type="button" class="admin-button-secondary" data-action="add-nav-item">Add item</button>
        </div>
        <div class="array-list">
          ${navigation.map((item, index) => `
            <div class="array-item">
              <div class="array-item-head">
                <strong>Link ${index + 1}</strong>
                <div class="array-actions">
                  <button type="button" class="mini-button" data-action="move-nav-item" data-index="${index}" data-direction="-1">Up</button>
                  <button type="button" class="mini-button" data-action="move-nav-item" data-index="${index}" data-direction="1">Down</button>
                  <button type="button" class="danger-button" data-action="remove-nav-item" data-index="${index}">Remove</button>
                </div>
              </div>
              <div class="field-grid two-up">
                ${inputField('Label', `site.navigation.${index}.label`, item.label)}
                ${inputField('Href', `site.navigation.${index}.href`, item.href)}
              </div>
            </div>
          `).join('') || '<div class="empty-state">Navigation link yok.</div>'}
        </div>
      </div>

      <div class="panel-card">
        <div class="card-header">
          <div>
            <h2>Footer</h2>
            <p>Footer adres, iletisim ve sosyal baglantilari.</p>
          </div>
        </div>
        <div class="field-grid two-up">
          ${inputField('Location heading', 'site.footer.locationHeading', footer.locationHeading)}
          ${inputField('Contact heading', 'site.footer.contactHeading', footer.contactHeading)}
          ${inputField('Social heading', 'site.footer.socialHeading', footer.socialHeading)}
          ${inputField('Copyright year', 'site.footer.copyrightYear', footer.copyrightYear)}
          ${inputField('Copyright text', 'site.footer.copyrightText', footer.copyrightText)}
          ${inputField('Top link label', 'site.footer.topLinkLabel', footer.topLinkLabel)}
        </div>
      </div>

      <div class="panel-grid two-up">
        <div class="panel-card">
          <div class="card-header-inline">
            <div>
              <h2>Address Lines</h2>
              <p>Footer ve contact kartinda gorunen satirlar.</p>
            </div>
            <button type="button" class="admin-button-secondary" data-action="add-location-line">Add line</button>
          </div>
          <div class="array-list">
            ${locationLines.map((line, index) => `
              <div class="array-item">
                <div class="array-item-head">
                  <strong>Line ${index + 1}</strong>
                  <button type="button" class="danger-button" data-action="remove-location-line" data-index="${index}">Remove</button>
                </div>
                ${inputField('Text', `site.footer.locationLines.${index}`, line)}
              </div>
            `).join('') || '<div class="empty-state">Adres satiri yok.</div>'}
          </div>
        </div>

        <div class="panel-card">
          <div class="card-header-inline">
            <div>
              <h2>Contact Links</h2>
              <p>Footer contact kolonundaki linkler.</p>
            </div>
            <button type="button" class="admin-button-secondary" data-action="add-contact-link">Add link</button>
          </div>
          <div class="array-list">
            ${contactLinks.map((link, index) => `
              <div class="array-item">
                <div class="array-item-head">
                  <strong>Contact link ${index + 1}</strong>
                  <div class="array-actions">
                    <button type="button" class="mini-button" data-action="move-contact-link" data-index="${index}" data-direction="-1">Up</button>
                    <button type="button" class="mini-button" data-action="move-contact-link" data-index="${index}" data-direction="1">Down</button>
                    <button type="button" class="danger-button" data-action="remove-contact-link" data-index="${index}">Remove</button>
                  </div>
                </div>
                <div class="field-grid two-up">
                  ${inputField('Label', `site.footer.contactLinks.${index}.label`, link.label)}
                  ${inputField('Href', `site.footer.contactLinks.${index}.href`, link.href)}
                </div>
              </div>
            `).join('') || '<div class="empty-state">Contact link yok.</div>'}
          </div>
        </div>
      </div>

      <div class="panel-card">
        <div class="card-header-inline">
          <div>
            <h2>Social Links</h2>
            <p>Footer social kolonu ve contact sayfasi altindaki sosyal baglantilar.</p>
          </div>
          <button type="button" class="admin-button-secondary" data-action="add-social-link">Add link</button>
        </div>
        <div class="array-list">
          ${socialLinks.map((link, index) => `
            <div class="array-item">
              <div class="array-item-head">
                <strong>Social link ${index + 1}</strong>
                <div class="array-actions">
                  <button type="button" class="mini-button" data-action="move-social-link" data-index="${index}" data-direction="-1">Up</button>
                  <button type="button" class="mini-button" data-action="move-social-link" data-index="${index}" data-direction="1">Down</button>
                  <button type="button" class="danger-button" data-action="remove-social-link" data-index="${index}">Remove</button>
                </div>
              </div>
              <div class="field-grid two-up">
                ${inputField('Label', `site.footer.socialLinks.${index}.label`, link.label)}
                ${inputField('Href', `site.footer.socialLinks.${index}.href`, link.href)}
              </div>
            </div>
          `).join('') || '<div class="empty-state">Social link yok.</div>'}
        </div>
      </div>
    </section>`;
  }

  function renderMediaPreview(item) {
    if (item.kind === 'images' || item.kind === 'logos') {
      return `<img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.name)}">`;
    }

    if (item.kind === 'videos') {
      return `<video src="${escapeHtml(item.url)}" muted playsinline preload="metadata"></video>`;
    }

    return `<code>${escapeHtml(item.name)}</code>`;
  }

  function renderMediaSection() {
    const filteredItems = state.ui.mediaFilter === 'all'
      ? state.media
      : state.media.filter((item) => item.kind === state.ui.mediaFilter);

    return `<section class="panel-grid">
      <div class="panel-card">
        <div class="card-header">
          <div>
            <h2>Upload</h2>
            <p>Secilen dosyayi local asset klasorune yazar. Alan icindeki Upload butonlari da ayni sistemi kullanir.</p>
          </div>
        </div>
        <div class="upload-strip">
          ${selectField('Folder', 'uploadFolder', state.ui.uploadFolder, [
            { label: 'Images', value: 'images' },
            { label: 'Videos', value: 'videos' },
            { label: 'Fonts', value: 'fonts' },
            { label: 'Logos', value: 'logos' }
          ], { scope: 'ui' })}
          <button type="button" class="admin-button" data-action="pick-upload" ${state.uploading ? 'disabled' : ''}>${state.uploading ? 'Uploading...' : 'Select files'}</button>
          <input class="sr-only" type="file" id="mediaUploadInput" multiple>
        </div>
      </div>

      <div class="panel-card">
        <div class="card-header">
          <div>
            <h2>Library</h2>
            <p>Alan icindeki Select butonlari bu kutuphaneyi aciyor. Istersen buradan da focus aldigin alana dosya yerlestirebilirsin.</p>
          </div>
          <div class="media-toolbar">
            ${['all', 'images', 'videos', 'fonts', 'logos'].map((kind) => `
              <button type="button" class="${state.ui.mediaFilter === kind ? 'admin-button-secondary' : 'admin-button-ghost'}" data-action="set-media-filter" data-kind="${kind}">${kind}</button>
            `).join('')}
          </div>
        </div>
        ${filteredItems.length ? `
          <div class="media-grid">
            ${filteredItems.map((item) => `
              <article class="media-card">
                <div class="media-preview">${renderMediaPreview(item)}</div>
                <div class="media-card-body">
                  <strong>${escapeHtml(item.name)}</strong>
                  <code>${escapeHtml(item.relativePath)}</code>
                  <div class="muted-text">${escapeHtml(item.kind)} • ${(item.sizeBytes / 1024).toFixed(1)} KB</div>
                  <div class="media-actions">
                    <button type="button" class="mini-button" data-action="use-media-path" data-path="${escapeHtml(item.relativePath)}">Use path</button>
                    <button type="button" class="mini-button" data-action="copy-media-path" data-path="${escapeHtml(item.relativePath)}">Copy</button>
                    <a class="mini-button" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">Open</a>
                  </div>
                </div>
              </article>
            `).join('')}
          </div>
        ` : '<div class="empty-state">Bu filtrede dosya bulunamadi.</div>'}
      </div>
    </section>`;
  }

  function renderAssetPickerModal() {
    if (!state.ui.assetPickerOpen) {
      return '';
    }

    const kind = state.ui.assetPickerKind || 'images';
    const bind = state.ui.assetPickerBind || '';
    const scope = state.ui.assetPickerScope || 'content';
    const title = state.ui.assetPickerTitle || 'Media picker';
    const multiple = !!state.ui.assetPickerMultiple;
    const selection = state.ui.assetPickerSelection || [];
    const items = getAssetPickerItems(kind);

    return `<div class="media-picker-shell">
      <div class="media-picker-dialog" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
        <div class="media-picker-header">
          <div>
            <h2>${escapeHtml(title)}</h2>
            <p>${escapeHtml(`${kind} library`)} icinden sec ya da yeni dosya yukle.${multiple ? ' Coklu secim acik.' : ''}</p>
          </div>
          <div class="card-header-actions">
            ${multiple ? `<button type="button" class="admin-button-secondary" data-action="apply-picker-selection" ${selection.length ? '' : 'disabled'}>Use selected (${selection.length})</button>` : ''}
            <button type="button" class="admin-button-secondary" data-action="upload-media-for-field" data-bind="${escapeHtml(bind)}" data-scope="${escapeHtml(scope)}" data-kind="${escapeHtml(kind)}" data-title="${escapeHtml(title)}">Upload new</button>
            <button type="button" class="admin-button-ghost" data-action="close-media-picker">Close</button>
          </div>
        </div>
        <div class="media-picker-body">
          ${items.length ? `
            <div class="media-grid">
              ${items.map((item) => `
                <article class="media-card${multiple && selection.includes(item.relativePath) ? ' is-selected' : ''}">
                  <div class="media-preview">${renderMediaPreview(item)}</div>
                  <div class="media-card-body">
                    <div class="array-item-head">
                      <strong>${escapeHtml(item.name)}</strong>
                      ${multiple && selection.includes(item.relativePath) ? `<span class="pill">#${selection.indexOf(item.relativePath) + 1}</span>` : ''}
                    </div>
                    <code>${escapeHtml(item.relativePath)}</code>
                    <div class="muted-text">${escapeHtml(item.kind)} • ${(item.sizeBytes / 1024).toFixed(1)} KB</div>
                    <div class="media-actions">
                      <button type="button" class="admin-button-secondary" data-action="${multiple ? 'toggle-picker-media-select' : 'pick-media-item'}" data-bind="${escapeHtml(bind)}" data-scope="${escapeHtml(scope)}" data-kind="${escapeHtml(kind)}" data-path="${escapeHtml(item.relativePath)}">${multiple ? (selection.includes(item.relativePath) ? 'Selected' : 'Select') : 'Use this file'}</button>
                      <a class="mini-button" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">Open</a>
                    </div>
                  </div>
                </article>
              `).join('')}
            </div>
          ` : '<div class="empty-state">Bu turde henuz bir dosya yok. Upload new ile ekleyebilirsin.</div>'}
        </div>
      </div>
    </div>`;
  }

  function renderActiveSection() {
    switch (state.activeSection) {
      case 'home':
        return renderHomeSection();
      case 'works':
        return renderWorksSection();
      case 'studio':
        return renderStudioSection();
      case 'contact':
        return renderContactSection();
      case 'settings':
        return renderSettingsSection();
      case 'media':
        return renderMediaSection();
      case 'dashboard':
      default:
        return renderDashboard();
    }
  }

  function render() {
    if (state.loading) {
      app.innerHTML = `<div class="admin-loading">
        <div class="admin-loading-mark">VOID</div>
        <p>Loading local admin panel...</p>
      </div>`;
      return;
    }

    if (!state.content) {
      app.innerHTML = `<div class="admin-loading">
        <div class="admin-loading-mark">VOID</div>
        <p>${escapeHtml(state.error || 'Admin content could not be loaded.')}</p>
        <button type="button" class="admin-button" data-action="reload">Retry</button>
      </div>`;
      return;
    }

    normalizeProjects();
    normalizeHomeConfiguration();
    setSelectedMediaPaths(state.ui.selectedMediaPaths);

    const focus = focusInfo();
    const messageMarkup = state.error
      ? `<div class="error-box">${escapeHtml(state.error)}</div>`
      : state.message
        ? `<div class="success-box">${escapeHtml(state.message)}</div>`
        : '';

    app.innerHTML = `<div class="admin-shell">
      ${renderSidebar()}
      <main class="admin-main">
        ${renderTopbar()}
        <div class="admin-content">
          ${messageMarkup}
          ${renderActiveSection()}
        </div>
      </main>
    </div>
    <input class="sr-only" type="file" id="fieldMediaUploadInput" multiple>
    ${renderAssetPickerModal()}`;

    restoreFocus(focus);
  }

  function getApiBaseCandidates() {
    const { protocol, hostname, port, origin } = window.location;
    const candidates = new Set([origin]);

    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      if (port !== '5500') {
        candidates.add(`${protocol}//${hostname}:5500`);
      }

      if (port !== '5501') {
        candidates.add(`${protocol}//${hostname}:5501`);
      }
    }

    return Array.from(candidates);
  }

  async function fetchJsonFromBase(base, url, options = {}) {
    const response = await fetch(`${base}${url}`, options);
    const rawText = await response.text();
    const contentType = response.headers.get('content-type') || '';
    let data = null;

    try {
      data = rawText ? JSON.parse(rawText) : {};
    } catch (error) {
      const looksLikeHtml = /^\s*</.test(rawText);
      const problem = looksLikeHtml ? 'HTML response received instead of JSON' : 'Invalid JSON response';
      throw new Error(`${problem} from ${base}${url}`);
    }

    if (!response.ok) {
      throw new Error(data.error || `Request failed: ${response.status} at ${base}${url}`);
    }

    if (!contentType.includes('application/json')) {
      throw new Error(`Non-JSON content type from ${base}${url}`);
    }

    return data;
  }

  async function requestJson(url, options = {}) {
    const candidates = options.apiBase
      ? [options.apiBase]
      : state.apiBase
        ? [state.apiBase, ...getApiBaseCandidates().filter((base) => base !== state.apiBase)]
        : getApiBaseCandidates();
    let lastError = null;

    for (const base of candidates) {
      try {
        const data = await fetchJsonFromBase(base, url, options);
        state.apiBase = base;
        return data;
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError || new Error('Admin API could not be reached');
  }

  async function loadInitialData() {
    state.loading = true;
    render();

    try {
      const [contentResponse, mediaResponse] = await Promise.all([
        requestJson('/api/admin/content'),
        requestJson('/api/admin/media')
      ]);

      state.content = clone(contentResponse.content);
      state.media = mediaResponse.items || [];
      normalizeProjects(true);
      normalizeHomeConfiguration();
      setDirty(false);
      setMessage('');
    } catch (error) {
      setMessage(
        `${error.message || 'Failed to load admin content'}. Node serveri local-site klasorunde 'node serve.js' ile baslatip http://localhost:5500/admin/ adresini ac.`,
        true
      );
    } finally {
      state.loading = false;
      render();
    }
  }

  async function saveContentToDisk() {
    if (!state.content) return;

    state.saving = true;
    setMessage('');
    render();

    try {
      normalizeProjects(true);
      normalizeHomeConfiguration();
      const response = await requestJson('/api/admin/content', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(state.content)
      });

      state.content = clone(response.content);
      normalizeProjects(true);
      normalizeHomeConfiguration();
      setDirty(false);
      setMessage(`Saved successfully. ${response.generatedFiles.length} HTML files regenerated.`);
    } catch (error) {
      setMessage(error.message || 'Save failed', true);
    } finally {
      state.saving = false;
      render();

      if (state.pendingHomeEntrySave) {
        state.pendingHomeEntrySave = false;
        saveContentToDisk();
      }
    }
  }

  function queueHomeEntrySave() {
    if (!state.content) return;

    if (state.saving) {
      state.pendingHomeEntrySave = true;
      return;
    }

    saveContentToDisk();
  }

  async function rebuildHtml() {
    setMessage('');
    render();

    try {
      const response = await requestJson('/api/admin/rebuild', {
        method: 'POST'
      });
      setMessage(`HTML regenerated for ${response.generatedFiles.length} files.`);
    } catch (error) {
      setMessage(error.message || 'Rebuild failed', true);
    } finally {
      render();
    }
  }

  function setBoundValue(bind, value, scope = 'content') {
    if (!bind) return;

    if (scope === 'ui') {
      state.ui[bind] = value;
      return;
    }

    if (isProjectVisualSequenceBind(bind)) {
      const projectIndex = getProjectVisualSequenceIndex(bind);
      const nextItems = Array.isArray(value) ? value : (value ? [value] : []);
      applyProjectVisualSequence(projectIndex, nextItems);
      return;
    }

    setByPath(state.content, bind, value);

    if (bind === 'site.typography.sans.file') {
      const family = prettifyFontFamilyFromPath(value) || 'Inter';
      setByPath(state.content, 'site.typography.sans.family', family);
      setByPath(state.content, 'site.typography.sans.weight', value ? '400' : '100 900');
      setByPath(state.content, 'site.typography.sans.style', 'normal');
    }

    if (bind === 'site.typography.serif.file') {
      const family = prettifyFontFamilyFromPath(value) || 'Playfair Display';
      setByPath(state.content, 'site.typography.serif.family', family);
      setByPath(state.content, 'site.typography.serif.weight', value ? '400' : '400 900');
      setByPath(state.content, 'site.typography.serif.style', 'normal');
    }

    if (bind.startsWith('projects.')) {
      normalizeProjects();
    }

    if (bind.startsWith('home.')) {
      normalizeHomeConfiguration();
    }

    setDirty(true);
  }

  function closeAssetPicker() {
    state.ui.assetPickerOpen = false;
    state.ui.assetPickerBind = '';
    state.ui.assetPickerScope = 'content';
    state.ui.assetPickerKind = 'images';
    state.ui.assetPickerTitle = '';
    state.ui.assetPickerMultiple = false;
    state.ui.assetPickerSelection = [];
  }

  function updateBoundInput(target) {
    const scope = target.dataset.scope || 'content';
    const bind = target.dataset.bind;
    const format = target.dataset.format || '';

    if (!bind) return;

    let value;
    if (target.type === 'checkbox') {
      value = target.checked;
    } else {
      value = target.value;
    }

    if (format === 'csv') {
      value = value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    }

    setBoundValue(bind, value, scope);

    render();
  }

  function createDefaultProject() {
    const baseId = slugify(`project-${getProjects().length + 1}`);
    let nextId = baseId;
    let suffix = 1;

    while (getProjects().some((project) => project.id === nextId)) {
      suffix += 1;
      nextId = `${baseId}-${suffix}`;
    }

    return {
      id: nextId,
      status: 'draft',
      showOnHome: true,
      showOnWorks: true,
      category: 'commercial',
      order: getProjects().length + 1,
      pageFile: `project-${nextId}.html`,
      title: 'New Project',
      metaTitle: 'New Project | Void Studio',
      metaDescription: '',
      location: '',
      year: '',
      type: '',
      tags: [],
      coverImage: '',
      coverAlt: '',
      hero: {
        type: 'image',
        src: '',
        poster: '',
        loop: false
      },
      lead: '',
      description: '',
      gallery: []
    };
  }

  function handleAction(target) {
    const action = target.dataset.action;
    if (!action) return;

    switch (action) {
      case 'set-section':
        state.activeSection = target.dataset.section || 'dashboard';
        render();
        return;
      case 'apply-live-fonts':
        state.content.site.typography.sans = {
          ...state.content.site.typography.sans,
          family: 'Inter',
          file: '',
          weight: '100 900',
          style: 'normal'
        };
        state.content.site.typography.serif = {
          ...state.content.site.typography.serif,
          family: 'Playfair Display',
          file: '',
          weight: '400 900',
          style: 'normal'
        };
        setDirty(true);
        setMessage('Live site typography preset applied. Save changes to publish Inter + Playfair Display.');
        render();
        return;
      case 'save':
        saveContentToDisk();
        return;
      case 'reload':
        loadInitialData();
        return;
      case 'rebuild':
        rebuildHtml();
        return;
      case 'open-media-picker':
        state.ui.assetPickerOpen = true;
        state.ui.assetPickerBind = target.dataset.bind || '';
        state.ui.assetPickerScope = target.dataset.scope || 'content';
        state.ui.assetPickerKind = target.dataset.kind || 'images';
        state.ui.assetPickerTitle = target.dataset.title || 'Media picker';
        state.ui.assetPickerMultiple = target.dataset.multiple === 'true';
        setAssetPickerSelection(
          state.ui.assetPickerMultiple ? getProjectVisualSelection(state.ui.assetPickerBind) : [],
          state.ui.assetPickerKind
        );
        state.lastFocusedBind = target.dataset.bind || state.lastFocusedBind;
        render();
        return;
      case 'close-media-picker':
        closeAssetPicker();
        render();
        return;
      case 'pick-media-item': {
        const bind = target.dataset.bind || state.ui.assetPickerBind;
        const scope = target.dataset.scope || state.ui.assetPickerScope || 'content';
        const path = target.dataset.path || '';
        if (!bind || !path) return;
        setBoundValue(bind, path, scope);
        if (scope === 'content' && isHomeEntryBinding(bind)) {
          queueHomeEntrySave();
        }
        closeAssetPicker();
        setMessage(`${target.dataset.kind || 'Media'} selected for ${target.dataset.bind || bind}.`);
        render();
        return;
      }
      case 'toggle-picker-media-select':
        toggleAssetPickerSelection(target.dataset.path || '');
        render();
        return;
      case 'apply-picker-selection': {
        const bind = state.ui.assetPickerBind || '';
        const scope = state.ui.assetPickerScope || 'content';
        const selectionCount = (state.ui.assetPickerSelection || []).length;
        if (!bind) return;
        setBoundValue(bind, state.ui.assetPickerSelection || [], scope);
        closeAssetPicker();
        setMessage(`${selectionCount} media item(s) selected for ${bind}.`);
        render();
        return;
      }
      case 'upload-media-for-field': {
        const kind = target.dataset.kind || 'images';
        state.ui.pendingAssetUploadBind = target.dataset.bind || '';
        state.ui.pendingAssetUploadScope = target.dataset.scope || 'content';
        state.ui.pendingAssetUploadKind = kind;
        const input = document.getElementById('fieldMediaUploadInput');
        if (input) {
          input.accept = getAssetAccept(kind);
          input.click();
        }
        return;
      }
      case 'clear-media-field': {
        const bind = target.dataset.bind || '';
        const scope = target.dataset.scope || 'content';
        if (!bind) return;
        setBoundValue(bind, '', scope);
        if (scope === 'content' && isHomeEntryBinding(bind)) {
          queueHomeEntrySave();
        }
        setMessage(`${target.dataset.title || 'Media field'} cleared.`);
        render();
        return;
      }
      case 'select-project':
        state.selectedProjectId = target.dataset.projectId || null;
        render();
        return;
      case 'add-project':
        state.content.projects.push(createDefaultProject());
        normalizeProjects();
        state.selectedProjectId = state.content.projects[state.content.projects.length - 1].id;
        setDirty(true);
        render();
        return;
      case 'remove-project': {
        const index = Number(target.dataset.index);
        if (Number.isNaN(index)) return;
        state.content.projects.splice(index, 1);
        normalizeProjects();
        setDirty(true);
        render();
        return;
      }
      case 'move-project': {
        const index = Number(target.dataset.index);
        const direction = Number(target.dataset.direction);
        const moved = moveProjectRelative(index, direction);
        if (moved) {
          setDirty(true);
          render();
        }
        return;
      }
      case 'remove-project-visual': {
        const projectIndex = Number(target.dataset.projectIndex);
        const index = Number(target.dataset.index);
        const project = state.content.projects[projectIndex];
        if (!project || Number.isNaN(index)) return;
        const nextItems = getProjectVisualSequence(project).filter((_, itemIndex) => itemIndex !== index);
        applyProjectVisualSequence(projectIndex, nextItems);
        render();
        return;
      }
      case 'move-project-visual': {
        const projectIndex = Number(target.dataset.projectIndex);
        const index = Number(target.dataset.index);
        const direction = Number(target.dataset.direction);
        const project = state.content.projects[projectIndex];
        if (!project || Number.isNaN(index) || Number.isNaN(direction)) return;
        const nextItems = [...getProjectVisualSequence(project)];
        moveArrayItem(nextItems, index, direction);
        applyProjectVisualSequence(projectIndex, nextItems);
        render();
        return;
      }
      case 'add-home-entry-project': {
        const category = normalizeProjectCategory({ category: target.dataset.category || 'commercial' });
        const pickerKey = homeProjectPickerKey(category);
        const projectId = String(state.ui[pickerKey] || '').trim();
        if (!projectId) return;
        const entry = getHomeEntry(category);
        if (!entry.projectIds.includes(projectId)) {
          entry.projectIds.push(projectId);
        }
        state.ui[pickerKey] = '';
        setDirty(true);
        render();
        queueHomeEntrySave();
        return;
      }
      case 'remove-home-entry-project': {
        const category = normalizeProjectCategory({ category: target.dataset.category || 'commercial' });
        const projectId = String(target.dataset.projectId || '').trim();
        const entry = getHomeEntry(category);
        entry.projectIds = entry.projectIds.filter((value) => value !== projectId);
        setDirty(true);
        render();
        queueHomeEntrySave();
        return;
      }
      case 'move-home-entry-project': {
        const category = normalizeProjectCategory({ category: target.dataset.category || 'commercial' });
        const index = Number(target.dataset.index);
        const direction = Number(target.dataset.direction);
        moveArrayItem(getHomeEntry(category).projectIds, index, direction);
        setDirty(true);
        render();
        queueHomeEntrySave();
        return;
      }
      case 'add-hero-slide':
        state.content.home.heroSlides.push({ videoSrc: '', poster: '', label: `Show video ${state.content.home.heroSlides.length + 1}` });
        setDirty(true);
        render();
        return;
      case 'remove-hero-slide':
        state.content.home.heroSlides.splice(Number(target.dataset.index), 1);
        setDirty(true);
        render();
        return;
      case 'move-hero-slide':
        moveArrayItem(state.content.home.heroSlides, Number(target.dataset.index), Number(target.dataset.direction));
        setDirty(true);
        render();
        return;
      case 'add-studio-block':
        state.content.studioPage.blocks.push({ heading: 'New Block', text: '' });
        setDirty(true);
        render();
        return;
      case 'remove-studio-block':
        state.content.studioPage.blocks.splice(Number(target.dataset.index), 1);
        setDirty(true);
        render();
        return;
      case 'move-studio-block':
        moveArrayItem(state.content.studioPage.blocks, Number(target.dataset.index), Number(target.dataset.direction));
        setDirty(true);
        render();
        return;
      case 'add-contact-field':
        state.content.contactPage.form.fields.push({ id: `field-${state.content.contactPage.form.fields.length + 1}`, label: 'New Field', type: 'text' });
        setDirty(true);
        render();
        return;
      case 'remove-contact-field':
        state.content.contactPage.form.fields.splice(Number(target.dataset.index), 1);
        setDirty(true);
        render();
        return;
      case 'move-contact-field':
        moveArrayItem(state.content.contactPage.form.fields, Number(target.dataset.index), Number(target.dataset.direction));
        setDirty(true);
        render();
        return;
      case 'add-nav-item':
        state.content.site.navigation.push({ label: 'New Link', href: '#' });
        setDirty(true);
        render();
        return;
      case 'remove-nav-item':
        state.content.site.navigation.splice(Number(target.dataset.index), 1);
        setDirty(true);
        render();
        return;
      case 'move-nav-item':
        moveArrayItem(state.content.site.navigation, Number(target.dataset.index), Number(target.dataset.direction));
        setDirty(true);
        render();
        return;
      case 'add-location-line':
        state.content.site.footer.locationLines.push('New line');
        setDirty(true);
        render();
        return;
      case 'remove-location-line':
        state.content.site.footer.locationLines.splice(Number(target.dataset.index), 1);
        setDirty(true);
        render();
        return;
      case 'add-contact-link':
        state.content.site.footer.contactLinks.push({ label: 'New contact', href: '#' });
        setDirty(true);
        render();
        return;
      case 'remove-contact-link':
        state.content.site.footer.contactLinks.splice(Number(target.dataset.index), 1);
        setDirty(true);
        render();
        return;
      case 'move-contact-link':
        moveArrayItem(state.content.site.footer.contactLinks, Number(target.dataset.index), Number(target.dataset.direction));
        setDirty(true);
        render();
        return;
      case 'add-social-link':
        state.content.site.footer.socialLinks.push({ label: 'New social', href: '#' });
        setDirty(true);
        render();
        return;
      case 'remove-social-link':
        state.content.site.footer.socialLinks.splice(Number(target.dataset.index), 1);
        setDirty(true);
        render();
        return;
      case 'move-social-link':
        moveArrayItem(state.content.site.footer.socialLinks, Number(target.dataset.index), Number(target.dataset.direction));
        setDirty(true);
        render();
        return;
      case 'set-media-filter':
        state.ui.mediaFilter = target.dataset.kind || 'all';
        render();
        return;
      case 'pick-upload': {
        const input = document.getElementById('mediaUploadInput');
        input?.click();
        return;
      }
      case 'use-media-path': {
        const path = target.dataset.path || '';
        if (!state.lastFocusedBind) {
          setMessage('Once bir input veya textarea alanina focus ol, sonra media path ekle.', true);
          render();
          return;
        }

        const activeField = Array.from(app.querySelectorAll('[data-bind]')).find((node) => node.dataset.bind === state.lastFocusedBind);
        if (!activeField) return;

        const bind = activeField.dataset.bind;
        const scope = activeField.dataset.scope || 'content';
        setBoundValue(bind, path, scope);

        if (scope === 'content' && isHomeEntryBinding(bind)) {
          queueHomeEntrySave();
        }

        setMessage(`Inserted ${path}`);
        render();
        return;
      }
      case 'copy-media-path': {
        const path = target.dataset.path || '';
        navigator.clipboard?.writeText(path)
          .then(() => {
            setMessage(`Copied ${path}`);
            render();
          })
          .catch(() => {
            setMessage('Clipboard copy failed', true);
            render();
          });
        return;
      }
      default:
        return;
    }
  }

  async function uploadFiles(fileList, options = {}) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const folder = options.folder || state.ui.uploadFolder;
    let lastUploadedItem = null;
    const uploadedItems = [];

    state.uploading = true;
    setMessage('');
    render();

    try {
      for (const file of files) {
        const dataUrl = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
          reader.readAsDataURL(file);
        });

        const response = await requestJson('/api/admin/media', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            folder,
            fileName: file.name,
            dataUrl
          })
        });
        lastUploadedItem = response.item || lastUploadedItem;
        if (response.item) {
          uploadedItems.push(response.item);
        }
      }

      const mediaResponse = await requestJson('/api/admin/media');
      state.media = mediaResponse.items || [];

      if (options.bind && lastUploadedItem) {
        if (isProjectVisualSequenceBind(options.bind)) {
          const currentSelection = getProjectVisualSelection(options.bind);
          setBoundValue(
            options.bind,
            [...currentSelection, ...uploadedItems.map((item) => item.relativePath)],
            options.scope || 'content'
          );
        } else {
          setBoundValue(options.bind, lastUploadedItem.relativePath, options.scope || 'content');
        }
        if ((options.scope || 'content') === 'content' && isHomeEntryBinding(options.bind)) {
          queueHomeEntrySave();
        }
        if (options.closePicker) {
          closeAssetPicker();
        }
        setMessage(`${files.length} file uploaded and linked to ${options.title || 'field'}.`);
      } else {
        setMessage(`${files.length} file uploaded to ${folder}.`);
      }
    } catch (error) {
      setMessage(error.message || 'Upload failed', true);
    } finally {
      state.uploading = false;
      render();
    }
  }

  document.addEventListener('dragstart', (event) => {
    const target = getProjectListItemTarget(event);
    if (!target) return;

    const projectId = target.dataset.projectId || '';
    state.ui.dragProjectId = projectId;
    state.ui.dropProjectId = '';
    state.ui.dropProjectPosition = '';
    clearProjectDropIndicators();
    target.classList.add('is-dragging');

    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', projectId);
    }
  });

  document.addEventListener('dragover', (event) => {
    if (!state.ui.dragProjectId) return;

    const target = getProjectListItemTarget(event);
    if (!target) return;

    const targetProjectId = target.dataset.projectId || '';
    if (!targetProjectId || targetProjectId === state.ui.dragProjectId) {
      clearProjectDropIndicators();
      state.ui.dropProjectId = '';
      state.ui.dropProjectPosition = '';
      return;
    }

    event.preventDefault();

    const rect = target.getBoundingClientRect();
    const position = event.clientY >= rect.top + rect.height / 2 ? 'after' : 'before';
    setProjectDropIndicator(target, position);

    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  });

  document.addEventListener('drop', (event) => {
    if (!state.ui.dragProjectId) return;

    const target = getProjectListItemTarget(event);
    const sourceId = state.ui.dragProjectId || event.dataTransfer?.getData('text/plain') || '';
    const targetId = target?.dataset.projectId || '';
    const placeAfter = state.ui.dropProjectPosition === 'after';

    clearProjectDropIndicators();
    resetProjectDragState();

    if (!target || !targetId || !sourceId || sourceId === targetId) {
      return;
    }

    event.preventDefault();

    if (moveProjectAroundTarget(sourceId, targetId, placeAfter)) {
      setDirty(true);
      render();
    }
  });

  document.addEventListener('dragend', (event) => {
    const target = getProjectListItemTarget(event);
    if (target) {
      target.classList.remove('is-dragging');
    }
    clearProjectDropIndicators();
    resetProjectDragState();
  });

  document.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target || !app.contains(target)) return;
    handleAction(target);
  });

  document.addEventListener('input', (event) => {
    const target = event.target;
    if (!app.contains(target) || !target.dataset.bind) return;
    updateBoundInput(target);
  });

  document.addEventListener('change', (event) => {
    const target = event.target;

    if (target.id === 'mediaUploadInput') {
      uploadFiles(target.files);
      target.value = '';
      return;
    }

    if (target.id === 'fieldMediaUploadInput') {
      uploadFiles(target.files, {
        folder: getAssetUploadFolder(state.ui.pendingAssetUploadKind || 'images'),
        bind: state.ui.pendingAssetUploadBind || '',
        scope: state.ui.pendingAssetUploadScope || 'content',
        title: state.ui.assetPickerTitle || 'field',
        closePicker: true
      });
      target.value = '';
      return;
    }

    if (!app.contains(target) || !target.dataset.bind) return;
    updateBoundInput(target);

    if ((target.dataset.scope || 'content') === 'content' && isHomeEntryBinding(target.dataset.bind)) {
      queueHomeEntrySave();
    }
  });

  document.addEventListener('focusin', (event) => {
    const target = event.target;
    if (!app.contains(target) || !target.dataset.bind) return;
    state.lastFocusedBind = target.dataset.bind;
  });

  loadInitialData();
})();
