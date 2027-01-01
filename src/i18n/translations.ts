import type { Language, ToolId } from '../types/math';

export interface TranslationPack {
  appName: string;
  appTagline: string;
  views: { v2d: string; v3d: string; split: string };
  actions: {
    undo: string;
    redo: string;
    resetView: string;
    grid: string;
    axes: string;
    snap: string;
    clearAll: string;
    clearConfirm: string;
    presets: string;
    export: string;
    saveJson: string;
    loadJson: string;
    exportPng: string;
    exportSvg: string;
    help: string;
    themeLight: string;
    themeDark: string;
    addObject: string;
    cancel: string;
    apply: string;
    close: string;
    play: string;
    pause: string;
    wireframe: string;
    gradient: string;
    solid: string;
  };
  sidebar: {
    title: string;
    inputPlaceholder: string;
    inputHint: string;
    emptyTitle: string;
    emptyDesc: string;
    filters: {
      all: string;
      geometry: string;
      functions: string;
      sliders: string;
      d3: string;
    };
    quickAdd: string;
    derivative: string;
    roots: string;
    extrema: string;
    integral: string;
    tangent: string;
    integralRange: string;
    tangentAt: string;
    range: string;
    min: string;
    max: string;
    step: string;
    length: string;
    area: string;
    perimeter: string;
    radius: string;
    circumference: string;
    slope: string;
    angle: string;
    undef: string;
    noRoots: string;
    rootsLabel: string;
    integralVal: string;
    surface3dAdd: string;
    solid3dAdd: string;
    solids: {
      sphere: string;
      cube: string;
      cylinder: string;
      cone: string;
      pyramid: string;
      plane: string;
      point3d: string;
    };
  };
  properties: {
    title: string;
    name: string;
    color: string;
    strokeWidth: string;
    strokeStyle: string;
    solid: string;
    dashed: string;
    dotted: string;
    opacity: string;
    showLabel: string;
    showValue: string;
    lock: string;
    delete: string;
    expression: string;
  };
  categories: {
    select: string;
    points: string;
    lines: string;
    circles: string;
    polygons: string;
    measure: string;
    transform: string;
    more: string;
  };
  tools: Record<ToolId, { name: string; hint: string }>;
  status: {
    objects: string;
    zoom: string;
    snapOn: string;
    snapOff: string;
    stepOf: string;
  };
  dialogs: {
    radiusPrompt: string;
    sidesPrompt: string;
    rotatePrompt: string;
    textPrompt: string;
    helpTitle: string;
    helpSubtitle: string;
    examplesHeading: string;
    shortcutsHeading: string;
  };
  toasts: {
    savedJson: string;
    loadedJson: string;
    loadFailed: string;
    exportedPng: string;
    exportedSvg: string;
    cleared: string;
    presetLoaded: string;
    added: string;
    deleted: string;
    needRotateAngle: string;
    invalidInput: string;
    pointNotFound: string;
    need3DView: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationPack> = {
  ar: {
    appName: 'جيونمبر',
    appTagline: 'استوديو الرياضيات والهندسة الديناميكية',
    views: { v2d: 'ثنائي الأبعاد', v3d: 'ثلاثي الأبعاد', split: 'عرض مزدوج' },
    actions: {
      undo: 'تراجع',
      redo: 'إعادة',
      resetView: 'إعادة ضبط المنظور',
      grid: 'الشبكة',
      axes: 'المحاور',
      snap: 'محاذاة للشبكة',
      clearAll: 'مسح الكل',
      clearConfirm: 'هل تريد حذف جميع العناصر من المشروع؟',
      presets: 'أمثلة جاهزة',
      export: 'حفظ وتصدير',
      saveJson: 'حفظ المشروع (JSON)',
      loadJson: 'فتح مشروع (JSON)',
      exportPng: 'تصدير صورة (PNG)',
      exportSvg: 'تصدير متجهات (SVG)',
      help: 'دليل الأوامر والاختصارات',
      themeLight: 'الوضع النهاري',
      themeDark: 'الوضع الليلي',
      addObject: 'إضافة',
      cancel: 'إلغاء',
      apply: 'تطبيق',
      close: 'إغلاق',
      play: 'تشغيل الحركة',
      pause: 'إيقاف الحركة',
      wireframe: 'إطار شبكي',
      gradient: 'تدرج لوني',
      solid: 'لون موحد',
    },
    sidebar: {
      title: 'شريط الجبر والعناصر',
      inputPlaceholder: 'أدخل دالة، نقطة، معادلة أو أمراً... مثال: a*sin(x)',
      inputHint: 'اضغط Enter للإضافة • جرّب: f(x)=x^2-2 ، A=(1,3) ، z=sin(x)*cos(y)',
      emptyTitle: 'اللوحة فارغة',
      emptyDesc: 'ابدأ بكتابة دالة أو نقطة بالأعلى، أو اختر أداة هندسية، أو حمّل أحد الأمثلة الجاهزة.',
      filters: {
        all: 'الكل',
        geometry: 'الهندسة',
        functions: 'الدوال',
        sliders: 'المنزلقات',
        d3: '3D',
      },
      quickAdd: 'إضافة سريعة',
      derivative: "المشتقة f'(x)",
      roots: 'الجذور',
      extrema: 'القيم القصوى',
      integral: 'التكامل المحدد',
      tangent: 'المماس',
      integralRange: 'حدود التكامل',
      tangentAt: 'عند x =',
      range: 'المجال',
      min: 'أدنى',
      max: 'أعلى',
      step: 'خطوة',
      length: 'الطول',
      area: 'المساحة',
      perimeter: 'المحيط',
      radius: 'نصف القطر',
      circumference: 'المحيط',
      slope: 'الميل',
      angle: 'الزاوية',
      undef: 'غير معرّف',
      noRoots: 'لا توجد جذور في [-20, 20]',
      rootsLabel: 'الجذور',
      integralVal: 'قيمة التكامل',
      surface3dAdd: 'سطح z=f(x,y)',
      solid3dAdd: 'مجسم ثلاثي الأبعاد',
      solids: {
        sphere: 'كرة',
        cube: 'مكعب',
        cylinder: 'أسطوانة',
        cone: 'مخروط',
        pyramid: 'هرم',
        plane: 'مستوى',
        point3d: 'نقطة 3D',
      },
    },
    properties: {
      title: 'خصائص العنصر',
      name: 'الاسم',
      color: 'اللون',
      strokeWidth: 'السماكة',
      strokeStyle: 'نمط الخط',
      solid: 'متصل',
      dashed: 'متقطع',
      dotted: 'منقط',
      opacity: 'الشفافية',
      showLabel: 'إظهار الاسم',
      showValue: 'إظهار القيمة',
      lock: 'تثبيت العنصر',
      delete: 'حذف',
      expression: 'التعبير الرياضي',
    },
    categories: {
      select: 'تحريك',
      points: 'نقاط',
      lines: 'مستقيمات',
      circles: 'دوائر',
      polygons: 'مضلعات',
      measure: 'قياس',
      transform: 'تحويلات',
      more: 'أدوات',
    },
    tools: {
      move: { name: 'تحريك / تحديد', hint: 'اسحب النقاط الحرة أو حرّك اللوحة؛ انقر على عنصر لتحديد خصائصه' },
      point: { name: 'نقطة', hint: 'انقر على اللوحة لإنشاء نقطة جديدة' },
      midpoint: { name: 'منتصف قطعة', hint: 'اختر نقطتين لإنشاء نقطة المنتصف بينهما' },
      intersect: { name: 'تقاطع', hint: 'انقر على مستقيمين أو دائرتين أو مستقيم ودائرة لإيجاد التقاطع' },
      segment: { name: 'قطعة مستقيمة', hint: 'اختر نقطتين (أو انقر على اللوحة) لرسم قطعة مستقيمة' },
      line: { name: 'مستقيم', hint: 'اختر نقطتين لرسم مستقيم يمر بهما' },
      ray: { name: 'شعاع (نصف مستقيم)', hint: 'اختر نقطة البداية ثم نقطة على الشعاع' },
      vector: { name: 'متجه', hint: 'اختر نقطة البداية ثم نقطة النهاية للمتجه' },
      perpendicular: { name: 'مستقيم عمودي', hint: 'اختر نقطة ثم مستقيماً أو قطعة لرسم العمودي' },
      parallel: { name: 'مستقيم موازٍ', hint: 'اختر نقطة ثم مستقيماً أو قطعة لرسم الموازي' },
      perpBisector: { name: 'منصّف عمودي (محور)', hint: 'اختر نقطتين لرسم المحور العمودي للقطعة بينهما' },
      angleBisector: { name: 'منصّف زاوية', hint: 'اختر 3 نقاط (النقطة الأولى، الرأس، النقطة الثانية)' },
      circleCenterPoint: { name: 'دائرة (مركز ونقطة)', hint: 'اختر المركز ثم نقطة على محيط الدائرة' },
      circleCenterRadius: { name: 'دائرة (مركز ونصف قطر)', hint: 'انقر لتحديد المركز ثم أدخل قيمة نصف القطر' },
      arc: { name: 'قوس دائري', hint: 'اختر المركز ثم نقطة البداية ثم نقطة النهاية للقوس' },
      tangent: { name: 'مماس لدائرة', hint: 'اختر نقطة خارجية ثم دائرة لرسم المماسين' },
      polygon: { name: 'مضلع', hint: 'انقر لتحديد الرؤوس بالتتابع، ثم انقر على الرأس الأول للإغلاق' },
      regularPolygon: { name: 'مضلع منتظم', hint: 'اختر نقطتين لتحديد الضلع الأول ثم أدخل عدد الأضلاع' },
      angle: { name: 'قياس زاوية', hint: 'اختر 3 نقاط (ضلع أول، رأس الزاوية، ضلع ثانٍ)' },
      distance: { name: 'مسافة أو طول', hint: 'اختر نقطتين لعرض المسافة الديناميكية بينهما' },
      area: { name: 'مساحة', hint: 'انقر داخل مضلع أو على دائرة لعرض المساحة' },
      reflectLine: { name: 'تناظر محوري', hint: 'اختر نقطة ثم مستقيماً لتعكس النقطة عبره' },
      reflectPoint: { name: 'تناظر مركزي', hint: 'اختر نقطة ثم نقطة المركز' },
      rotate: { name: 'دوران', hint: 'اختر نقطة ثم مركز الدوران ثم أدخل الزاوية بالدرجات' },
      translate: { name: 'انسحاب بمتجه', hint: 'اختر نقطة ثم متجهاً أو قطعة مستقيمة' },
      slider: { name: 'منزلق متغيّر', hint: 'أضف منزلقاً تفاعلياً للتحكم في معاملات الدوال والرسوم' },
      text: { name: 'ملاحظة نصية', hint: 'انقر على اللوحة لإضافة تسمية أو نص توضيحي' },
      delete: { name: 'حذف', hint: 'انقر على أي عنصر لحذفه' },
    },
    status: {
      objects: 'عناصر',
      zoom: 'التكبير',
      snapOn: 'محاذاة: مفعّلة',
      snapOff: 'محاذاة: متوقفة',
      stepOf: 'الخطوة',
    },
    dialogs: {
      radiusPrompt: 'أدخل نصف القطر (عدد أو اسم منزلق مثل a):',
      sidesPrompt: 'أدخل عدد أضلاع المضلع المنتظم (3 إلى 12):',
      rotatePrompt: 'أدخل زاوية الدوران بالدرجات (عكس عقارب الساعة):',
      textPrompt: 'أدخل النص المطلوب عرضه على اللوحة:',
      helpTitle: 'دليل أوامر جيونمبر والاختصارات',
      helpSubtitle: 'يمكنك كتابة المعادلات والأوامر الهندسية مباشرة في شريط الجبر.',
      examplesHeading: 'أمثلة مدعومة',
      shortcutsHeading: 'اختصارات لوحة المفاتيح',
    },
    toasts: {
      savedJson: 'تم حفظ ملف المشروع بصيغة JSON',
      loadedJson: 'تم تحميل المشروع بنجاح',
      loadFailed: 'تعذّر قراءة ملف المشروع',
      exportedPng: 'تم تصدير الصورة بصيغة PNG',
      exportedSvg: 'تم تصدير الرسم بصيغة SVG',
      cleared: 'تم مسح جميع العناصر',
      presetLoaded: 'تم تحميل المثال التفاعلي',
      added: 'تمت إضافة العنصر',
      deleted: 'تم حذف العنصر',
      needRotateAngle: 'أدخل زاوية صحيحة بالدرجات',
      invalidInput: 'صيغة غير صحيحة',
      pointNotFound: 'لم يتم العثور على أحد العناصر المشار إليها',
      need3DView: 'تم التحويل إلى العرض ثلاثي الأبعاد لإظهار العنصر',
    },
  },
  en: {
    appName: 'GeoNombre',
    appTagline: 'Interactive Geometry & Algebra Studio',
    views: { v2d: '2D View', v3d: '3D View', split: 'Split View' },
    actions: {
      undo: 'Undo',
      redo: 'Redo',
      resetView: 'Reset View',
      grid: 'Grid',
      axes: 'Axes',
      snap: 'Snap to Grid',
      clearAll: 'Clear All',
      clearConfirm: 'Delete all objects from the current workspace?',
      presets: 'Presets',
      export: 'Save & Export',
      saveJson: 'Save Project (JSON)',
      loadJson: 'Open Project (JSON)',
      exportPng: 'Export Image (PNG)',
      exportSvg: 'Export Vector (SVG)',
      help: 'Commands & Shortcuts',
      themeLight: 'Light Mode',
      themeDark: 'Dark Mode',
      addObject: 'Add',
      cancel: 'Cancel',
      apply: 'Apply',
      close: 'Close',
      play: 'Play Animation',
      pause: 'Pause Animation',
      wireframe: 'Wireframe',
      gradient: 'Gradient',
      solid: 'Solid',
    },
    sidebar: {
      title: 'Algebra & Objects',
      inputPlaceholder: 'Enter function, point, equation or command... e.g. a*sin(x)',
      inputHint: 'Press Enter • Try: f(x)=x^2-2 , A=(1,3) , z=sin(x)*cos(y)',
      emptyTitle: 'Workspace is empty',
      emptyDesc: 'Type a function or point above, pick a geometry tool, or load a preset example.',
      filters: {
        all: 'All',
        geometry: 'Geometry',
        functions: 'Functions',
        sliders: 'Sliders',
        d3: '3D',
      },
      quickAdd: 'Quick Add',
      derivative: "Derivative f'(x)",
      roots: 'Roots',
      extrema: 'Extrema',
      integral: 'Definite Integral',
      tangent: 'Tangent Line',
      integralRange: 'Bounds',
      tangentAt: 'At x =',
      range: 'Domain',
      min: 'Min',
      max: 'Max',
      step: 'Step',
      length: 'Length',
      area: 'Area',
      perimeter: 'Perimeter',
      radius: 'Radius',
      circumference: 'Circumference',
      slope: 'Slope',
      angle: 'Angle',
      undef: 'undefined',
      noRoots: 'No roots in [-20, 20]',
      rootsLabel: 'Roots',
      integralVal: 'Integral',
      surface3dAdd: 'Surface z=f(x,y)',
      solid3dAdd: '3D Solid',
      solids: {
        sphere: 'Sphere',
        cube: 'Cube',
        cylinder: 'Cylinder',
        cone: 'Cone',
        pyramid: 'Pyramid',
        plane: 'Plane',
        point3d: '3D Point',
      },
    },
    properties: {
      title: 'Object Properties',
      name: 'Name',
      color: 'Color',
      strokeWidth: 'Width',
      strokeStyle: 'Style',
      solid: 'Solid',
      dashed: 'Dashed',
      dotted: 'Dotted',
      opacity: 'Opacity',
      showLabel: 'Show Label',
      showValue: 'Show Value',
      lock: 'Lock Object',
      delete: 'Delete',
      expression: 'Expression',
    },
    categories: {
      select: 'Move',
      points: 'Points',
      lines: 'Lines',
      circles: 'Circles',
      polygons: 'Polygons',
      measure: 'Measure',
      transform: 'Transform',
      more: 'More',
    },
    tools: {
      move: { name: 'Move / Select', hint: 'Drag free points or pan the canvas; click an object to inspect it' },
      point: { name: 'Point', hint: 'Click anywhere on the canvas to create a point' },
      midpoint: { name: 'Midpoint', hint: 'Select two points to construct their midpoint' },
      intersect: { name: 'Intersect', hint: 'Select two lines/circles to compute their intersections' },
      segment: { name: 'Segment', hint: 'Select two points to draw a line segment' },
      line: { name: 'Line', hint: 'Select two points to draw an infinite line' },
      ray: { name: 'Ray', hint: 'Select starting point, then a point along the ray' },
      vector: { name: 'Vector', hint: 'Select tail point, then head point' },
      perpendicular: { name: 'Perpendicular', hint: 'Select a point and a line/segment' },
      parallel: { name: 'Parallel', hint: 'Select a point and a line/segment' },
      perpBisector: { name: 'Perp. Bisector', hint: 'Select two points to draw the perpendicular bisector' },
      angleBisector: { name: 'Angle Bisector', hint: 'Select 3 points (arm, vertex, arm)' },
      circleCenterPoint: { name: 'Circle (Center & Point)', hint: 'Select center point, then a point on the circle' },
      circleCenterRadius: { name: 'Circle (Center & Radius)', hint: 'Select center point, then enter a radius' },
      arc: { name: 'Circular Arc', hint: 'Select center, start point, and end point' },
      tangent: { name: 'Tangents', hint: 'Select an external point, then a circle' },
      polygon: { name: 'Polygon', hint: 'Click vertices in order, then click the first vertex to close' },
      regularPolygon: { name: 'Regular Polygon', hint: 'Select two vertices for one side, then enter side count' },
      angle: { name: 'Angle', hint: 'Select 3 points (arm, vertex, arm)' },
      distance: { name: 'Distance / Length', hint: 'Select two points to measure their distance' },
      area: { name: 'Area', hint: 'Click a polygon or circle to display its area' },
      reflectLine: { name: 'Reflect in Line', hint: 'Select a point, then a line of reflection' },
      reflectPoint: { name: 'Reflect in Point', hint: 'Select a point, then the center point' },
      rotate: { name: 'Rotate', hint: 'Select a point, center point, then enter angle in degrees' },
      translate: { name: 'Translate by Vector', hint: 'Select a point, then a vector or segment' },
      slider: { name: 'Slider', hint: 'Add an interactive parameter slider for functions and radii' },
      text: { name: 'Text Label', hint: 'Click on the canvas to place a note or annotation' },
      delete: { name: 'Delete', hint: 'Click any object to remove it' },
    },
    status: {
      objects: 'objects',
      zoom: 'Zoom',
      snapOn: 'Snap: ON',
      snapOff: 'Snap: OFF',
      stepOf: 'Step',
    },
    dialogs: {
      radiusPrompt: 'Enter radius (number or slider name like a):',
      sidesPrompt: 'Enter number of sides for the regular polygon (3–12):',
      rotatePrompt: 'Enter rotation angle in degrees (counter-clockwise):',
      textPrompt: 'Enter label text to place on the canvas:',
      helpTitle: 'GeoNombre Commands & Shortcuts',
      helpSubtitle: 'Type equations and geometric commands directly into the Algebra bar.',
      examplesHeading: 'Supported Examples',
      shortcutsHeading: 'Keyboard Shortcuts',
    },
    toasts: {
      savedJson: 'Project saved as JSON',
      loadedJson: 'Project loaded successfully',
      loadFailed: 'Could not read project file',
      exportedPng: 'Exported canvas as PNG',
      exportedSvg: 'Exported scene as SVG',
      cleared: 'All objects cleared',
      presetLoaded: 'Interactive preset loaded',
      added: 'Object added',
      deleted: 'Object deleted',
      needRotateAngle: 'Enter a valid angle in degrees',
      invalidInput: 'Invalid syntax',
      pointNotFound: 'Referenced object not found',
      need3DView: 'Switched to 3D View to display the new object',
    },
  },
};
