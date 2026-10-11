const fs = require('fs');
const path = require('path');

const GENERATED_BANNER = '<!-- Auto-generated from data/site-content.json. Edit content from /admin. -->';
const DEFAULT_STYLESHEET = 'assets/styles.css?v=site-20260422-17';
const DEFAULT_SCRIPT = 'assets/site.js?v=site-20260422-3';
const CATEGORY_ORDER = ['commercial', 'residential'];

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeAttr(value = '') {
  return escapeHtml(value);
}

function normalizePath(value = '') {
  return String(value || '').trim();
}

function escapeCssString(value = '') {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"');
}

function inferFontFormat(filePath = '') {
  const extension = path.extname(String(filePath || '')).toLowerCase();

  switch (extension) {
    case '.woff2':
      return 'woff2';
    case '.woff':
      return 'woff';
    case '.ttf':
      return 'truetype';
    case '.otf':
      return 'opentype';
    case '.eot':
      return 'embedded-opentype';
    default:
      return '';
  }
}

function inferFontMimeType(filePath = '') {
  const extension = path.extname(String(filePath || '')).toLowerCase();

  switch (extension) {
    case '.woff2':
      return 'font/woff2';
    case '.woff':
      return 'font/woff';
    case '.ttf':
      return 'font/ttf';
    case '.otf':
      return 'font/otf';
    case '.eot':
      return 'application/vnd.ms-fontobject';
    default:
      return 'application/octet-stream';
  }
}

function getTypographyConfig(site = {}) {
  const typography = site.typography || {};
  const sans = {
    family: normalizePath(typography.sans?.family) || 'Inter',
    file: normalizePath(typography.sans?.file),
    weight: normalizePath(typography.sans?.weight) || '100 900',
    style: normalizePath(typography.sans?.style) || 'normal'
  };
  const serif = {
    family: normalizePath(typography.serif?.family) || 'Playfair Display',
    file: normalizePath(typography.serif?.file),
    weight: normalizePath(typography.serif?.weight) || '400 900',
    style: normalizePath(typography.serif?.style) || 'normal'
  };

  return { sans, serif };
}

function getEmbeddedFontSource(fontFile, rootDir) {
  if (!fontFile || !rootDir) {
    return '';
  }

  const absolutePath = path.join(rootDir, normalizePath(fontFile));

  if (!fs.existsSync(absolutePath)) {
    return '';
  }

  const format = inferFontFormat(fontFile);
  const mimeType = inferFontMimeType(fontFile);
  const base64 = fs.readFileSync(absolutePath).toString('base64');
  const formatSuffix = format ? ` format("${format}")` : '';

  return `url("data:${mimeType};base64,${base64}")${formatSuffix}`;
}

function renderTypographyCss(site = {}, rootDir) {
  const typography = getTypographyConfig(site);
  const blocks = [];
  const seenFontKeys = new Set();

  [typography.sans, typography.serif].forEach((font) => {
    if (!font.file) return;
    const fontKey = [font.family, font.file, font.weight, font.style].join('::');

    if (seenFontKeys.has(fontKey)) {
      return;
    }

    seenFontKeys.add(fontKey);

    const format = inferFontFormat(font.file);
    const formatSuffix = format ? ` format("${format}")` : '';
    const embeddedSource = getEmbeddedFontSource(font.file, rootDir);
    const source = embeddedSource || `url("${escapeCssString(font.file)}")${formatSuffix}`;
    blocks.push(`@font-face {
  font-family: "${escapeCssString(font.family)}";
  src: ${source};
  font-style: ${escapeCssString(font.style)};
  font-weight: ${escapeCssString(font.weight)};
  font-display: swap;
}`);
  });

  blocks.push(`:root {
  --font-inter: "${escapeCssString(typography.sans.family)}";
  --font-playfair: "${escapeCssString(typography.serif.family)}";
  --sans: "${escapeCssString(typography.sans.family)}", system-ui, sans-serif;
  --serif: "${escapeCssString(typography.serif.family)}", Georgia, serif;
}`);

  return blocks.join('\n');
}

