# Docura change log

Newest first. Add an entry with every change, and keep "Open items" current.

## Open items

**Not yet tested**
- Google Ads to Excel: 500+ ads, scrolling while the collecting tab isn't the front tab, and sorting on other advertisers' ads. (The owner confirmed the basic run works in their Chrome with extension 1.2.0.)
- The Docura Ad Downloader extension installed for real: the background tab, `chrome.downloads`, and Docura talking to it. Also Edge and Brave, Ad Library pages in other languages (the Download buttons look for "ID: <number>"), and ads that need a Facebook login.
- HEIC, TIFF and real AVIF files as input. No sample files were available.
- A real phone (only a simulated 375 px Android screen so far), including iPhone Safari.
- Compress to Exact Size with real photos and large PDFs. It was only tested with the generated sample files, and speed on big files is unknown.
- The save confirmation on the claude.ai copy with a real file.
- The original report: the 251 MB one-page PDF that failed on someone else's device. The fix was tested by forcing the failure, not on that file or device.
- Image links on the claude.ai copy. Its security rules probably block fetching other websites, so the page points people to the public site. That message was only tested by imitating the failure.
- Pasting with a real clipboard: an image copied from a web page, and files copied in File Explorer (several at once, and in Firefox and Safari). Only tested with simulated paste events.

**Offered, not started (the owner hasn't decided)**
- Automatic error collection: a free Cloudflare Worker saving JSON reports to a private GitHub repository, plus scheduled checks. It needs the owner to create a Cloudflare account and a limited GitHub key. `LOG_ENDPOINT` in the code is ready and empty. Google Drive was ruled out.
- A built-in AVIF encoder, so "Convert to AVIF" works in every browser. Most browsers can't save AVIF today, so the option is hidden there. It would work on the GitHub site only.

**Known small items**
- The gear icon from the mockup was left out because there are no settings yet.
- The claude.ai copy can't show the Docura favicon, because claude.ai controls that tab icon.
- Browser storage keys still use the old `pdfpress-` prefix for tabs and errors. Harmless, and renaming would lose saved choices.

## History

### 2026-12-08: Google Ads to Excel reads 0 ads with an ad blocker (extension 1.2.0)
- Owner's report: "Read 0 of 40 ads". In the owner's Chrome, Docura couldn't load any ad picture from `tpc.googlesyndication.com` (the picture and Tesseract's own request both failed), most likely because an ad blocker blocks that server for web pages.
- Fix: the extension now fetches each ad picture itself (new `googleImage` message, new host permission for `tpc.googlesyndication.com`; other extensions' blocking doesn't apply to it) and hands it to Docura. Docura falls back to loading pictures directly with older extensions.
- If the first pictures all fail, Docura stops and explains, instead of producing an empty sheet. Each unreadable row's note says why.
- Extension 1.2.0; the Google tool asks for it. `APP_VERSION` is now `2026-12-08.3`.
- Tested with a stand-in extension in the browser pane. The owner then confirmed it works with the real extension 1.2.0 in their Chrome.

### 2026-12-08: Google Ads to Excel (extension 1.1.0)
- Owner's request: an Excel sheet of the ads on a Google Ads Transparency Center page (e.g. `?region=IN&domain=clovedental.in`), with the text in columns by kind: headlines, descriptions, sitelinks, callouts and so on.
- New card **Google Ads to Excel** in Ad Tools. Paste the link, pick 40 / 100 / 200 / 500 / all ads, and press Make Excel. The extension opens the page in a new tab, scrolls it like a person would, reads the ad cards and closes the tab. Docura then reads the text in each ad picture with Tesseract.js in the browser, sorts it, and downloads `google-ads-<site>-<date>.xlsx`. There is a Stop button that saves what has been read so far.
- Google shows text ads only as pictures, so text is read from each picture. The sheet has: #, advertiser, ad ID, name shown, display URL, full headline and Headline 1–3, description, Sitelink 1–4 (more columns if needed), callouts, phone, other text, all text read, read confidence, ad link, picture link and a note (no preview, video ad, Maps ad, low confidence). An About sheet records the source link and counts.
- The extension does not call Google's services directly (an approach that reused the page's security token was refused by Claude Code's safety check). It only scrolls and reads the page.
- Pasting a Transparency Center link anywhere on Docura opens this tool with the link filled in. It doesn't start by itself, so you can pick how many ads first.
- Extension 1.1.0: new `google.js`, Google host permission, progress messages. Docura asks people with 1.0.0 to update.
- Tested: collecting on the real page (160 unique ads in 9 s; about 1 in 4 text ads have no preview from Google); reading and sorting six real clovedental.in ads (search ads with sitelinks, call ad, local ad, image ad, Maps ad); the whole Docura flow and the Excel file with a stand-in for the extension, at 1366×650 and 375 px. **Not yet tested with the extension installed.**
- `APP_VERSION` is now `2026-12-08.2`.

