# Cloudflare Migration Plan

## Portfolio Inventory

- Source folder: `/Users/furkancevik/Library/CloudStorage/GoogleDrive-furkancevik1@gmail.com/Other computers/My Computer/Portfolio`
- Total files: `300`
- Total size: `1,036,627,397 bytes` (`~989 MB`)

### By file type

- `.png`: `178`
- `.jpeg`: `110`
- `.jpg`: `2`
- `.mp4`: `6`
- `.pdf`: `1`
- `[none]`: `2`
- `.json`: `1`

## Cloudflare Placement

### Put on Cloudflare Pages

- All images (`.png`, `.jpg`, `.jpeg`)
- Small videos under `25 MiB`
- Any other static asset under `25 MiB`

### Put on Cloudflare R2

These exceed the Cloudflare Pages single-file asset limit of `25 MiB`:

- `Portfolio/Acarkent/Facade/89.mp4` (`89,419,261 bytes`)
- `Portfolio/VON/Timeline 12.mp4` (`53,008,479 bytes`)
- `Portfolio/VON/Timeline 1234.mp4` (`32,141,612 bytes`)
- `Portfolio/VON/void pf.pdf` (`27,025,430 bytes`)

### Small videos that can stay on Pages

- `Portfolio/VON/Minimalist_Cafe_Archviz_Video.mp4` (`4,413,588 bytes`)
- `Portfolio/VON/Timeline 1.mp4` (`19,974,041 bytes`)
- `Portfolio/VON/Timeline 123.mp4` (`23,581,944 bytes`)

## Order Preservation Rules

We can preserve the site ordering exactly.

### Project order

- Controlled by `local-site/data/site-content.json`
- Main source: `projects[]`
- Current order is the project array order plus each `order` field

### Hero / gallery order per project

- First visual lives in:
  - `project.hero.src` when hero is video or image
  - `project.coverImage` is also used as cover reference
- Gallery order lives in:
  - `project.gallery[0..n]`
- This means if we replace only the file paths and keep the array positions, the visual order stays `1:1`

### Home page order

- Category feature ordering lives in:
  - `home.entry.commercial.projectIds`
  - `home.entry.residential.projectIds`
- Home hero media order lives in:
  - `home.heroSlides[]`

### Gallery layout order

- Per-project layout preset lives in:
  - `project.galleryLayout`
- This does not depend on Cloudinary or Cloudflare, so it can be preserved as-is

## Current Site Asset Map

### Global / shared media

- Home hero video 1: `assets/videos/home-hero.mp4`
- Home hero poster 1: `assets/images/country-cover.png`
- Home hero video 2: `assets/videos/nevizade-hero.mp4`
- Home hero poster 2: `assets/images/nevizade-cover.png`
- Home hero video 3: `assets/videos/burger-hero.mp4`
- Home hero poster 3: `assets/images/burger-cover.jpg`
- Studio hero: `assets/images/studio-hero.jpg`
- Services hero: `assets/images/office-gallery-01.png`
- Journal hero: `assets/images/zerosix-coffee-roastery-cover.jpeg`
- Contact hero: `assets/images/velvet-lounge-cover.jpeg`

### Project media map

#### asi-the-art-of-doner

- Hero: `assets/images/asi-the-art-of-doner-cover.jpeg`
- Gallery:
  - `assets/images/asi-the-art-of-doner-gallery-01.jpeg`
  - `assets/images/asi-the-art-of-doner-gallery-02.jpeg`
  - `assets/images/asi-the-art-of-doner-gallery-03.jpeg`
  - `assets/images/asi-the-art-of-doner-gallery-04.jpeg`
  - `assets/images/asi-the-art-of-doner-gallery-05.jpeg`

#### mee-time

- Hero: `assets/images/mee-time-cover.jpeg`
- Gallery:
  - `assets/images/mee-time-gallery-01.jpeg`
  - `assets/images/mee-time-gallery-02.jpeg`
  - `assets/images/mee-time-gallery-03.jpeg`
  - `assets/images/mee-time-gallery-04.jpeg`
  - `assets/images/mee-time-gallery-05.jpeg`
  - `assets/images/mee-time-gallery-06.jpeg`
  - `assets/images/mee-time-gallery-07.jpeg`
  - `assets/images/mee-time-gallery-08.jpeg`
  - `assets/images/mee-time-gallery-09.jpeg`

