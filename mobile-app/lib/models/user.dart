class User {
  final int id;
  final String username;
  final String email;
  final String? firstName;
  final String? lastName;
  final String? phone;
  final String? birthDate;
  final String? gender;
  final String? country;
  final DateTime dateJoined;

  User({
    required this.id,
    required this.username,
    required this.email,
    this.firstName,
    this.lastName,
    this.phone,
    this.birthDate,
    this.gender,
    this.country,
    required this.dateJoined,
  });

  factory User.fromJson(Map<String, dynamic> json) {
    // date_joined yoksa şu anki zamanı kullan (arama sonuçları için)
    DateTime dateJoined;
    if (json['date_joined'] != null) {
      try {
        dateJoined = DateTime.parse(json['date_joined']);
      } catch (e) {
        dateJoined = DateTime.now();
      }
    } else {
      dateJoined = DateTime.now();
    }
    
    return User(
      id: json['id'] ?? 0, // id null olamaz ama güvenlik için
      username: json['username'] ?? '',
      email: json['email'] ?? '', // email null olabilir ama backend'den geliyor
      firstName: json['first_name'],
      lastName: json['last_name'],
      phone: json['phone'],
      birthDate: json['birth_date'],
      gender: json['gender'],
      country: json['country'],
      dateJoined: dateJoined,
    );
  }

  String get fullName {
    if (firstName != null && lastName != null) {
      return '$firstName $lastName';
    } else if (firstName != null) {
      return firstName!;
    } else if (lastName != null) {
      return lastName!;
    }
    return username;
  }
}