### 2026-12-08: Facebook Ad Downloader (new Ad Tools category)
- Owner's request: a tool like the AdsLeadz Facebook ad downloader. Paste a Meta Ad Library link or Library ID and save the ad's videos (HD and SD), images, video covers and text (`ad-details.txt` with page, dates, headline, link and every text version).
- A web page can't read Facebook (CORS) and Facebook refuses plain requests (403), so the work is done by a new Chrome extension, **Docura Ad Downloader**, in `extension/`. It opens the ad in a background tab of the visitor's own browser, reads the ad data Facebook puts in the page, and saves the files with Chrome's downloads into `Downloads/Docura ads/<page> - <id>/`. No server is involved. A bookmark button was considered first; the owner chose the extension, installed unpacked through Developer mode, not the Chrome Web Store.
- The extension also adds a "Download" button next to every Library ID on Ad Library pages.
- New third category, **Ad Tools**, with the Facebook Ad Downloader card. The tab detects the extension, shows install steps and a `docura-ad-downloader.zip` download when it's missing, and a result card with a preview, the ad text and one button per file plus "Download all". Pasting an Ad Library link anywhere on the page (outside a text box) opens this tool and fetches the ad.
- `build.sh` now also builds `docura-ad-downloader.zip`. On phones the category icons are hidden so the three categories fit.
- Tested: the extension's reading code on the real Ad Library page (the owner's example ad 1160955566468447 has two image versions and no video; ad 2204737446745706 gave two videos in HD and SD), the Download buttons on the Ad Library page, and the Docura tab with a stand-in for the extension at 1366×650 and 375 px (no sideways scrolling). **Not yet tested with the extension actually installed** (background tab, saving files, the Docura connection).
- `APP_VERSION` is now `2026-12-08.1`.

### 2026-11-12: Drop zone matches the selected card
- Owner's request, from their mockup: the drop zone now takes the colour of the selected tool card (violet, pink, green or blue), with a coloured border, glow and tint.
- The heading is the tool's name with the last word in the card colour, for example "Merge **PDFs**", instead of "Drop PDFs to merge". The hint line now starts "Drop here, click to browse, or paste".
- On screens 760 px and wider, an illustration sits on the left behind a divider: one or two documents labelled PDF or IMG, and a badge for the tool (plus, scissors, arrows, target, or convert arrows). It is drawn in code, so it follows the card colour in both themes. Phones keep the small upload icon instead.
- Once files are added, the drop zone shrinks to one row as before, with no illustration.
- Checked at 1366×650: the main button of all 7 tools is still on the first screen with the sample files. No sideways scrolling at 375 px. Light theme checked.

### 2026-11-12: Coloured tool cards
- Owner's request, from their mockup: the tool cards in both categories are now solid colour cards (violet, pink, green, blue) with a white icon box, white text and an arrow on the right.
- The open tool has a coloured ring. The others are slightly dimmed and brighten on hover.
- Card descriptions now follow the mockup, for example "Combine PDFs in any order" and "Get a PDF of your desired size".
- Card colours are new `--card-*` variables, defined for both themes. On phones the arrow is hidden to save room.
- Checked at 1366×650: the main button of all 7 tools is still on the first screen with the sample files. No sideways scrolling at 375 px. Light theme checked.

### 2026-11-12: Paste files with Ctrl+V
- Owner's request: press Ctrl+V anywhere on the page to add to the open tool an image copied in the browser ("Copy image") or files copied on the computer (File Explorer, Finder). Works in every tool: images in the image tools, PDFs in the PDF tools.
- Browsers name a copied picture `image.png`, so pasted pictures are renamed `pasted-image-1.png`, `-2`, and so on. Files copied from the computer keep their names.
- Pasting an image into a PDF tool says to use an Image tool instead. Pasting a copied image link on Convert, outside a text box, fills the link box and fetches it. Pasting text into a text box works as before.
- The drop-zone hint now mentions paste. Checked at 375 px with no sideways scrolling.
- `APP_VERSION` is now `2026-11-12.1`.

