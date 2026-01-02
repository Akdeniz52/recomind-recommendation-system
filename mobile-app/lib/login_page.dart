import 'package:flutter/material.dart';
import 'package:recomind/add_friend_page.dart';
import 'package:recomind/profile_page.dart';
import 'package:recomind/auth_service.dart';
import 'package:recomind/welcome_page.dart';
import 'package:recomind/api_service.dart';
import 'package:recomind/movies_list_page.dart';
import 'package:recomind/tv_list_page.dart';
import 'package:recomind/books_list_page.dart';
import 'package:recomind/favorites_page.dart';
import 'package:recomind/search_page.dart';
import 'package:recomind/content_detail_page.dart';
import 'models/content.dart';
import 'models/book.dart';

class LoginPage extends StatefulWidget {
  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  // --- VERİLER ---
  final List<Map<String, dynamic>> categories = [
    {"name": "Kitap", "icon": Icons.book, "type": "books"},
    {"name": "Dizi", "icon": Icons.tv, "type": "tv"},
    {"name": "Film", "icon": Icons.movie, "type": "movies"},
  ];

  List<Content> _movieRecommendations = [];
  List<Content> _tvRecommendations = [];
  List<Book> _bookRecommendations = [];
  bool _isLoadingRecommendations = false;
  String? _userName;
  String _selectedRecommendationTab = 'movies'; // 'movies', 'tv', 'books'

  @override
  void initState() {
    super.initState();
    _loadUserProfile();
    _loadRecommendations();
  }

  Future<void> _loadUserProfile() async {
    final result = await ApiService.getUserProfile();
    if (result['success'] == true && result['data'] != null) {
      setState(() {
        _userName = result['data'].firstName ?? result['data'].username;
      });
    }
  }

  Future<void> _loadRecommendations() async {
    setState(() {
      _isLoadingRecommendations = true;
    });

    try {
      // Film önerileri
      final moviesResult = await ApiService.getRecommendations('movies', limit: 30);
      // Dizi önerileri
      final tvResult = await ApiService.getRecommendations('tv', limit: 20);
      // Kitap önerileri
      final booksResult = await ApiService.getRecommendations('books', limit: 30);

      setState(() {
        if (moviesResult['success'] == true && moviesResult['results'] != null) {
          _movieRecommendations = (moviesResult['results'] as List)
              .whereType<Content>()
              .toList();
        }
        if (tvResult['success'] == true && tvResult['results'] != null) {
          _tvRecommendations = (tvResult['results'] as List)
              .whereType<Content>()
              .toList();
        }
        if (booksResult['success'] == true && booksResult['results'] != null) {
          _bookRecommendations = (booksResult['results'] as List)
              .whereType<Book>()
              .toList();
        }
        _isLoadingRecommendations = false;
      });
    } catch (e) {
      setState(() {
        _isLoadingRecommendations = false;
      });
    }
  }

  // --- METOTLAR ---
  void _onCategoryTap(String categoryType) {
    if (categoryType == 'movies') {
      Navigator.push(
        context,
        MaterialPageRoute(builder: (context) => MoviesListPage()),
      );
    } else if (categoryType == 'tv') {
      Navigator.push(
        context,
        MaterialPageRoute(builder: (context) => TVListPage()),
      );
    } else if (categoryType == 'books') {
      Navigator.push(
        context,
        MaterialPageRoute(builder: (context) => BooksListPage()),
      );
    }
  }

  Future<void> _performLogout() async {
    await AuthService.logout();

    if (!mounted) return;

    Navigator.pushAndRemoveUntil(
      context,
      MaterialPageRoute(builder: (context) => const WelcomePage()),
      (route) => false,
    );
  }

