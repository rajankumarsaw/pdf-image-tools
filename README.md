# PDF & Image Tools

Free PDF and image tools that run in your browser. Files are never uploaded, and there is no sign-up.

**[Live demo](https://raj-pdf-tools.netlify.app)**

![PDF & Image Tools screenshot](pdf-image-tools.png)

## Tools

| Tool | What it does |
| --- | --- |
| **Compress PDF** | Recommended keeps the text selectable and optimises the images; Smallest turns the pages into images for the smallest file; Lossless only cleans the file. Optional target size and image quality. |
| **OCR** | Text out of an image or a PDF, in English, Hindi or both. Copy the text or download it as a `.txt`. |
| **Convert** | PDF to images (PNG or JPG, several pages as a ZIP), images to PDF, PDF to Word (text only), PDF to text. |
| **Resize image** | By width, by percentage, or fit inside a box. JPG, PNG and WebP output, several images at once. |
| **Image editor** | Crop, remove the background, put a transparent, colour or custom image behind it, adjust brightness, contrast and saturation, then download once. |
| **English and Hindi** | The interface switches language from the header on every page. |

## How it works

- Files stay in the browser. PDF and image work uses pdf-lib, pdf.js, tesseract.js and the Canvas API.
- Background removal runs on a segmentation model. The main path is a small Netlify Function that returns the alpha mask; if the function is not reachable, the browser does the same work with onnxruntime-web and the imgly background-removal model.
- The model is downloaded at build time (`scripts/fetch-model.js`), so the binary is not stored in the repository, and `scripts/prune-ort.js` trims the ONNX runtime before deploy.

## Tech stack

- Plain HTML, CSS and JavaScript - no framework and no build step for the site
- pdf-lib, pdf.js, tesseract.js and JSZip
- Netlify Functions with onnxruntime-node for background removal
- Netlify for hosting and automatic deploys from `main`

## Project structure

| Path | Purpose |
| --- | --- |
| `index.html` | the app: tool picker, PDF tools and the image editor |
| `styles.css` | design and responsive layout |
| `i18n.js` | English and Hindi strings |
| `*.js` tool modules | compress, convert, OCR, resize and the image editor |
| `netlify/functions/remove-bg/` | background-removal function |
| `scripts/` | build-time model download and runtime pruning |
| `vendor/` | pdf-lib, pdf.js, tesseract.js, JSZip and the imgly loader |

## Run locally

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Everything except background removal works from a plain static server; background removal needs the Netlify Function, so use `netlify dev` or the live site for that.

## Author

**Rajan Kumar Saw** - B.Tech CSE (IoT), Government Engineering College Khagaria

- GitHub: [@rajankumarsaw](https://github.com/rajankumarsaw)
- LinkedIn: [rajankumarsaw](https://www.linkedin.com/in/rajankumarsaw)
- Portfolio: [rajankumarsaw.github.io/portfolio](https://rajankumarsaw.github.io/portfolio/)
