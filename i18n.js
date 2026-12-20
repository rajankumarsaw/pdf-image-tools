'use strict';
/* UI strings: [English, Hindi]. Default language is English. */

var STR = {
  'page.title': ['PDF & Image Tools - free, in your browser', 'PDF और इमेज टूल्स - फ्री, आपके ब्राउज़र में'],
  'brand': ['PDF & Image Tools', 'PDF और इमेज टूल्स'],
  'tagline': ['Every tool runs in your browser. Files are never uploaded.', 'हर टूल आपके ब्राउज़र में चलता है। फ़ाइलें कहीं अपलोड नहीं होतीं।'],

  'nav.compress': ['Compress', 'कंप्रेस'],
  'nav.edit': ['Edit PDF', 'PDF एडिट'],
  'nav.ocr': ['OCR', 'OCR'],
  'nav.convert': ['Convert', 'कन्वर्ट'],
  'nav.resize': ['Resize', 'रीसाइज़'],
  'nav.bg': ['Remove background', 'बैकग्राउंड हटाएं'],

  'steps.title': ['How to use', 'कैसे इस्तेमाल करें'],

  /* ---- compress ---- */
  'cmp.title': ['Compress PDF', 'PDF कंप्रेस करें'],
  'cmp.lead': ['Reduce the file size of a PDF. Nothing leaves your device.', 'PDF का साइज़ कम करें। फ़ाइल आपके डिवाइस से बाहर नहीं जाती।'],
  'cmp.step1': ['Choose a PDF file.', 'PDF फ़ाइल चुनें।'],
  'cmp.step2': ['Pick a mode: Balanced keeps text selectable, Strong gives the smallest size.', 'तरीका चुनें: Balanced में टेक्स्ट चुना जा सकता है, Strong में साइज़ सबसे छोटा मिलता है।'],
  'cmp.step3': ['For Strong, set quality (DPI). Lower DPI means a smaller file.', 'Strong में क्वालिटी (DPI) सेट करें। कम DPI का मतलब छोटी फ़ाइल।'],
  'cmp.step4': ['Press Compress, then download the new PDF.', 'कंप्रेस दबाएं, फिर नई PDF डाउनलोड करें।'],
  'cmp.file': ['PDF file', 'PDF फ़ाइल'],
  'cmp.mode': ['Compression mode', 'कंप्रेशन का तरीका'],
  'cmp.balanced': ['Balanced', 'Balanced'],
  'cmp.balanced.desc': ['Text stays selectable. Size drops a little.', 'टेक्स्ट चुना जा सकता है। साइज़ थोड़ा कम होता है।'],
  'cmp.strong': ['Strong', 'Strong'],
  'cmp.strong.desc': ['Pages become images. Much smaller, but text is no longer selectable.', 'पेज इमेज बन जाते हैं। साइज़ बहुत कम, पर टेक्स्ट चुना नहीं जा सकेगा।'],
  'cmp.quality': ['Quality', 'क्वालिटी'],
  'cmp.dpi.100': ['100 DPI (smallest)', '100 DPI (सबसे छोटा)'],
  'cmp.dpi.130': ['130 DPI (balanced)', '130 DPI (संतुलित)'],
  'cmp.dpi.160': ['160 DPI (sharp)', '160 DPI (साफ़)'],
  'cmp.dpi.200': ['200 DPI (sharpest, large)', '200 DPI (सबसे साफ़, बड़ा)'],
  'cmp.run': ['Compress', 'कंप्रेस करें'],
  'cmp.err.nofile': ['Choose a PDF file first.', 'पहले PDF फ़ाइल चुनें।'],
  'cmp.working': ['Working...', 'काम चल रहा है...'],
  'cmp.done': ['Done: {from} to {to} ({pct}% smaller).', 'हो गया: {from} से {to} ({pct}% कम)।'],
  'cmp.bigger': ['This file got bigger ({from} to {to}). It is already small - try 100 DPI or Balanced.', 'इस फ़ाइल का साइज़ बढ़ गया ({from} से {to})। यह पहले से छोटी है - 100 DPI या Balanced आज़माएं।'],
  'cmp.nogain': ['No gain with this mode ({from} to {to}). Try Strong - it turns pages into images.', 'इस तरीके से फ़ायदा नहीं हुआ ({from} से {to})। Strong आज़माएं - उसमें पेज इमेज बन जाते हैं।']
};

