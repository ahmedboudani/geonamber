# GeoNombre | جيونمبر

برنامج رياضيات وهندسة تفاعلية ديناميكية شبيه بـ **GeoGebra**، يعمل من **قاعدة كود واحدة** كـ:
- **تطبيق ويب / PWA:** [https://ahmedboudani.github.io/geonamber/](https://ahmedboudani.github.io/geonamber/) (قابل للتثبيت على المتصفح والهاتف ويعمل دون إنترنت).
- **تطبيق أندرويد (APK مباشر):** [تحميل GeoNombre.apk](https://github.com/ahmedboudani/geonamber/releases/latest/download/GeoNombre.apk) (أو عبر [صفحة الإصدارات](https://github.com/ahmedboudani/geonamber/releases/latest)).

مبني بـ **React + TypeScript + Vite + Canvas 2D + Three.js WebGL** مع دعم كامل للغتين **العربية (RTL)** و**الإنجليزية (LTR)**.

## الميزات الرئيسية
- **هندسة مستوية 2D ديناميكية:** نقاط، منتصفات، تقاطعات، قطع، مستقيمات، أشعة، متجهات، عمودي وموازٍ، محور قطعة، منصّف زاوية، دوائر وأقواس، مماسات، مضلعات حرة ومنتظمة، قياس زوايا (مع مربع الزاوية القائمة التلقائي)، مسافات ومساحات، وتحويلات هندسية (تناظر محوري ومركزي، دوران، انسحاب).
- **رسم وتحليل الدوال:** محلّل تعبيرات آمن يدعم الدوال القياسية، المنزلقات المتحركة، المشتقة العددية `f'(x)`، الجذور، القيم القصوى، المماس القابل للسحب، والتكامل المحدد المظلّل.
- **هندسة وسُطوح 3D (WebGL):** رسم السطوح `z = f(x, y)` بتدرج لوني وإطار شبكي + مجسمات ثلاثية الأبعاد (كرة، مكعب، أسطوانة، مخروط، هرم، مستوى، نقطة 3D) مع تحكم سلس بالكاميرا (OrbitControls).
- **وضع العرض المزدوج (Split View):** عرض 2D و 3D معاً وتعديلهما عبر نفس المنزلقات (مع شريط تبديل مخصص للهواتف).
- **حفظ وتصدير:** JSON (حفظ وفتح المشاريع)، PNG، و SVG.
- **التراجع والإعادة (Undo/Redo):** سجل حتى 50 خطوة مع اختصارات لوحة المفاتيح.
- **الوضع النهاري والليلي + ثنائي اللغة:** تبديل فوري بين العربية (RTL) والإنجليزية (LTR).

---

## 1. تشغيل نسخة الويب (Web / PWA)
```bash
npm install
npm run dev
```

للبناء الإنتاجي والمعاينة:
```bash
npm run build
npm run preview
```

> يدعم المشروع التثبيت كـ **PWA** (`manifest.webmanifest` + `sw.js` + أيقونات `192px` / `512px`) عند نشر مجلد `dist/` على أي استضافة HTTPS (مثل Vercel أو Netlify أو GitHub Pages)، ويمكن تثبيته مباشرة من Chrome على الهاتف عبر **"إضافة إلى الشاشة الرئيسية"**.

---

## 2. تشغيل وبناء تطبيق أندرويد (Capacitor Android)
تم تجهيز مشروع الأندرويد داخل مجلد `android/` بمعرّف الحزمة `com.geonombre.app`.

### تحديث ملفات الأندرويد بعد أي تعديل في الكود
```bash
npm run android:sync
```

### فتح المشروع في Android Studio لبناء APK / AAB
```bash
npm run android:open
```
أو عبر سطر الأوامر (بعد توفر JDK 17+ و `ANDROID_HOME`):
```bash
cd android
.\gradlew.bat assembleDebug
```
ستجد ملف التثبيت في:
`android/app/build/outputs/apk/debug/app-debug.apk`

راجع ملف [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) لتفاصيل التصميم المعماري.
