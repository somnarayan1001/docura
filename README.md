# Docura

Docura: PDF & image tools that run in your browser. Files are processed on your device and never uploaded.

**Use it:** https://somnarayan1001.github.io/docura/

## PDF tools
- **Merge** – combine several PDFs and drag them into order
- **Split** – custom page ranges (e.g. `1-2, 3, 4-`) or a new file every N pages, download as a .zip
- **Compress** – Less, Medium (recommended) or High compression
- **Compress to Exact Size** – pick a limit like 500 KB, and each PDF is fitted as close to it as possible without going over. Pages become images, so text can no longer be selected

## Image tools
- **Compress** – quality slider, optional resize, keep each file's format or save as WebP/JPG
- **Compress to Exact Size** – pick a limit like 50 KB, and each image is saved as JPG or WebP as close to it as possible without going over. Quality drops first, then pixel dimensions if needed
- **Convert** – mix any formats in one batch and convert them all to JPG, PNG, WebP, BMP (or AVIF where the browser supports it). Each file's real format is detected from its contents, so mislabeled files still convert correctly. You can also paste a link to an image on the web; your browser gets it directly from that website, which works only if the website allows it.

## Ad tools
- **Facebook Ad Downloader** – paste a Meta Ad Library link (or Library ID) to save the ad's videos (HD and SD), images and text. Needs the free Docura Ad Downloader extension for desktop Chrome, Edge or Brave, installed with Developer mode → Load unpacked from [`docura-ad-downloader.zip`](https://somnarayan1001.github.io/docura/docura-ad-downloader.zip) (source in [`extension/`](extension/)). The extension opens the ad in your own browser and saves the files straight from Facebook, so nothing goes through a server. It also adds a Download button to every ad on the Ad Library website.
- **Google Ads to Excel** – paste a Google Ads Transparency Center link (a website or advertiser page) and get an Excel file of the ads you'd see by scrolling: display URL, headlines, description, sitelinks, callouts, phone and the rest of the text, one row per ad, with links to each ad. Google shows text ads as pictures, so the text is read from each picture on your device with [Tesseract.js](https://tesseract.projectnaptha.com/) and sorted by colour and position; check important rows against the ad. Uses the same extension, version 1.1.0 or newer.

Reads JPG, PNG, WebP, GIF, BMP, TIFF, HEIC/HEIF, AVIF, ICO and SVG.

Add files by choosing them, dragging them in, or pasting with Ctrl+V: an image copied in your browser ("Copy image"), or files copied on your computer.

Built with [pdf-lib](https://pdf-lib.js.org/), [PDF.js](https://mozilla.github.io/pdf.js/), [JSZip](https://stuk.github.io/jszip/), [Tesseract.js](https://tesseract.projectnaptha.com/), [SheetJS](https://sheetjs.com/), [heic2any](https://github.com/alexcorvi/heic2any) and [UTIF.js](https://github.com/photopea/UTIF.js).
