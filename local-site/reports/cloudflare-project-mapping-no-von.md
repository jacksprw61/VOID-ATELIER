# Cloudflare Project Mapping (VON Excluded)

## Scope

- Excluded folder: `Portfolio/VON`
- Remaining source root: `/Users/furkancevik/Library/CloudStorage/GoogleDrive-furkancevik1@gmail.com/Other computers/My Computer/Portfolio`

## Storage Summary

- Total files after excluding VON: `194`
- Total size after excluding VON: `846,070,621 bytes` (`~807 MB`)
- Cloudflare Pages candidates: all images plus all small assets
- Cloudflare R2 candidates:
  - `Portfolio/Acarkent/Facade/89.mp4`

## Order Safety

Current site order can be preserved exactly because:

- Project order lives in `site-content.json > projects[]`
- Hero choice lives in `project.hero.src`
- Cover image lives in `project.coverImage`
- Gallery order lives in `project.gallery[]`
- Home ordering lives in `home.entry.*.projectIds`

So migration is only a file-source/path replacement problem, not a sorting problem.

## Direct Folder Matches

- `ASI / The Art of Doner` -> `ASI - The Art of Doner`
- `Mee-Time` -> `Mee-Time`
- `Pink Cake` -> `Pink House`
- `Super Fried Chicken` -> `Super Fried Chicken`
- `BÜFE 104` -> `BÜFE 104`
- `PD204` -> `PD204`
- `Hacoona Burger` -> `Hacoona Burger`
- `ZeroSix Coffee & Roastery` -> `ZeroSix Coffee & Roastery`
- `Yeah!! Chicken` -> `Yeah!! Chicken`
- `Roma Brassiere` -> `Roma Brassiere`
- `Velvet Lounge` -> `Velvet Lounge`
- `Play Diner` -> `Play Diner`
- `Tea House` -> `Tea House`
- `Wave Brew Bar` -> `Wave Brew Bar`
- `Vibrant Grill` -> `Vibrant Grill`
- `Burger Restaurant` -> `Burger Restaurant`
- `Country House` -> `Summer Retreat`
- `Nevizade Ocakbasi` -> `Nevizade Ocakbasi`
- `Office` -> `Office`

## Unused Portfolio Folders

These are not currently connected to a published project in the site data:

- `Acarkent`
- `Acarkent Villa`
- `Burger Planet`
- `Etiler Residence`
- `Mini House`
- `Stonewood Summer House`
- `Summer House`
- `WhatsApp Unknown 2026-03-06 at 22.41.42`

## Ready To Migrate Without Reordering

These can be mapped directly by current sequence.

### asi-the-art-of-doner

- `01-cover-asi-the-art-of-doner-upscaled-01.png` -> `assets/images/asi-the-art-of-doner-cover.jpeg`
- `02-gallery-01-asi-the-art-of-doner-upscaled-02.png` -> `assets/images/asi-the-art-of-doner-gallery-01.jpeg`
- `03-gallery-02-asi-the-art-of-doner-upscaled-03.png` -> `assets/images/asi-the-art-of-doner-gallery-02.jpeg`
- `04-gallery-03-asi-the-art-of-doner-upscaled-04.png` -> `assets/images/asi-the-art-of-doner-gallery-03.jpeg`
- `05-gallery-04-asi-the-art-of-doner-upscaled-05.png` -> `assets/images/asi-the-art-of-doner-gallery-04.jpeg`
- `06-gallery-05-asi-the-art-of-doner-upscaled-06.png` -> `assets/images/asi-the-art-of-doner-gallery-05.jpeg`

### pink-cake

- `01-cover-pink-house-upscaled-01.png` -> `assets/images/pink-cake-cover.jpeg`
- `02-gallery-01-pink-house-upscaled-02.png` -> `assets/images/pink-cake-gallery-01.jpeg`
- `03-gallery-02-pink-house-upscaled-03.png` -> `assets/images/pink-cake-gallery-02.jpeg`
- `04-gallery-03-pink-house-upscaled-04.png` -> `assets/images/pink-cake-gallery-03.jpeg`
- `05-gallery-04-pink-house-upscaled-05.png` -> `assets/images/pink-cake-gallery-04.jpeg`
- `06-gallery-05-pink-house-upscaled-06.png` -> `assets/images/pink-cake-gallery-05.jpeg`
- `07-gallery-06-pink-house-upscaled-07.png` -> `assets/images/pink-cake-gallery-06.jpeg`

