'use strict';
/* UI strings: [English, Hindi]. Default language is English. */

var STR = {
  'page.title': ['PDF & Image Tools - free, no sign-up', 'PDF और इमेज टूल्स - फ्री, बिना साइन-अप'],
  'brand': ['PDF & Image Tools', 'PDF और इमेज टूल्स'],
  'tagline': ['Free PDF and image tools. No sign-up, nothing kept.', 'PDF और इमेज के फ्री टूल्स। कोई साइन-अप नहीं, कुछ सेव नहीं होता।'],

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
  'cmp.step3': ['For Strong, set quality (DPI). Lower DPI means a smaller file.', 'स्ट्रॉन्ग में क्वालिटी (DPI) सेट करें। कम DPI का मतलब छोटी फ़ाइल।'],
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
  'cmp.target.miss': ['The target of {target} was not reachable - this is the smallest it gets. Try Smallest mode or a lower DPI.', '{target} तक नहीं पहुंच पाए - यह सबसे छोटी फ़ाइल है। Smallest मोड या कम DPI आज़माएं।'],
  'cmp.err.nofile': ['Choose a PDF file first.', 'पहले PDF फ़ाइल चुनें।'],
  'cmp.working': ['Working...', 'काम चल रहा है...'],
  'cmp.done': ['Done: {from} to {to} ({pct}% smaller).', 'हो गया: {from} से {to} ({pct}% कम)।'],
  'cmp.done.miss': ['Done: {from} to {to} ({pct}% smaller). The target of {target} was not reachable - this is the smallest it gets. Try Smallest mode or a lower DPI.', 'हो गया: {from} से {to} ({pct}% कम)। {target} तक नहीं पहुंच पाए - यह सबसे छोटी फ़ाइल है। Smallest मोड या कम DPI आज़माएं।'],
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
  'ocr.step3': ['Press Extract text. The first run downloads the language file once.', 'टेक्स्ट निकालें दबाएं। पहली बार भाषा फ़ाइल एक बार डाउनलोड होती है।'],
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
  'cv.pick.count': ['{n} images, in this order', '{n} इमेज, इसी क्रम में'],
  'cv.pick.up': ['Move up', 'ऊपर करें'],
  'cv.pick.down': ['Move down', 'नीचे करें'],
  'cv.pick.remove': ['Remove', 'हटाएं'],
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
  'rz.mode.both': ['Width and height', 'चौड़ाई और ऊंचाई'],
  'rz.wh': ['Size in pixels', 'साइज़ (पिक्सल में)'],
  'rz.lock': ['Keep the shape (no stretch)', 'आकार वही रखें (खिंचे नहीं)'],
  'rz.stretch.warn': ['This will stretch the photo: the original is {ow} x {oh}.', 'इससे फोटो खिंच जाएगी: मूल {ow} x {oh} है।'],
  'rz.target': ['Target file size (optional)', 'फ़ाइल साइज़ चुनें (वैकल्पिक)'],
  'rz.size.none': ['Any size', 'कोई भी साइज़'],
  'rz.size.custom': ['Custom', 'कस्टम'],
  'rz.target.miss': ['Target {target} was not reachable at this size - smallest was {got}. Try a smaller size or JPG.', '{target} तक इस साइज़ पर नहीं पहुंचा - सबसे छोटा {got} बना। छोटा साइज़ या JPG आज़माएं।'],
  'rz.target.hit': ['Fits in {target}.', '{target} में आ गई।'],
  'rz.png.target': ['PNG ignores quality, so the target may not be met. Pick JPG or WebP for a size limit.', 'PNG क्वालिटी नहीं बदलता, इसलिए साइज़ सीमा पूरी नहीं हो सकती। साइज़ सीमा के लिए JPG या WebP चुनें।'],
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
  'ie.privacy': ['Background removal runs on our server for a few seconds. Your photo is not saved or shared.', 'बैकग्राउंड हटाना हमारे सर्वर पर कुछ सेकंड चलता है। आपकी फोटो सेव या शेयर नहीं होती।'],
  'ie.title': ['Photo editor', 'फोटो एडिटर'],
  'ie.lead': ['Passport photo or any photo: crop, background, improve, print sheet, download - step by step.', 'पासपोर्ट फोटो या कोई भी फोटो: क्रॉप, बैकग्राउंड, सुधार, प्रिंट शीट, डाउनलोड - स्टेप दर स्टेप।'],
  'ie.step1': ['Choose a photo.', 'फोटो चुनें।'],
  'ie.step2': ['Go step by step: 1 crop and size, 2 background, 3 improve, 4 print sheet, 5 download.', 'स्टेप दर स्टेप चलें: 1 क्रॉप और साइज़, 2 बैकग्राउंड, 3 सुधार, 4 प्रिंट शीट, 5 डाउनलोड।'],
  'ie.step3': ['Download the photo, or a print sheet with copies.', 'फोटो डाउनलोड करें, या कॉपियों वाली प्रिंट शीट।'],
  'ie.file': ['Image', 'इमेज'],
  'ie.crop.title': ['1. Crop', '1. क्रॉप'],
  'ie.crop.apply': ['Apply crop', 'क्रॉप लगाएं'],
  'ie.crop.reset': ['Reset crop', 'क्रॉप रीसेट'],
  'ie.crop.same': ['Nothing to crop - drag the corners first.', 'क्रॉप करने के लिए पहले किनारे खींचें।'],
  'ie.crop.done': ['Cropped. Now the background if you want.', 'क्रॉप हो गया। अब चाहें तो बैकग्राउंड।'],
  'ie.bg.title': ['2. Background', '2. बैकग्राउंड'],
  'ie.brush.title': ['Touch up', 'टच अप'],
  'ie.brush.erase': ['Erase', 'मिटाएं'],
  'ie.brush.restore': ['Restore', 'वापस लाएं'],
  'ie.brush.size': ['Brush size', 'ब्रश साइज़'],
  'ie.brush.undo': ['Undo', 'पूर्ववत'],
  'ie.brush.reset': ['Reset', 'रीसेट'],
  'ie.brush.hint': ['Hair or edges cut off? Pick Restore and paint over them. Background left behind? Pick Erase.', 'बाल या किनारे कट गए? "वापस लाएं" चुनें और उस पर पेंट करें। बैकग्राउंड बच गया? "मिटाएं" चुनें।'],
  'ie.brush.on': ['Brush on. Paint on the photo.', 'ब्रश चालू। फोटो पर पेंट करें।'],
  'ie.mode.crop': ['Crop', 'क्रॉप'],
  'ie.mode.brush': ['Touch up', 'टच अप'],
  'ie.undo': ['Undo', 'पूर्ववत'],
  'ie.undo.none': ['Nothing to undo.', 'पूर्ववत करने के लिए कुछ नहीं।'],
  'home.passport': ['Passport photo', 'पासपोर्ट फोटो'],
  'home.passport.desc': ['35x45 mm, print sheet', '35x45 मिमी, प्रिंट शीट'],
  'ie.pp.sheet.a4': ['Sheet A4', 'A4 शीट'],
  'ie.pp.sheet.4': ['4x6 - 4 copies', '4x6 - 4 कॉपियां'],
  'ie.pp.sheet.4.done': ['4 copies · 35x45 mm each · 4x6 in · top half of the sheet', '4 कॉपियां · हर एक 35x45 मिमी · 4x6 इंच · शीट का ऊपरी आधा हिस्सा'],
  'ie.pp.sheet.8': ['4x6 - 8 copies', '4x6 - 8 कॉपियां'],
  'ie.pp.sheet.rotated': ['each one turned 90 degrees on the sheet - same 35x45 size, just turn it after cutting.', 'शीट पर हर फोटो 90 डिग्री घुमी है - साइज़ वही 35x45, काटने के बाद घुमा लें।'],
  'ie.pp.sheet.hint': ['Each sheet comes as JPG and PDF, 300 DPI, 4 px black border, with a gap between photos.', 'हर शीट JPG और PDF में आती है, 300 DPI, 4 px काला बॉर्डर, फोटो के बीच गैप।'],
  'ie.pp.sheet.done2': ['Sheet ready: {n} copies on {size} at 300 DPI - JPG and PDF below.', 'शीट तैयार: {size} पर {n} कॉपियां, 300 DPI - नीचे JPG और PDF।'],
  'bg.noperson': ['Could not find a person in this photo - the cutout came out empty. Try a photo where the face fills more of the frame.', 'इस फोटो में व्यक्ति नहीं मिला - कटआउट खाली आया। ऐसी फोटो आज़माएं जिसमें चेहरा फ्रेम में बड़ा दिखे।'],
  'ie.pp.title': ['Passport photo', 'पासपोर्ट फोटो'],
  'ie.pp.size': ['Size', 'साइज़'],
  'ie.pp.orig': ['Free size', 'कोई भी साइज़'],
  'ie.pp.white': ['White background', 'सफ़ेद बैकग्राउंड'],
  'ie.pp.grey': ['Light grey', 'हल्का ग्रे'],
  'ie.pp.sheet': ['Print sheet 4x6', 'प्रिंट शीट 4x6'],
  'ie.pp.hint': ['Pick a size, put the face inside the oval, remove the background, then make the print sheet.', 'साइज़ चुनें, चेहरा अंडाकार के अंदर रखें, बैकग्राउंड हटाएं, फिर प्रिंट शीट बनाएं।'],
  'ie.pp.bg.set': ['Background colour set.', 'बैकग्राउंड रंग लग गया।'],
  'ie.rot.left': ['Rotate left', 'बाएं घुमाएं'],
  'ie.rot.right': ['Rotate right', 'दाएं घुमाएं'],
  'ie.rot.done': ['Photo turned. Set the crop again if the frame moved.', 'फोटो घूम गई। फ्रेम खिसका हो तो क्रॉप दोबारा सेट करें।'],
  'ie.pp.bg.done': ['Background colour set. Remove the background first if you have not.', 'बैकग्राउंड रंग लग गया। अगर बैकग्राउंड नहीं हटाया है तो पहले हटाएं।'],
  'ie.pp.done': ['Frame set to {w} x {h} px for {mm}. Drag the frame to place the face, then continue.', '{mm} के लिए फ्रेम {w} x {h} px पर सेट है। चेहरा ठीक जगह रखने के लिए फ्रेम खिसकाएं, फिर आगे बढ़ें।'],
  'ie.pp.sheet.done': ['Print sheet ready: {n} copies of {w} x {h} px on a 4x6 inch page at 300 DPI.', 'प्रिंट शीट तैयार: 4x6 इंच पेज पर 300 DPI पर {w} x {h} px की {n} कॉपियां।'],
  'ie.pp.sheet.small': ['Make the passport size first, then the print sheet.', 'पहले पासपोर्ट साइज़ बनाएं, फिर प्रिंट शीट।'],
  'ie.pp.sheet.auto': ['No size was picked, so 35 x 45 mm is used for the sheet. Change the size in step 1 if you want another one.', 'साइज़ नहीं चुना था, इसलिए शीट के लिए 35 x 45 मिमी लिया गया है। दूसरा साइज़ चाहिए तो स्टेप 1 में बदलें।'],
  'ie.st.crop': ['Photo', 'फोटो'],
  'ie.bg.white': ['White', 'सफ़ेद'],
  'ie.bg.grey': ['Light grey', 'हल्का ग्रे'],
  'ie.bg.blue': ['Light blue', 'हल्का नीला'],
  'ie.bg.other': ['Other', 'दूसरा रंग'],
  'ie.bg.feather': ['Edge softness', 'किनारे की नरमी'],
  'ie.enh.temp': ['Warmth', 'गरमाहट'],
  'ie.face.find': ['Auto frame (face)', 'चेहरे से फ्रेम'],
  'ie.face.working': ['Finding the face...', 'चेहरा ढूंढ रहे हैं...'],
  'ie.face.none': ['No face found. Move the frame by hand.', 'चेहरा नहीं मिला। फ्रेम हाथ से सेट करें।'],
  'ie.face.done': ['Frame set from the face. Drag it if you want it different.', 'चेहरे से फ्रेम सेट हो गया। बदलना हो तो खिसकाएं।'],
  'ie.face.fail': ['Face detection did not run. Set the frame by hand.', 'चेहरा पहचान नहीं चला। फ्रेम हाथ से सेट करें।'],
  'ie.st.bg': ['Background', 'बैकग्राउंड'],
  'ie.st.enh': ['Improve', 'सुधार'],
  'ie.st.sheet': ['Sheet', 'शीट'],
  'ie.st.dl': ['Download', 'डाउनलोड'],
  'ie.p1.title': ['Step 1 - Crop and size', 'स्टेप 1 - क्रॉप और साइज़'],
  'ie.p2.title': ['Step 2 - Background', 'स्टेप 2 - बैकग्राउंड'],
  'ie.p3.title': ['Step 3 - Improve', 'स्टेप 3 - फोटो सुधारें'],
  'ie.p4.title': ['Step 4 - Print sheet and download', 'स्टेप 4 - प्रिंट शीट और डाउनलोड'],
  'ie.p5.title': ['Step 5 - Download', 'स्टेप 5 - डाउनलोड'],
  'ie.p2.hint': ['Hair edges are cleaned automatically. Pick Colour, then White for a passport background.', 'बालों के किनारे अपने आप साफ हो जाते हैं। पासपोर्ट बैकग्राउंड के लिए Colour चुनें, फिर सफ़ेद दबाएं।'],
  'ie.p5.hint': ['The print sheet downloads right below the photo, as JPG and PDF.', 'प्रिंट शीट फोटो के नीचे JPG और PDF में मिलती है।'],
  'ie.pp.guide': ['Show face guide', 'चेहरे की गाइड दिखाएं'],
  'ie.pp.qty': ['Copies', 'कॉपियां'],
  'ie.pp.make': ['Make print sheet', 'प्रिंट शीट बनाएं'],
  'ie.pp.size.unknown': ['That size is not available.', 'यह साइज़ उपलब्ध नहीं है।'],
  'ie.pp.sheet.rot': ['each one turned 90 degrees on the sheet - same size, just turn it after cutting', 'शीट पर हर फोटो 90 डिग्री घुमी है - साइज़ वही, काटने के बाद घुमा लें'],
  'ie.prev': ['Back', 'पीछे'],
  'ie.next': ['Next', 'आगे'],
  'ie.done': ['Done', 'पूरा'],
  'ie.size': ['File size', 'फ़ाइल साइज़'],
  'ie.size.any': ['Any size', 'कोई भी साइज़'],
  'ie.size.hit': ['{got} - fits in {target}.', '{got} - {target} में आ गई।'],
  'ie.size.miss': ['{got} - could not reach {target}.', '{got} - {target} तक नहीं पहुंची।'],
  'ie.enh.title': ['4. Enhance', '4. बेहतर बनाएं'],
  'ie.enh.auto': ['Auto fix', 'ऑटो फिक्स'],
  'ie.enh.up': ['Upscale 2x', '2x बड़ा करें'],
  'ie.enh.compare': ['Hold to compare', 'दबाकर तुलना करें'],
  'ie.enh.sharp': ['Sharpen', 'शार्पन'],
  'ie.enh.denoise': ['Denoise', 'नॉइज़ हटाएं'],
  'ie.enh.hint': ['Auto fix only changes the light. Sharpen and denoise change pixels (Undo works). No face model runs, so a face stays the same face.', 'ऑटो फिक्स सिर्फ़ रोशनी बदलता है। शार्पन और नॉइज़ सिर्फ़ पिक्सल बदलते हैं (Undo चलता है)। कोई फेस मॉडल नहीं चलता, इसलिए चेहरा वही रहता है।'],
  'ie.enh.auto.done': ['Auto fix applied. Fine-tune with the sliders if you like.', 'ऑटो फिक्स लग गया। चाहें तो स्लाइडर से ठीक करें।'],
  'ie.enh.sharp.done': ['Sharpened. Hold Compare to see the difference.', 'शार्प हो गया। फ़र्क देखने के लिए Compare दबाएं।'],
  'ie.enh.denoise.done': ['Noise reduced.', 'नॉइज़ कम हो गया।'],
  'ie.enh.up.done': ['Upscaled to {w} x {h} px.', '{w} x {h} px तक बड़ा कर दिया।'],
  'ie.enh.up.limit': ['Already large - upscaling again would only add pixels, not detail.', 'यह पहले से बड़ी है - दोबारा बड़ा करने से सिर्फ़ पिक्सल बढ़ेंगे, डिटेल नहीं।'],
  'ie.enh.orig': ['Original', 'मूल फोटो'],
  'ie.undo.done': ['Undone.', 'पूर्ववत हो गया।'],
  'ie.adjust.title': ['3. Brightness and contrast', '3. ब्राइटनेस और कॉन्ट्रास्ट'],
  'ie.download': ['Download photo', 'फोटो डाउनलोड करें'],
  'ie.saved': ['Done. Download it below.', 'हो गया। नीचे से डाउनलोड करें।'],
  'ie.brush.cleared': ['Touch-up cleared.', 'टच अप हटा दिया।'],
  'bg.server': ['Removing the background on the server...', 'सर्वर पर बैकग्राउंड हटा रहे हैं...'],
  'bg.small.subject': ['The person is small in this photo - checking it more closely, this can take a little longer.', 'फोटो में व्यक्ति छोटा है - ज़रा गौर से देख रहे हैं, इसमें थोड़ा समय लग सकता है।'],
  'bg.toosmall': ['The cutout came out very small. The person is too small or too blurry in this photo - take the photo from closer and try again.', 'कटआउट बहुत छोटा आया। फोटो में व्यक्ति बहुत छोटा या धुंधला है - पास से फोटो लेकर दोबारा कोशिश करें।'],
  'bg.fallback': ['Server not reachable, using this device...', 'सर्वर उपलब्ध नहीं, डिवाइस पर कर रहे हैं...'],
  'bg.broken': ['Background removal did not work well on this photo - the cutout came out broken. Try a colour photo, or use Touch up to fix the edges.', 'इस फोटो पर बैकग्राउंड ठीक से नहीं हटा - कटआउट टूटा हुआ आया है। रंगीन फोटो आज़माएं, या Touch up से किनारे ठीक करें।'],
  'bg.lowres': ['This photo is small ({w} x {h} px). A 35 x 45 mm print needs 413 x 531 px, so the print may look blurry - use a bigger photo if you have one.', 'यह फोटो छोटी है ({w} x {h} px)। 35 x 45 mm प्रिंट के लिए 413 x 531 px चाहिए, इसलिए प्रिंट धुंधला दिख सकता है - हो सके तो बड़ी फोटो लें।'],
  'bg.headcut': ['The top of the head is cut off in this photo - take it again with a little space above the head.', 'इस फोटो में सिर का ऊपरी हिस्सा कट रहा है - थोड़ी दूर से फोटो लें, सिर के ऊपर थोड़ी जगह रखें।'],
  'bg.done.server': ['Background removed on the server ({ms}s). Now pick a new background.', 'सर्वर पर बैकग्राउंड हट गया ({ms}s)। अब नया बैकग्राउंड चुनें।'],
  'bg.done': ['Done - transparent PNG ready.', 'हो गया - ट्रांसपेरेंट PNG तैयार।'],
  'bg.fail': ['Failed: {msg}', 'फेल: {msg}'],

  /* ---- shared ---- */
  'common.download': ['Download', 'डाउनलोड'],
  'visit.label': ['visits', 'विज़िट'],
  'err.image': ['That file is not an image this browser can open. Pick a JPG, PNG or WebP.', 'यह फ़ाइल इमेज नहीं है या ब्राउज़र इसे नहीं खोल सकता। JPG, PNG या WebP चुनें।'],
  'err.generic': ['Something went wrong.', 'कुछ गलत हो गया।'],
  'err.password': ['This PDF is locked with a password. Remove the password first.', 'यह PDF पासवर्ड से लॉक है। पहले पासवर्ड हटाएं।'],
  'err.invalid': ['This PDF is not valid or is corrupt.', 'यह PDF ठीक नहीं है या खराब है।']
});

