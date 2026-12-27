# عناية — الموقع (نسخة ثابتة)

موقع ثابت بالكامل: HTML + CSS + JavaScript، من غير أي framework ومن غير build step.
كل المسارات نسبية، فالمجلد بيشتغل زي ما هو محليًا أو مرفوع زي ما هو على GitHub Pages.

## المحتويات
- `index.html` — الرئيسية
- `services.html` — فهرس الخدمات
- `nursing.html` `consultants.html` `labs.html` `equipment.html` `consumables.html` `monitoring.html` — صفحات الخدمات الستة، وكل واحدة فيها فورم الحجز
- `team.html` `store.html` `packages.html` `corporate.html` `about.html` `contact.html` `faq.html` `privacy.html` `terms.html`
- `bookings.html` — صفحة تجريبية بتقرا الطلبات المحفوظة في المتصفح (بتتشال قبل النشر)
- `assets/css/style.css` — ملف الستايل الوحيد
- `assets/js/main.js` — كل الـJS: الفورم، التحقق، السلة، القائمة على الموبايل
- `assets/fonts/` — Cairo و IBM Plex Sans Arabic (محليين، مفيش CDN)
- `assets/img/` — الصور (JPEG مضغوطة)

## تشغيله محليًا
```
cd enaya-site
python3 -m http.server 8000
# افتح http://localhost:8000
```
أو افتح `index.html` بالدبل كليك (شغال، بس localStorage على file:// في كروم ممكن يتحول لذاكرة مؤقتة).

## الحجز
`assets/js/main.js` بيتحقق من الاسم والموبايل (١١ رقم يبدأ بـ010/011/012/015) والمنطقة والخدمة والموافقة،
بيولّد رقم طلب `ENY-YYMMDD-XXXX`، وبيحفظ الطلب في `localStorage` تحت `enaya.bookings.v1`،
وبيعرض تأكيد فيه رقم الطلب. مفيش سيرفر ومفيش إرسال لحد ما تتربط خلفية.

## النشر على GitHub Pages
1. اعمل repo جديد (مثلًا `enaya-site`) وارفع محتويات المجلد دي في الجذر (`index.html` في الجذر، مش جوه فولدر).
2. Settings → Pages → Source: `Deploy from a branch` → Branch: `main` → Folder: `/ (root)` → Save.
3. بعد دقيقة أو دقيقتين، الرابط بيبقى `https://<username>.github.io/enaya-site/`.
4. لو عايز دومين مخصص: Settings → Pages → Custom domain، وضيف CNAME عند مزود الدومين.

## قبل النشر الفعلي
- الأرقام والمواعيد والمناطق والأسعار لسه placeholders (`01X XXXX XXXX` و"يتأكد في المكالمة").
- أسماء وصور الفريق نماذج تجريبية ومعلّمة كده على الشاشات، ولازم تتستبدل بفريق حقيقي بموافقته.
- مفيش أي ادعاء ترخيص أو اعتماد في أي صفحة، وبلوك المستندات اتشال لحد ما يبقى فيه مستند حقيقي.
- صفحات الخصوصية والشروط نسخة أولى، محتاجة مراجعة قانونية.
- الحجز محتاج خلفية (Formspree / Cloudflare Worker / Supabase) قبل ما يستقبل طلبات حقيقية.