Object.assign(STR, {
  /* ---- editor ---- */
  'ed.title': ['Edit PDF', 'PDF एडिट करें'],
  'ed.lead': ['Write on the PDF, highlight, draw, add a box or whiteout, place a signature or image, delete pages. Then download a new PDF.', 'PDF पर लिखें, हाइलाइट करें, पेन से बनाएं, बॉक्स या whiteout लगाएं, सिग्नेचर या इमेज लगाएं, पेज हटाएं। फिर नई PDF डाउनलोड करें।'],
  'ed.step1': ['Choose a PDF file. Every page opens as a page you can write on.', 'PDF फ़ाइल चुनें। हर पेज लिखने लायक पेज बन जाता है।'],
  'ed.step2': ['Pick a tool: Text, Highlight, Pen, Box, Whiteout or Image.', 'टूल चुनें: Text, Highlight, Pen, Box, Whiteout या Image।'],
  'ed.step3': ['Click or drag on the page where you want the mark. Undo removes the last one.', 'जहां निशान चाहिए वहां पेज पर क्लिक या ड्रैग करें। Undo आखिरी निशान हटाता है।'],
  'ed.step4': ['Press Download new PDF. The original PDF is not changed.', 'Download new PDF दबाएं। मूल PDF नहीं बदलती।'],
  'ed.file': ['PDF file', 'PDF फ़ाइल'],
  'ed.tool.text': ['Text', 'टेक्स्ट'],
  'ed.tool.text.t': ['Write text', 'टेक्स्ट लिखें'],
  'ed.tool.highlight': ['Highlight', 'हाइलाइट'],
  'ed.tool.draw': ['Pen', 'पेन'],
  'ed.tool.box': ['Box', 'बॉक्स'],
  'ed.tool.white': ['Whiteout', 'Whiteout'],
  'ed.tool.image': ['Image', 'इमेज'],
  'ed.tool.image.t': ['Image or signature', 'इमेज या सिग्नेचर'],
  'ed.undo': ['Undo', 'अनडू'],
  'ed.color': ['Colour', 'रंग'],
  'ed.size': ['Thickness', 'मोटाई'],
  'ed.pickimage': ['Choose image', 'इमेज चुनें'],
  'ed.delpage.label': ['Delete page', 'पेज हटाएं'],
  'ed.delpage.btn': ['Remove this page', 'यह पेज हटाएं'],
  'ed.export': ['Download new PDF', 'नई PDF डाउनलोड करें'],
  'ed.loading': ['Opening the PDF...', 'PDF खुल रही है...'],
  'ed.opened': ['{n} pages open. Pick a tool and start on the page.', '{n} पेज खुल गए। टूल चुनें और पेज पर काम शुरू करें।'],
  'ed.err.open': ['Could not open the PDF: {msg}', 'PDF खुल नहीं पाई: {msg}'],
  'ed.needimage': ['Choose an image or signature from the toolbar first.', 'पहले टूलबार से इमेज या सिग्नेचर चुनें।'],
  'ed.imgready': ['Image ready. Click on the page where it should go.', 'इमेज तैयार। पेज पर क्लिक करें जहां लगानी है।'],
  'ed.textdone': ['Text added. Click again to write more.', 'टेक्स्ट लग गया। और लिखने के लिए फिर क्लिक करें।'],
  'ed.noundo': ['Nothing to undo.', 'अनडू के लिए कुछ नहीं है।'],
  'ed.undone': ['Last mark removed.', 'आखिरी निशान हटा दिया।'],
  'ed.minpages': ['At least one page must stay.', 'कम से कम एक पेज रहना चाहिए।'],
  'ed.pagedel': ['Page {n} removed (it will not be in the download).', 'पेज {n} हटा दिया (डाउनलोड में नहीं आएगा)।'],
  'ed.pageback': ['Page {n} is back.', 'पेज {n} वापस आ गया।'],
  'ed.exporting': ['Building the new PDF...', 'नई PDF बन रही है...'],
  'ed.exported': ['Done. {n} marks added to the PDF.', 'हो गया। PDF में {n} निशान लग गए।'],
  'ed.exportfail': ['Could not build the PDF: {msg}', 'PDF नहीं बन पाई: {msg}'],
  'ed.needfile': ['Choose a PDF file first.', 'पहले PDF फ़ाइल चुनें।'],
  'ed.page': ['Page {n}', 'पेज {n}'],

  /* ---- ocr ---- */
  'ocr.title': ['OCR - text from a photo', 'OCR - फोटो से टेक्स्ट'],
  'ocr.lead': ['Pull the text out of an image or a PDF. English and Hindi.', 'इमेज या PDF के अंदर का टेक्स्ट निकालें। अंग्रेज़ी और हिंदी।'],
  'ocr.step1': ['Choose an image or a PDF.', 'इमेज या PDF चुनें।'],
  'ocr.step2': ['Pick the language of the text. For mixed pages choose English + Hindi.', 'टेक्स्ट की भाषा चुनें। मिले-जुले पेज के लिए English + Hindi चुनें।'],
  'ocr.step3': ['Press Extract text. The first run downloads the language file once.', 'Extract text दबाएं। पहली बार भाषा फ़ाइल एक बार डाउनलोड होती है।'],
  'ocr.step4': ['Copy the text or download it as .txt.', 'टेक्स्ट कॉपी करें या .txt में डाउनलोड करें।'],
  'ocr.file': ['Image or PDF', 'इमेज या PDF'],
  'ocr.lang': ['Language', 'भाषा'],
  'ocr.lang.eng': ['English', 'अंग्रेज़ी'],
  'ocr.lang.hin': ['Hindi', 'हिंदी'],
  'ocr.lang.both': ['English + Hindi', 'अंग्रेज़ी + हिंदी'],
  'ocr.pages': ['Pages (empty = all)', 'पेज (खाली = सभी)'],
  'ocr.pages.ph': ['e.g. 1-3 or 2', 'जैसे 1-3 या 2'],
  'ocr.run': ['Extract text', 'टेक्स्ट निकालें'],
  'ocr.copy': ['Copy', 'कॉपी करें'],
  'ocr.dl': ['Download .txt', '.txt डाउनलोड'],
  'ocr.out.ph': ['The text will appear here...', 'टेक्स्ट यहां आएगा...'],
  'ocr.err.nofile': ['Choose an image or PDF first.', 'पहले इमेज या PDF चुनें।'],
  'ocr.err.notext': ['No text found yet.', 'पहले टेक्स्ट निकालें।'],
  'ocr.copied': ['Copied.', 'कॉपी हो गया।'],
  'ocr.copyfail': ['Copy did not work - the text is selected, press Ctrl+C.', 'कॉपी नहीं हुआ - टेक्स्ट सेलेक्ट कर दिया है, Ctrl+C दबाएं।'],
  'ocr.start': ['Starting OCR... (the first run downloads the language file, it takes a moment)', 'OCR शुरू... (पहली बार भाषा फ़ाइल डाउनलोड होती है, थोड़ा समय लगेगा)'],
  'ocr.reading': ['Reading the text... {pct}%', 'टेक्स्ट पढ़ रहे हैं... {pct}%'],
  'ocr.none': ['No text found. Is the image clear and well lit? Try a bigger scan.', 'कोई टेक्स्ट नहीं मिला। इमेज साफ़ है? रोशनी ठीक है? बड़ा स्कैन आज़माएं।'],
  'ocr.done': ['Done - {n} words found.', 'हो गया - {n} शब्द मिले।'],
  'ocr.fail': ['OCR failed: {msg}', 'OCR फेल: {msg}']
});

