import 'package:flutter/material.dart';
import 'package:recomind/api_service.dart';
import 'package:recomind/content_detail_page.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'models/content.dart';
import 'models/book.dart';

class SearchPage extends StatefulWidget {
  @override
  State<SearchPage> createState() => _SearchPageState();
}

class _SearchPageState extends State<SearchPage> {
  final TextEditingController _searchController = TextEditingController();
  List<dynamic> _results = [];
  bool _isSearching = false;
  String? _selectedContentType;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _performSearch() async {
    final query = _searchController.text.trim();
    if (query.isEmpty || query.length < 2) {
      setState(() {
        _results = [];
      });
      return;
    }

    setState(() {
      _isSearching = true;
    });

    try {
      final result = await ApiService.search(
        query,
        contentType: _selectedContentType,
      );

      if (result['success'] == true) {
        setState(() {
          _results = result['results'] ?? [];
          _isSearching = false;
        });
      } else {
        setState(() {
          _isSearching = false;
        });
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(result['message'] ?? 'Arama başarısız')),
          );
        }
      }
    } catch (e) {
      setState(() {
        _isSearching = false;
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Arama yapılırken hata oluştu: $e')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text("Arama"),
        backgroundColor: Colors.white,
        elevation: 0,
        iconTheme: const IconThemeData(color: Colors.black),
        titleTextStyle: const TextStyle(
          color: Colors.black,
          fontWeight: FontWeight.bold,
          fontSize: 20,
        ),
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(10.0),
            child: Column(
              children: [
                TextField(
                  controller: _searchController,
                  decoration: InputDecoration(
                    hintText: "Film, dizi veya kitap ara...",
                    prefixIcon: const Icon(Icons.search),
                    suffixIcon: _searchController.text.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.clear),
                            onPressed: () {
                              _searchController.clear();
                              setState(() {
                                _results = [];
                              });
                            },
                          )
                        : null,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(10),
                    ),
                    filled: true,
                    fillColor: Colors.grey[100],
                  ),
                  onSubmitted: (_) => _performSearch(),
                  onChanged: (value) {
                    setState(() {});
                    if (value.length >= 2) {
                      // Debounce için kısa bir süre bekle
                      Future.delayed(const Duration(milliseconds: 500), () {
                        if (_searchController.text.trim() == value.trim()) {
                          _performSearch();
                        }
                      });
                    } else {
                      setState(() {
                        _results = [];
                      });
                    }
                  },
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    FilterChip(
                      label: const Text("Tümü"),
                      selected: _selectedContentType == null,
                      onSelected: (selected) {
                        setState(() {
                          _selectedContentType = null;
                        });
                        if (_searchController.text.isNotEmpty) {
                          _performSearch();
                        }
                      },
                    ),
                    const SizedBox(width: 10),
                    FilterChip(
                      label: const Text("Film"),
                      selected: _selectedContentType == 'movie',
                      onSelected: (selected) {
                        setState(() {
                          _selectedContentType = selected ? 'movie' : null;
                        });
                        if (_searchController.text.isNotEmpty) {
                          _performSearch();
                        }
                      },
                    ),
                    const SizedBox(width: 10),
                    FilterChip(
                      label: const Text("Dizi"),
                      selected: _selectedContentType == 'tv',
                      onSelected: (selected) {
                        setState(() {
                          _selectedContentType = selected ? 'tv' : null;
                        });
                        if (_searchController.text.isNotEmpty) {
                          _performSearch();
                        }
                      },
                    ),
                    const SizedBox(width: 10),
                    FilterChip(
                      label: const Text("Kitap"),
                      selected: _selectedContentType == 'book',
                      onSelected: (selected) {
                        setState(() {
                          _selectedContentType = selected ? 'book' : null;
                        });
                        if (_searchController.text.isNotEmpty) {
                          _performSearch();
                        }
                      },
                    ),
                  ],
                ),
              ],
            ),
          ),
          Expanded(
            child: _isSearching
                ? const Center(child: CircularProgressIndicator())
                : _results.isEmpty
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.search, size: 80, color: Colors.grey[300]),
                            const SizedBox(height: 10),
                            Text(
                              _searchController.text.isEmpty
                                  ? "Arama yapmak için yukarıdaki alanı kullanın"
                                  : "Sonuç bulunamadı",
                              style: TextStyle(color: Colors.grey[500]),
                            ),
                          ],
                        ),
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.all(10),
                        itemCount: _results.length,
                        itemBuilder: (context, index) {
                          final item = _results[index];
                          String title;
                          String? imageUrl;
                          double? rating;
                          String category;
                          String? subtitle;

                          if (item is Content) {
                            title = item.title;
                            imageUrl = item.imageUrl;
                            rating = item.rating;
                            category = item.contentType == 'movie' ? 'Film' : 'Dizi';
                            subtitle = item.releaseYear?.toString();
                          } else if (item is Book) {
                            title = item.title;
                            imageUrl = item.coverUrl;
                            rating = item.averageRating;
                            category = 'Kitap';
                            subtitle = item.authors.isNotEmpty
                                ? item.authors.join(", ")
                                : item.year?.toString();
                          } else {
                            return const SizedBox.shrink();
                          }

                          return Card(
                            margin: const EdgeInsets.only(bottom: 10),
                            elevation: 2,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: ListTile(
                              contentPadding: const EdgeInsets.all(10),
                              leading: imageUrl != null
                                  ? ClipRRect(
                                      borderRadius: BorderRadius.circular(8),
                                      child: CachedNetworkImage(
                                        imageUrl: imageUrl,
                                        width: 60,
                                        height: 80,
                                        fit: BoxFit.cover,
                                        placeholder: (context, url) => Container(
                                          width: 60,
                                          height: 80,
                                          color: Colors.grey[300],
                                          child: const Center(
                                            child: CircularProgressIndicator(
                                              strokeWidth: 2,
                                            ),
                                          ),
                                        ),
                                        errorWidget: (context, url, error) =>
                                            Container(
                                          width: 60,
                                          height: 80,
                                          color: Colors.grey[300],
                                          child: Icon(
                                            category == 'Kitap'
                                                ? Icons.book
                                                : Icons.movie,
                                          ),
                                        ),
                                      ),
                                    )
                                  : Container(
                                      width: 60,
                                      height: 80,
                                      color: Colors.grey[300],
                                      child: Icon(
                                        category == 'Kitap'
                                            ? Icons.book
                                            : Icons.movie,
                                      ),
                                    ),
                              title: Text(
                                title,
                                style: const TextStyle(
                                  fontWeight: FontWeight.bold,
                                ),
                              ),
                              subtitle: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(category),
                                  if (subtitle != null) Text(subtitle),
                                  if (rating != null)
                                    Row(
                                      children: [
                                        const Icon(Icons.star,
                                            color: Colors.amber, size: 16),
                                        const SizedBox(width: 4),
                                        Text(
                                          rating.toStringAsFixed(1),
                                          style: const TextStyle(fontSize: 12),
                                        ),
                                      ],
                                    ),
                                ],
                              ),
                              onTap: () {
                                Navigator.push(
                                  context,
                                  MaterialPageRoute(
                                    builder: (context) => item is Content
                                        ? ContentDetailPage(
                                            tmdbId: item.tmdbId)
                                        : ContentDetailPage(bookId: item.bookId),
                                  ),
                                );
                              },
                            ),
                          );
                        },
                      ),
          ),
        ],
      ),
    );
  }
}

