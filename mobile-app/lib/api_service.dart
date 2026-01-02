import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:recomind/auth_service.dart';
import 'models/content.dart';
import 'models/book.dart';
import 'models/review.dart';
import 'models/user.dart';
import 'models/favorite.dart';

class ApiService {
  // Android emulator için: http://10.0.2.2:8000
  // iOS simulator için: http://localhost:8000
  // Gerçek cihaz için: http://<bilgisayar-ip>:8000
  static const String baseUrl = 'http://10.0.2.2:8000';

  static Map<String, String> get headers => {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      };

  static Future<Map<String, String>> headersWithAuth() async {
    final token = await AuthService.getAccessToken();
    final headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    if (token != null) {
      headers['Authorization'] = 'Bearer $token';
    }
    return headers;
  }

  // --- AUTH ENDPOINTS ---

  static Future<Map<String, dynamic>> register({
    required String email,
    required String password,
    required String username,
    String? firstName,
    String? lastName,
    String? birthDate,
    String? phone,
    String? gender,
    String? country,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/register/'),
        headers: headers,
        body: jsonEncode({
          'email': email,
          'password': password,
          'username': username,
          if (firstName != null) 'first_name': firstName,
          if (lastName != null) 'last_name': lastName,
          if (birthDate != null) 'birth_date': birthDate,
          if (phone != null) 'phone': phone,
          if (gender != null) 'gender': gender,
          if (country != null) 'country': country,
        }),
      );

      if (response.statusCode == 201) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'message': data['message'] ?? 'Kayıt başarılı!',
        };
      } else {
        final data = jsonDecode(response.body);
        return {
          'success': false,
          'message': _extractErrorMessage(data),
          'errors': data,
        };
      }
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> login(
    String email,
    String password,
  ) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/login/'),
        headers: headers,
        body: jsonEncode({'email': email, 'password': password}),
      );

      final data = jsonDecode(response.body);
      if (response.statusCode == 200) {
        return {
          'success': true,
          'access': data['access'],
          'refresh': data['refresh'],
          'username': data['username'],
          'email': data['email'],
          'message': data['message'] ?? 'Giriş başarılı!',
        };
      } else {
        return {
          'success': false,
          'message': _extractErrorMessage(data),
        };
      }
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<String?> refreshToken() async {
    try {
      final refreshToken = await AuthService.getRefreshToken();
      if (refreshToken == null) return null;

      final response = await http.post(
        Uri.parse('$baseUrl/token/refresh/'),
        headers: headers,
        body: jsonEncode({'refresh': refreshToken}),
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return data['access'];
      }
      return null;
    } catch (e) {
      return null;
    }
  }

  static Future<Map<String, dynamic>> forgotPassword(String email) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/forgot-password/'),
        headers: headers,
        body: jsonEncode({'email': email}),
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'message': data['message'] ?? 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.',
        };
      } else {
        final data = jsonDecode(response.body);
        return {
          'success': false,
          'message': _extractErrorMessage(data),
        };
      }
    } catch (e) {
      return {
        'success': false,
        'message': 'Bağlantı hatası: $e',
      };
    }
  }

  // --- PROFILE ENDPOINTS ---

  static Future<Map<String, dynamic>> getUserProfile() async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.get(
        Uri.parse('$baseUrl/profile/'),
        headers: authHeaders,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {'success': true, 'data': User.fromJson(data)};
      } else if (response.statusCode == 401) {
        // Token yenile ve tekrar dene
        final newToken = await refreshToken();
        if (newToken != null) {
          await AuthService.saveAccessToken(newToken);
          return getUserProfile();
        }
        return {'success': false, 'message': 'Oturum süresi doldu'};
      } else {
        return {'success': false, 'message': 'Profil yüklenemedi'};
      }
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> updateUserProfile({
    String? firstName,
    String? lastName,
    String? phone,
    String? birthDate,
    String? gender,
    String? country,
  }) async {
    try {
      final authHeaders = await headersWithAuth();
      final body = <String, dynamic>{};
      if (firstName != null) body['first_name'] = firstName;
      if (lastName != null) body['last_name'] = lastName;
      if (phone != null) body['phone'] = phone;
      if (birthDate != null) body['birth_date'] = birthDate;
      if (gender != null) body['gender'] = gender;
      if (country != null) body['country'] = country;

      final response = await http.patch(
        Uri.parse('$baseUrl/profile/'),
        headers: authHeaders,
        body: jsonEncode(body),
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {'success': true, 'data': User.fromJson(data)};
      } else {
        return {'success': false, 'message': 'Güncelleme başarısız'};
      }
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  // --- MOVIES ENDPOINTS ---

  static Future<Map<String, dynamic>> getMovies({int page = 1}) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/movies/?page=$page'),
        headers: headers,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'results': (data['results'] as List)
              .map((json) => Content.fromJson(json))
              .toList(),
          'count': data['count'],
          'next': data['next'],
          'previous': data['previous'],
        };
      }
      return {'success': false, 'message': 'Filmler yüklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> getMoviesByGenre(
    List<String> genres, {
    int page = 1,
  }) async {
    try {
      final genreParams = genres.map((g) => 'genre=$g').join('&');
      final response = await http.get(
        Uri.parse('$baseUrl/movies/by-genre/?$genreParams&page=$page'),
        headers: headers,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'results': (data['results'] as List)
              .map((json) => Content.fromJson(json))
              .toList(),
          'count': data['count'],
          'next': data['next'],
          'previous': data['previous'],
        };
      }
      return {'success': false, 'message': 'Filmler yüklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  // --- TV ENDPOINTS ---

  static Future<Map<String, dynamic>> getTVShows({int page = 1}) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/tv/?page=$page'),
        headers: headers,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'results': (data['results'] as List)
              .map((json) => Content.fromJson(json))
              .toList(),
          'count': data['count'],
          'next': data['next'],
          'previous': data['previous'],
        };
      }
      return {'success': false, 'message': 'Diziler yüklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> getTVShowsByGenre(
    List<String> genres, {
    int page = 1,
  }) async {
    try {
      final genreParams = genres.map((g) => 'genre=$g').join('&');
      final response = await http.get(
        Uri.parse('$baseUrl/tv/by-genre/?$genreParams&page=$page'),
        headers: headers,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'results': (data['results'] as List)
              .map((json) => Content.fromJson(json))
              .toList(),
          'count': data['count'],
          'next': data['next'],
          'previous': data['previous'],
        };
      }
      return {'success': false, 'message': 'Diziler yüklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  // --- BOOKS ENDPOINTS ---

  static Future<Map<String, dynamic>> getBooks({int page = 1}) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/books/?page=$page'),
        headers: headers,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'results': (data['results'] as List)
              .map((json) => Book.fromJson(json))
              .toList(),
          'count': data['count'],
          'next': data['next'],
          'previous': data['previous'],
        };
      }
      return {'success': false, 'message': 'Kitaplar yüklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> getBooksByCategory(
    List<String> categories, {
    int page = 1,
  }) async {
    try {
      final categoryParams =
          categories.map((c) => 'category=${Uri.encodeComponent(c)}').join('&');
      final response = await http.get(
        Uri.parse('$baseUrl/books/by-category/?$categoryParams&page=$page'),
        headers: headers,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'results': (data['results'] as List)
              .map((json) => Book.fromJson(json))
              .toList(),
          'count': data['count'],
          'next': data['next'],
          'previous': data['previous'],
        };
      }
      return {'success': false, 'message': 'Kitaplar yüklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  // --- CONTENT DETAIL ---

  static Future<Map<String, dynamic>> getContentDetail(String tmdbId) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/contents/$tmdbId/'),
        headers: headers,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'data': ContentDetail.fromJson(data),
        };
      }
      return {'success': false, 'message': 'İçerik yüklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> getBookDetail(String bookId) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/books/$bookId/'),
        headers: headers,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'data': BookDetail.fromJson(data),
        };
      }
      return {'success': false, 'message': 'Kitap yüklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  // --- SEARCH ---

  static Future<Map<String, dynamic>> search(
    String query, {
    String? contentType,
    int page = 1,
  }) async {
    try {
      var url = '$baseUrl/search/?q=${Uri.encodeComponent(query)}&page=$page';
      if (contentType != null) {
        url += '&content_type=$contentType';
      }

      final response = await http.get(
        Uri.parse(url),
        headers: headers,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        final results = <dynamic>[];
        for (var item in data['results']) {
          if (item['type'] == 'content') {
            results.add(Content.fromJson(item['data']));
          } else if (item['type'] == 'book') {
            results.add(Book.fromJson(item['data']));
          }
        }
        return {
          'success': true,
          'results': results,
          'count': data['count'],
        };
      }
      return {'success': false, 'message': 'Arama başarısız'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  // --- GENRES ---

  static Future<Map<String, dynamic>> getGenres(String contentType) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/genres/?content_type=$contentType'),
        headers: headers,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'genres': List<String>.from(data['genres']),
        };
      }
      return {'success': false, 'message': 'Türler yüklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> getBookCategories() async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/books/categories/'),
        headers: headers,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'categories': List<String>.from(data['categories']),
        };
      }
      return {'success': false, 'message': 'Kategoriler yüklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  // --- FAVORITES ---

  static Future<Map<String, dynamic>> getFavorites({int page = 1}) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.get(
        Uri.parse('$baseUrl/favorites/?page=$page'),
        headers: authHeaders,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'results': (data['results'] as List)
              .map((json) => Favorite.fromJson(json))
              .toList(),
          'count': data['count'],
          'next': data['next'],
          'previous': data['previous'],
        };
      }
      return {'success': false, 'message': 'Favoriler yüklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> addFavorite(String tmdbId) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.post(
        Uri.parse('$baseUrl/favorites/'),
        headers: authHeaders,
        body: jsonEncode({'content': tmdbId}),
      );

      if (response.statusCode == 201) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'data': Favorite.fromJson(data),
        };
      }
      return {'success': false, 'message': 'Favori eklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> removeFavorite(String tmdbId) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.delete(
        Uri.parse('$baseUrl/favorites/$tmdbId/'),
        headers: authHeaders,
      );

      if (response.statusCode == 204) {
        return {'success': true};
      }
      return {'success': false, 'message': 'Favori kaldırılamadı'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> isFavorite(String tmdbId) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.get(
        Uri.parse('$baseUrl/contents/$tmdbId/is-favorite/'),
        headers: authHeaders,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'is_favorite': data['is_favorite'] ?? false,
        };
      }
      return {'success': false, 'is_favorite': false};
    } catch (e) {
      return {'success': false, 'is_favorite': false};
    }
  }

  // --- BOOK FAVORITES ---

  static Future<Map<String, dynamic>> addBookFavorite(String bookId) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.post(
        Uri.parse('$baseUrl/book-favorites/'),
        headers: authHeaders,
        body: jsonEncode({'book': bookId}),
      );

      if (response.statusCode == 201) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'data': data,
        };
      }
      return {'success': false, 'message': 'Favori eklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> removeBookFavorite(String bookId) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.delete(
        Uri.parse('$baseUrl/book-favorites/$bookId/'),
        headers: authHeaders,
      );

      if (response.statusCode == 204 || response.statusCode == 200) {
        return {'success': true};
      }
      return {'success': false, 'message': 'Favori kaldırılamadı'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> isBookFavorite(String bookId) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.get(
        Uri.parse('$baseUrl/books/$bookId/is-favorite/'),
        headers: authHeaders,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'is_favorite': data['is_favorite'] ?? false,
        };
      }
      return {'success': false, 'is_favorite': false};
    } catch (e) {
      return {'success': false, 'is_favorite': false};
    }
  }

  // --- REVIEWS ---

  static Future<Map<String, dynamic>> getReviews(String tmdbId,
      {int page = 1}) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/contents/$tmdbId/reviews/?page=$page'),
        headers: headers,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'results': (data['results'] as List)
              .map((json) => Review.fromJson(json))
              .toList(),
          'count': data['count'],
          'next': data['next'],
          'previous': data['previous'],
        };
      }
      return {'success': false, 'message': 'Yorumlar yüklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> addReview(
    String tmdbId, {
    required int rating,
    String? comment,
  }) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.post(
        Uri.parse('$baseUrl/contents/$tmdbId/reviews/'),
        headers: authHeaders,
        body: jsonEncode({
          'rating': rating,
          if (comment != null) 'comment': comment,
        }),
      );

      if (response.statusCode == 201) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'data': Review.fromJson(data),
        };
      } else {
        final data = jsonDecode(response.body);
        return {
          'success': false,
          'message': _extractErrorMessage(data),
        };
      }
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> updateReview(
    String tmdbId,
    int reviewId, {
    required int rating,
    String? comment,
  }) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.patch(
        Uri.parse('$baseUrl/contents/$tmdbId/reviews/$reviewId/'),
        headers: authHeaders,
        body: jsonEncode({
          'rating': rating,
          if (comment != null) 'comment': comment,
        }),
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'data': Review.fromJson(data),
        };
      } else {
        final data = jsonDecode(response.body);
        return {
          'success': false,
          'message': _extractErrorMessage(data),
        };
      }
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> deleteReview(
    String tmdbId,
    int reviewId,
  ) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.delete(
        Uri.parse('$baseUrl/contents/$tmdbId/reviews/$reviewId/'),
        headers: authHeaders,
      );

      if (response.statusCode == 204 || response.statusCode == 200) {
        return {'success': true};
      } else {
        final data = jsonDecode(response.body);
        return {
          'success': false,
          'message': _extractErrorMessage(data),
        };
      }
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  // --- BOOK REVIEWS ---

  static Future<Map<String, dynamic>> getBookReviews(String bookId,
      {int page = 1}) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/books/$bookId/reviews/?page=$page'),
        headers: headers,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'results': (data['results'] as List)
              .map((json) => Review.fromJson(json))
              .toList(),
          'count': data['count'],
          'next': data['next'],
          'previous': data['previous'],
        };
      }
      return {'success': false, 'message': 'Yorumlar yüklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> addBookReview(
    String bookId, {
    required int rating,
    String? comment,
  }) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.post(
        Uri.parse('$baseUrl/books/$bookId/reviews/'),
        headers: authHeaders,
        body: jsonEncode({
          'rating': rating,
          if (comment != null) 'comment': comment,
        }),
      );

      if (response.statusCode == 201) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'data': Review.fromJson(data),
        };
      } else {
        final data = jsonDecode(response.body);
        return {
          'success': false,
          'message': _extractErrorMessage(data),
        };
      }
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> updateBookReview(
    String bookId,
    int reviewId, {
    required int rating,
    String? comment,
  }) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.patch(
        Uri.parse('$baseUrl/books/$bookId/reviews/$reviewId/'),
        headers: authHeaders,
        body: jsonEncode({
          'rating': rating,
          if (comment != null) 'comment': comment,
        }),
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'data': Review.fromJson(data),
        };
      } else {
        final data = jsonDecode(response.body);
        return {
          'success': false,
          'message': _extractErrorMessage(data),
        };
      }
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> deleteBookReview(
    String bookId,
    int reviewId,
  ) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.delete(
        Uri.parse('$baseUrl/books/$bookId/reviews/$reviewId/'),
        headers: authHeaders,
      );

      if (response.statusCode == 204 || response.statusCode == 200) {
        return {'success': true};
      } else {
        final data = jsonDecode(response.body);
        return {
          'success': false,
          'message': _extractErrorMessage(data),
        };
      }
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  // --- RECOMMENDATIONS ---

  static Future<Map<String, dynamic>> getRecommendations(
    String contentType, {
    String? genre,
    int limit = 30,
  }) async {
    try {
      final authHeaders = await headersWithAuth();
      var url = '$baseUrl/recommendations/$contentType/?limit=$limit';
      if (genre != null) {
        url += '&genre=${Uri.encodeComponent(genre)}';
      }

      final response = await http.get(
        Uri.parse(url),
        headers: authHeaders,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body) as List;
        final results = data.map((json) {
          if (contentType == 'books') {
            return Book.fromJson(json);
          } else {
            return Content.fromJson(json);
          }
        }).toList();
        return {
          'success': true,
          'results': results,
        };
      }
      return {'success': false, 'message': 'Öneriler yüklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  // --- FRIENDS ---

  static Future<Map<String, dynamic>> searchUsers(String query) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.get(
        Uri.parse('$baseUrl/users/search/?q=${Uri.encodeComponent(query)}'),
        headers: authHeaders,
      );

      if (response.statusCode == 200) {
        final responseBody = response.body;
        print('=== searchUsers DEBUG ===');
        print('Response status: ${response.statusCode}');
        print('Response body length: ${responseBody.length}');
        print('Response body: $responseBody');
        
        if (responseBody.isEmpty || responseBody.trim() == '[]') {
          print('Empty response body');
          return {
            'success': true,
            'results': <User>[],
          };
        }
        
        dynamic data;
        try {
          data = jsonDecode(responseBody);
          print('Decoded data type: ${data.runtimeType}');
          print('Decoded data: $data');
        } catch (e) {
          print('JSON decode error: $e');
          return {
            'success': false,
            'message': 'Response parse hatası: $e',
          };
        }
        
        // Handle paginated response or direct array
        // Django REST Framework ListAPIView pagination kullanıyorsa {count, next, previous, results} formatında döner
        // Pagination yoksa direkt array döner
        List<dynamic> usersList = [];
        if (data is List) {
          // Direct array response (pagination yok)
          usersList = data;
          print('Data is List (no pagination), length: ${usersList.length}');
        } else if (data is Map) {
          print('Data is Map, keys: ${data.keys}');
          print('Data content: $data');
          
          // Django REST Framework pagination formatı
          if (data.containsKey('results')) {
            usersList = data['results'] ?? [];
            print('Found results key (pagination), length: ${usersList.length}');
          } else if (data.containsKey('users')) {
            usersList = data['users'] ?? [];
            print('Found users key, length: ${usersList.length}');
          } else {
            // Map ama results/users yok - belki direkt user objesi?
            print('No results or users key found in Map');
            print('Map content: $data');
            usersList = [];
          }
        } else {
          print('Data is neither List nor Map: ${data.runtimeType}');
          print('Data value: $data');
        }
        
        print('Final usersList length: ${usersList.length}');
        
        final users = <User>[];
        for (var i = 0; i < usersList.length; i++) {
          final json = usersList[i];
          try {
            if (json is Map<String, dynamic>) {
              print('Parsing user $i: $json');
              final user = User.fromJson(json);
              users.add(user);
              print('✓ Successfully parsed user: ${user.username}');
            } else {
              print('✗ User $i is not a Map: ${json.runtimeType}');
            }
          } catch (e, stackTrace) {
            print('✗ Error parsing user $i: $e');
            print('  Stack: $stackTrace');
            print('  JSON: $json');
          }
        }
        
        print('Final parsed users count: ${users.length}');
        print('=== END DEBUG ===');
        
        return {
          'success': true,
          'results': users,
        };
      } else if (response.statusCode == 401) {
        // Token expired, try to refresh
        final newToken = await refreshToken();
        if (newToken != null) {
          await AuthService.saveAccessToken(newToken);
          return searchUsers(query);
        }
        return {'success': false, 'message': 'Oturum süresi doldu'};
      }
      return {'success': false, 'message': 'Kullanıcılar bulunamadı'};
    } catch (e) {
      print('searchUsers error: $e');
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> getFriends() async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.get(
        Uri.parse('$baseUrl/friends/'),
        headers: authHeaders,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'results': data is List ? data : (data['results'] ?? []),
        };
      } else if (response.statusCode == 401) {
        final newToken = await refreshToken();
        if (newToken != null) {
          await AuthService.saveAccessToken(newToken);
          return getFriends();
        }
        return {'success': false, 'message': 'Oturum süresi doldu'};
      }
      return {'success': false, 'message': 'Arkadaşlar yüklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> getFriendRequests() async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.get(
        Uri.parse('$baseUrl/friends/requests/'),
        headers: authHeaders,
      );

      if (response.statusCode == 200) {
        final data = jsonDecode(response.body);
        return {
          'success': true,
          'results': data is List ? data : (data['results'] ?? []),
        };
      } else if (response.statusCode == 401) {
        final newToken = await refreshToken();
        if (newToken != null) {
          await AuthService.saveAccessToken(newToken);
          return getFriendRequests();
        }
        return {'success': false, 'message': 'Oturum süresi doldu'};
      }
      return {'success': false, 'message': 'İstekler yüklenemedi'};
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> sendFriendRequest(
      String username) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.post(
        Uri.parse('$baseUrl/friends/request/'),
        headers: authHeaders,
        body: jsonEncode({'receiver_username': username}),
      );

      if (response.statusCode == 201 || response.statusCode == 200) {
        return {'success': true, 'message': 'Arkadaşlık isteği gönderildi'};
      } else {
        final data = jsonDecode(response.body);
        return {
          'success': false,
          'message': _extractErrorMessage(data),
        };
      }
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> acceptFriendRequest(int requestId) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.patch(
        Uri.parse('$baseUrl/friends/requests/$requestId/accept/'),
        headers: authHeaders,
      );

      if (response.statusCode == 200) {
        return {'success': true, 'message': 'Arkadaşlık isteği kabul edildi'};
      } else {
        final data = jsonDecode(response.body);
        return {
          'success': false,
          'message': _extractErrorMessage(data),
        };
      }
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> rejectFriendRequest(int requestId) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.patch(
        Uri.parse('$baseUrl/friends/requests/$requestId/reject/'),
        headers: authHeaders,
      );

      if (response.statusCode == 200) {
        return {'success': true, 'message': 'Arkadaşlık isteği reddedildi'};
      } else {
        final data = jsonDecode(response.body);
        return {
          'success': false,
          'message': _extractErrorMessage(data),
        };
      }
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  static Future<Map<String, dynamic>> removeFriend(int friendshipId) async {
    try {
      final authHeaders = await headersWithAuth();
      final response = await http.delete(
        Uri.parse('$baseUrl/friends/$friendshipId/'),
        headers: authHeaders,
      );

      if (response.statusCode == 204 || response.statusCode == 200) {
        return {'success': true, 'message': 'Arkadaşlık kaldırıldı'};
      } else {
        final data = jsonDecode(response.body);
        return {
          'success': false,
          'message': _extractErrorMessage(data),
        };
      }
    } catch (e) {
      return {'success': false, 'message': 'Bağlantı hatası: $e'};
    }
  }

  // --- HELPER METHODS ---

  static String _extractErrorMessage(Map<String, dynamic> errorData) {
    if (errorData.containsKey('non_field_errors')) {
      final errors = errorData['non_field_errors'];
      if (errors is List && errors.isNotEmpty) {
        return errors[0];
      }
    }
    for (var key in errorData.keys) {
      final errors = errorData[key];
      if (errors is List && errors.isNotEmpty) {
        return errors[0];
      }
    }
    return errorData['error']?.toString() ??
        errorData['detail']?.toString() ??
        'Bir hata oluştu';
  }
}
