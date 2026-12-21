# دليل تحويل Torque Pro Clone إلى ملف APK (للهواتف والأجهزة اللوحية)

المشروع جاهز بالكامل كـ مشروع Android Gradle عبر **Capacitor** في المجلد `android/`، مع دعم كامل لشاشات الهواتف والأجهزة اللوحية (`supports-screens`) وصلاحيات Bluetooth Classic / BLE / USB Host / Wi-Fi / GPS وواجهة `ITorqueService.aidl`.

> **ملاحظة:** بيئة Windows الحالية لا تحتوي على **JDK** أو **Android SDK** مثبّتين محلياً بعد، لذلك لا يمكن تشغيل `./gradlew assembleDebug` مباشرة من هذا الجهاز قبل تثبيتهما.

## الطريقة 1: البناء عبر Android Studio (الأسهل محلياً)
1. ثبّت **Android Studio** (يتضمن JDK و Android SDK).
2. شغّل الأمر داخل مجلد المشروع:
   ```powershell
   npm run build
   npx cap sync android
   npx cap open android
   ```
3. من داخل Android Studio اختر:
   `Build > Build Bundle(s) / APK(s) > Build APK(s)`
4. ستجد ملف الـ APK الجاهز في:
   `android/app/build/outputs/apk/debug/app-debug.apk`

## الطريقة 2: البناء عبر سطر الأوامر (بعد تثبيت JDK 21 و Android SDK)
```powershell
cd android
.\gradlew.bat assembleDebug
```

## الطريقة 3: البناء التلقائي عبر GitHub Actions (بدون أي تثبيت محلي)
تم إضافة ملف [build-apk.yml](.github/workflows/build-apk.yml). ارفع المشروع إلى مستودع GitHub وستحصل على ملف `Torque-Pro-1.12.108-debug-apk` جاهزاً للتحميل مباشرة من تبويب **Actions**.
