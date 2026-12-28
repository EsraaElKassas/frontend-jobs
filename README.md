# موقع تجميع وظائف Frontend

## التشغيل
1. اعملي repository جديد على GitHub (Public) وارفعي كل الملفات، ومنها فولدر `.github` (استخدمي git push لأن الرفع من المتصفح ممكن يسيب الفولدرات المخفية).
2. هاتي المفاتيح المجانية:
   - JSearch: https://www.openwebninja.com/api/jsearch
   - Jooble (اختياري): https://jooble.org/api/about  — كل دولة ليها مفتاح من الدومين بتاعها (eg.jooble.org و sa.jooble.org)
3. Settings > Secrets and variables > Actions: ضيفي `JSEARCH_KEY` و `JOOBLE_KEY_EG` و `JOOBLE_KEY_SA`.
4. Settings > Pages > Source: اختاري **GitHub Actions**.
5. تبويب Actions > Update jobs > **Run workflow**.

الموقع هيبقى على: https://<username>.github.io/<repo>/

## تجربة على جهازك
    JSEARCH_KEY=xxxx node fetch-jobs.mjs
    npx serve .

## ملاحظات
- الباقة المجانية لـ JSearch ‏200 طلب في الشهر، والجدول الحالي بيستهلك حوالي 180. التشغيل اليدوي الكتير هيخلصها.
- لو مصدر فشل، السبب هيظهر في log الـ workflow وفي `status` جوه jobs.json.
- علامة "قدمت" محفوظة في المتصفح ده بس.
