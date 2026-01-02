# RecoMind Mobile Application

<div align="center">

![Flutter](https://img.shields.io/badge/Flutter-3.5+-02569B?logo=flutter&logoColor=white)
![Dart](https://img.shields.io/badge/Dart-3.5+-0175C2?logo=dart&logoColor=white)


**Modern, kullanıcı dostu bir film, dizi ve kitap öneri platformu**

[Özellikler](#-özellikler) • [Kurulum](#-kurulum) • [Kullanım](#-kullanım) • [API Entegrasyonu](#-api-entegrasyonu) • [Geliştirme](#-geliştirme)

</div>

---

## 📱 Hakkında

RecoMind, kullanıcıların film, dizi ve kitap keşfetmesini sağlayan modern bir mobil uygulamadır. Kişiselleştirilmiş öneriler, favori listesi yönetimi ve sosyal özellikler sunar. Flutter framework'ü ile geliştirilmiştir ve iOS ve Android platformlarında çalışır.

## ✨ Özellikler

### 🔐 Kimlik Doğrulama
- Kullanıcı kayıt ve giriş sistemi
- JWT token tabanlı güvenli kimlik doğrulama
- Otomatik token yenileme
- Şifre sıfırlama desteği
- Güvenli token saklama (Flutter Secure Storage)

### 🎬 İçerik Keşfi
- Film ve dizi listeleme
- Genre bazlı filtreleme
- Gelişmiş arama özelliği
- İçerik detay sayfaları
- Kitap listeleme ve keşif

### ⭐ Kişiselleştirme
- Favori içerikleri kaydetme
- İçeriklere yorum yapma
- Profil yönetimi
- Kullanıcı tercihleri

### 👥 Sosyal Özellikler
- Arkadaş ekleme


## 🛠️ Teknolojiler

- **Framework**: Flutter 3.5+
- **Dil**: Dart 3.5+
- **HTTP İstemcisi**: `http` package
- **Yerel Depolama**: `shared_preferences`, `flutter_secure_storage`
- **Görsel Yükleme**: `cached_network_image`
- **Tarih Formatlama**: `intl`

## 📋 Gereksinimler

- Flutter SDK 3.5.0 veya üzeri
- Dart SDK 3.5.0 veya üzeri
- Android Studio / Xcode (platform geliştirme için)
- Backend API erişimi (Django REST Framework)

## 🚀 Kurulum

### 1. Projeyi Klonlayın

```bash
git clone <repository-url>
cd mobile-app
```

### 2. Bağımlılıkları Yükleyin

```bash
flutter pub get
```

### 3. Backend URL'ini Yapılandırın

`lib/api_service.dart` dosyasını açın ve `baseUrl` değişkenini güncelleyin:

```dart
static const String baseUrl = 'http://127.0.0.1:8000'; // Yerel geliştirme

```

**Platforma Özel URL'ler:**
- **Android Emülatör**: `http://10.0.2.2:8000`
- **iOS Simülatör**: `http://localhost:8000`
- **Fiziksel Cihaz**: Backend'inizin IP adresi

### 4. Uygulamayı Çalıştırın

```bash
# Tüm platformlar için
flutter run

# Belirli bir platform için
flutter run -d android
flutter run -d ios
flutter run -d web
```

## 📖 Kullanım

### İlk Çalıştırma

1. Uygulamayı başlatın
2. Hoş geldiniz ekranında "Kayıt Ol" veya "Giriş Yap" seçeneğini seçin
3. Hesabınızı oluşturun veya mevcut hesabınızla giriş yapın
4. Ana ekranda film, dizi ve kitapları keşfetmeye başlayın

### Temel İşlemler

- **İçerik Arama**: Arama sayfasından film, dizi veya kitap arayın
- **Favorilere Ekleme**: İçerik detay sayfasından favorilere ekleyin
- **Yorum Yapma**: İçeriklere puan ve yorum ekleyin
- **Profil Yönetimi**: Profil sayfasından bilgilerinizi güncelleyin

## 🔌 API Entegrasyonu

Uygulama Django REST Framework backend'i ile iletişim kurar. Tüm API endpoint'leri `lib/api_service.dart` dosyasında tanımlanmıştır.

### Desteklenen Endpoint'ler

#### Kimlik Doğrulama
- `POST /register/` - Kullanıcı kaydı
- `POST /login/` - Kullanıcı girişi
- `POST /token/refresh/` - Token yenileme

#### Profil
- `GET /profile/` - Profil bilgilerini getir
- `PUT /profile/` - Profil güncelle

#### İçerik
- `GET /movies/` - Film listesi
- `GET /tv/` - Dizi listesi
- `GET /contents/<tmdb_id>/` - İçerik detayı
- `GET /search/?q=<query>&content_type=<type>` - İçerik arama

#### Favoriler
- `GET /favorites/` - Favori listesi
- `POST /favorites/` - Favorilere ekle
- `DELETE /favorites/<content>/` - Favorilerden çıkar

#### Yorumlar
- `GET /contents/<tmdb_id>/reviews/` - Yorumları listele
- `POST /contents/<tmdb_id>/reviews/` - Yorum ekle
- `PUT /contents/<tmdb_id>/reviews/<pk>/` - Yorum güncelle
- `DELETE /contents/<tmdb_id>/reviews/<pk>/` - Yorum sil

Detaylı API dokümantasyonu için `API_INTEGRATION.md` dosyasına bakın.

## 🏗️ Proje Yapısı

```
lib/
├── main.dart                 # Uygulama giriş noktası
├── api_service.dart          # API iletişim servisi
├── auth_service.dart         # Kimlik doğrulama servisi
├── database_service.dart     # Veritabanı işlemleri
├── models/                   # Veri modelleri
│   ├── content.dart
│   ├── user.dart
│   ├── review.dart
│   ├── favorite.dart
│   └── book.dart
├── welcome_page.dart         # Hoş geldiniz ekranı
├── login_page.dart           # Giriş ekranı
├── sign_up_page.dart         # Kayıt ekranı
├── profile_page.dart         # Profil ekranı
├── movies_list_page.dart     # Film listesi
├── tv_list_page.dart         # Dizi listesi
├── books_list_page.dart      # Kitap listesi
├── content_detail_page.dart  # İçerik detay
├── search_page.dart          # Arama ekranı
├── favorites_page.dart       # Favoriler
└── add_friend_page.dart      # Arkadaş ekleme
```

```



