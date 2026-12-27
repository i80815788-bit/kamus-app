# Kâmûs PWA Yayınlama Rehberi

Bu klasör (`pwa/`), **tamamen çevrimdışı çalışan**, APK gerektirmeyen ve telefon ana ekranına uygulama gibi eklenebilen yayına hazır **Kâmûs** paketidir.

## Klasör İçeriği
- `index.html` — Uygulamanın tamamı (sözlük verisi ve Arapça yazı tipleri gömülüdür)
- `tailwindcss.min.js` — Stil motorunun yerel çevrimdışı kopyası (dış internet bağlantısı gerekmez)
- `manifest.json` — Uygulama adı, tema rengi ve ana ekran ikon ayarları
- `sw.js` — Çevrimdışı önbellekleme (Service Worker)
- `icons/` — Sade siyah-beyaz `ق` ikonları (`192×192`, `512×512`, `maskable`, `apple-touch-icon`, `favicon.svg`)

## 1. Ücretsiz Yayınlama (Sürükle–Bırak)

### Seçenek A: Netlify Drop (en kolayı)
1. [app.netlify.com/drop](https://app.netlify.com/drop) adresini aç (ücretsiz hesap aç).
2. **`pwa` klasörünün tamamını** (veya `kamus-pwa.zip` dosyasını) ekrandaki kutuya sürükleyip bırak.
3. Birkaç saniye içinde `https://...netlify.app` şeklinde ücretsiz bir linkin hazır olur!

### Seçenek B: Cloudflare Pages
1. [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages → Create → Pages → Upload assets**.
2. Proje adına `kamus` yaz, **`pwa` klasörünü** yükle ve **Deploy** de.
3. `https://kamus.pages.dev` benzeri ücretsiz ve çok hızlı bir link alırsın.

## 2. Telefon Ana Ekranına Ekleme
- **Android (Chrome / Samsung Internet):** Linki aç → sağ üst menü (`⋮`) → **"Uygulamayı yükle"** veya **"Ana ekrana ekle"**.
- **iPhone (Safari):** Linki aç → alt orta **Paylaş** simgesi → **"Ana Ekrana Ekle"**.

İlk açılıştan sonra interneti kapatsan bile sözlük çevrimdışı çalışır.

## 3. Güncelleme Yayınlama
Yeni kelime/tasarım güncellemesi geldiğinde `sw.js` dosyasındaki `kamus-pwa-v1` değerini `kamus-pwa-v2` yapıp klasörü tekrar yüklemen yeterli; kullanıcılar uygulamayı tekrar açtığında yeni sürüm otomatik gelir.
