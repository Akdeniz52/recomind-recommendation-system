import 'review.dart';

class Book {
  final String bookId;
  final String title;
  final String? coverUrl;
  final int? year;
  final double? averageRating;
  final List<String> categories;
  final List<String> authors;
  final int? pages;
  final String? language;
  final double? popularity;

  Book({
    required this.bookId,
    required this.title,
    this.coverUrl,
    this.year,
    this.averageRating,
    required this.categories,
    required this.authors,
    this.pages,
    this.language,
    this.popularity,
  });

  factory Book.fromJson(Map<String, dynamic> json) {
    return Book(
      bookId: json['book_id']?.toString() ?? '',
      title: json['title'] ?? '',
      coverUrl: json['cover_url'],
      year: json['year'],
      averageRating: json['average_rating']?.toDouble(),
      categories: List<String>.from(json['categories'] ?? []),
      authors: List<String>.from(json['authors'] ?? []),
      pages: json['pages'],
      language: json['language'],
      popularity: json['popularity']?.toDouble(),
    );
  }
}

class BookDetail extends Book {
  final String? description;
  final int ratingCount;
  final List<Review> latestReviews;

  BookDetail({
    required super.bookId,
    required super.title,
    super.coverUrl,
    super.year,
    super.averageRating,
    required super.categories,
    required super.authors,
    super.pages,
    super.language,
    super.popularity,
    this.description,
    required this.ratingCount,
    required this.latestReviews,
  });

  factory BookDetail.fromJson(Map<String, dynamic> json) {
    return BookDetail(
      bookId: json['book_id']?.toString() ?? '',
      title: json['title'] ?? '',
      coverUrl: json['cover_url'],
      year: json['year'],
      averageRating: json['average_rating']?.toDouble(),
      categories: List<String>.from(json['categories'] ?? []),
      authors: List<String>.from(json['authors'] ?? []),
      pages: json['pages'],
      language: json['language'],
      popularity: json['popularity']?.toDouble(),
      description: json['description'],
      ratingCount: json['rating_count'] ?? 0,
      latestReviews: (json['latest_reviews'] as List?)
              ?.map((r) => Review.fromJson(r))
              .toList() ??
          [],
    );
  }
}

