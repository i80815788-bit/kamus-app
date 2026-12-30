# Kâmûs — Arapça Sözlük (iOS / Android)

Hem Fasih Arapça hem de günlük konuşma lehçelerini (Mısır, Şam, Körfez, Mağrip) destekleyen, çevrimdışı çalışabilen ve minimalist siyah-beyaz (açık / koyu tema) tasarıma sahip mobil uygulama projesi.

## Öne Çıkan Özellikler

- **Harekeli / Harekesiz Arama ve Gösterim:** Aramalar hareke, elif varyasyonları ve Türkçe aksan farklarından bağımsız çalışır.
- **Lehçe Kapsamı:** Fasih, Mısır, Şam, Körfez ve Mağrip filtreleme.
- **Topluluk Katkıları:** Yeni kelime ekleme, anlam önerme, yukarı/aşağı oylama, doğrulama işareti, bağlamlı örnek cümle ve yorum/tartışma.
- **Tipografi Ayarları:** 4 farklı Arapça yazı boyutu ve 4 farklı yazı karakteri stili (canlı önizlemeli).
- **Çevrimdışı Kullanım:** Veriler `AsyncStorage` ile cihaz içinde saklanır.

## Telefonda Çalıştırma (Expo Go)

```bash
cd kamus-app
npm install
npx expo start
```

Ekranda çıkan QR kodu iPhone (Kamera) veya Android (Expo Go uygulaması) ile okutarak uygulamayı doğrudan telefonunuzda açabilirsiniz.

## Sonraki Adımlar (Canlıya Çıkış)

1. **Marka & İsim:** Uygulama adını ve ikonunu (`app.json`) kesinleştirin.
2. **Gerçek Topluluk Senkronizasyonu:** Birden fazla kullanıcının aynı sözlüğe katkı sunabilmesi için `src/storage/offlineStore.ts` katmanını Supabase veya Firebase ile eşleştirin (çevrimdışı önbellek korunur).
3. **Mağaza Yayını:** `eas build` ile iOS (App Store) ve Android (Google Play) paketleri oluşturun.

## Telif Hakkı ve Lisans

© 2026 Kâmûs — **Tüm hakları saklıdır.** Bu depo açık kaynaklı değildir; yazılı izin olmaksızın kopyalanamaz, çoğaltılamaz veya başka projelerde kullanılamaz. Ayrıntılar için [LICENSE](LICENSE) dosyasına bakın. *(Üçüncü taraf kütüphaneler ve yazı tipleri kendi lisanslarına tabidir.)*

