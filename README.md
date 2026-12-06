# خِزَانَة | KHIZANA — مصروف البيت

**اللينك:** https://ramywaraky.github.io/khizana/

تطبيق ويب (PWA) لمصروف البيت. شغال على GitHub Pages + Firebase (دخول Google + قاعدة بيانات Firestore).

## الإعداد (مرة واحدة)

1. **Firebase** → https://console.firebase.google.com → Add project (Analytics مش لازم).
2. **Authentication** → Get started → Sign-in method → **Google** → Enable.
   - Settings → Authorized domains → Add → `USERNAME.github.io`
3. **Firestore Database** → Create database → Production mode → أقرب منطقة (مثلاً `me-central1`).
   - تبويب **Rules** → الصق محتوى `firestore.rules` → Publish.
4. **Project settings** (الترس) → Your apps → أيقونة الويب `</>` → سجّل التطبيق → انسخ `firebaseConfig` في `firebase-config.js`.
5. **GitHub** → Settings → Pages → Source: `main` / root → Save.

## الاستخدام
- أول حساب يدخل = صاحب البيت (المشرف).
- لإضافة الزوجة: الإعدادات ← أفراد المنزل ← اكتب إيميلها (Gmail) ← إضافة. وبعدين تفتح اللينك وتدخل بحسابها.
- على الموبايل: افتح اللينك ← مشاركة ← «إضافة إلى الشاشة الرئيسية».

## الحماية
- الريبو عام، بس **مفيش أي بيانات فيه**. البيانات كلها في Firestore ومحمية بـ `firestore.rules`:
  - اللي مش مضاف إيميله ما يقدرش يقرأ أو يكتب حاجة.
  - المصروف الخاص والراتب والإعدادات: صاحبها بس يشوفها.
  - صاحب البيت بس يضيف/يشيل أفراد.
- قيم `firebase-config.js` مش سرية (Firebase مصممها تتحط في الصفحة).

## التطوير
`index.html` بيتبني من النسخة الأصلية: `python3 build.py path/to/v3.html`
