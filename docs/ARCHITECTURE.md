# معمارية مشروع جيونمبر (GeoNombre Architecture)

برنامج رياضيات وهندسة تفاعلية ديناميكية (شبيه بـ GeoGebra) يعمل بالكامل داخل المتصفح بتقنيات **React + TypeScript + Vite + HTML5 Canvas 2D + Three.js WebGL** مع دعم كامل للغتين **العربية (RTL)** و**الإنجليزية (LTR)**.

---

## 1. الرؤية والأهداف التصميمية
- **ترابط ديناميكي لحظي (Dynamic Dependency Graph):** أي نقطة حرة أو منزلق متغيّر يُحدّث تلقائياً جميع العناصر التابعة له (منتصفات، محاور، تقاطعات، زوايا، مساحات، دوال، مشتقات، تكاملات، وسطوح 3D).
- **أمان تام في التحليل الرياضي:** بناء محلّل تعبيرات رياضية خاص (Recursive-Descent Parser) في `src/core/mathParser.ts` بدون أي استخدام لـ `eval()` أو `new Function()`.
- **تجربة ثنائية وثلاثية الأبعاد متكاملة:** عرض `2D` و `3D` و `Split View` (مزدوج) مرتبطين بنفس المنزلقات والبيانات.
- **عمل محلي سريع (Local-First):** حفظ وفتح المشاريع كملفات `JSON`، وتصدير الرسوم بصيغتي `PNG` و `SVG`.

---

## 2. البنية المعمارية للمشروع (Module Architecture)

```mermaid
flowchart TD
    UI["UI Shell (App.tsx, HeaderBar, ToolRibbon, AlgebraSidebar, PropertiesPopover)"]
    I18N["i18n (translations.ts: AR RTL / EN LTR)"]
    CORE_PARSER["Math Parser (mathParser.ts): AST + Derivatives + Integrals + Roots"]
    CORE_GEO["Geometry Engine (geometryEngine.ts): DAG Topological Solver"]
    FACTORY["Factory & Presets (factory.ts, presets.ts)"]
    EXPORT["Export Utils (exportUtils.ts: JSON, PNG, SVG)"]
    C2D["2D Engine (Canvas2D.tsx): HiDPI Canvas, Pan/Zoom, HitTest"]
    C3D["3D Engine (Canvas3D.tsx): Three.js WebGL, Z-up, OrbitControls"]

    UI --> I18N
    UI --> FACTORY
    UI --> EXPORT
    UI --> CORE_GEO
    CORE_GEO --> CORE_PARSER
    C2D --> CORE_GEO
    C2D --> CORE_PARSER
    C3D --> CORE_PARSER
    C3D --> CORE_GEO
    UI --> C2D
    UI --> C3D
```

---

## 3. نموذج البيانات (Data Model — `src/types/math.ts`)
تعتمد جميع الكائنات على واجهة أساسية موحّدة `BaseObject` تحتوي على:
- `id`, `name`, `color`, `visible`, `locked`, `showLabel`, `showValue`, `strokeWidth`, `strokeStyle`, `opacity`
- `parents: string[]` — قائمة معرّفات العناصر التي يعتمد عليها الكائن (لبناء الرسم البياني الموجه غير الدوري **DAG**).

الأنواع المدعومة (`GeoObject` Discriminated Union):
| النوع | الوصف |
|---|---|
| `point` | نقطة حرة أو تابعة (منتصف، تقاطع، تناظر، دوران، انسحاب) |
| `segment` / `line` / `ray` / `vector` | مستقيمات وقطع وأشعة ومتجهات (نقطتان، عمودي، موازٍ، محور، منصّف زاوية، مماسات) |
| `circle` / `arc` | دوائر (مركز ونقطة، مركز ونصف قطر عددي أو منزلق) وأقواس |
| `polygon` | مضلعات حرة ومنتظمة مع حساب المساحة والمحيط (Shoelace Formula) |
| `angle` | زوايا ديناميكية بالدرجات مع علامة الزاوية القائمة التلقائية |
| `measurement` | قياسات المسافة والمساحة والملاحظات النصية |
| `function` | دوال `f(x)` مع المشتقة `f'(x)`، الجذور، القيم القصوى، المماس، والتكامل المحدد |
| `slider` | منزلقات متغيرات مع تشغيل/إيقاف حركة التذبذب التلقائي |
| `object3d` | مجسمات 3D (كرة، مكعب، أسطوانة، مخروط، هرم، مستوى، نقطة 3D) |
| `surface3d` | سطوح `z = f(x, y)` مع تدرج لوني حسب الارتفاع وإطار شبكي |

---

## 4. محرّك التبعيات الهندسية (DAG Recomputation Pipeline)
في `src/core/geometryEngine.ts` تقوم دالة `recomputeScene()`:
1. ببناء خريطة `byId` لجميع الكائنات.
2. بتنفيذ **الترتيب الطوبولوجي (Topological Sort via DFS)** مع الحماية من الحلقات المفرغة.
3. بتجميع قيم المنزلقات داخل كائن `scope`.
4. بإعادة حساب كل كائن بالترتيب الصحيح (النقاط التابعة ← المستقيمات والدوائر ← الأقواس والمضلعات والزوايا ← القياسات والدوال التحليلية).
5. عند الحذف يتم تنفيذ **حذف متسلسل (Cascading Delete)** لإزالة العناصر التابعة بأمان.

---

## 5. محلّل التعبيرات الرياضية (`src/core/mathParser.ts`)
- يدعم الضرب الضمني (`2x`, `3sin(x)`, `(x+1)(x-1)`).
- يدعم الثوابت (`pi`, `π`, `e`, `tau`, `phi`) وجميع الدوال المثلثية والعكسية والزائدية واللوغاريتمية والأسية ودوال التقريب والمضروب (`!`).
- **التحليل العددي:**
  - المشتقة العددية: الفروق المركزية (Central Difference).
  - التكامل المحدد: قاعدة سيمبسون المركّبة (Composite Simpson's Rule).
  - الجذور والقيم القصوى: مسح النطاق مع تنصيف الفترات (Bisection Method).
- **شريط الأوامر الذكي (`parseAlgebraInput`):** يميّز تلقائياً بين النقاط 2D/3D، المنزلقات، الدوال `f(x)`، السطوح `z = f(x,y)`، والأوامر الهندسية مثل `segment(A, B)` و`circle(A, 3)`.

---

## 6. خارطة التطوير المستقبلية (Roadmap)
1. **حاسبة جبر رمزية (CAS):** اشتقاق وتكامل رمزي وتبسيط المقادير (مثل `diff(x^3) -> 3x^2`).
2. **معادلات ضمنية ووسيطية وقطبية:** دعم `x^2 + y^2 = 9` و `r = sin(3θ)` والمنحنيات الوسيطية `(cos(t), sin(t))`.
3. **إنشاءات 3D مباشرة بالنقر:** اختيار نقاط ومجسمات مباشرة داخل مشهد Three.js عبر Raycasting.
4. **بروتوكول الإنشاء (Construction Protocol):** إعادة تشغيل خطوات الرسم خطوة بخطوة للمعلمين والطلاب.
5. **المشاركة السحابية والتعاون:** تصدير رابط قصير مشفّر أو ملف `.gn` قابل للمشاركة.