/* ---------- keys added with the home page + image edit tools ---------- */
Object.assign(STR, {
  'common.back': ['Back', 'वापस'],
  'home.title': ['What do you want to do?', 'आपको क्या करना है?'],
  'home.lead': ['Pick a tool below. Everything runs in your browser, except background removal.', 'नीचे से टूल चुनें। बैकग्राउंड हटाने के अलावा सब कुछ आपके ब्राउज़र में चलता है।'],
  'home.pdf': ['PDF tools', 'PDF टूल्स'],
  'home.pdf.desc': ['Compress, OCR, convert', 'कंप्रेस, OCR, कन्वर्ट'],
  'home.resize': ['Resize image', 'इमेज रीसाइज़'],
  'home.resize.desc': ['Width, percent or file size', 'चौड़ाई, प्रतिशत या फ़ाइल साइज़'],
  'home.image': ['Photo editor', 'फोटो एडिटर'],
  'home.image.desc': ['Passport photo, background, print sheet', 'पासपोर्ट फोटो, बैकग्राउंड, प्रिंट शीट'],
  'nav.crop': ['Crop', 'क्रॉप'],
  'nav.adjust': ['Brightness', 'ब्राइटनेस'],
  'nav.bg': ['Background', 'बैकग्राउंड'],
  'cmp.lead': ['Make a PDF smaller. Scans and image-heavy files usually shrink 50-90%.', 'PDF का साइज़ कम करें। स्कैन और इमेज वाली फ़ाइलें आमतौर पर 50-90% छोटी हो जाती हैं।'],
  'cmp.step1': ['Choose a PDF file.', 'PDF फ़ाइल चुनें।'],
  'cmp.step2': ['Keep Recommended. It keeps text selectable and shrinks the images.', 'Recommended रखें। इसमें टेक्स्ट चुना जा सकता है और इमेज छोटी हो जाती हैं।'],
  'cmp.step3': ['If you need a specific size, pick a target size.', 'अगर कोई तय साइज़ चाहिए तो टारगेट साइज़ चुनें।'],
  'cmp.step4': ['Press Compress, check the new size, then download.', 'कंप्रेस दबाएं, नया साइज़ देखें, फिर डाउनलोड करें।'],
  'cmp.mode': ['Mode', 'तरीका'],
  'cmp.auto': ['Recommended', 'सुझाया गया'],
  'cmp.auto.desc': ['Text stays selectable, pictures are optimised.', 'टेक्स्ट चुना जा सकता है, तस्वीरें ऑप्टिमाइज़ होती हैं।'],
  'cmp.strong': ['Smallest', 'सबसे छोटा'],
  'cmp.strong.desc': ['Pages become images. Smallest file, text no longer selectable.', 'पेज इमेज बन जाते हैं। सबसे छोटी फ़ाइल, पर टेक्स्ट चुना नहीं जा सकेगा।'],
  'cmp.lossless': ['Lossless', 'बिना नुकसान'],
  'cmp.lossless.desc': ['Only cleans the file. Text and pictures untouched.', 'सिर्फ़ फ़ाइल साफ़ होती है। टेक्स्ट और तस्वीरें वैसी ही रहती हैं।'],
  'cmp.quality': ['Image quality', 'इमेज क्वालिटी'],
  'cmp.dpi.110': ['Small (110 DPI)', 'छोटा (110 DPI)'],
  'cmp.dpi.150': ['Balanced (150 DPI)', 'संतुलित (150 DPI)'],
  'cmp.dpi.200': ['Sharp (200 DPI)', 'साफ़ (200 DPI)'],
  'cmp.target': ['Target size (optional)', 'टारगेट साइज़ (वैकल्पिक)'],
  'cmp.target.none': ['No target', 'कोई टारगेट नहीं'],
  'cmp.rastering': ['Compressing pages... {pct}%', 'पेज कंप्रेस हो रहे हैं... {pct}%'],
  'cmp.optimising': ['Optimising images...', 'इमेज ऑप्टिमाइज़ हो रही हैं...'],
  'cmp.already': ['This PDF is already optimised ({from}). Nothing smaller was possible without hurting quality.', 'यह PDF पहले से ऑप्टिमाइज़ है ({from})। क्वालिटी खराब किए बिना इससे छोटा नहीं हो सकता।'],
  'cmp.gray': ['grayscale', 'ग्रेस्केल'],
  'err.pages': ['Page numbers must be between 1 and {n}.', 'पेज नंबर 1 से {n} के बीच होने चाहिए।'],
  'cmp.err.engine': ['Compression engine did not load. Reload the page.', 'कंप्रेशन इंजन लोड नहीं हुआ। पेज रीलोड करें।'],
  'cr.title': ['Crop image', 'इमेज क्रॉप करें'],
  'cr.lead': ['Drag the box over the part you want to keep.', 'जो हिस्सा रखना है उस पर बॉक्स खींचें।'],
  'cr.step1': ['Choose an image.', 'इमेज चुनें।'],
  'cr.step2': ['Drag the corners to set the crop. Pick a ratio if you need a fixed shape.', 'किनारों को खींचकर क्रॉप सेट करें। तय आकार चाहिए तो ratio चुनें।'],
  'cr.step3': ['Press Crop and download.', 'क्रॉप दबाएं और डाउनलोड करें।'],
  'cr.file': ['Image', 'इमेज'],
  'cr.r.free': ['Free', 'फ्री'],
  'cr.format': ['Format', 'फ़ॉर्मैट'],
  'cr.apply': ['Crop and download', 'क्रॉप करें और डाउनलोड करें'],
  'cr.done': ['Cropped. Download it below.', 'क्रॉप हो गया। नीचे से डाउनलोड करें।'],
  'cr.err.nofile': ['Choose an image first.', 'पहले इमेज चुनें।'],
  'ad.title': ['Brightness and contrast', 'ब्राइटनेस और कॉन्ट्रास्ट'],
  'ad.lead': ['Lighten a dark photo, fix a faded scan, then download.', 'काली फोटो हल्की करें, फीके स्कैन को ठीक करें, फिर डाउनलोड करें।'],
  'ad.step1': ['Choose an image.', 'इमेज चुनें।'],
  'ad.step2': ['Move the sliders until it looks right.', 'स्लाइडर सेटिंग सेट करें।'],
  'ad.step3': ['Press Download.', 'डाउनलोड दबाएं।'],
  'ad.file': ['Image', 'इमेज'],
  'ad.brightness': ['Brightness', 'ब्राइटनेस'],
  'ad.contrast': ['Contrast', 'कॉन्ट्रास्ट'],
  'ad.saturation': ['Saturation', 'सैचुरेशन'],
  'ad.reset': ['Reset', 'रीसेट'],
  'ad.download': ['Download', 'डाउनलोड'],
  'ad.done': ['Done. Download it below.', 'हो गया। नीचे से डाउनलोड करें।'],
  'ad.err.nofile': ['Choose an image first.', 'पहले इमेज चुनें।'],
  'bg.title': ['Background remover', 'बैकग्राउंड रिमूवर'],
  'bg.lead': ['Remove the background, then keep it transparent, fill it with a colour, or put your own picture behind.', 'बैकग्राउंड हटाएं, फिर उसे ट्रांसपेरेंट रखें, रंग भरें या अपनी तस्वीर लगाएं।'],
  'bg.step1': ['Choose a photo.', 'फोटो चुनें।'],
  'bg.step2': ['Press Remove background.', 'Remove background दबाएं।'],
  'bg.step3': ['Pick a new background: transparent, colour or your own image.', 'नया बैकग्राउंड चुनें: ट्रांसपेरेंट, रंग या अपनी इमेज।'],
  'bg.step4': ['Press Download.', 'डाउनलोड दबाएं।'],
  'bg.mode': ['Mode', 'तरीका'],
  'bg.mode.ai': ['Auto (AI) - any photo', 'Auto (AI) - किसी भी फोटो पर'],
  'bg.mode.plain': ['One flat colour background (instant)', 'एक रंग का बैकग्राउंड (तुरंत)'],
  'bg.newbg': ['New background', 'नया बैकग्राउंड'],
  'bg.bg.none': ['Transparent', 'ट्रांसपेरेंट'],
  'bg.bg.color': ['Colour', 'रंग'],
  'bg.bg.image': ['My image', 'मेरी इमेज'],
  'bg.bg.pick': ['Colour', 'रंग'],
  'bg.bg.pickimage': ['Background image', 'बैकग्राउंड इमेज'],
  'bg.download': ['Download', 'डाउनलोड'],
  'bg.saved': ['Saved. Download it below.', 'सेव हो गया। नीचे से डाउनलोड करें।'],
  'bg.done': ['Background removed. Now pick a new background.', 'बैकग्राउंड हट गया। अब नया बैकग्राउंड चुनें।']
});

