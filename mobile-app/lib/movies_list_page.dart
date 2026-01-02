import 'package:flutter/material.dart';
import 'package:recomind/api_service.dart';
import 'package:recomind/content_detail_page.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'models/content.dart';

class MoviesListPage extends StatefulWidget {
  @override
  State<MoviesListPage> createState() => _MoviesListPageState();
}

class _MoviesListPageState extends State<MoviesListPage> {
  List<Content> _movies = [];
  List<String> _genres = [];
  String? _selectedGenre;
  bool _isLoading = false;
  bool _isLoadingGenres = false;
  int _currentPage = 1;
  bool _hasMore = true;
  final ScrollController _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _loadGenres();
    _loadMovies();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (_scrollController.position.pixels >=
            _scrollController.position.maxScrollExtent * 0.8 &&
        !_isLoading &&
        _hasMore) {
      _loadMovies(loadMore: true);
    }
  }

  Future<void> _loadGenres() async {
    setState(() {
      _isLoadingGenres = true;
    });

    final result = await ApiService.getGenres('movie');
    if (result['success'] == true) {
      setState(() {
        _genres = result['genres'];
        _isLoadingGenres = false;
      });
    } else {
      setState(() {
        _isLoadingGenres = false;
      });
    }
  }

  Future<void> _loadMovies({bool loadMore = false}) async {
    if (_isLoading) return;

    setState(() {
      _isLoading = true;
      if (!loadMore) {
        _currentPage = 1;
        _movies = [];
      }
    });

    try {
      final result = _selectedGenre != null
          ? await ApiService.getMoviesByGenre([_selectedGenre!], page: _currentPage)
          : await ApiService.getMovies(page: _currentPage);

      if (result['success'] == true) {
        setState(() {
          if (loadMore) {
            _movies.addAll(result['results']);
          } else {
            _movies = result['results'];
          }
          _hasMore = result['next'] != null;
          _currentPage++;
          _isLoading = false;
        });
      } else {
        setState(() {
          _isLoading = false;
        });
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(result['message'] ?? 'Filmler yüklenemedi')),
          );
        }
      }
    } catch (e) {
      setState(() {
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text("Filmler"),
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
          if (_isLoadingGenres)
            const LinearProgressIndicator()
          else if (_genres.isNotEmpty)
            Container(
              height: 50,
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: ListView.builder(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 10),
                itemCount: _genres.length + 1,
                itemBuilder: (context, index) {
                  if (index == 0) {
                    return Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 5),
                      child: FilterChip(
                        label: const Text("Tümü"),
                        selected: _selectedGenre == null,
                        onSelected: (selected) {
                          setState(() {
                            _selectedGenre = null;
                          });
                          _loadMovies();
                        },
                      ),
                    );
                  }
                  final genre = _genres[index - 1];
                  return Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 5),
                    child: FilterChip(
                      label: Text(genre),
                      selected: _selectedGenre == genre,
                      onSelected: (selected) {
                        setState(() {
                          _selectedGenre = selected ? genre : null;
                        });
                        _loadMovies();
                      },
                    ),
                  );
                },
              ),
            ),
          Expanded(
            child: _isLoading && _movies.isEmpty
                ? const Center(child: CircularProgressIndicator())
                : _movies.isEmpty
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.movie_outlined,
                                size: 80, color: Colors.grey[300]),
                            const SizedBox(height: 10),
                            Text(
                              "Film bulunamadı",
                              style: TextStyle(color: Colors.grey[500]),
                            ),
                          ],
                        ),
                      )
                    : RefreshIndicator(
                        onRefresh: _loadMovies,
                        child: ListView.builder(
                          controller: _scrollController,
                          padding: const EdgeInsets.all(10),
                          itemCount: _movies.length + (_hasMore ? 1 : 0),
                          itemBuilder: (context, index) {
                            if (index == _movies.length) {
                              return const Center(
                                child: Padding(
                                  padding: EdgeInsets.all(20.0),
                                  child: CircularProgressIndicator(),
                                ),
                              );
                            }
                            final movie = _movies[index];
                            return Card(
                              margin: const EdgeInsets.only(bottom: 10),
                              elevation: 2,
                              shape: RoundedRectangleBorder(
                                borderRadius: BorderRadius.circular(10),
                              ),
                              child: ListTile(
                                contentPadding: const EdgeInsets.all(10),
                                leading: movie.imageUrl != null
                                    ? ClipRRect(
                                        borderRadius: BorderRadius.circular(8),
                                        child: CachedNetworkImage(
                                          imageUrl: movie.imageUrl!,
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
                                            child: const Icon(Icons.image),
                                          ),
                                        ),
                                      )
                                    : Container(
                                        width: 60,
                                        height: 80,
                                        color: Colors.grey[300],
                                        child: const Icon(Icons.movie),
                                      ),
                                title: Text(
                                  movie.title,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.bold,
                                  ),
                                ),
                                subtitle: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    if (movie.releaseYear != null)
                                      Text("${movie.releaseYear}"),
                                    if (movie.genres.isNotEmpty)
                                      Text(
                                        movie.genres.take(2).join(", "),
                                        style: TextStyle(
                                          color: Colors.grey[600],
                                          fontSize: 12,
                                        ),
                                      ),
                                    if (movie.rating != null)
                                      Row(
                                        children: [
                                          const Icon(Icons.star,
                                              color: Colors.amber, size: 16),
                                          const SizedBox(width: 4),
                                          Text(
                                            movie.rating!.toStringAsFixed(1),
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
                                      builder: (context) =>
                                          ContentDetailPage(tmdbId: movie.tmdbId),
                                    ),
                                  );
                                },
                              ),
                            );
                          },
                        ),
                      ),
          ),
        ],
      ),
    );
  }
}

