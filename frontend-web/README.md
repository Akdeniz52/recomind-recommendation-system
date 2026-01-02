# 🎬 RecoMind Frontend - Film, Dizi & Kitap Tavsiye Platformu

Modern, responsive ve kullanıcı dostu bir Single Page Application (SPA) frontend uygulaması. Django REST Framework backend API'si ile tam entegre edilmiştir.

## 📖 Proje Hakkında

Bu proje bir **bitirme ödevi** kapsamında geliştirilmiştir. Film, dizi ve kitap önerileri sunan kapsamlı bir tavsiye platformudur.

## 🎯 Özellikler

- ✅ **Kimlik Doğrulama**: Kullanıcı kayıt, giriş, JWT token yönetimi, profil yönetimi
- ✅ **İçerik Yönetimi**: Film, dizi ve kitap listeleme, türe göre filtreleme, arama, detay sayfaları
- ✅ **Yorum ve Puanlama**: 1-10 arası puan verme, yorum yazma/güncelleme/silme, topluluk yorumları
- ✅ **Favoriler**: Film, dizi ve kitap favorilerine ekleme/çıkarma, kategorilere göre favori listesi
- ✅ **Arkadaşlık Sistemi**: Kullanıcı arama, arkadaşlık istekleri, arkadaş listesi
- ✅ **Kişiselleştirilmiş Öneriler**: Kullanıcıya özel film, dizi ve kitap önerileri
- ✅ **Responsive Tasarım**: Desktop, tablet ve mobil cihazlar için optimize edilmiş

## 🛠️ Teknoloji Stack

- **HTML5** - Semantic HTML yapısı
- **CSS3** - Modern Grid & Flexbox, CSS Variables, Responsive design
- **JavaScript (ES6+)** - Fetch API, Async/await, LocalStorage, Event-driven architecture
- **JWT Authentication** - Token tabanlı kimlik doğrulama
- **REST API** - Django REST Framework backend entegrasyonu

## 📦 Kurulum

### Backend Hazırlığı

Backend Django uygulamanızın çalışıyor olması gerekmektedir:

```bash
cd recomind
python manage.py makemigrations
python manage.py migrate
python manage.py runserver
```

Backend `http://localhost:8000` adresinde çalışmalıdır.

### Frontend Çalıştırma

#### Python HTTP Server (Önerilen)
```bash
cd frontend-web
python -m http.server 3000
```

Ardından tarayıcınızda `http://localhost:3000` adresini açın.

#### Alternatif Yöntemler
- **Node.js**: `npx http-server -p 3000 --yes`
- **VS Code Live Server**: `index.html` dosyasında sağ tıklayıp "Open with Live Server" seçin

## 🏗️ Proje Yapısı

```
frontend-web/
├── index.html          # Ana HTML şablonu (SPA)
├── api.js              # API client, token yönetimi
├── css/
│   └── styles.css      # CSS stilleri
├── assets/
│   └── images/         # Logo ve placeholder görselleri
└── js/
    ├── app.js          # Ana uygulama mantığı, global state
    ├── auth.js         # Kimlik doğrulama
    ├── favorites.js    # Favoriler yönetimi
    ├── friends.js      # Arkadaşlık sistemi
    ├── recommendations.js # Kişiselleştirilmiş öneriler
    ├── ui.js           # UI yönetimi, routing
    └── modules/        # İçerik modülleri
        ├── books.js    # Kitap yönetimi
        ├── movies.js   # Film ve dizi yönetimi
        ├── detail.js   # Detay sayfaları
        ├── reviews.js  # Yorum sistemi
        ├── search.js   # Arama fonksiyonları
        ├── display.js  # İçerik kartları
        ├── cast.js     # Oyuncu bilgileri
        └── authors.js  # Yazar bilgileri
```

## 🔌 API Yapılandırması

`api.js` dosyasında API base URL'i ayarlayabilirsiniz:

```javascript
const API_BASE_URL = 'http://localhost:8000';  // Development
// const API_BASE_URL = 'https://your-domain.com';  // Production
```

### Ana API Endpoint'leri

- **Auth**: `POST /register/`, `POST /login/`, `POST /token/refresh/`
- **Profil**: `GET /profile/`, `PATCH /profile/`, `GET /profile/my-reviews/`
- **İçerik**: `GET /movies/`, `GET /tv/`, `GET /books/`, `GET /contents/<id>/`, `GET /search/?q=...`
- **Favoriler**: `GET /favorites/`, `POST /favorites/`, `DELETE /favorites/<id>/`
- **Yorumlar**: `GET /contents/<id>/reviews/`, `POST /contents/<id>/reviews/`, `PATCH /contents/<id>/reviews/<id>/`
- **Arkadaşlık**: `GET /friends/`, `POST /friends/request/`, `GET /users/search/?q=...`
- **Öneriler**: `GET /recommendations/movies/`, `GET /recommendations/tv/`, `GET /recommendations/books/`

## 🎨 Tasarım

- **Tema**: Modern light theme (Koyu lacivert #1B3E6A, Açık mavi #8AB6D6)
- **Layout**: Card-based design, CSS Grid & Flexbox, Responsive
- **Typography**: Inter font ailesi (Google Fonts)

## 🔐 Güvenlik

- JWT token tabanlı kimlik doğrulama
- Otomatik token yenileme
- localStorage'da sadece JWT token'lar saklanır
- XSS koruması (HTML escape)
- CORS desteği (backend'den yapılandırılmalı)

⚠️ **Not**: Production ortamında HTTPS kullanılmalıdır.

## 🐛 Sorun Giderme

**API Bağlantı Hatası**
- Backend'in çalıştığını kontrol edin (`http://localhost:8000`)
- `api.js` dosyasındaki `API_BASE_URL` değerini kontrol edin

**CORS Hatası**
- Backend `settings.py`'da `CORS_ALLOW_ALL_ORIGINS = True` (development) veya `CORS_ALLOWED_ORIGINS = ['http://localhost:3000']` (production)

**Token Süresi Doldu**
- Uygulama otomatik yenileme yapar, başarısız olursa tekrar giriş yapın

## 📝 Notlar

- Frontend tamamen istemci tarafında çalışan bir SPA'dır
- Backend API'si olmadan çalışmaz
- Hash-based routing kullanılır (#/movies, #/profile, vb.)
- Tüm API çağrıları `api.js` dosyasındaki merkezi APIClient sınıfı üzerinden yapılır
- Türkçe dil desteği mevcuttur

---

**Geliştirme Tarihi**: Kasım 2025  
**Versiyon**: 0.1.0 (Beta)  
**Durum**: 🔄 Aktif Geliştirme Aşamasında  
**Proje Tipi**: Bitirme Ödevi
