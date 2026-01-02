# 🎬 RecoMind - Kişiselleştirilmiş İçerik Öneri Platformu

<div align="center">

![Django](https://img.shields.io/badge/Django-5.2.1-092E20?logo=django&logoColor=white)
![Flutter](https://img.shields.io/badge/Flutter-3.5+-02569B?logo=flutter&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.124+-009688?logo=fastapi&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-13+-316192?logo=postgresql&logoColor=white)

**Film, dizi ve kitap için gelişmiş makine öğrenmesi tabanlı öneri sistemi**

[Özellikler](#-özellikler) • [Proje Yapısı](#-proje-yapısı) • [Kurulum](#-kurulum) • [Teknolojiler](#-teknolojiler)

</div>

---

## 📋 Hakkında

RecoMind, kullanıcıların film, dizi ve kitap keşfetmesini sağlayan kapsamlı bir içerik öneri platformudur. Makine öğrenmesi algoritmaları kullanarak kişiselleştirilmiş öneriler sunar ve kullanıcıların içerikleri keşfetmesine, değerlendirmesine ve paylaşmasına olanak tanır.

Bu proje, **Bilgisayar Mühendisliği Bitirme Ödevi** kapsamında geliştirilmiştir.

## ✨ Özellikler

### 🎯 Temel Özellikler
- **Çoklu Platform Desteği**: Web ve mobil uygulamalar
- **İçerik Yönetimi**: Film, dizi ve kitap listeleme, arama ve filtreleme
- **Kişiselleştirilmiş Öneriler**: ML tabanlı akıllı öneri sistemi
- **Sosyal Özellikler**: Arkadaşlık sistemi, yorum ve puanlama
- **Favori Yönetimi**: İçerikleri favorilere ekleme ve kategorilere ayırma

### 🤖 Makine Öğrenmesi
- **Cosine Similarity**: İçerik benzerliği hesaplama
- **K-means Clustering**: Kullanıcı tercih kümeleri
- **Collaborative Filtering**: Kullanıcı bazlı filtreleme
- **Content-based Filtering**: İçerik özelliklerine dayalı öneriler
- **Vector Embeddings**: pgvector ile vektör benzerliği

## 🏗️ Proje Yapısı

```
recomind/
├── backend/                    # Django REST Framework API
│   ├── reco_backend_app/      # Ana uygulama modelleri ve view'ları
│   ├── recomind/              # Django proje ayarları
│   └── requirements.txt       # Python bağımlılıkları
│
├── frontend-web/              # Web Frontend (SPA)
│   ├── js/                    # JavaScript modülleri
│   ├── css/                   # Stil dosyaları
│   └── index.html            # Ana HTML şablonu
│
├── mobile-app/                # Flutter Mobil Uygulama
│   ├── lib/                   # Dart kaynak kodları
│   ├── android/               # Android platform dosyaları
│   └── ios/                   # iOS platform dosyaları
│
└── recommendation-service/    # FastAPI ML Öneri Servisi
    ├── app/                   # FastAPI uygulama kodu
    │   ├── recommenders/     # Öneri algoritmaları
    │   ├── routers/          # API route'ları
    │   └── models/           # Pydantic modelleri
    └── requirements.txt      # Python bağımlılıkları
```

## 🛠️ Teknolojiler

### Backend
- **Django 5.2.1** - Web framework
- **Django REST Framework** - RESTful API
- **PostgreSQL** - Veritabanı
- **JWT** - Kimlik doğrulama
- **pgvector** - Vektör veritabanı desteği

### Web Frontend
- **HTML5/CSS3** - Modern web standartları
- **JavaScript (ES6+)** - Vanilla JS, SPA mimarisi
- **Fetch API** - REST API iletişimi

### Mobil Uygulama
- **Flutter 3.5+** - Cross-platform framework
- **Dart 3.5+** - Programlama dili
- **Flutter Secure Storage** - Güvenli token saklama

### Öneri Servisi
- **FastAPI 0.124+** - Yüksek performanslı API framework
- **scikit-learn** - Makine öğrenmesi kütüphaneleri
- **NumPy & SciPy** - Bilimsel hesaplamalar
- **pgvector** - Vektör benzerliği

## 🚀 Kurulum

### Gereksinimler
- Python 3.8+
- PostgreSQL 13+ (pgvector extension ile)
- Flutter SDK 3.5+ (mobil uygulama için)
- Node.js (opsiyonel, web sunucusu için)

### Backend Kurulumu

```bash
cd backend
python -m venv venv
venv\Scripts\activate  # Windows
# source venv/bin/activate  # Linux/Mac
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Backend `http://localhost:8000` adresinde çalışacaktır.

### Recommendation Service Kurulumu

```bash
cd recommendation-service
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
```

Öneri servisi `http://localhost:8001` adresinde çalışacaktır.

### Web Frontend Kurulumu

```bash
cd frontend-web
python -m http.server 3000
```

Web uygulaması `http://localhost:3000` adresinde çalışacaktır.

### Mobil Uygulama Kurulumu

```bash
cd mobile-app
flutter pub get
flutter run
```

## 📖 API Dokümantasyonu

- **Backend API**: `http://localhost:8000/` (Django REST Framework)
- **Recommendation Service**: 
  - Swagger UI: `http://localhost:8001/docs`
  - ReDoc: `http://localhost:8001/redoc`

## 🔐 Kimlik Doğrulama

Tüm API endpoint'leri JWT token tabanlı kimlik doğrulama gerektirir. Token'ı `Authorization` header'ında gönderin:

```
Authorization: Bearer <your_jwt_token>
```

## 📝 Detaylı Dokümantasyon

Her modül için detaylı dokümantasyon ilgili dizindeki README dosyalarında bulunmaktadır:

- [Backend README](backend/README.md)
- [Frontend README](frontend-web/README.md)
- [Mobile App README](mobile-app/README.md)
- [Recommendation Service README](recommendation-service/README.md)

## 👥 Proje Ekibi

Bu proje, Bilgisayar Mühendisliği Bitirme Ödevi kapsamında üç kişilik bir ekip tarafından geliştirilmiştir.

- **Ahmet Erhan Ergen**  
  Web Frontend ve Backend Geliştirme

- **Dijle Karaboğa**  
  Mobil Uygulama Geliştirme

- **Abdullah Akdeniz**  
  Öneri Sistemi ve Model Geliştirme
  
## 📄 Lisans

Bu proje bitirme ödevi kapsamında geliştirilmiştir.

---

**Geliştirme Tarihi**: Aralık 2025  
**Versiyon**: 0.1.0 (Beta)  
**Durum**: 🔄 Aktif Geliştirme Aşamasında