### 2026-11-04: Tools first, no hero
- Owner's request: Docura is a utility, so the tools must be on the first screen without scrolling. The hero (headline, illustration, intro text) is gone. The headline stays for screen readers and search only.
- The PDF / Image switch moved into a slimmer top bar. Tool cards are now one short row with one-line descriptions and no arrow buttons. The drop zone and the feature strip are smaller.
- Once files are added, the drop zone shrinks to one row. On desktops (1000 px and wider), files sit on the left and options and the main button on the right. Long file lists scroll inside their own box, so the main button stays on screen.
- The page now scrolls to progress, results and errors when they appear, because they sit below the tool.
- Tested at 1366×650: the main button of all 7 tools is on the first screen with the sample files, and 12 files in Merge also fit. No sideways scrolling at 375 px on any tool. On the 650 px height, results and part of the feature strip can still sit below the first screen.
- `APP_VERSION` is now `2026-11-04.1`.

### 2026-11-02: Docura moved to its own repository
- The previous repository was renamed `toolhub` and is now the home page for all the owner's tools. A new `docura` repository holds this code and its full history, so the public `/docura/` address stays the same.
- GitHub no longer redirects from the old repository's links to `toolhub`, because the `docura` name is in use again.

### 2026-11-02: Compress to Exact Size
- New "Compress to Exact Size" tool in both categories (`pdfsize` and `imgsize`). Pick a target, by typing it or with a preset button, and each file lands as close to it as possible without going over.
- Images save as JPG or WebP. Quality drops first, down to 50%, then the pixel dimensions shrink. Sizes are found by real background encodes, which the button reuses.
- PDFs turn pages into JPEGs. Sample pages pick the setting, then the real file is built and measured, with up to 4 tries. Files already under the target are kept unchanged, so their text stays selectable.
- 1 KB counts as 1000 bytes here, so results also pass websites that count 1 KB as 1024 bytes. Files that can't reach the target get a clear message, and the smallest version is still offered.
- Results of the other PDF tools can continue into the new tool, and its results can continue into them.
- `APP_VERSION` is now `2026-11-02.2`.
- Owner's decision: no YouTube or Instagram downloader. It would need a server, which breaks "Nothing leaves the device", and it carries legal risk. Don't offer it again unless the owner asks.

### 2026-11-02: Convert an image from a link
- Image Convert has a new "paste a link to an image" box. The image joins the list like any other file, then converts to the chosen format.
- The browser fetches the image directly, so websites that don't allow other pages to read their images (CORS) fail. The message then offers a link to open the image, save it and add the file by hand.
- Clear messages for bad links, dead links, refusals, timeouts and links to web pages instead of images. Links never appear in status text or error reports.
- `APP_VERSION` is now `2026-11-02.1`.
- Owner's decision: websites that block this stay manual. No image proxy or Cloudflare Worker, so "Nothing leaves the device" stays literally true. Don't offer this again unless the owner asks.

### 2026-11-02: Project guide and change log
- Added `CLAUDE.md` and this file so new chats can continue the work.

### 2026-10-28: Continue with another PDF tool (`7d0b4d8`)
- Merge, Split and Compress results offer "Continue with" buttons that pass the output to another PDF tool. Split is offered only for a single file.
- PDF downloads wait 5 seconds with a countdown. Continuing cancels the download; "Download now" skips the wait.

### 2026-10-28: Repository renamed (`c7c8441`)
- `pdf-press` became `docura`. The public address is now `/docura/`, and the old `/pdf-press/` address returns 404.

### 2026-10-28: Rebrand to Docura (`97f8184`)
- New logo, favicon, dark indigo design, light/dark switch, hero, tool cards and feature strip. Added `build.sh`.
- Clicking anywhere in a drop zone opens the file picker.

### 2026-10-28: Expected output sizes (`d0c9e28`)
- Sizes per file and in total, before processing.
- Image sizes come from a real background encode. PDF Compress samples up to 3 pages at each level (within about 1% on the sample file). Merge and Split are rough.

### 2026-10-28: Image tools (`3569684`)
- New Image tools category with Compress and Convert. Formats are detected from file contents, and mixed batches are supported.
- Fixed files dropped on a drop zone being added twice.

### 2026-10-28: Large-page fix and JSON error reports (`ab08863`)
- Fixed "Cannot read properties of null (reading 'arrayBuffer')" in PDF Compress: the canvas failed on devices with lower limits. Pages are now size-capped and retried smaller.
- Anonymous JSON error reports, with copy and download buttons.

### 2026-10-28: Progress cues and auto-download (`06ec93a`)
- Spinner, striped progress bar, animated results. Results download automatically.

### 2026-10-28: First version (`f44c13b`)
- Published as PDF Press with Merge, Split and Compress (Less / Medium / High).
