import 'content.dart';
import 'book.dart';

class Favorite {
  final int id;
  final String content;
  final Content? contentDetail;
  final DateTime createdAt;

  Favorite({
    required this.id,
    required this.content,
    this.contentDetail,
    required this.createdAt,
  });

  factory Favorite.fromJson(Map<String, dynamic> json) {
    return Favorite(
      id: json['id'],
      content: json['content']?.toString() ?? '',
      contentDetail: json['content_detail'] != null
          ? Content.fromJson(json['content_detail'])
          : null,
      createdAt: DateTime.parse(json['created_at']),
    );
  }
}

class BookFavorite {
  final int id;
  final String book;
  final Book? bookDetail;
  final DateTime createdAt;

  BookFavorite({
    required this.id,
    required this.book,
    this.bookDetail,
    required this.createdAt,
  });

  factory BookFavorite.fromJson(Map<String, dynamic> json) {
    return BookFavorite(
      id: json['id'],
      book: json['book']?.toString() ?? '',
      bookDetail:
          json['book_detail'] != null ? Book.fromJson(json['book_detail']) : null,
      createdAt: DateTime.parse(json['created_at']),
    );
  }
}

