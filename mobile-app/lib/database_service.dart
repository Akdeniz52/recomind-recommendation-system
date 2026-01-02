// Basit yerel veri servisi (backend bağlantısı yok)
import 'package:flutter/material.dart';
import 'package:recomind/auth_service.dart';

class DatabaseService {
  // Singleton
  static final DatabaseService _instance = DatabaseService._internal();
  factory DatabaseService() => _instance;
  DatabaseService._internal();

  // --- YARDIMCI FONKSİYONLAR ---

  // Token kontrolü
  String _getRequiredToken() {
    if (!AuthService.isLoggedIn) {
      throw Exception('Bu işlem için kullanıcı girişi gereklidir.');
    }
    return AuthService.token!;
  }

  // --- KATEGORİ VE TÜR İŞLEMLERİ ---

  Future<List<String>> getContentTypes() async => ["Film", "Dizi"];
  
  Future<List<String>> getGenres() async => [
    "Action",
    "Drama",
    "Comedy",
    "Thriller",
    "Horror",
    "Sci-Fi",
  ];

  // --- KULLANICI İŞLEMLERİ ---

  // Mock profil bilgileri
  Future<Map<String, dynamic>> getUserProfile() async {
    _getRequiredToken(); // Giriş kontrolü
    
    // Mock veri döndür
    return {
      'username': 'Kullanıcı Adı',
      'fullName': 'Ad Soyad',
      'email': 'kullanici@ornek.com',
    };
  }

  // Profil güncelleme (yerel olarak kaydedilmez)
  Future<void> updateUserProfile({
    String? username,
    String? email,
    String? fullName,
  }) async {
    _getRequiredToken(); // Giriş kontrolü
    // Mock işlem - gerçekte kaydedilmez
    await Future.delayed(const Duration(milliseconds: 500));
  }

  // Şifre değiştirme (yerel olarak kaydedilmez)
  Future<void> changePassword({
    required String oldPassword,
    required String newPassword,
  }) async {
    _getRequiredToken(); // Giriş kontrolü
    // Mock işlem - gerçekte kaydedilmez
    await Future.delayed(const Duration(milliseconds: 500));
  }

  // --- İÇERİK GETİRME ---

  // Mock film listesi
  Future<List<Map<String, dynamic>>> getMovies({String? genre}) async {
    return [
      {
        'id': 1,
        'title': 'Örnek Film 1',
        'rating': 4.5,
        'genre': genre ?? 'Action',
      },
      {
        'id': 2,
        'title': 'Örnek Film 2',
        'rating': 4.8,
        'genre': genre ?? 'Drama',
      },
    ];
  }

  // Mock dizi listesi
  Future<List<Map<String, dynamic>>> getTVShows({String? genre}) async {
    return [
      {
        'id': 1,
        'title': 'Örnek Dizi 1',
        'rating': 4.7,
        'genre': genre ?? 'Comedy',
      },
      {
        'id': 2,
        'title': 'Örnek Dizi 2',
        'rating': 4.9,
        'genre': genre ?? 'Thriller',
      },
    ];
  }

  Future<List<Map<String, dynamic>>> getPopularItems() async {
    final movies = await getMovies();
    final tvShows = await getTVShows();
    return [...movies.take(3), ...tvShows.take(3)];
  }

  Future<List<Map<String, dynamic>>> getItemsByContentType(
    String contentType, {
    String? genre,
  }) async {
    final type = contentType.toLowerCase();
    if (type == 'film' || type == 'movie') {
      return await getMovies(genre: genre);
    } else if (type == 'dizi' || type == 'tv') {
      return await getTVShows(genre: genre);
    }
    return [];
  }

  // Mock içerik detayı
  Future<Map<String, dynamic>> getContentDetail(int tmdbId) async {
    return {
      'id': tmdbId,
      'title': 'Örnek İçerik',
      'rating': 4.5,
      'description': 'Bu bir örnek içerik açıklamasıdır.',
    };
  }

  // Mock arama
  Future<List<Map<String, dynamic>>> searchContent({
    required String query,
    String? contentType,
  }) async {
    // Mock arama sonuçları
    return [
      {
        'id': 1,
        'title': 'Arama Sonucu: $query',
        'rating': 4.5,
      },
    ];
  }

  // --- FAVORİ İŞLEMLERİ ---

  // Mock favoriler listesi
  Future<List<Map<String, dynamic>>> getFavorites() async {
    _getRequiredToken(); // Giriş kontrolü
    return [];
  }

  // Mock favorilere ekleme
  Future<void> addToFavorites(int tmdbId) async {
    _getRequiredToken(); // Giriş kontrolü
    await Future.delayed(const Duration(milliseconds: 300));
  }

  // Mock favorilerden çıkarma
  Future<void> removeFromFavorites(int contentId) async {
    _getRequiredToken(); // Giriş kontrolü
    await Future.delayed(const Duration(milliseconds: 300));
  }

  // Mock favori kontrolü
  Future<bool> isFavorite(int tmdbId) async {
    if (!AuthService.isLoggedIn) return false;
    return false; // Mock olarak false döndür
  }

  // --- YORUM İŞLEMLERİ ---

  // Mock yorumlar listesi
  Future<List<Map<String, dynamic>>> getReviews(int tmdbId) async {
    return [];
  }

  // Mock yorum ekleme
  Future<void> addReview({
    required int tmdbId,
    required String comment,
    required double rating,
  }) async {
    _getRequiredToken(); // Giriş kontrolü
    await Future.delayed(const Duration(milliseconds: 300));
  }
}
