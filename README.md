# Salalah Fertilizer | صلاله الخضراء

مشروع Angular مستقل يجمع الموقع التعريفي للمصنع ولوحة التشغيل الداخلية في مساحة عمل واحدة.

## التشغيل المحلي

```powershell
npm install
npm start
```

يفتح خادم التطوير على `http://localhost:4200`.

## التقنيات والمكتبات

- Angular 21 مع TypeScript وSCSS وAngular Router.
- PrimeNG 21 وAura theme وPrimeIcons وPrimeFlex.
- Chart.js للرسوم البيانية.
- Vitest وjsdom لإعداد بيئة الاختبارات.
- angular-cli-ghpages للنشر إلى GitHub Pages عند الحاجة.

## بنية المشروع

- `src/app`: مكونات التطبيق وإعداد PrimeNG ومسارات الصفحات.
- `src/styles.scss`: الأنماط العامة واستيراد PrimeFlex وPrimeIcons.
- `public`: الأصول الثابتة للموقع.

بيانات المنتجات والتشغيل الحقيقية ستضاف بعد مراجعتها مع المصنع، ولا يعتمد المشروع على بيانات افتراضية باعتبارها أرقامًا فعلية.