### super-fried-chicken

- `01-cover-super-fried-chicken-upscaled-01.png` -> `assets/images/super-fried-chicken-cover.jpeg`
- `02-gallery-01-super-fried-chicken-upscaled-02.png` -> `assets/images/super-fried-chicken-gallery-01.jpeg`
- `03-gallery-02-super-fried-chicken-upscaled-03.png` -> `assets/images/super-fried-chicken-gallery-02.jpeg`
- `04-gallery-03-super-fried-chicken-upscaled-04.png` -> `assets/images/super-fried-chicken-gallery-03.jpeg`
- `05-gallery-04-super-fried-chicken-upscaled-05.png` -> `assets/images/super-fried-chicken-gallery-04.jpeg`
- `06-gallery-05-super-fried-chicken-upscaled-06.png` -> `assets/images/super-fried-chicken-gallery-05.jpeg`

### bufe-104

- `01-cover-bufe-104-upscaled-01.png` -> `assets/images/bufe-104-cover.jpeg`
- `02-gallery-01-bufe-104-upscaled-02.png` -> `assets/images/bufe-104-gallery-01.jpeg`
- `03-gallery-02-bufe-104-upscaled-03.png` -> `assets/images/bufe-104-gallery-02.jpeg`
- `04-gallery-03-bufe-104-upscaled-04.png` -> `assets/images/bufe-104-gallery-03.jpeg`
- `05-gallery-04-bufe-104-upscaled-05.png` -> `assets/images/bufe-104-gallery-04.jpeg`

### pd204

- `01-cover-pd204-upscaled-01.png` -> `assets/images/pd204-cover.jpeg`
- `02-gallery-01-pd204-upscaled-02.png` -> `assets/images/pd204-gallery-01.jpeg`
- `03-gallery-02-pd204-upscaled-03.png` -> `assets/images/pd204-gallery-02.jpeg`

### hacoona-burger

- `01-cover-hacoona-burger-upscaled-01.png` -> `assets/images/hacoona-burger-cover.jpeg`
- `02-gallery-01-hacoona-burger-upscaled-02.png` -> `assets/images/hacoona-burger-gallery-01.jpeg`
- `03-gallery-02-hacoona-burger-upscaled-03.png` -> `assets/images/hacoona-burger-gallery-02.jpeg`
- `04-gallery-03-hacoona-burger-upscaled-04.png` -> `assets/images/hacoona-burger-gallery-03.jpeg`
- `05-gallery-04-hacoona-burger-upscaled-05.png` -> `assets/images/hacoona-burger-gallery-04.jpeg`
- `06-gallery-05-hacoona-burger-upscaled-06.png` -> `assets/images/hacoona-burger-gallery-05.jpeg`
- `07-gallery-06-hacoona-burger-upscaled-07.png` -> `assets/images/hacoona-burger-gallery-06.jpeg`

### zerosix-coffee-roastery

- `01-cover-zerosix-coffee-roastery-upscaled-01.png` -> `assets/images/zerosix-coffee-roastery-cover.jpeg`
- `02-gallery-01-zerosix-coffee-roastery-upscaled-02.png` -> `assets/images/zerosix-coffee-roastery-gallery-01.jpeg`
- `03-gallery-02-zerosix-coffee-roastery-upscaled-03.png` -> `assets/images/zerosix-coffee-roastery-gallery-02.jpeg`
- `04-gallery-03-zerosix-coffee-roastery-upscaled-04.png` -> `assets/images/zerosix-coffee-roastery-gallery-03.jpeg`
- `05-gallery-04-zerosix-coffee-roastery-upscaled-05.png` -> `assets/images/zerosix-coffee-roastery-gallery-04.jpeg`
- `06-gallery-05-zerosix-coffee-roastery-upscaled-06.png` -> `assets/images/zerosix-coffee-roastery-gallery-05.jpeg`
- `07-gallery-06-zerosix-coffee-roastery-upscaled-07.png` -> `assets/images/zerosix-coffee-roastery-gallery-06.jpeg`
- `08-gallery-07-zerosix-coffee-roastery-upscaled-08.png` -> `assets/images/zerosix-coffee-roastery-gallery-07.jpeg`
- `09-gallery-08-zerosix-coffee-roastery-upscaled-09.png` -> `assets/images/zerosix-coffee-roastery-gallery-08.jpeg`
- `10-gallery-09-zerosix-coffee-roastery-upscaled-10.png` -> `assets/images/zerosix-coffee-roastery-gallery-09.jpeg`
- `11-gallery-10-zerosix-coffee-roastery-upscaled-11.png` -> `assets/images/zerosix-coffee-roastery-gallery-10.jpeg`
- `12-gallery-11-zerosix-coffee-roastery-upscaled-12.png` -> `assets/images/zerosix-coffee-roastery-gallery-11.jpeg`
- `13-gallery-12-zerosix-coffee-roastery-upscaled-13.png` -> `assets/images/zerosix-coffee-roastery-gallery-12.jpeg`
- `14-gallery-13-zerosix-coffee-roastery-upscaled-14.png` -> `assets/images/zerosix-coffee-roastery-gallery-13.jpeg`

