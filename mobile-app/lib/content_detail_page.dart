import 'package:flutter/material.dart';
import 'package:recomind/api_service.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:recomind/auth_service.dart';
import 'models/content.dart';
import 'models/book.dart';
import 'models/review.dart';

class ContentDetailPage extends StatefulWidget {
  final String? tmdbId;
  final String? bookId;

  ContentDetailPage({this.tmdbId, this.bookId})
      : assert(tmdbId != null || bookId != null,
            'Either tmdbId or bookId must be provided');

  @override
  State<ContentDetailPage> createState() => _ContentDetailPageState();
}

class _ContentDetailPageState extends State<ContentDetailPage> {
  dynamic _content;
  bool _isLoading = true;
  bool _isFavorite = false;
  bool _isCheckingFavorite = false;
  List<Review> _reviews = [];
  bool _isLoadingReviews = false;
  Review? _currentUserReview;
  final TextEditingController _commentController = TextEditingController();
  int _selectedRating = 7;
  bool _isSubmittingReview = false;

  @override
  void initState() {
    super.initState();
    _loadContent();
    if (AuthService.isLoggedIn) {
      _checkFavorite();
    }
    _loadReviews();
  }

  @override
  void dispose() {
    _commentController.dispose();
    super.dispose();
  }

  Future<void> _loadContent() async {
    setState(() {
      _isLoading = true;
    });

    try {
      final result = widget.tmdbId != null
          ? await ApiService.getContentDetail(widget.tmdbId!)
          : await ApiService.getBookDetail(widget.bookId!);

      if (result['success'] == true) {
        setState(() {
          _content = result['data'];
          _isLoading = false;
        });
      } else {
        setState(() {
          _isLoading = false;
        });
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(content: Text(result['message'] ?? 'İçerik yüklenemedi')),
          );
        }
      }
    } catch (e) {
      setState(() {
        _isLoading = false;
      });
    }
  }

  Future<void> _checkFavorite() async {
    if (!AuthService.isLoggedIn) return;

    setState(() {
      _isCheckingFavorite = true;
    });

    try {
      final result = widget.tmdbId != null
          ? await ApiService.isFavorite(widget.tmdbId!)
          : await ApiService.isBookFavorite(widget.bookId!);
      
      if (result['success'] == true) {
        setState(() {
          _isFavorite = result['is_favorite'] ?? false;
          _isCheckingFavorite = false;
        });
      } else {
        setState(() {
          _isCheckingFavorite = false;
        });
      }
    } catch (e) {
      setState(() {
        _isCheckingFavorite = false;
      });
    }
  }

  Future<void> _toggleFavorite() async {
    if (!AuthService.isLoggedIn) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Favori eklemek için giriş yapmalısınız')),
      );
      return;
    }

    setState(() {
      _isCheckingFavorite = true;
    });

    try {
      final result = widget.tmdbId != null
          ? (_isFavorite
              ? await ApiService.removeFavorite(widget.tmdbId!)
              : await ApiService.addFavorite(widget.tmdbId!))
          : (_isFavorite
              ? await ApiService.removeBookFavorite(widget.bookId!)
              : await ApiService.addBookFavorite(widget.bookId!));

      if (result['success'] == true) {
        setState(() {
          _isFavorite = !_isFavorite;
          _isCheckingFavorite = false;
        });
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(_isFavorite
                ? 'Favorilere eklendi'
                : 'Favorilerden kaldırıldı'),
            backgroundColor: Colors.green,
          ),
        );
      } else {
        setState(() {
          _isCheckingFavorite = false;
        });
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: Text(result['message'] ?? 'İşlem başarısız'),
              backgroundColor: Colors.red,
            ),
          );
        }
      }
    } catch (e) {
      setState(() {
        _isCheckingFavorite = false;
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Hata: $e'),
            backgroundColor: Colors.red,
          ),
        );
      }
    }
  }

  Future<void> _loadReviews() async {
    setState(() {
      _isLoadingReviews = true;
    });

    try {
      final result = widget.tmdbId != null
          ? await ApiService.getReviews(widget.tmdbId!)
          : await ApiService.getBookReviews(widget.bookId!);
      
      if (result['success'] == true) {
        final reviews = result['results'] as List<Review>;
        Review? userReview;
        
        // Kullanıcının yorumunu bul
        if (AuthService.isLoggedIn) {
          try {
            final profileResult = await ApiService.getUserProfile();
            if (profileResult['success'] == true) {
              final currentUsername = profileResult['data'].username;
              if (currentUsername != null) {
                try {
                  userReview = reviews.firstWhere(
                    (r) => r.user.toLowerCase() == currentUsername.toLowerCase(),
                  );
                } catch (e) {
                  // Kullanıcının yorumu yok
                  userReview = null;
                }
              }
            }
          } catch (e) {
            // Profil yüklenemedi, devam et
          }
        }
        
        setState(() {
          _reviews = reviews;
          _currentUserReview = userReview;
          if (userReview != null) {
            _selectedRating = userReview.rating;
            _commentController.text = userReview.comment ?? '';
          } else {
            _selectedRating = 7;
            _commentController.clear();
          }
          _isLoadingReviews = false;
        });
      } else {
        setState(() {
          _isLoadingReviews = false;
        });
      }
    } catch (e) {
      setState(() {
        _isLoadingReviews = false;
      });
    }
  }

  Future<void> _submitReview() async {
    if (!AuthService.isLoggedIn) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Yorum yapmak için giriş yapmalısınız')),
      );
      return;
    }

    if (_selectedRating < 1 || _selectedRating > 10) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Puan 1 ile 10 arasında olmalıdır')),
      );
      return;
    }

    setState(() {
      _isSubmittingReview = true;
    });

    try {
      final result = widget.tmdbId != null
          ? (_currentUserReview != null
              ? await ApiService.updateReview(
                  widget.tmdbId!,
                  _currentUserReview!.id,
                  rating: _selectedRating,
                  comment: _commentController.text.trim().isEmpty
                      ? null
                      : _commentController.text.trim(),
                )
              : await ApiService.addReview(
                  widget.tmdbId!,
                  rating: _selectedRating,
                  comment: _commentController.text.trim().isEmpty
                      ? null
                      : _commentController.text.trim(),
                ))
          : (_currentUserReview != null
              ? await ApiService.updateBookReview(
                  widget.bookId!,
                  _currentUserReview!.id,
                  rating: _selectedRating,
                  comment: _commentController.text.trim().isEmpty
                      ? null
                      : _commentController.text.trim(),
                )
              : await ApiService.addBookReview(
                  widget.bookId!,
                  rating: _selectedRating,
                  comment: _commentController.text.trim().isEmpty
                      ? null
                      : _commentController.text.trim(),
                ));

      if (result['success'] == true) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(_currentUserReview != null
                ? 'Yorumun güncellendi'
                : 'Yorumun kaydedildi'),
            backgroundColor: Colors.green,
          ),
        );
        await _loadReviews();
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(result['message'] ?? 'Yorum kaydedilemedi'),
            backgroundColor: Colors.red,
          ),
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Hata: $e'),
          backgroundColor: Colors.red,
        ),
      );
    } finally {
      setState(() {
        _isSubmittingReview = false;
      });
    }
  }

  Future<void> _deleteReview() async {
    if (_currentUserReview == null) return;

    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Yorumu Sil'),
        content: const Text('Yorumunu silmek istediğine emin misin?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('İptal'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Sil', style: TextStyle(color: Colors.red)),
          ),
        ],
      ),
    );

    if (confirmed != true) return;

    setState(() {
      _isSubmittingReview = true;
    });

    try {
      final result = widget.tmdbId != null
          ? await ApiService.deleteReview(widget.tmdbId!, _currentUserReview!.id)
          : await ApiService.deleteBookReview(widget.bookId!, _currentUserReview!.id);

      if (result['success'] == true) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Yorumun silindi'),
            backgroundColor: Colors.green,
          ),
        );
        setState(() {
          _currentUserReview = null;
          _commentController.clear();
          _selectedRating = 7;
        });
        await _loadReviews();
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(result['message'] ?? 'Yorum silinemedi'),
            backgroundColor: Colors.red,
          ),
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Hata: $e'),
          backgroundColor: Colors.red,
        ),
      );
    } finally {
      setState(() {
        _isSubmittingReview = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text("Detay"),
        backgroundColor: Colors.white,
        elevation: 0,
        iconTheme: const IconThemeData(color: Colors.black),
        titleTextStyle: const TextStyle(
          color: Colors.black,
          fontWeight: FontWeight.bold,
          fontSize: 20,
        ),
        actions: [
          if (AuthService.isLoggedIn)
            IconButton(
              icon: _isCheckingFavorite
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : Icon(
                      _isFavorite ? Icons.favorite : Icons.favorite_border,
                      color: _isFavorite ? Colors.red : Colors.black,
                    ),
              onPressed: _toggleFavorite,
            ),
        ],
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator())
          : _content == null
              ? const Center(child: Text("İçerik bulunamadı"))
              : SingleChildScrollView(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _buildHeader(),
                      _buildDetails(),
                      _buildReviewForm(),
                      _buildReviewsSection(),
                    ],
                  ),
                ),
    );
  }

  Widget _buildHeader() {
    String? imageUrl;
    String title;
    String? overview;

    if (_content is ContentDetail) {
      final content = _content as ContentDetail;
      imageUrl = content.backdropUrl ?? content.imageUrl;
      title = content.title;
      overview = content.overview;
    } else if (_content is BookDetail) {
      final book = _content as BookDetail;
      imageUrl = book.coverUrl;
      title = book.title;
      overview = book.description;
    } else {
      return const SizedBox.shrink();
    }

    return Stack(
      children: [
        if (imageUrl != null)
          CachedNetworkImage(
            imageUrl: imageUrl,
            width: double.infinity,
            height: 250,
            fit: BoxFit.cover,
            errorWidget: (context, url, error) => Container(
              height: 250,
              color: Colors.grey[300],
              child: const Icon(Icons.image, size: 50),
            ),
          )
        else
          Container(
            height: 250,
            color: Colors.grey[300],
            child: const Icon(Icons.image, size: 50),
          ),
        Container(
          height: 250,
          decoration: BoxDecoration(
            gradient: LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [
                Colors.transparent,
                Colors.black.withOpacity(0.7),
              ],
            ),
          ),
        ),
        Positioned(
          bottom: 20,
          left: 20,
          right: 20,
          child: Text(
            title,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 24,
              fontWeight: FontWeight.bold,
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildDetails() {
    return Padding(
      padding: const EdgeInsets.all(20.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (_content is ContentDetail) _buildContentDetails(),
          if (_content is BookDetail) _buildBookDetails(),
          if (_content is ContentDetail || _content is BookDetail)
            if ((_content is ContentDetail
                    ? (_content as ContentDetail).overview
                    : (_content as BookDetail).description) !=
                null)
              Padding(
                padding: const EdgeInsets.only(top: 20),
                child: Text(
                  _content is ContentDetail
                      ? (_content as ContentDetail).overview ?? ''
                      : (_content as BookDetail).description ?? '',
                  style: TextStyle(fontSize: 16, color: Colors.grey[700]),
                ),
              ),
        ],
      ),
    );
  }

  Widget _buildContentDetails() {
    final content = _content as ContentDetail;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (content.rating != null)
          Row(
            children: [
              const Icon(Icons.star, color: Colors.amber),
              const SizedBox(width: 5),
              Text(
                content.rating!.toStringAsFixed(1),
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
            ],
          ),
        if (content.releaseYear != null)
          Padding(
            padding: const EdgeInsets.only(top: 10),
            child: Text("Yıl: ${content.releaseYear}"),
          ),
        if (content.genres.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 10),
            child: Wrap(
              spacing: 8,
              children: content.genres.map((genre) {
                return Chip(label: Text(genre));
              }).toList(),
            ),
          ),
        if (content.runtime != null)
          Padding(
            padding: const EdgeInsets.only(top: 10),
            child: Text("Süre: ${content.runtime} dakika"),
          ),
      ],
    );
  }

  Widget _buildBookDetails() {
    final book = _content as BookDetail;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        if (book.averageRating != null)
          Row(
            children: [
              const Icon(Icons.star, color: Colors.amber),
              const SizedBox(width: 5),
              Text(
                book.averageRating!.toStringAsFixed(1),
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
            ],
          ),
        if (book.authors.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 10),
            child: Text("Yazar: ${book.authors.join(", ")}"),
          ),
        if (book.year != null)
          Padding(
            padding: const EdgeInsets.only(top: 10),
            child: Text("Yıl: ${book.year}"),
          ),
        if (book.categories.isNotEmpty)
          Padding(
            padding: const EdgeInsets.only(top: 10),
            child: Wrap(
              spacing: 8,
              children: book.categories.map((category) {
                return Chip(label: Text(category));
              }).toList(),
            ),
          ),
        if (book.pages != null)
          Padding(
            padding: const EdgeInsets.only(top: 10),
            child: Text("Sayfa: ${book.pages}"),
          ),
      ],
    );
  }

  Widget _buildReviewForm() {
    if (!AuthService.isLoggedIn) {
      return Padding(
        padding: const EdgeInsets.all(20.0),
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(16.0),
            child: Text(
              'Yorum yazmak için giriş yapın',
              style: TextStyle(color: Colors.grey[600]),
            ),
          ),
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.all(20.0),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                _currentUserReview != null ? 'Yorumunu Güncelle' : 'Yorumunu Bırak',
                style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 10),
              const Text('Puan (1 - 10)'),
              const SizedBox(height: 5),
              Row(
                children: [
                  Expanded(
                    child: Slider(
                      value: _selectedRating.toDouble(),
                      min: 1,
                      max: 10,
                      divisions: 9,
                      label: _selectedRating.toString(),
                      onChanged: (value) {
                        setState(() {
                          _selectedRating = value.toInt();
                        });
                      },
                    ),
                  ),
                  Text(
                    _selectedRating.toString(),
                    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              const Text('Yorumun (opsiyonel)'),
              const SizedBox(height: 5),
              TextField(
                controller: _commentController,
                maxLines: 4,
                decoration: InputDecoration(
                  hintText: 'Düşüncelerini paylaş...',
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(8),
                  ),
                ),
              ),
              const SizedBox(height: 15),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  if (_currentUserReview != null)
                    TextButton(
                      onPressed: _isSubmittingReview ? null : _deleteReview,
                      child: const Text(
                        'Sil',
                        style: TextStyle(color: Colors.red),
                      ),
                    ),
                  ElevatedButton(
                    onPressed: _isSubmittingReview ? null : _submitReview,
                    child: _isSubmittingReview
                        ? const SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(strokeWidth: 2),
                          )
                        : Text(_currentUserReview != null ? 'Güncelle' : 'Gönder'),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildReviewsSection() {
    return Padding(
      padding: const EdgeInsets.all(20.0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text(
                "Topluluk Yorumları",
                style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
              ),
              Text(
                '${_reviews.length} yorum',
                style: TextStyle(color: Colors.grey[600]),
              ),
            ],
          ),
          const SizedBox(height: 10),
          if (_isLoadingReviews)
            const Center(child: CircularProgressIndicator())
          else if (_reviews.isEmpty)
            const Text("Henüz yorum yok. İlk yorumu sen yaz!")
          else
            ListView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: _reviews.length,
              itemBuilder: (context, index) {
                final review = _reviews[index];
                return Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ListTile(
                    title: Text(
                      review.user,
                      style: const TextStyle(fontWeight: FontWeight.bold),
                    ),
                    subtitle: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const SizedBox(height: 5),
                        Row(
                          children: [
                            ...List.generate(5, (i) {
                              return Icon(
                                i < (review.rating / 2).round()
                                    ? Icons.star
                                    : Icons.star_border,
                                size: 16,
                                color: Colors.amber,
                              );
                            }),
                            const SizedBox(width: 8),
                            Text(
                              '${review.rating}/10',
                              style: const TextStyle(fontSize: 12),
                            ),
                          ],
                        ),
                        if (review.comment != null && review.comment!.isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 8),
                            child: Text(review.comment!),
                          ),
                        const SizedBox(height: 5),
                        Text(
                          _formatDate(review.createdAt),
                          style: TextStyle(
                            fontSize: 12,
                            color: Colors.grey[600],
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
        ],
      ),
    );
  }

  String _formatDate(DateTime date) {
    final now = DateTime.now();
    final difference = now.difference(date);

    if (difference.inDays == 0) {
      if (difference.inHours == 0) {
        return '${difference.inMinutes} dakika önce';
      }
      return '${difference.inHours} saat önce';
    } else if (difference.inDays == 1) {
      return 'Dün';
    } else if (difference.inDays < 7) {
      return '${difference.inDays} gün önce';
    } else {
      return '${date.day}/${date.month}/${date.year}';
    }
  }
}