#### pink-cake

- Hero: `assets/images/pink-cake-cover.jpeg`
- Gallery:
  - `assets/images/pink-cake-gallery-01.jpeg`
  - `assets/images/pink-cake-gallery-02.jpeg`
  - `assets/images/pink-cake-gallery-03.jpeg`
  - `assets/images/pink-cake-gallery-04.jpeg`
  - `assets/images/pink-cake-gallery-05.jpeg`
  - `assets/images/pink-cake-gallery-06.jpeg`

#### super-fried-chicken

- Hero: `assets/images/super-fried-chicken-cover.jpeg`
- Gallery:
  - `assets/images/super-fried-chicken-gallery-01.jpeg`
  - `assets/images/super-fried-chicken-gallery-02.jpeg`
  - `assets/images/super-fried-chicken-gallery-03.jpeg`
  - `assets/images/super-fried-chicken-gallery-04.jpeg`
  - `assets/images/super-fried-chicken-gallery-05.jpeg`

#### bufe-104

- Hero: `assets/images/bufe-104-cover.jpeg`
- Gallery:
  - `assets/images/bufe-104-gallery-01.jpeg`
  - `assets/images/bufe-104-gallery-02.jpeg`
  - `assets/images/bufe-104-gallery-03.jpeg`
  - `assets/images/bufe-104-gallery-04.jpeg`

#### pd204

- Hero: `assets/images/pd204-cover.jpeg`
- Gallery:
  - `assets/images/pd204-gallery-01.jpeg`
  - `assets/images/pd204-gallery-02.jpeg`

#### hacoona-burger

- Hero: `assets/images/hacoona-burger-cover.jpeg`
- Gallery:
  - `assets/images/hacoona-burger-gallery-01.jpeg`
  - `assets/images/hacoona-burger-gallery-02.jpeg`
  - `assets/images/hacoona-burger-gallery-03.jpeg`
  - `assets/images/hacoona-burger-gallery-04.jpeg`
  - `assets/images/hacoona-burger-gallery-05.jpeg`
  - `assets/images/hacoona-burger-gallery-06.jpeg`

#### zerosix-coffee-roastery

- Hero: `assets/images/zerosix-coffee-roastery-cover.jpeg`
- Gallery:
  - `assets/images/zerosix-coffee-roastery-gallery-01.jpeg`
  - `assets/images/zerosix-coffee-roastery-gallery-02.jpeg`
  - `assets/images/zerosix-coffee-roastery-gallery-03.jpeg`
  - `assets/images/zerosix-coffee-roastery-gallery-04.jpeg`
  - `assets/images/zerosix-coffee-roastery-gallery-05.jpeg`
  - `assets/images/zerosix-coffee-roastery-gallery-06.jpeg`
  - `assets/images/zerosix-coffee-roastery-gallery-07.jpeg`
  - `assets/images/zerosix-coffee-roastery-gallery-08.jpeg`
  - `assets/images/zerosix-coffee-roastery-gallery-09.jpeg`
  - `assets/images/zerosix-coffee-roastery-gallery-10.jpeg`
  - `assets/images/zerosix-coffee-roastery-gallery-11.jpeg`
  - `assets/images/zerosix-coffee-roastery-gallery-12.jpeg`
  - `assets/images/zerosix-coffee-roastery-gallery-13.jpeg`

#### yeah-chicken

- Hero: `assets/images/yeah-chicken-cover.jpeg`
- Gallery:
  - `assets/images/yeah-chicken-gallery-01.jpeg`
  - `assets/images/yeah-chicken-gallery-02.jpeg`

#### roma-brassiere

- Hero: `assets/images/roma-brassiere-cover.jpeg`
- Gallery:
  - `assets/images/roma-brassiere-gallery-01.jpeg`
  - `assets/images/roma-brassiere-gallery-02.jpeg`
  - `assets/images/roma-brassiere-gallery-03.jpeg`