  void _showLogoutDialog() {
    showDialog(
      context: context,
      builder: (BuildContext context) {
        return AlertDialog(
          title: const Text("Çıkış Yap"),
          content: const Text("Çıkış yapmak istediğinize emin misiniz?"),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(context).pop(),
              child: const Text("İptal"),
            ),
            TextButton(
              onPressed: () {
                Navigator.of(context).pop();
                _performLogout();
              },
              child: const Text(
                "Çıkış Yap",
                style: TextStyle(color: Colors.red),
              ),
            ),
          ],
        );
      },
    );
  }

  // --- ARAYÜZ ---
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        title: const Text(
          "Ana Sayfa",
          style: TextStyle(color: Colors.black, fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.white,
        elevation: 0,
        centerTitle: true,
        iconTheme: const IconThemeData(color: Colors.black),
        actions: [
          IconButton(
            icon: const Icon(Icons.search, color: Colors.black),
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (context) => SearchPage()),
              );
            },
          ),
        ],
      ),
      drawer: _buildDrawer(),
      body: RefreshIndicator(
        onRefresh: _loadRecommendations,
        child: ListView(
          children: [
            _buildHeader(),
            _buildSectionTitle("Kategoriler"),
            _buildHorizontalCategoryList(),
            const SizedBox(height: 20),
            _buildSectionTitle("Sizin İçin"),
            _buildRecommendationsTabs(),
            _buildVerticalRecommendationsList(),
          ],
        ),
      ),
    );
  }

  // --- WIDGET'LAR ---
  Drawer _buildDrawer() {
    return Drawer(
      child: Column(
        children: [
          UserAccountsDrawerHeader(
            decoration: const BoxDecoration(color: Colors.blue),
            accountName: Text(
              _userName ?? "Kullanıcı",
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),
            accountEmail: FutureBuilder<Map<String, dynamic>>(
              future: ApiService.getUserProfile(),
              builder: (context, snapshot) {
                if (snapshot.hasData && snapshot.data!['success'] == true) {
                  return Text(snapshot.data!['data'].email ?? '');
                }
                return const Text("kullanici@ornek.com");
              },
            ),
            currentAccountPicture: const CircleAvatar(
              backgroundColor: Colors.white,
              child: Icon(Icons.person, size: 40, color: Colors.blue),
            ),
          ),
          ListTile(
            leading: const Icon(Icons.person_outline),
            title: const Text("Profil"),
            onTap: () => _navigateTo(ProfilePage()),
          ),
          ListTile(
            leading: const Icon(Icons.person_add_alt_1),
            title: const Text("Arkadaş Bul"),
            onTap: () => _navigateTo(AddFriendPage()),
          ),
          ListTile(
            leading: const Icon(Icons.favorite_border),
            title: const Text("Favoriler"),
            onTap: () => _navigateTo(FavoritesPage()),
          ),
          const Spacer(),
          const Divider(),
          ListTile(
            leading: const Icon(Icons.settings_outlined),
            title: const Text("Ayarlar"),
            onTap: () => Navigator.pop(context),
          ),
          ListTile(
            leading: const Icon(Icons.info_outline),
            title: const Text("Hakkında"),
            onTap: () => Navigator.pop(context),
          ),
          ListTile(
            leading: const Icon(Icons.exit_to_app, color: Colors.red),
            title: const Text("Çıkış Yap", style: TextStyle(color: Colors.red)),
            onTap: _showLogoutDialog,
          ),
          const SizedBox(height: 20),
        ],
      ),
    );
  }

  void _navigateTo(Widget page) {
    Navigator.pop(context);
    Navigator.push(context, MaterialPageRoute(builder: (context) => page));
  }

  Padding _buildHeader() {
    return Padding(
      padding: const EdgeInsets.all(20.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            "Merhaba, ${_userName ?? "Kullanıcı"}!",
            style: const TextStyle(fontSize: 28, fontWeight: FontWeight.bold),
          ),
          const SizedBox(height: 5),
          Text(
            "Bugün ne arıyorsun?",
            style: TextStyle(fontSize: 16, color: Colors.grey[600]),
          ),
        ],
      ),
    );
  }

  Padding _buildSectionTitle(String title) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20.0),
      child: Text(
        title,
        style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
      ),
    );
  }

  SizedBox _buildHorizontalCategoryList() {
    return SizedBox(
      height: 120,
      child: ListView.builder(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 15),
        itemCount: categories.length,
        itemBuilder: (context, index) {
          final category = categories[index];
          return GestureDetector(
            onTap: () => _onCategoryTap(category['type']! as String),
            child: Container(
              width: 160,
              margin: const EdgeInsets.only(right: 15),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(15),
                gradient: LinearGradient(
                  colors: [Colors.blue, Colors.blue.shade300],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                boxShadow: [
                  BoxShadow(
                    color: Colors.blue.withOpacity(0.2),
                    spreadRadius: 2,
                    blurRadius: 8,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    category['icon']! as IconData,
                    color: Colors.white,
                    size: 30,
                  ),
                  const SizedBox(height: 10),
                  Text(
                    category['name']! as String,
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.bold,
                      fontSize: 16,
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildRecommendationsTabs() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20.0, vertical: 10.0),
      child: Row(
        children: [
          Expanded(
            child: _buildTabButton('movies', '🎬 Filmler', _selectedRecommendationTab == 'movies'),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: _buildTabButton('tv', '📺 Diziler', _selectedRecommendationTab == 'tv'),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: _buildTabButton('books', '📚 Kitaplar', _selectedRecommendationTab == 'books'),
          ),
        ],
      ),
    );
  }

  Widget _buildTabButton(String tab, String label, bool isSelected) {
    return GestureDetector(
      onTap: () {
        setState(() {
          _selectedRecommendationTab = tab;
        });
      },
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12, horizontal: 8),
        decoration: BoxDecoration(
          color: isSelected ? Colors.blue : Colors.grey[200],
          borderRadius: BorderRadius.circular(10),
        ),
        child: Center(
          child: Text(
            label,
            style: TextStyle(
              color: isSelected ? Colors.white : Colors.black87,
              fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
              fontSize: 14,
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildVerticalRecommendationsList() {
    if (_isLoadingRecommendations) {
      return const Padding(
        padding: EdgeInsets.all(20.0),
        child: Center(child: CircularProgressIndicator()),
      );
    }

    List<dynamic> currentList = [];
    String emptyMessage = '';

    switch (_selectedRecommendationTab) {
      case 'movies':
        currentList = _movieRecommendations;
        emptyMessage = 'Henüz size özel film önerisi bulunmuyor.';
        break;
      case 'tv':
        currentList = _tvRecommendations;
        emptyMessage = 'Henüz size özel dizi önerisi bulunmuyor.';
        break;
      case 'books':
        currentList = _bookRecommendations;
        emptyMessage = 'Henüz size özel kitap önerisi bulunmuyor.';
        break;
    }

    if (currentList.isEmpty) {
      return Padding(
        padding: const EdgeInsets.all(20.0),
        child: Center(
          child: Text(
            emptyMessage,
            style: const TextStyle(color: Colors.grey),
          ),
        ),
      );
    }

    return ListView.builder(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      padding: const EdgeInsets.all(20),
      itemCount: currentList.length,
      itemBuilder: (context, index) {
        final item = currentList[index];
        String title;
        String? imageUrl;
        double? rating;
        String category;

        if (item is Content) {
          title = item.title;
          imageUrl = item.imageUrl;
          rating = item.rating;
          category = item.contentType == 'movie' ? 'Film' : 'Dizi';
        } else if (item is Book) {
          title = item.title;
          imageUrl = item.coverUrl;
          rating = item.averageRating;
          category = 'Kitap';
        } else {
          return const SizedBox.shrink();
        }

        return Card(
          margin: const EdgeInsets.only(bottom: 15),
          elevation: 3,
          shadowColor: Colors.grey.withOpacity(0.3),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(15),
          ),
          child: ListTile(
            contentPadding: const EdgeInsets.all(15),
            leading: imageUrl != null
                ? ClipRRect(
                    borderRadius: BorderRadius.circular(8),
                    child: Image.network(
                      imageUrl,
                      width: 60,
                      height: 80,
                      fit: BoxFit.cover,
                      errorBuilder: (context, error, stackTrace) {
                        return Container(
                          width: 60,
                          height: 80,
                          color: Colors.grey[300],
                          child: const Icon(Icons.image),
                        );
                      },
                    ),
                  )
                : Container(
                    width: 60,
                    height: 80,
                    color: Colors.grey[300],
                    child: const Icon(Icons.image),
                  ),
            title: Text(
              title,
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
            subtitle: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  category,
                  style: TextStyle(color: Colors.grey[600]),
                ),
                if (item is Content && item.releaseYear != null)
                  Text(
                    '${item.releaseYear}',
                    style: TextStyle(color: Colors.grey[500], fontSize: 12),
                  ),
                if (item is Book && item.authors.isNotEmpty)
                  Text(
                    item.authors.join(", "),
                    style: TextStyle(color: Colors.grey[500], fontSize: 12),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
              ],
            ),
            trailing: rating != null
                ? Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.star, color: Colors.amber, size: 20),
                      const SizedBox(width: 5),
                      Text(
                        rating.toStringAsFixed(1),
                        style: const TextStyle(fontSize: 16),
                      ),
                    ],
                  )
                : null,
            onTap: () {
              if (item is Content) {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (context) => ContentDetailPage(tmdbId: item.tmdbId),
                  ),
                );
              } else if (item is Book) {
                Navigator.push(
                  context,
                  MaterialPageRoute(
                    builder: (context) => ContentDetailPage(bookId: item.bookId),
                  ),
                );
              }
            },
          ),
        );
      },
    );
  }
}