### yeah-chicken

- `01-cover-yeah-chicken-upscaled-01.png` -> `assets/images/yeah-chicken-cover.jpeg`
- `02-gallery-01-yeah-chicken-upscaled-02.png` -> `assets/images/yeah-chicken-gallery-01.jpeg`
- `03-gallery-02-yeah-chicken-upscaled-03.png` -> `assets/images/yeah-chicken-gallery-02.jpeg`

### roma-brassiere

- `01-cover-roma-brassiere-upscaled-01.png` -> `assets/images/roma-brassiere-cover.jpeg`
- `02-gallery-01-roma-brassiere-upscaled-02.png` -> `assets/images/roma-brassiere-gallery-01.jpeg`
- `03-gallery-02-roma-brassiere-upscaled-03.png` -> `assets/images/roma-brassiere-gallery-02.jpeg`
- `04-gallery-03-roma-brassiere-upscaled-04.png` -> `assets/images/roma-brassiere-gallery-03.jpeg`

### velvet-lounge

- `01-cover-velvet-lounge-upscaled-01.png` -> `assets/images/velvet-lounge-cover.jpeg`
- `02-gallery-01-velvet-lounge-upscaled-02.png` -> `assets/images/velvet-lounge-gallery-01.jpeg`
- `03-gallery-02-velvet-lounge-upscaled-03.png` -> `assets/images/velvet-lounge-gallery-02.jpeg`
- `04-gallery-03-velvet-lounge-upscaled-04.png` -> `assets/images/velvet-lounge-gallery-03.jpeg`

### play-diner

- `01-cover-play-diner-upscaled-01.png` -> `assets/images/play-diner-cover.jpeg`
- `02-gallery-01-play-diner-upscaled-02.png` -> `assets/images/play-diner-gallery-01.jpeg`
- `03-gallery-02-play-diner-upscaled-03.png` -> `assets/images/play-diner-gallery-02.jpeg`

### tea-house

- `01-cover-tea-house-upscaled-01.png` -> `assets/images/tea-house-cover.jpeg`
- `02-gallery-01-mok340oz-z-image-upscaled_00120_.png` -> `assets/images/tea-house-gallery-01.jpeg`
- `03-gallery-02-tea-house-upscaled-03.png` -> `assets/images/tea-house-gallery-02.jpeg`
- `04-gallery-03-tea-house-upscaled-04.png` -> `assets/images/tea-house-gallery-03.jpeg`
- `05-gallery-04-tea-house-upscaled-05.png` -> `assets/images/tea-house-gallery-04.jpeg`
- `06-gallery-05-tea-house-upscaled-06.png` -> `assets/images/tea-house-gallery-05.jpeg`

### wave-brew-bar

- `01-cover-wave-brew-bar-upscaled-01.png` -> `assets/images/wave-brew-bar-cover.jpeg`
- `02-gallery-01-wave-brew-bar-upscaled-02.png` -> `assets/images/wave-brew-bar-gallery-01.jpeg`
- `03-gallery-02-wave-brew-bar-upscaled-03.png` -> `assets/images/wave-brew-bar-gallery-02.jpeg`
- `04-gallery-03-wave-brew-bar-upscaled-04.png` -> `assets/images/wave-brew-bar-gallery-03.jpeg`
- `05-gallery-04-wave-brew-bar-upscaled-05.png` -> `assets/images/wave-brew-bar-gallery-04.jpeg`
- `06-gallery-05-wave-brew-bar-upscaled-06.png` -> `assets/images/wave-brew-bar-gallery-05.jpeg`
- `07-gallery-06-wave-brew-bar-upscaled-07.png` -> `assets/images/wave-brew-bar-gallery-06.jpeg`
- `08-gallery-07-wave-brew-bar-upscaled-08.png` -> `assets/images/wave-brew-bar-gallery-07.jpeg`

