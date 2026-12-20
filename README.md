# PDF aur Image Tools

Free browser-only PDF aur image tools. Koi file server par upload nahi hoti - sab kaam browser me hota hai.

## Tools

1. **PDF Compress** - Balanced (text selectable rehta hai) ya Strong (pages image ban jaate hain, size bahut kam).
2. **PDF Editor** - text likho, highlight, pen, box, whiteout, image/signature stamp, page delete. Naya PDF download.
3. **OCR** - image ya PDF se text (English + Hindi), tesseract.js.
4. **Converter** - PDF se image (PNG/JPG, ZIP), image se PDF, PDF se Word (.docx, sirf text), PDF se text.
5. **Image Resize** - width / percent / box fit, JPEG-PNG-WebP, ek saath kai images.
6. **Background Remover** - AI (imgly) ya plain-colour background.

## Tech

Static site, koi build step nahi. Libraries locally rakhi hain: pdf-lib, pdf.js, tesseract.js (+ eng/hin language data), JSZip, @imgly/background-removal.

AI background remover ke liye onnxruntime-web aur model files public CDN se aati hain (pehli baar). Baaki sab local.

## Chalane ka tarika

Koi bhi static host (GitHub Pages, Netlify) par folder upload kar do. Local: `python3 -m http.server`.