/* ---------- redesign: hero, section labels ---------- */
Object.assign(STR, {
  'home.eyebrow': ['Free \u00b7 no sign-up \u00b7 nothing kept', 'फ्री \u00b7 कोई साइन-अप नहीं \u00b7 कुछ सेव नहीं'],
  'home.h1': ['Everyday PDF and image jobs, mostly on your device', 'रोज़मर्रा के PDF और इमेज के काम, ज़्यादातर आपके डिवाइस पर'],
  'home.sub': ['Shrink a PDF, resize a photo, cut out a background and put a new one behind it. Everything runs on your device except background removal, which uses our server for a few seconds and keeps nothing.', 'PDF छोटा करें, फोटो रीसाइज़ करें, बैकग्राउंड हटाकर नया लगाएं। बैकग्राउंड हटाने के अलावा सब कुछ आपके डिवाइस पर चलता है; बैकग्राउंड हटाना हमारे सर्वर पर कुछ सेकंड चलता है और कुछ सेव नहीं होता।'],
  'home.t1': ['Files stay on your device, except the background step', 'फ़ाइलें आपके डिवाइस पर ही रहती हैं, सिर्फ़ बैकग्राउंड वाला कदम सर्वर पर जाता है'],
  'home.t2': ['No sign-up, no watermark', 'कोई साइन-अप नहीं, कोई वॉटरमार्क नहीं'],
  'home.t3': ['Free, as often as you like', 'फ्री, जितनी बार चाहें'],
  'work.settings': ['Settings', 'सेटिंग्स'],
  'work.result': ['Result', 'नतीजा']
});

/* ---------- engine ---------- */
Object.assign(STR, {
  /* ---- drag and drop ---- */
  'drop.hint': ['or drop a file here', 'या फ़ाइल यहाँ छोड़ें'],
  'drop.err': ['That file type does not work here.', 'यह फ़ाइल यहाँ नहीं चलेगी।']
});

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
  /* Remember what was just translated. Status lines are set from t(...)
     straight away, so setStatus can store the key and re-translate it when
     the language changes instead of leaving the old language on screen. */
  window.__lastT = { key: key, vars: vars, out: s };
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
