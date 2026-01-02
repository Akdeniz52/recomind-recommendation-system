import 'review.dart';

class Content {
  final String tmdbId;
  final String title;
  final String? imageUrl;
  final int? releaseYear;
  final double? rating;
  final int? voteCount;
  final List<String> genres;
  final String contentType;

  Content({
    required this.tmdbId,
    required this.title,
    this.imageUrl,
    this.releaseYear,
    this.rating,
    this.voteCount,
    required this.genres,
    required this.contentType,
  });

  factory Content.fromJson(Map<String, dynamic> json) {
    return Content(
      tmdbId: json['tmdb_id']?.toString() ?? '',
      title: json['title'] ?? '',
      imageUrl: json['image_url'],
      releaseYear: json['release_year'],
      rating: json['rating']?.toDouble(),
      voteCount: json['vote_count'],
      genres: List<String>.from(json['genres'] ?? []),
      contentType: json['content_type'] ?? 'movie',
    );
  }
}

class ContentDetail extends Content {
  final String? overview;
  final String? backdropUrl;
  final double? imdbRating;
  final int? runtime;
  final String? tagline;
  final String? status;
  final int? numberOfSeasons;
  final int? numberOfEpisodes;
  final double averageRating;
  final int ratingCount;
  final List<Review> latestReviews;

  ContentDetail({
    required super.tmdbId,
    required super.title,
    super.imageUrl,
    super.releaseYear,
    super.rating,
    super.voteCount,
    required super.genres,
    required super.contentType,
    this.overview,
    this.backdropUrl,
    this.imdbRating,
    this.runtime,
    this.tagline,
    this.status,
    this.numberOfSeasons,
    this.numberOfEpisodes,
    required this.averageRating,
    required this.ratingCount,
    required this.latestReviews,
  });

  factory ContentDetail.fromJson(Map<String, dynamic> json) {
    return ContentDetail(
      tmdbId: json['tmdb_id']?.toString() ?? '',
      title: json['title'] ?? '',
      imageUrl: json['image_url'],
      releaseYear: json['release_year'],
      rating: json['rating']?.toDouble(),
      voteCount: json['vote_count'],
      genres: List<String>.from(json['genres'] ?? []),
      contentType: json['content_type'] ?? 'movie',
      overview: json['overview'],
      backdropUrl: json['backdrop_url'],
      imdbRating: json['imdb_rating']?.toDouble(),
      runtime: json['runtime'],
      tagline: json['tagline'],
      status: json['status'],
      numberOfSeasons: json['number_of_seasons'],
      numberOfEpisodes: json['number_of_episodes'],
      averageRating: json['average_rating']?.toDouble() ?? 0.0,
      ratingCount: json['rating_count'] ?? 0,
      latestReviews: (json['latest_reviews'] as List?)
              ?.map((r) => Review.fromJson(r))
              .toList() ??
          [],
    );
  }
}

