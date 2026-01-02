import 'package:flutter/material.dart';
import 'package:recomind/api_service.dart';
import 'package:recomind/auth_service.dart';
import 'models/user.dart';

class AddFriendPage extends StatefulWidget {
  @override
  State<AddFriendPage> createState() => _AddFriendPageState();
}

class _AddFriendPageState extends State<AddFriendPage> {
  final TextEditingController _searchController = TextEditingController();
  List<User> _searchResults = [];
  bool _isSearching = false;
  bool _showSearchResults = false;
  
  List<dynamic> _friends = [];
  List<dynamic> _friendRequests = [];
  bool _isLoadingFriends = false;
  bool _isLoadingRequests = false;
  String? _currentUsername;

  @override
  void initState() {
    super.initState();
    _loadCurrentUser();
    _loadFriendsSection();
  }

  Future<void> _loadCurrentUser() async {
    try {
      final result = await ApiService.getUserProfile();
      if (result['success'] == true && result['data'] != null) {
        setState(() {
          _currentUsername = result['data'].username;
        });
      }
    } catch (e) {
      print('Error loading current user: $e');
    }
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _loadFriendsSection() async {
    await Future.wait([
      _loadFriends(),
      _loadFriendRequests(),
    ]);
  }

  Future<void> _loadFriends() async {
    setState(() {
      _isLoadingFriends = true;
    });

    try {
      final result = await ApiService.getFriends();
      if (result['success'] == true) {
        setState(() {
          _friends = result['results'] ?? [];
          _isLoadingFriends = false;
        });
      } else {
        setState(() {
          _isLoadingFriends = false;
        });
      }
    } catch (e) {
      setState(() {
        _isLoadingFriends = false;
      });
    }
  }

  Future<void> _loadFriendRequests() async {
    setState(() {
      _isLoadingRequests = true;
    });

    try {
      final result = await ApiService.getFriendRequests();
      if (result['success'] == true) {
        setState(() {
          _friendRequests = result['results'] ?? [];
          _isLoadingRequests = false;
        });
      } else {
        setState(() {
          _isLoadingRequests = false;
        });
      }
    } catch (e) {
      setState(() {
        _isLoadingRequests = false;
      });
    }
  }

  Future<void> _searchUser(String query) async {
    final trimmedQuery = query.trim();
    if (trimmedQuery.isEmpty || trimmedQuery.length < 2) {
      setState(() {
        _searchResults = [];
        _showSearchResults = false;
      });
      return;
    }

    setState(() {
      _isSearching = true;
      _showSearchResults = true;
    });

    try {
      print('=== _searchUser called with query: "$trimmedQuery" ===');
      final result = await ApiService.searchUsers(trimmedQuery);
      print('_searchUser result success: ${result['success']}'); // Debug
      print('_searchUser result keys: ${result.keys}'); // Debug
      
      if (result['success'] == true) {
        List<User> users = [];
        final results = result['results'];
        
        print('Results type: ${results.runtimeType}'); // Debug
        print('Results is null: ${results == null}'); // Debug
        print('Results: $results'); // Debug
        
        if (results != null) {
          if (results is List<User>) {
            // Zaten User listesi
            users = results;
            print('Results is List<User>, count: ${users.length}');
          } else if (results is List) {
            // List ama User değil, parse et
            print('Results is List but not List<User>, length: ${results.length}');
            users = results
                .whereType<Map<String, dynamic>>()
                .map((json) {
                  try {
                    print('Parsing user json: $json');
                    final user = User.fromJson(json);
                    print('Successfully parsed user: ${user.username}');
                    return user;
                  } catch (e, stackTrace) {
                    print('Error parsing user in _searchUser: $e');
                    print('Stack: $stackTrace');
                    print('JSON: $json');
                    return null;
                  }
                })
                .whereType<User>()
                .toList();
            print('After parsing, users count: ${users.length}');
          } else {
            print('Results is not a List: ${results.runtimeType}');
          }
        } else {
          print('Results is null!');
        }
        
        print('Final parsed users count: ${users.length}'); // Debug
        print('Setting state with ${users.length} users'); // Debug
        
        if (mounted) {
          setState(() {
            _searchResults = users;
            _isSearching = false;
            _showSearchResults = true; // Sonuçları göster
          });
          print('State updated, _searchResults.length: ${_searchResults.length}');
        }
      } else {
        print('Search failed: ${result['message']}'); // Debug
        if (mounted) {
          setState(() {
            _searchResults = [];
            _isSearching = false;
            _showSearchResults = true; // Hata durumunda da göster
          });
        }
      }
    } catch (e, stackTrace) {
      print('Arama exception: $e'); // Debug
      print('Stack trace: $stackTrace'); // Debug
      if (mounted) {
        setState(() {
          _searchResults = [];
          _isSearching = false;
          _showSearchResults = true; // Hata durumunda da göster
        });
      }
    }
  }

  Future<void> _sendFriendRequest(String username) async {
    try {
      final result = await ApiService.sendFriendRequest(username);

      if (result['success'] == true) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(result['message'] ?? 'Arkadaşlık isteği gönderildi'),
            backgroundColor: Colors.green,
          ),
        );
        _searchController.clear();
        setState(() {
          _searchResults = [];
          _showSearchResults = false;
        });
        await _loadFriendRequests();
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(result['message'] ?? 'İstek gönderilemedi'),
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
    }
  }

  Future<void> _acceptRequest(int requestId) async {
    try {
      final result = await ApiService.acceptFriendRequest(requestId);
      if (result['success'] == true) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(result['message'] ?? 'Arkadaşlık isteği kabul edildi'),
            backgroundColor: Colors.green,
          ),
        );
        await _loadFriendsSection();
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(result['message'] ?? 'İstek kabul edilemedi'),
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
    }
  }

  Future<void> _rejectRequest(int requestId) async {
    try {
      final result = await ApiService.rejectFriendRequest(requestId);
      if (result['success'] == true) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(result['message'] ?? 'Arkadaşlık isteği reddedildi'),
            backgroundColor: Colors.green,
          ),
        );
        await _loadFriendRequests();
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(result['message'] ?? 'İstek reddedilemedi'),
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
    }
  }

  Future<void> _removeFriend(int friendshipId) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Arkadaşlığı Kaldır'),
        content: const Text('Bu kişiyi arkadaş listenizden kaldırmak istediğinize emin misiniz?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('İptal'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Kaldır', style: TextStyle(color: Colors.red)),
          ),
        ],
      ),
    );

    if (confirmed != true) return;

    try {
      final result = await ApiService.removeFriend(friendshipId);
      if (result['success'] == true) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(result['message'] ?? 'Arkadaşlık kaldırıldı'),
            backgroundColor: Colors.green,
          ),
        );
        await _loadFriends();
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(result['message'] ?? 'Arkadaşlık kaldırılamadı'),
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
    }
  }


  @override
  Widget build(BuildContext context) {
    if (!AuthService.isLoggedIn) {
      return Scaffold(
        appBar: AppBar(
          title: const Text(
            "Arkadaşlarım",
            style: TextStyle(color: Colors.black, fontWeight: FontWeight.bold),
          ),
          backgroundColor: Colors.white,
          elevation: 0,
          iconTheme: const IconThemeData(color: Colors.black),
          centerTitle: true,
        ),
        body: const Center(
          child: Text("Arkadaş eklemek için giriş yapmalısınız"),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text(
          "Arkadaşlarım",
          style: TextStyle(color: Colors.black, fontWeight: FontWeight.bold),
        ),
        backgroundColor: Colors.white,
        elevation: 0,
        iconTheme: const IconThemeData(color: Colors.black),
        centerTitle: true,
      ),
      body: RefreshIndicator(
          onRefresh: _loadFriendsSection,
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.all(20.0),
            child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Kullanıcı Arama
              const Text(
                "👥 Arkadaşlarım",
                style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 5),
              const Text(
                "Arkadaşlarınızı yönetin ve yeni arkadaşlar ekleyin",
                style: TextStyle(fontSize: 14, color: Colors.grey),
              ),
              const SizedBox(height: 20),
              
              // Arama Kutusu
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  TextField(
                    controller: _searchController,
                    onChanged: (value) {
                      setState(() {});
                      Future.delayed(const Duration(milliseconds: 500), () {
                        if (_searchController.text.trim() == value.trim()) {
                          _searchUser(value);
                        }
                      });
                    },
                    onSubmitted: (value) {
                      _searchUser(value);
                    },
                    onTap: () {
                      setState(() {
                        _showSearchResults = true;
                      });
                    },
                    decoration: InputDecoration(
                      hintText: "Kullanıcı adı veya isim ara...",
                      prefixIcon: const Icon(Icons.search),
                      suffixIcon: _searchController.text.isNotEmpty
                          ? IconButton(
                              icon: const Icon(Icons.clear),
                              onPressed: () {
                                _searchController.clear();
                                setState(() {
                                  _searchResults = [];
                                  _showSearchResults = false;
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
                  ),
                  
                  // Arama Sonuçları Dropdown
                  if (_showSearchResults && _searchController.text.isNotEmpty)
                    Container(
                      margin: const EdgeInsets.only(top: 5),
                      constraints: const BoxConstraints(maxHeight: 300),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(10),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withOpacity(0.1),
                            blurRadius: 4,
                            offset: const Offset(0, 2),
                          ),
                        ],
                      ),
                      child: _isSearching
                          ? const Padding(
                              padding: EdgeInsets.all(20.0),
                              child: Center(child: CircularProgressIndicator()),
                            )
                          : _searchResults.isEmpty
                              ? const Padding(
                                  padding: EdgeInsets.all(20.0),
                                  child: Center(
                                    child: Text(
                                      "Kullanıcı bulunamadı",
                                      style: TextStyle(color: Colors.grey),
                                    ),
                                  ),
                                )
                              : ListView.builder(
                                  shrinkWrap: true,
                                  itemCount: _searchResults.length,
                                  itemBuilder: (context, index) {
                                    final user = _searchResults[index];
                                    return ListTile(
                                      leading: CircleAvatar(
                                        backgroundColor: Colors.blue[100],
                                        child: Text(
                                          user.username.isNotEmpty
                                              ? user.username[0].toUpperCase()
                                              : 'U',
                                          style: const TextStyle(
                                            color: Colors.blue,
                                            fontWeight: FontWeight.bold,
                                          ),
                                        ),
                                      ),
                                      title: Text(
                                        user.fullName,
                                        style: const TextStyle(
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                      subtitle: Text('@${user.username}'),
                                      trailing: ElevatedButton.icon(
                                        onPressed: () => _sendFriendRequest(user.username),
                                        icon: const Icon(Icons.person_add, size: 18),
                                        label: const Text('İstek Gönder'),
                                        style: ElevatedButton.styleFrom(
                                          backgroundColor: Colors.blue,
                                          foregroundColor: Colors.white,
                                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                                        ),
                                      ),
                                    );
                                  },
                                ),
                    ),
                ],
              ),
              
              const SizedBox(height: 30),
              
              // Gelen İstekler
              const Text(
                "📬 Gelen Arkadaşlık İstekleri",
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 10),
              _isLoadingRequests
                  ? const Center(child: CircularProgressIndicator())
                  : _friendRequests.isEmpty
                      ? const Padding(
                          padding: EdgeInsets.all(20.0),
                          child: Center(
                            child: Text(
                              "Henüz gelen arkadaşlık isteğiniz yok.",
                              style: TextStyle(color: Colors.grey),
                            ),
                          ),
                        )
                      : ListView.builder(
                          shrinkWrap: true,
                          physics: const NeverScrollableScrollPhysics(),
                          itemCount: _friendRequests.length,
                          itemBuilder: (context, index) {
                            final request = _friendRequests[index];
                            final requester = request['requester'];
                            final requesterUsername = request['requester_username'] ?? '';
                            String fullName = requesterUsername;
                            
                            if (requester != null && requester is Map) {
                              final firstName = requester['first_name'];
                              final lastName = requester['last_name'];
                              if (firstName != null && lastName != null) {
                                fullName = '$firstName $lastName';
                              } else if (firstName != null) {
                                fullName = firstName;
                              }
                            }
                            
                            return Card(
                              margin: const EdgeInsets.only(bottom: 10),
                              child: ListTile(
                                leading: CircleAvatar(
                                  backgroundColor: Colors.blue[100],
                                  child: Text(
                                    requesterUsername.isNotEmpty
                                        ? requesterUsername[0].toUpperCase()
                                        : 'U',
                                    style: const TextStyle(
                                      color: Colors.blue,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                                title: Text(
                                  fullName,
                                  style: const TextStyle(fontWeight: FontWeight.bold),
                                ),
                                subtitle: Text('@$requesterUsername'),
                                trailing: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    IconButton(
                                      icon: const Icon(Icons.check, color: Colors.green),
                                      onPressed: () => _acceptRequest(request['id']),
                                      tooltip: 'Kabul Et',
                                    ),
                                    IconButton(
                                      icon: const Icon(Icons.close, color: Colors.red),
                                      onPressed: () => _rejectRequest(request['id']),
                                      tooltip: 'Reddet',
                                    ),
                                  ],
                                ),
                              ),
                            );
                          },
                        ),
              
              const SizedBox(height: 30),
              
              // Arkadaş Listesi
              const Text(
                "✅ Arkadaşlarım",
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 10),
              _isLoadingFriends
                  ? const Center(child: CircularProgressIndicator())
                  : _friends.isEmpty
                      ? const Padding(
                          padding: EdgeInsets.all(20.0),
                          child: Center(
                            child: Text(
                              "Henüz arkadaşınız yok. Yukarıdan kullanıcı arayarak arkadaş ekleyebilirsiniz.",
                              style: TextStyle(color: Colors.grey),
                              textAlign: TextAlign.center,
                            ),
                          ),
                        )
                      : ListView.builder(
                          shrinkWrap: true,
                          physics: const NeverScrollableScrollPhysics(),
                          itemCount: _friends.length,
                          itemBuilder: (context, index) {
                            final friendship = _friends[index];
                            
                            final requester = friendship['requester'];
                            final receiver = friendship['receiver'];
                            final requesterUsername = friendship['requester_username'] ?? '';
                            final receiverUsername = friendship['receiver_username'] ?? '';
                            
                            // Hangi user'ın friend olduğunu belirle (current user değil)
                            dynamic friendData;
                            String friendUsername;
                            
                            // Current user'ı kontrol et
                            if (_currentUsername != null) {
                              if (requesterUsername == _currentUsername) {
                                // Current user requester, friend is receiver
                                friendData = receiver;
                                friendUsername = receiverUsername;
                              } else {
                                // Current user receiver, friend is requester
                                friendData = requester;
                                friendUsername = requesterUsername;
                              }
                            } else {
                              // Fallback: receiver'ı göster
                              friendData = receiver;
                              friendUsername = receiverUsername;
                            }
                            
                            String fullName = friendUsername;
                            if (friendData != null && friendData is Map) {
                              final firstName = friendData['first_name'];
                              final lastName = friendData['last_name'];
                              if (firstName != null && lastName != null) {
                                fullName = '$firstName $lastName';
                              } else if (firstName != null) {
                                fullName = firstName;
                              }
                            }
                            
                            return Card(
                              margin: const EdgeInsets.only(bottom: 10),
                              child: ListTile(
                                leading: CircleAvatar(
                                  backgroundColor: Colors.blue[100],
                                  child: Text(
                                    friendUsername.isNotEmpty
                                        ? friendUsername[0].toUpperCase()
                                        : 'U',
                                    style: const TextStyle(
                                      color: Colors.blue,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                                title: Text(
                                  fullName,
                                  style: const TextStyle(fontWeight: FontWeight.bold),
                                ),
                                subtitle: Text('@$friendUsername'),
                                trailing: IconButton(
                                  icon: const Icon(Icons.delete, color: Colors.red),
                                  onPressed: () => _removeFriend(friendship['id']),
                                  tooltip: 'Arkadaşlığı Kaldır',
                                ),
                              ),
                            );
                          },
                        ),
            ],
            ),
          ),
        ),
    );
  }
}