### vibrant-grill

- `01-cover-vibrant-grill-upscaled-01.png` -> `assets/images/vibrant-grill-cover.jpeg`
- `02-gallery-01-vibrant-grill-upscaled-02.png` -> `assets/images/vibrant-grill-gallery-01.jpeg`
- `03-gallery-02-vibrant-grill-upscaled-03.png` -> `assets/images/vibrant-grill-gallery-02.jpeg`
- `04-gallery-03-vibrant-grill-upscaled-04.png` -> `assets/images/vibrant-grill-gallery-03.jpeg`
- `05-gallery-04-vibrant-grill-upscaled-05.png` -> `assets/images/vibrant-grill-gallery-04.jpeg`
- `06-gallery-05-vibrant-grill-upscaled-06.png` -> `assets/images/vibrant-grill-gallery-05.jpeg`
- `07-gallery-06-vibrant-grill-upscaled-07.png` -> `assets/images/vibrant-grill-gallery-06.jpeg`
- `08-gallery-07-vibrant-grill-upscaled-08.png` -> `assets/images/vibrant-grill-gallery-07.jpeg`

### office

- `01-cover-office-cover.png` -> `assets/images/office-cover.png`
- `02-gallery-01-office-gallery-01.png` -> `assets/images/office-gallery-01.png`
- `03-gallery-02-office-gallery-02.png` -> `assets/images/office-gallery-02.png`
- Extra files not currently used:
  - `ChatGPT Image 6 Mar 2026 19_49_52.png`
  - `ChatGPT Image 6 Mar 2026 19_52_53.png`
  - `ChatGPT Image 8 Mar 2026 21_19_27.png`

## Manual Review Needed

These are still migratable, but not by blind filename copy.

### mee-time

Problem:

- Site expects `10` image slots: `1 cover + 9 gallery`
- Folder currently has `9` files total
- One file is named like a hero still: `02-hero-mee-time-upscaled-09.png`

Likely outcome:

- We can still preserve order, but one gallery slot is currently unmatched and should be decided manually.

Current folder:

- `01-cover-mee-time-upscaled-06.png`
- `02-hero-mee-time-upscaled-09.png`
- `03-gallery-01-mee-time-upscaled-02.png`
- `04-gallery-02-mee-time-upscaled-07.png`
- `05-gallery-03-mee-time-upscaled-04.png`
- `06-gallery-04-mee-time-upscaled-05.png`
- `07-gallery-06-mee-time-upscaled-08.png`
- `08-gallery-08-mee-time-upscaled-03.png`
- `09-gallery-09-mee-time-upscaled-10.png`

### burger-restaurant

Problem:

- Site uses:
  - `1 cover image`
  - `1 hero video` (`assets/videos/burger-hero.mp4`)
  - `4 gallery images`
- Folder has `7` WhatsApp still images and no matching video file in that folder

Need:

- choose which still becomes cover
- choose which `4` become gallery in order
- keep hero video as-is unless a replacement video exists elsewhere

Unused extra:

- one still image will remain unused unless we expand the gallery

### country-house

Problem:

- Site uses:
  - `1 cover image`
  - `1 hero video` (`assets/videos/home-hero.mp4`)
  - `3 gallery images`
- Folder `Summer Retreat` has only `4` still files total:
  - `01-cover-country-cover.png`
  - `02-gallery-01-country-gallery-01.png`
  - `03-gallery-02-country-gallery-02.png`
  - `04-gallery-03-country-gallery-03.png`

Meaning:

- still-image mapping is clean
- hero video is not coming from this folder and should simply stay where it is

### nevizade-ocakbasi

Problem:

- Same pattern as `country-house`
- Folder contains stills only
- Site hero is a video: `assets/videos/nevizade-hero.mp4`

Meaning:

- cover + gallery image mapping is clean
- hero video should remain its existing asset unless replaced separately

## Recommended Next Step

1. Copy all direct-match stills into the final `assets/images` set
2. Leave current working hero videos in place for:
   - `burger-restaurant`
   - `country-house`
   - `nevizade-ocakbasi`
3. Manually resolve only:
   - `mee-time`
   - `burger-restaurant`
4. Ignore unused folders until we decide to publish new projects