Object.assign(STR, {
  /* ---- converter ---- */
  'cv.title': ['Convert', 'कन्वर्ट करें'],
  'cv.lead': ['PDF to image, images to PDF, PDF to Word, PDF to text.', 'PDF से इमेज, इमेज से PDF, PDF से Word, PDF से टेक्स्ट।'],
  'cv.step1': ['Pick a tab for the conversion you need.', 'जो कन्वर्ज़न चाहिए उसका टैब चुनें।'],
  'cv.step2': ['Choose the file. For images to PDF you can pick several at once.', 'फ़ाइल चुनें। इमेज से PDF में एक साथ कई इमेज चुन सकते हैं।'],
  'cv.step3': ['Set the format, page size or pages if you need to.', 'ज़रूरत हो तो फ़ॉर्मेट, पेज साइज़ या पेज सेट करें।'],
  'cv.step4': ['Press the button and download the result.', 'बटन दबाएं और नतीजा डाउनलोड करें।'],
  'cv.tab.p2i': ['PDF to image', 'PDF से इमेज'],
  'cv.tab.i2p': ['Images to PDF', 'इमेज से PDF'],
  'cv.tab.p2w': ['PDF to Word', 'PDF से Word'],
  'cv.tab.p2t': ['PDF to text', 'PDF से टेक्स्ट'],
  'cv.file': ['PDF file', 'PDF फ़ाइल'],
  'cv.format': ['Format', 'फ़ॉर्मेट'],
  'cv.quality': ['Quality (JPG)', 'क्वालिटी (JPG)'],
  'cv.pages': ['Pages (empty = all)', 'पेज (खाली = सभी)'],
  'cv.pages.ph': ['e.g. 1-3', 'जैसे 1-3'],
  'cv.makeimages': ['Make images', 'इमेज बनाएं'],
  'cv.images': ['Images (in the order you want)', 'इमेज (जिस क्रम में चाहिए)'],
  'cv.pagesize': ['Page size', 'पेज साइज़'],
  'cv.a4': ['A4 (with margin)', 'A4 (मार्जिन के साथ)'],
  'cv.fit': ['Page the size of the image', 'इमेज के साइज़ का पेज'],
  'cv.makepdf': ['Make PDF', 'PDF बनाएं'],
  'cv.wordnote': ['The Word file gets the text only. Layout, photos and design are not kept - for those, keep the PDF.', 'Word फ़ाइल में सिर्फ़ टेक्स्ट आता है। लेआउट, फोटो और डिज़ाइन नहीं आते - उसके लिए PDF ही रखें।'],
  'cv.makeword': ['Make Word file', 'Word फ़ाइल बनाएं'],
  'cv.gettext': ['Extract text', 'टेक्स्ट निकालें'],
  'cv.text.ph': ['The text will appear here...', 'टेक्स्ट यहां आएगा...'],
  'cv.working.images': ['Making images...', 'इमेज बन रही हैं...'],
  'cv.working.pdf': ['Making the PDF...', 'PDF बन रही है...'],
  'cv.working.text': ['Extracting text...', 'टेक्स्ट निकाल रहे हैं...'],
  'cv.err.nofile': ['Choose a PDF file first.', 'पहले PDF फ़ाइल चुनें।'],
  'cv.err.noimages': ['Choose images first.', 'पहले इमेज चुनें।'],
  'cv.done.one': ['1 image ready.', '1 इमेज तैयार।'],
  'cv.done.zip': ['{n} images ready - download the ZIP.', '{n} इमेज तैयार - ZIP डाउनलोड करें।'],
  'cv.done.pdf': ['PDF ready - {n} pages.', 'PDF तैयार - {n} पेज।'],
  'cv.notext': ['This PDF has no text layer (it is a scan). Use the OCR tool first, then make the Word file.', 'इस PDF में टेक्स्ट लेयर नहीं है (यह स्कैन है)। पहले OCR टूल चलाएं, फिर Word फ़ाइल बनाएं।'],
  'cv.worddone': ['Word file ready. (Text only - no design or layout.)', 'Word फ़ाइल तैयार। (सिर्फ़ टेक्स्ट - डिज़ाइन या लेआउट नहीं।)'],
  'cv.textdone': ['Done.', 'हो गया।'],
  'cv.usocr': ['This PDF has no text layer. Use the OCR tool.', 'इस PDF में टेक्स्ट लेयर नहीं है। OCR टूल चलाएं।'],
  'cv.fail': ['Failed: {msg}', 'फेल: {msg}'],
  'cv.page': ['Page', 'पेज'],

  /* ---- resize ---- */
  'rz.title': ['Resize image', 'इमेज रीसाइज़ करें'],
  'rz.lead': ['Change the width and height of a photo. Several photos at once is fine.', 'फोटो की चौड़ाई और ऊंचाई बदलें। एक साथ कई फोटो भी।'],
  'rz.step1': ['Choose one or more images.', 'एक या ज़्यादा इमेज चुनें।'],
  'rz.step2': ['Pick how to resize: by width, by percent, or fit inside a box.', 'रीसाइज़ का तरीका चुनें: चौड़ाई से, प्रतिशत से, या बॉक्स के अंदर फिट।'],
  'rz.step3': ['Choose the output format and quality.', 'आउटपुट फ़ॉर्मेट और क्वालिटी चुनें।'],
  'rz.step4': ['Press Resize and download. Several images come as a ZIP.', 'रीसाइज़ दबाएं और डाउनलोड करें। कई इमेज ZIP में मिलती हैं।'],
  'rz.images': ['Images', 'इमेज'],
  'rz.how': ['How', 'कैसे'],
  'rz.mode.width': ['Set width (height follows)', 'चौड़ाई दें (ऊंचाई अपने आप)'],
  'rz.mode.percent': ['By percent', 'प्रतिशत में'],
  'rz.mode.fit': ['Fit inside a box (W x H)', 'बॉक्स के अंदर फिट (W x H)'],
  'rz.width': ['Width (px)', 'चौड़ाई (px)'],
  'rz.percent': ['Percent (%)', 'प्रतिशत (%)'],
  'rz.box': ['Box (W x H)', 'बॉक्स (W x H)'],
  'rz.format': ['Format', 'फ़ॉर्मेट'],
  'rz.same': ['Keep as is', 'जैसी है वैसी'],
  'rz.run': ['Resize', 'रीसाइज़ करें'],
  'rz.err.nofile': ['Choose images first.', 'पहले इमेज चुनें।'],
  'rz.err.box': ['Write the box like this: 1080x1080', 'बॉक्स ऐसे लिखें: 1080x1080'],
  'rz.working': ['Resizing...', 'रीसाइज़ चल रहा है...'],
  'rz.done': ['{n} images ready.', '{n} इमेज तैयार।'],
  'rz.fail': ['Failed: {msg}', 'फेल: {msg}'],

  /* ---- background ---- */
  'bg.title': ['Remove background', 'बैकग्राउंड हटाएं'],
  'bg.lead': ['Remove the background of a photo and get a transparent PNG.', 'फोटो का बैकग्राउंड हटाएं और ट्रांसपेरेंट PNG पाएं।'],
  'bg.step1': ['Choose an image.', 'इमेज चुनें।'],
  'bg.step2': ['Pick Auto (AI) for any photo, or Plain background for a photo with one flat colour.', 'किसी भी फोटो के लिए Auto (AI) चुनें, एक रंग के बैकग्राउंड वाली फोटो के लिए Plain background।'],
  'bg.step3': ['Press Remove background. The first AI run downloads the model once.', 'Remove background दबाएं। पहली बार AI मॉडल एक बार डाउनलोड होता है।'],
  'bg.step4': ['Download the transparent PNG.', 'ट्रांसपेरेंट PNG डाउनलोड करें।'],
  'bg.image': ['Image', 'इमेज'],
  'bg.mode': ['Mode', 'तरीका'],
  'bg.mode.ai': ['Auto (AI) - works on any photo', 'Auto (AI) - किसी भी फोटो पर'],
  'bg.mode.plain': ['Plain background - one flat colour (instant)', 'Plain background - एक रंग का बैकग्राउंड (तुरंत)'],
  'bg.tolerance': ['Tolerance', 'टॉलरेंस'],
  'bg.run': ['Remove background', 'बैकग्राउंड हटाएं'],
  'bg.err.nofile': ['Choose an image first.', 'पहले इमेज चुनें।'],
  'bg.working': ['Removing the background...', 'बैकग्राउंड हटा रहे हैं...'],
  'bg.modelload': ['Loading the AI model... one moment.', 'AI मॉडल लोड हो रहा है... एक पल।'],
  'bg.modeldownload': ['Removing the background with AI... the first run downloads the model.', 'AI से बैकग्राउंड हटा रहे हैं... पहली बार मॉडल डाउनलोड होता है।'],
  'bg.nomodel': ['The AI model did not load. Try the Plain background mode.', 'AI मॉडल लोड नहीं हुआ। Plain background तरीका आज़माएं।'],
  'bg.downloading': ['Downloading model/file... {pct}%', 'मॉडल/फ़ाइल डाउनलोड हो रही है... {pct}%'],
  'bg.done': ['Done - transparent PNG ready.', 'हो गया - ट्रांसपेरेंट PNG तैयार।'],
  'bg.fail': ['Failed: {msg}', 'फेल: {msg}'],

  /* ---- shared ---- */
  'common.download': ['Download', 'डाउनलोड'],
  'common.footer': ['All processing happens in your browser. No files are uploaded, no account needed.', 'सारा काम आपके ब्राउज़र में होता है। कोई फ़ाइल अपलोड नहीं होती, कोई अकाउंट नहीं चाहिए।'],
  'err.image': ['The image could not be opened.', 'इमेज खुल नहीं पाई।'],
  'err.generic': ['Something went wrong.', 'कुछ गलत हो गया।'],
  'err.password': ['This PDF is locked with a password. Remove the password first.', 'यह PDF पासवर्ड से लॉक है। पहले पासवर्ड हटाएं।'],
  'err.invalid': ['This PDF is not valid or is corrupt.', 'यह PDF ठीक नहीं है या खराब है।'],
  'err.pages': ['Page numbers must be between 1 and {n}.', 'पेज नंबर 1 से {n} के बीच होने चाहिए।']
});