function getTypographyPreloads(site = {}) {
  const typography = getTypographyConfig(site);
  const customFonts = [typography.sans, typography.serif]
    .filter((font) => font.file)
    .map((font) => ({
      href: font.file,
      as: 'font',
      type: inferFontMimeType(font.file),
      crossorigin: 'anonymous'
    }));

  if (customFonts.length) {
    return [];
  }

  return [
    { href: 'assets/fonts/e4af272ccee01ff0-s.p.woff2', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' },
    { href: 'assets/fonts/eaead17c7dbfcd5d-s.p.woff2', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' }
  ];
}

function sortProjects(projects = []) {
  return [...projects].sort((left, right) => {
    const leftOrder = Number(left.order || 0);
    const rightOrder = Number(right.order || 0);

    if (leftOrder !== rightOrder) {
      return leftOrder - rightOrder;
    }

    return String(left.title || '').localeCompare(String(right.title || ''));
  });
}

function getPublishedProjects(projects = []) {
  return sortProjects(projects).filter((project) => project.status === 'published');
}

function getProjectCategory(project = {}) {
  const explicitCategory = normalizePath(project.category).toLowerCase();

  if (explicitCategory === 'commercial' || explicitCategory === 'residential') {
    return explicitCategory;
  }

  const type = normalizePath(project.type).toLowerCase();
  const residentialHints = ['residential', 'house', 'home', 'villa', 'apartment', 'housing', 'private'];

  if (residentialHints.some((hint) => type.includes(hint))) {
    return 'residential';
  }

  return 'commercial';
}

function getCategoryLabel(category = 'commercial') {
  return category === 'residential' ? 'Residential' : 'Commercial';
}

function getCategoryDescription(category = 'commercial') {
  if (category === 'residential') {
    return 'Homes, retreats, and living environments shaped around calm light, tactile materials, and quiet permanence.';
  }

  return 'Hospitality, workplace, and client-facing environments with a strong material identity and contemporary presence.';
}

function getCategoryMetaDescription(category = 'commercial') {
  if (category === 'residential') {
    return 'Residential works by Void Studio, including homes and private living environments.';
  }

  return 'Commercial works by Void Studio, including hospitality, office, and brand-led interior projects.';
}

function getCategoryHomeHref(category = 'commercial') {
  return `${category}.html`;
}

function getCategoryWorksHref(category = 'commercial') {
  return `works-${category}.html`;
}

function filterProjectsByCategory(projects = [], category = 'commercial') {
  return projects.filter((project) => getProjectCategory(project) === category);
}

function getHomeEntryConfig(home = {}, category = 'commercial') {
  const entry = home.entry || {};
  const section = entry[category] || {};

  return {
    featuredImage: normalizePath(section.featuredImage),
    featuredAlt: normalizePath(section.featuredAlt),
    projectIds: Array.isArray(section.projectIds)
      ? section.projectIds.map((value) => normalizePath(value)).filter(Boolean)
      : []
  };
}

function renderHead({ title, description, preloads = [], inlineStyles = [] }) {
  const preloadMarkup = preloads
    .filter(Boolean)
    .map((preload) => {
      const href = escapeAttr(preload.href || '');
      const as = escapeAttr(preload.as || '');
      const type = preload.type ? ` type="${escapeAttr(preload.type)}"` : '';
      const crossorigin = preload.crossorigin ? ` crossorigin="${escapeAttr(preload.crossorigin)}"` : '';
      return `  <link rel="preload" href="${href}" as="${as}"${type}${crossorigin}>`;
    })
    .join('\n');
  const inlineStyleMarkup = inlineStyles
    .filter((block) => String(block || '').trim())
    .map((block) => `  <style>\n${block}\n  </style>`)
    .join('\n');

  return `  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeAttr(description)}">
${preloadMarkup ? `${preloadMarkup}\n` : ''}  <link rel="stylesheet" href="${DEFAULT_STYLESHEET}">
${inlineStyleMarkup ? `${inlineStyleMarkup}` : ''}`;
}

function getNavigationItems(site = {}) {
  return (site.navigation || []).flatMap((item) => {
    const href = normalizePath(item.href);

    if (href === 'works.html') {
      return [
        { label: 'Works Commercial', href: 'works-commercial.html' },
        { label: 'Works Residential', href: 'works-residential.html' }
      ];
    }

    return [item];
  });
}

function renderHeader(site, currentHref, brandHref = 'index.html') {
  const navMarkup = getNavigationItems(site)
    .map((item) => {
      const href = normalizePath(item.href);
      const current = href === currentHref ? ' class="current"' : '';
      return `          <li><a${current} href="${escapeAttr(href)}">${escapeHtml(item.label)}</a></li>`;
    })
    .join('\n');

  return `  <header class="site-header">
    <div class="shell topbar">
      <a class="brand" href="${escapeAttr(brandHref)}"><img class="brand-mark" src="${escapeAttr(site.logoPath)}" alt="${escapeAttr(site.siteName)}"></a>
      <button class="menu-toggle" type="button" aria-label="Toggle navigation">
        <span></span>
        <span></span>
      </button>
      <nav>
        <ul class="nav-links">
${navMarkup}
        </ul>
      </nav>
    </div>
  </header>`;
}

function renderFooter(site) {
  const footer = site.footer || {};
  const contactLinks = (footer.contactLinks || [])
    .map((link) => `          <a href="${escapeAttr(link.href)}">${escapeHtml(link.label)}</a>`)
    .join('\n');
  const socialLinks = (footer.socialLinks || [])
    .map((link) => `          <a href="${escapeAttr(link.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)}</a>`)
    .join('\n');
  const locationLines = (footer.locationLines || [])
    .map((line) => `          <p>${escapeHtml(line)}</p>`)
    .join('\n');

  return `  <footer class="site-footer">
    <div class="shell footer-inner">
      <div class="footer-brand"><img class="footer-logo" src="${escapeAttr(site.logoPath)}" alt="${escapeAttr(site.siteName)}"></div>
      <div class="footer-grid">
        <div class="footer-col">
          <h4>${escapeHtml(footer.locationHeading || 'Location')}</h4>
${locationLines}
        </div>
        <div class="footer-col">
          <h4>${escapeHtml(footer.contactHeading || 'Contact')}</h4>
${contactLinks}
        </div>
        <div class="footer-col">
          <h4>${escapeHtml(footer.socialHeading || 'Social')}</h4>
${socialLinks}
        </div>
      </div>
      <div class="footer-bottom">
        <span>&copy; ${escapeHtml(footer.copyrightYear || new Date().getFullYear())} ${escapeHtml(footer.copyrightText || site.siteName)}</span>
        <button class="top-link" type="button">${escapeHtml(footer.topLinkLabel || 'Top of page')}</button>
      </div>
    </div>
  </footer>`;
}

function getProjectTypeLabel(project = {}) {
  return normalizePath(project.type) || 'Uncategorized';
}

function groupProjectsByType(projects = []) {
  const groups = [];
  const groupMap = new Map();

  projects.forEach((project) => {
    const type = getProjectTypeLabel(project);

    if (!groupMap.has(type)) {
      const group = { type, projects: [] };
      groupMap.set(type, group);
      groups.push(group);
    }

    groupMap.get(type).projects.push(project);
  });

  return groups;
}

function renderWorksCards(projects) {
  return projects
    .map((project) => {
      const typeLabel = getProjectTypeLabel(project);

      return `          <a class="card" href="${escapeAttr(project.pageFile)}">
            <span class="sr-only" data-project-type="${escapeAttr(typeLabel)}">${escapeHtml(typeLabel)}</span>
            <div class="card-media">
              <img src="${escapeAttr(project.coverImage)}" alt="${escapeAttr(project.coverAlt || project.title)}">
            </div>
            <h3 class="card-title">${escapeHtml(project.title)}</h3>
          </a>`;
    })
    .join('\n');
}

function renderTypeProjectSections(projects = [], options = {}) {
  const groups = groupProjectsByType(projects);
  const listClass = options.listClass || 'works-row';
  const emptyMessage = options.emptyMessage || 'No published projects yet.';

  if (!groups.length) {
    return `<p class="page-copy">${escapeHtml(emptyMessage)}</p>`;
  }

  return `        <div class="type-section-stack">
${groups.map((group) => {
    return `          <section class="type-section">
            <div class="type-section-label">
              <h3 class="type-section-title">${escapeHtml(group.type)}</h3>
            </div>
            <div class="${escapeAttr(listClass)}" data-project-count="${group.projects.length}">
${renderWorksCards(group.projects)}
            </div>
          </section>`;
  }).join('\n')}
        </div>`;
}

function renderWorksFilterCatalog(projects = [], options = {}) {
  const groups = groupProjectsByType(projects);
  const emptyMessage = options.emptyMessage || 'No published projects yet.';

  if (!projects.length) {
    return `<p class="page-copy">${escapeHtml(emptyMessage)}</p>`;
  }

  const filterTabs = [
    { label: 'All Projects', value: 'all' },
    ...groups.map((group) => ({
      label: group.type,
      value: group.type
    }))
  ];

  return `        <div class="works-filter-shell" data-works-filter-shell>
          <div class="works-filter-tabs" role="tablist" aria-label="Project types">
${filterTabs.map((tab, index) => `            <button class="works-filter-tab${index === 0 ? ' is-active' : ''}" type="button" data-works-filter="${escapeAttr(tab.value)}" aria-pressed="${index === 0 ? 'true' : 'false'}">${escapeHtml(tab.label)}</button>`).join('\n')}
          </div>
          <div class="works-catalog-grid" data-works-filter-grid>
${projects.map((project) => {
    const typeLabel = getProjectTypeLabel(project);

    return `            <a class="card" href="${escapeAttr(project.pageFile)}" data-project-card data-project-type="${escapeAttr(typeLabel)}">
              <div class="card-media">
                <img src="${escapeAttr(project.coverImage)}" alt="${escapeAttr(project.coverAlt || project.title)}">
              </div>
              <h3 class="card-title">${escapeHtml(project.title)}</h3>
            </a>`;
  }).join('\n')}
          </div>
        </div>`;
}

function renderCategoryChoiceCard(category, projects, href, options = {}) {
  const label = getCategoryLabel(category);
  const description = getCategoryDescription(category);
  const thumbProjects = Array.isArray(options.thumbProjects) && options.thumbProjects.length
    ? options.thumbProjects
    : projects.slice(0, 3);
  const previewProject = thumbProjects[0] || projects[0];
  const featuredImage = normalizePath(options.featuredImage) || previewProject?.coverImage || '';
  const featuredAlt = normalizePath(options.featuredAlt) || previewProject?.coverAlt || previewProject?.title || label;
  const cardClass = options.cardClass ? ` ${options.cardClass}` : '';
  const eyebrow = options.eyebrow || `0${CATEGORY_ORDER.indexOf(category) + 1}`;
  const actionLabel = options.actionLabel || 'Enter';
  const showMeta = options.showMeta !== false;
  const showEyebrow = options.showEyebrow !== false;
  const headingTag = options.headingTag || 'h2';
  const contentTag = headingTag === 'h1' ? 'h1' : 'h2';

  return `          <a class="category-choice-card${cardClass}" href="${escapeAttr(href)}">
            <div class="category-choice-media">
              ${featuredImage ? `<img src="${escapeAttr(featuredImage)}" alt="${escapeAttr(featuredAlt)}">` : ''}
            </div>
            <div class="category-choice-overlay"></div>
            <div class="category-choice-body">
              ${showEyebrow ? `<p class="category-choice-kicker">${escapeHtml(eyebrow)}</p>` : ''}
              <${contentTag} class="category-choice-title">${escapeHtml(label)}</${contentTag}>
              <p class="category-choice-copy">${escapeHtml(description)}</p>
              ${showMeta ? `<div class="category-choice-meta">
                <span>${escapeHtml(`${projects.length} ${projects.length === 1 ? 'Project' : 'Projects'}`)}</span>
                <span>${escapeHtml(actionLabel)}</span>
              </div>` : ''}
              ${thumbProjects.length ? `
              <div class="category-choice-thumbs">
                ${thumbProjects.map((thumbProject) => {
                  return `<span class="category-choice-thumb">
                    ${thumbProject?.coverImage ? `<img src="${escapeAttr(thumbProject.coverImage)}" alt="${escapeAttr(thumbProject.coverAlt || thumbProject.title)}">` : ''}
                    <span>${escapeHtml(thumbProject?.title || '')}</span>
                  </span>`;
                }).join('')}
              </div>` : ''}
            </div>
          </a>`;
}

function renderHeroSlides(slides = []) {
  return slides
    .map((slide, index) => {
      const activeClass = index === 0 ? ' is-active' : '';
      const autoplay = index === 0 ? ' autoplay' : '';
      const poster = slide.poster ? ` poster="${escapeAttr(slide.poster)}"` : '';
      return `        <video class="hero-slide${activeClass}" data-hero-slide src="${escapeAttr(slide.videoSrc)}"${poster}${autoplay} muted playsinline preload="auto"></video>`;
    })
    .join('\n');
}

function renderHeroDots(slides = []) {
  return slides
    .map((slide, index) => {
      const activeClass = index === 0 ? ' active' : '';
      const pressed = index === 0 ? 'true' : 'false';
      const label = slide.label || `Show video ${index + 1}`;
      return `        <button class="hero-dot${activeClass}" type="button" data-hero-dot="${index}" aria-label="${escapeAttr(label)}" aria-pressed="${pressed}"></button>`;
    })
    .join('\n');
}

function renderProjectMeta(project) {
  const items = [
    { label: 'Category', value: getCategoryLabel(getProjectCategory(project)) },
    { label: 'Type', value: project.type },
    { label: 'Location', value: project.location },
    { label: 'Year', value: project.year }
  ];

  return items
    .filter((item) => normalizePath(item.value))
    .map((item) => `        <div class="meta-item">
          <label>${escapeHtml(item.label)}</label>
          <span>${escapeHtml(item.value)}</span>
        </div>`)
    .join('\n');
}

function renderProjectHero(project) {
  if (project.hero && project.hero.type === 'video') {
    const poster = project.hero.poster ? ` poster="${escapeAttr(project.hero.poster)}"` : '';
    const loop = project.hero.loop ? ' loop' : '';
    return `        <video src="${escapeAttr(project.hero.src)}"${poster} autoplay muted${loop} playsinline preload="metadata"></video>`;
  }

  return `        <img src="${escapeAttr(project.hero?.src || project.coverImage)}" alt="${escapeAttr(project.coverAlt || project.title)}">`;
}

function renderGallery(project) {
  const slides = project.gallery || [];
  const slideMarkup = slides
    .map((item) => `              <div class="project-gallery-slide" data-gallery-slide>
                <div class="project-gallery-frame">
                  <img src="${escapeAttr(item.src)}" alt="${escapeAttr(item.alt || project.title)}" loading="lazy">
                </div>
              </div>`)
    .join('\n');
  const dotMarkup = slides
    .map((item, index) => {
      const activeClass = index === 0 ? ' is-active' : '';
      return `            <button class="project-gallery-dot${activeClass}" type="button" data-gallery-dot="${index}" aria-label="Go to image ${index + 1}"></button>`;
    })
    .join('\n');

  return `    <section class="project-gallery-section">
      <div class="shell">
        <p class="gallery-label">Gallery</p>
        <div class="project-gallery" data-project-gallery>
          <div class="project-gallery-shell">
            <button class="project-gallery-arrow is-prev" type="button" data-gallery-prev aria-label="Previous image">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                <path d="M13 4L7 10l6 6"></path>
              </svg>
            </button>
            <button class="project-gallery-arrow is-next" type="button" data-gallery-next aria-label="Next image">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                <path d="M7 4l6 6-6 6"></path>
              </svg>
            </button>
            <div class="project-gallery-track" tabindex="0" data-gallery-track>
${slideMarkup}
            </div>
          </div>
          <div class="project-gallery-dots" data-gallery-dots>
${dotMarkup}
          </div>
        </div>
      </div>
    </section>`;
}

function renderLayout({ title, description, currentHref, body, preloads = [], bodyClass = '', includeHeader = true, includeFooter = true, brandHref = 'index.html' }, content, rootDir) {
  const normalizedBodyClass = normalizePath(bodyClass);
  const bodyClassMarkup = normalizedBodyClass ? ` class="${escapeAttr(normalizedBodyClass)}"` : '';
  const normalizedBrandHref = normalizePath(brandHref) || 'index.html';

  return `<!DOCTYPE html>
<html lang="en">
<head>
${renderHead({
  title,
  description,
  preloads: [...getTypographyPreloads(content.site), ...preloads],
  inlineStyles: [renderTypographyCss(content.site, rootDir)]
})}
</head>
<body${bodyClassMarkup}>
${GENERATED_BANNER}
${includeHeader ? `${renderHeader(content.site, currentHref, normalizedBrandHref)}\n` : ''}

  <main>
${body}
  </main>

${includeFooter ? `\n${renderFooter(content.site)}\n` : ''}

  <script src="${DEFAULT_SCRIPT}"></script>
</body>
</html>
`;
}

function renderIndex(content, rootDir) {
  const publishedProjects = getPublishedProjects(content.projects);
  const homeProjects = publishedProjects.filter((project) => project.showOnHome !== false);
  const gatewayCards = CATEGORY_ORDER
    .map((category) => {
      const categoryProjects = filterProjectsByCategory(publishedProjects, category);
      const defaultThumbProjects = filterProjectsByCategory(homeProjects, category);
      const entryConfig = getHomeEntryConfig(content.home, category);
      const projectsById = new Map(categoryProjects.map((project) => [project.id, project]));
      const selectedThumbProjects = entryConfig.projectIds
        .map((projectId) => projectsById.get(projectId))
        .filter(Boolean);
      const thumbProjects = selectedThumbProjects.length
        ? selectedThumbProjects
        : (defaultThumbProjects.length ? defaultThumbProjects : categoryProjects).slice(0, 3);

      return renderCategoryChoiceCard(
        category,
        categoryProjects,
        getCategoryHomeHref(category),
        {
        cardClass: ' is-entry',
        headingTag: 'h1',
        actionLabel: 'Enter',
        showEyebrow: false,
        showMeta: false,
        featuredImage: entryConfig.featuredImage,
        featuredAlt: entryConfig.featuredAlt,
        thumbProjects
      }
      );
    })
    .join('\n');

  const body = `    <section class="entry-gateway-section">
      <div class="entry-logo" aria-hidden="true">
        <img src="${escapeAttr(content.site.logoPath)}" alt="${escapeAttr(content.site.siteName)}" draggable="false">
      </div>
      <div class="category-choice-grid is-entry">
${gatewayCards}
      </div>
    </section>`;

  return renderLayout({
    title: content.home.metaTitle,
    description: content.home.metaDescription,
    currentHref: 'index.html',
    body,
    bodyClass: 'is-gateway-page',
    includeHeader: false,
    includeFooter: false
  }, content, rootDir);
}

function renderWorksPage(content, rootDir) {
  const publishedProjects = getPublishedProjects(content.projects).filter((project) => project.showOnWorks !== false);
  const categoryCards = CATEGORY_ORDER
    .map((category) => {
      const categoryProjects = filterProjectsByCategory(publishedProjects, category);
      const entryConfig = getHomeEntryConfig(content.home, category);

      return renderCategoryChoiceCard(
        category,
        categoryProjects,
        getCategoryWorksHref(category),
        {
          actionLabel: 'View works',
          featuredImage: entryConfig.featuredImage,
          featuredAlt: entryConfig.featuredAlt,
          thumbProjects: categoryProjects.slice(0, 3)
        }
      );
    })
    .join('\n');

  const body = `    <section class="page-hero">
      <div class="shell">
        <h1 class="page-title">${escapeHtml(content.worksPage.title)}</h1>
        <p class="page-copy">${escapeHtml(content.worksPage.copy)}</p>
      </div>
    </section>

    <section class="section tight">
      <div class="shell">
        <div class="section-head">
          <h2 class="section-title">Choose a Works Category</h2>
          <p class="page-copy">Projects are split into residential and commercial collections based on each project's type.</p>
        </div>
        <div class="category-choice-grid is-works">
${categoryCards}
        </div>
      </div>
    </section>`;

  return renderLayout({
    title: content.worksPage.metaTitle,
    description: content.worksPage.metaDescription,
    currentHref: '',
    body,
    brandHref: 'works.html'
  }, content, rootDir);
}

function renderCategoryOverviewPage(content, rootDir, category) {
  const label = getCategoryLabel(category);
  const allProjects = filterProjectsByCategory(getPublishedProjects(content.projects), category);
  const selectedProjects = allProjects.filter((project) => project.showOnHome !== false);
  const worksProjects = allProjects.filter((project) => project.showOnWorks !== false);
  const displayProjects = selectedProjects.length ? selectedProjects : worksProjects;
  const featuredProject = worksProjects[0] || allProjects[0];
  const typeSections = renderTypeProjectSections(displayProjects, {
    listClass: 'works-row',
    emptyMessage: `No published ${label.toLowerCase()} projects yet.`
  });
  const body = `    <section class="category-hero">
      <div class="hero-media">
${featuredProject ? renderProjectHero(featuredProject) : `        <img src="${escapeAttr(content.site.logoPath)}" alt="${escapeAttr(content.site.siteName)}">`}
      </div>
      <div class="hero-overlay"></div>
      <div class="hero-content shell category-hero-content">
        <p class="hero-subtitle">${escapeHtml(`Void Studio | ${label}`)}</p>
        <h1 class="hero-title">${escapeHtml(label)}</h1>
        <p class="project-lead">${escapeHtml(getCategoryDescription(category))}</p>
        <div class="category-hero-actions">
          <a class="hero-cta" href="${escapeAttr(getCategoryWorksHref(category))}">View ${escapeHtml(label)} Works</a>
          <a class="hero-cta hero-cta-secondary" href="contact.html">Get in touch</a>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="shell">
${typeSections}
      </div>
    </section>

    <section class="section cta-band">
      <div class="shell">
        <h2 class="display-title">${escapeHtml(content.home.ctaBand.title)}</h2>
        <p class="page-copy">${escapeHtml(content.home.ctaBand.copy)}</p>
        <a class="button" href="${escapeAttr(content.home.ctaBand.buttonHref)}">${escapeHtml(content.home.ctaBand.buttonLabel)}</a>
      </div>
    </section>`;

  return renderLayout({
    title: `${label} | ${content.site.siteName}`,
    description: getCategoryMetaDescription(category),
    currentHref: getCategoryWorksHref(category),
    body,
    brandHref: 'index.html'
  }, content, rootDir);
}

function renderCategoryWorksPage(content, rootDir, category) {
  const label = getCategoryLabel(category);
  const worksProjects = filterProjectsByCategory(getPublishedProjects(content.projects), category)
    .filter((project) => project.showOnWorks !== false);
  const catalog = renderWorksFilterCatalog(worksProjects, {
    emptyMessage: `No published ${label.toLowerCase()} projects yet.`
  });

  const body = `    <section class="page-hero">
      <div class="shell">
        <h1 class="page-title">${escapeHtml(label)}</h1>
        <p class="page-copy">${escapeHtml(getCategoryDescription(category))}</p>
      </div>
    </section>

    <section class="section tight">
      <div class="shell">
${catalog}
      </div>
    </section>`;

  return renderLayout({
    title: `${label} Works | ${content.site.siteName}`,
    description: getCategoryMetaDescription(category),
    currentHref: getCategoryWorksHref(category),
    body,
    brandHref: getCategoryHomeHref(category)
  }, content, rootDir);
}

function renderStudioPage(content, rootDir) {
  const blocks = (content.studioPage.blocks || [])
    .map((block) => `        <div class="content-block">
          <h2>${escapeHtml(block.heading)}</h2>
          <p>${escapeHtml(block.text)}</p>
        </div>`)
    .join('\n');

  const body = `    <section class="studio-hero">
      <img src="${escapeAttr(content.studioPage.heroImage)}" alt="${escapeAttr(content.studioPage.heroTitle)}">
      <div class="hero-overlay"></div>
      <div class="hero-content shell">
        <h1 class="hero-title">${escapeHtml(content.studioPage.heroTitle)}</h1>
      </div>
    </section>

    <section class="section">
      <div class="shell content-stack">
${blocks}
      </div>
    </section>`;

  return renderLayout({
    title: content.studioPage.metaTitle,
    description: content.studioPage.metaDescription,
    currentHref: 'studio.html',
    body,
    brandHref: 'index.html'
  }, content, rootDir);
}

function renderContactForm(fields = []) {
  return fields
    .map((field) => {
      const id = escapeAttr(field.id);
      const label = escapeHtml(field.label);

      if (field.type === 'textarea') {
        return `            <div class="field">
              <label for="${id}">${label}</label>
              <textarea id="${id}"></textarea>
            </div>`;
      }

      return `            <div class="field">
              <label for="${id}">${label}</label>
              <input id="${id}" type="${escapeAttr(field.type || 'text')}">
            </div>`;
    })
    .join('\n');
}

function renderContactPage(content, rootDir) {
  const footer = content.site.footer || {};
  const contactLinks = (footer.contactLinks || [])
    .map((link) => `              <a href="${escapeAttr(link.href)}">${escapeHtml(link.label)}</a><br>`)
    .join('\n');
  const socialLinks = (footer.socialLinks || [])
    .map((link) => `              <a href="${escapeAttr(link.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(link.label)}</a><br>`)
    .join('\n');
  const addressLines = (footer.locationLines || [])
    .map((line) => `              ${escapeHtml(line)}<br>`)
    .join('\n');

  const body = `    <section class="page-hero">
      <div class="shell">
        <h1 class="page-title">${escapeHtml(content.contactPage.heroTitle)}</h1>
      </div>
    </section>

    <section class="section tight">
      <div class="shell contact-layout">
        <div>
          <form>
${renderContactForm(content.contactPage.form?.fields || [])}
            <button class="button" type="submit">${escapeHtml(content.contactPage.form?.submitLabel || 'Send Message')}</button>
          </form>
        </div>
        <aside class="contact-card">
          <h3>${escapeHtml(content.contactPage.cardTitle)}</h3>
          <div class="contact-list">
            <div>
              <strong>${escapeHtml(footer.locationHeading || 'Location')}</strong><br>
${addressLines}
            </div>
            <div>
${contactLinks}
            </div>
            <div>
${socialLinks}
            </div>
          </div>
        </aside>
      </div>
    </section>`;

  return renderLayout({
    title: content.contactPage.metaTitle,
    description: content.contactPage.metaDescription,
    currentHref: 'contact.html',
    body,
    brandHref: 'index.html'
  }, content, rootDir);
}

function renderProjectPage(project, content, rootDir) {
  const category = getProjectCategory(project);
  const categoryLabel = getCategoryLabel(category);
  const leadMarkup = project.lead
    ? `        <p class="project-lead">${escapeHtml(project.lead)}</p>\n`
    : '';
  const descriptionMarkup = project.description
    ? `
    <section class="section">
      <div class="shell">
        <p class="project-copy">${escapeHtml(project.description)}</p>
      </div>
    </section>`
    : '';
  const galleryMarkup = (project.gallery || []).length ? `\n${renderGallery(project)}` : '';

  const body = `    <section class="project-hero">
      <div class="hero-media">
${renderProjectHero(project)}
      </div>
      <div class="hero-overlay"></div>
      <div class="hero-content shell">
        <h1 class="hero-title">${escapeHtml(project.title)}</h1>
${leadMarkup}      </div>
    </section>

    <section class="meta-strip">
      <div class="shell meta-grid">
${renderProjectMeta(project)}
      </div>
    </section>${descriptionMarkup}${galleryMarkup}

    <section class="section tight">
      <div class="shell">
        <a class="back-link" href="${escapeAttr(getCategoryWorksHref(category))}">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <path d="M13 8H3M7 4L3 8l4 4"></path>
          </svg>
          <span>All ${escapeHtml(categoryLabel)} Works</span>
        </a>
      </div>
    </section>`;

  return renderLayout({
    title: project.metaTitle || `${project.title} | ${content.site.siteName}`,
    description: project.metaDescription || content.site.defaultDescription,
    currentHref: getCategoryWorksHref(category),
    body,
    brandHref: getCategoryHomeHref(category)
  }, content, rootDir);
}

function ensureDirectory(filePath) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

function writeTextFile(filePath, contents) {
  ensureDirectory(filePath);
  fs.writeFileSync(filePath, contents, 'utf8');
}

function writeSiteFiles(rootDir, content) {
  const outputs = [];
  const pages = [
    { fileName: 'index.html', contents: renderIndex(content, rootDir) },
    { fileName: 'works.html', contents: renderWorksPage(content, rootDir) },
    { fileName: 'commercial.html', contents: renderCategoryOverviewPage(content, rootDir, 'commercial') },
    { fileName: 'residential.html', contents: renderCategoryOverviewPage(content, rootDir, 'residential') },
    { fileName: 'works-commercial.html', contents: renderCategoryWorksPage(content, rootDir, 'commercial') },
    { fileName: 'works-residential.html', contents: renderCategoryWorksPage(content, rootDir, 'residential') },
    { fileName: 'studio.html', contents: renderStudioPage(content, rootDir) },
    { fileName: 'contact.html', contents: renderContactPage(content, rootDir) }
  ];

  pages.forEach((page) => {
    const targetPath = path.join(rootDir, page.fileName);
    writeTextFile(targetPath, page.contents);
    outputs.push(targetPath);
  });

  sortProjects(content.projects).forEach((project) => {
    const targetPath = path.join(rootDir, project.pageFile);
    writeTextFile(targetPath, renderProjectPage(project, content, rootDir));
    outputs.push(targetPath);
  });

  return outputs;
}

module.exports = {
  sortProjects,
  writeSiteFiles
};
