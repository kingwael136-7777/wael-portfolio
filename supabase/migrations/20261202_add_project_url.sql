-- مشروع الاختبار فقط. لا ينفذ قبل الموافقة.
-- إضافة عمود اختياري دون تعديل أو حذف البيانات أو الأعمدة القديمة.
alter table public.projects add column if not exists project_url text;
