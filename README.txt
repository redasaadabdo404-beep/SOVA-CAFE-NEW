SOVA CAFE — مشروع جديد مستقل

الملفات:
- index.html
- styles.css
- app.js
- config.js

قبل النشر:
1) انسخ Project URL و Publishable key (أو anon key القديم) من مشروع Supabase الحالي إلى config.js.
2) لا تضع service_role key في الموقع.
3) ارفع الملفات الأربعة إلى مستودع GitHub جديد.
4) فعّل GitHub Pages من Settings > Pages.

التوافق مع قاعدة البيانات الحالية:
- products: id, name, category, price, image, active
- orders: order_number, order_type, method, table_number, notes, items, total, status
- تسجيل الإدارة يستخدم Supabase Auth ويتحقق من app_metadata.role = admin.

تنبيه مهم:
هذا المشروع مصمم على أسماء الأعمدة المذكورة أعلاه بناءً على إعداد قاعدة البيانات الحالي المعروف. إذا كان جدول orders عندك يختلف في أسماء الأعمدة، يلزم مطابقة الحقول قبل استقبال طلبات حقيقية.
لو ظهر خطأ صلاحيات RLS أثناء الحفظ أو الطلبات، لا تعطّل RLS بشكل عام؛ اضبط السياسات المناسبة لجداول products و orders.
