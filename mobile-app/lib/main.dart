import 'package:flutter/material.dart';
import 'package:recomind/login_page.dart';
import 'package:recomind/welcome_page.dart';
import 'package:recomind/auth_service.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  
  try {
    // Yerel token durumunu yükle
    await AuthService.loadSavedToken();
  } catch (e) {
    // Hata durumunda devam et
    print('Token yükleme hatası: $e');
  }

  runApp(const MyApp());
}

class MyApp extends StatelessWidget {
  const MyApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'RecoMind',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(seedColor: Colors.blue),
        scaffoldBackgroundColor: Colors.white,
        appBarTheme: const AppBarTheme(
          backgroundColor: Colors.white,
          elevation: 0,
          centerTitle: true,
          iconTheme: IconThemeData(color: Colors.black),
          titleTextStyle: TextStyle(
            color: Colors.black,
            fontWeight: FontWeight.bold,
            fontSize: 20,
          ),
        ),
      ),
      // Kullanıcı giriş yapmış mı kontrol et ve doğru sayfayı göster
      home: AuthService.isLoggedIn ? LoginPage() : const WelcomePage(),
    );
  }
}
