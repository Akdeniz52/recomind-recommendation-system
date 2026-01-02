import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:recomind/api_service.dart';

class AuthService {
  static const FlutterSecureStorage _storage = FlutterSecureStorage();
  static bool _isLoggedIn = false;
  static String? _accessToken;
  static String? _refreshToken;

  static bool get isLoggedIn => _isLoggedIn;
  static String? get token => _accessToken;

  // Token yükleme
  static Future<void> loadSavedToken() async {
    try {
      final accessToken = await _storage.read(key: 'access_token');
      final refreshToken = await _storage.read(key: 'refresh_token');

      if (accessToken != null && refreshToken != null) {
        _accessToken = accessToken;
        _refreshToken = refreshToken;
        _isLoggedIn = true;
      } else {
        _isLoggedIn = false;
      }
    } catch (e) {
      print('Token yükleme hatası: $e');
      _isLoggedIn = false;
    }
  }

  // Token kaydetme
  static Future<void> saveTokens(String access, String refresh) async {
    try {
      await _storage.write(key: 'access_token', value: access);
      await _storage.write(key: 'refresh_token', value: refresh);
      _accessToken = access;
      _refreshToken = refresh;
      _isLoggedIn = true;
    } catch (e) {
      print('Token kaydetme hatası: $e');
    }
  }

  // Sadece access token kaydetme (refresh token korunur)
  static Future<void> saveAccessToken(String access) async {
    try {
      await _storage.write(key: 'access_token', value: access);
      _accessToken = access;
      if (_refreshToken != null) {
        _isLoggedIn = true;
      }
    } catch (e) {
      print('Access token kaydetme hatası: $e');
    }
  }

  // Access token alma
  static Future<String?> getAccessToken() async {
    if (_accessToken != null) {
      return _accessToken;
    }
    return await _storage.read(key: 'access_token');
  }

  // Refresh token alma
  static Future<String?> getRefreshToken() async {
    if (_refreshToken != null) {
      return _refreshToken;
    }
    return await _storage.read(key: 'refresh_token');
  }

  // Login
  static Future<Map<String, dynamic>> login(
    String email,
    String password,
  ) async {
    try {
      final result = await ApiService.login(email, password);

      if (result['success'] == true) {
        await saveTokens(result['access'], result['refresh']);
        return {
          'success': true,
          'message': result['message'] ?? 'Giriş başarılı',
        };
      } else {
        return {
          'success': false,
          'message': result['message'] ?? 'Giriş başarısız',
        };
      }
    } catch (e) {
      return {
        'success': false,
        'message': 'Bağlantı hatası: $e',
      };
    }
  }

  // Register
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
      final result = await ApiService.register(
        email: email,
        password: password,
        username: username,
        firstName: firstName,
        lastName: lastName,
        birthDate: birthDate,
        phone: phone,
        gender: gender,
        country: country,
      );

      return result;
    } catch (e) {
      return {
        'success': false,
        'message': 'Bağlantı hatası: $e',
      };
    }
  }

  // Logout
  static Future<void> logout() async {
    try {
      await _storage.delete(key: 'access_token');
      await _storage.delete(key: 'refresh_token');
      _accessToken = null;
      _refreshToken = null;
      _isLoggedIn = false;
    } catch (e) {
      print('Logout hatası: $e');
    }
  }

  // Token yenileme
  static Future<bool> refreshAccessToken() async {
    try {
      final newToken = await ApiService.refreshToken();
      if (newToken != null) {
        await _storage.write(key: 'access_token', value: newToken);
        _accessToken = newToken;
        return true;
      }
      return false;
    } catch (e) {
      print('Token yenileme hatası: $e');
      return false;
    }
  }

  // Şifre sıfırlama
  static Future<Map<String, dynamic>> forgotPassword(String email) async {
    try {
      final result = await ApiService.forgotPassword(email);
      return result;
    } catch (e) {
      return {
        'success': false,
        'message': 'Bağlantı hatası: $e',
      };
    }
  }
}