#### velvet-lounge

- Hero: `assets/images/velvet-lounge-cover.jpeg`
- Gallery:
  - `assets/images/velvet-lounge-gallery-01.jpeg`
  - `assets/images/velvet-lounge-gallery-02.jpeg`
  - `assets/images/velvet-lounge-gallery-03.jpeg`

#### play-diner

- Hero: `assets/images/play-diner-cover.jpeg`
- Gallery:
  - `assets/images/play-diner-gallery-01.jpeg`
  - `assets/images/play-diner-gallery-02.jpeg`

#### tea-house

- Hero: `assets/images/tea-house-cover.jpeg`
- Gallery:
  - `assets/images/tea-house-gallery-01.jpeg`
  - `assets/images/tea-house-gallery-02.jpeg`
  - `assets/images/tea-house-gallery-03.jpeg`
  - `assets/images/tea-house-gallery-04.jpeg`
  - `assets/images/tea-house-gallery-05.jpeg`

#### wave-brew-bar

- Hero: `assets/images/wave-brew-bar-cover.jpeg`
- Gallery:
  - `assets/images/wave-brew-bar-gallery-01.jpeg`
  - `assets/images/wave-brew-bar-gallery-02.jpeg`
  - `assets/images/wave-brew-bar-gallery-03.jpeg`
  - `assets/images/wave-brew-bar-gallery-04.jpeg`
  - `assets/images/wave-brew-bar-gallery-05.jpeg`
  - `assets/images/wave-brew-bar-gallery-06.jpeg`
  - `assets/images/wave-brew-bar-gallery-07.jpeg`

#### vibrant-grill

- Hero: `assets/images/vibrant-grill-cover.jpeg`
- Gallery:
  - `assets/images/vibrant-grill-gallery-01.jpeg`
  - `assets/images/vibrant-grill-gallery-02.jpeg`
  - `assets/images/vibrant-grill-gallery-03.jpeg`
  - `assets/images/vibrant-grill-gallery-04.jpeg`
  - `assets/images/vibrant-grill-gallery-05.jpeg`
  - `assets/images/vibrant-grill-gallery-06.jpeg`
  - `assets/images/vibrant-grill-gallery-07.jpeg`

#### burger-restaurant

- Cover image: `assets/images/burger-cover.jpg`
- Hero video: `assets/videos/burger-hero.mp4`
- Gallery:
  - `assets/images/burger-gallery-01.png`
  - `assets/images/burger-gallery-02.png`
  - `assets/images/burger-gallery-03.png`
  - `assets/images/burger-gallery-04.jpg`

#### country-house

- Cover image: `assets/images/country-cover.png`
- Hero video: `assets/videos/home-hero.mp4`
- Gallery:
  - `assets/images/country-gallery-01.png`
  - `assets/images/country-gallery-02.png`
  - `assets/images/country-gallery-03.png`

#### nevizade-ocakbasi

- Cover image: `assets/images/nevizade-cover.png`
- Hero video: `assets/videos/nevizade-hero.mp4`
- Gallery:
  - `assets/images/nevizade-seating.png`
  - `assets/images/nevizade-detail.png`
  - `assets/images/nevizade-bar.png`
  - `assets/images/nevizade-closeup.png`

#### office

- Hero: `assets/images/office-cover.png`
- Gallery:
  - `assets/images/office-gallery-01.png`
  - `assets/images/office-gallery-02.png`

## Migration Strategy

### Safest path

1. Keep the existing `assets/images` and `assets/videos` path structure
2. Move missing source files from `Portfolio` into local site assets
3. Keep every project field in `site-content.json` in the same array position
4. Only change file paths when absolutely necessary
5. Put oversized binaries on `R2` and store their public URLs in the same fields

### Why order will survive

- Hero is always one explicit field
- Gallery is always an ordered array
- Home featured sections use ordered `projectIds`
- No visual ordering depends on Cloudinary

So yes: we can preserve the current project placements and image order exactly.