/* ---------- engine ---------- */
var LANG_KEY = 'pdfitools.lang';
var LANG = 'en';
try {
  var saved = localStorage.getItem(LANG_KEY);
  if (saved === 'en' || saved === 'hi') LANG = saved;
} catch (e) {}

function t(key, vars) {
  var row = STR[key];
  var s = row ? row[LANG === 'hi' ? 1 : 0] : key;
  if (vars) {
    Object.keys(vars).forEach(function (k) {
      s = s.split('{' + k + '}').join(String(vars[k]));
    });
  }
  return s;
}

function applyI18n(root) {
  var scope = root || document;
  scope.querySelectorAll('[data-i18n]').forEach(function (el) {
    el.textContent = t(el.getAttribute('data-i18n'));
  });
  scope.querySelectorAll('[data-i18n-ph]').forEach(function (el) {
    el.setAttribute('placeholder', t(el.getAttribute('data-i18n-ph')));
  });
  scope.querySelectorAll('[data-i18n-title]').forEach(function (el) {
    var v = t(el.getAttribute('data-i18n-title'));
    el.setAttribute('title', v);
    if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', v);
  });
  document.documentElement.lang = LANG === 'hi' ? 'hi' : 'en';
  document.title = t('page.title');
  document.querySelectorAll('[data-lang]').forEach(function (b) {
    b.setAttribute('aria-pressed', b.getAttribute('data-lang') === LANG ? 'true' : 'false');
  });
}

function setLang(next) {
  if (next !== 'en' && next !== 'hi') return;
  LANG = next;
  try { localStorage.setItem(LANG_KEY, next); } catch (e) {}
  applyI18n();
  document.dispatchEvent(new CustomEvent('langchange'));
}

function getLang() { return LANG; }

window.t = t;
window.applyI18n = applyI18n;
window.setLang = setLang;
window.getLang = getLang;

document.addEventListener('DOMContentLoaded', function () {
  document.querySelectorAll('[data-lang]').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
  });
  applyI18n();
});
