const API_BASE_URL = 'http://localhost:8000';

class TokenManager {
    static getAccessToken() {
        return localStorage.getItem('access_token');
    }

    static getRefreshToken() {
        return localStorage.getItem('refresh_token');
    }

    static setTokens(accessToken, refreshToken) {
        localStorage.setItem('access_token', accessToken);
        localStorage.setItem('refresh_token', refreshToken);
    }

    static clearTokens() {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
    }

    static isAuthenticated() {
        return !!this.getAccessToken();
    }
}

class APIClient {
    static async request(endpoint, options = {}) {
        const url = `${API_BASE_URL}${endpoint}`;
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers,
        };

        const token = TokenManager.getAccessToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        try {
            const response = await fetch(url, {
                ...options,
                headers,
            });

            if (response.status === 401) {
                const currentToken = TokenManager.getAccessToken();
                if (currentToken) {
                    const refreshed = await this.refreshToken();
                    if (refreshed) {
                        return this.request(endpoint, options);
                    } else {
                        TokenManager.clearTokens();
                        if (endpoint.includes('/favorites/') || endpoint.includes('/profile/') || endpoint.includes('/reviews/')) {
                            window.location.href = '#auth';
                            return null;
                        }
                        throw new Error('Unauthorized');
                    }
                } else {
                    if (endpoint.includes('/favorites/') || endpoint.includes('/profile/') || endpoint.includes('/reviews/')) {
                        window.location.href = '#auth';
                        return null;
                    }
                    throw new Error('Unauthorized');
                }
            }
            let data = null;
            const contentType = response.headers.get('content-type') || '';
            if (contentType.includes('application/json')) {
                try {
                    data = await response.json();
                } catch (e) {
                    data = null;
                }
            } else {
                try {
                    data = await response.text();
                } catch (e) {
                    data = null;
                }
            }

            if (!response.ok) {
                if (typeof data === 'string' && data.includes('<!DOCTYPE html>')) {
                    if (data.includes('IntegrityError') && data.includes('username')) {
                        throw new Error(JSON.stringify({ username: ['Bu kullanıcı adı zaten kullanılıyor.'] }));
                    } else if (data.includes('IntegrityError') && data.includes('email')) {
                        throw new Error(JSON.stringify({ email: ['Bu e-posta adresi zaten kullanılıyor.'] }));
                    } else {
                        throw new Error(JSON.stringify({ non_field_errors: ['Kayıt sırasında bir hata oluştu.'] }));
                    }
                }
                
                let errMsg = (data && typeof data === 'object' && (data.detail || data.error)) || data || 'API Hatası';
                
                if (typeof errMsg === 'string') {
                    const errorTranslations = {
                        'Unauthorized': 'Yetkiniz yok. Lütfen giriş yapın.',
                        'Forbidden': 'Bu işlem için yetkiniz yok.',
                        'Not Found': 'İstenen kaynak bulunamadı.',
                        'Bad Request': 'Geçersiz istek. Lütfen bilgilerinizi kontrol edin.',
                        'Internal Server Error': 'Sunucu hatası oluştu. Lütfen daha sonra tekrar deneyin.',
                        'Network Error': 'Ağ hatası oluştu. İnternet bağlantınızı kontrol edin.',
                        'API Error': 'API hatası oluştu. Lütfen daha sonra tekrar deneyin.'
                    };
                    
                    for (const [en, tr] of Object.entries(errorTranslations)) {
                        if (errMsg.includes(en)) {
                            errMsg = tr;
                            break;
                        }
                    }
                }
                
                throw new Error(typeof errMsg === 'object' ? JSON.stringify(errMsg) : errMsg);
            }

            return data;
        } catch (error) {
            console.error('API Hatası:', error);
            
            if (error.message) {
                const errorTranslations = {
                    'Unauthorized': 'Yetkiniz yok. Lütfen giriş yapın.',
                    'Forbidden': 'Bu işlem için yetkiniz yok.',
                    'Not Found': 'İstenen kaynak bulunamadı.',
                    'Bad Request': 'Geçersiz istek. Lütfen bilgilerinizi kontrol edin.',
                    'Internal Server Error': 'Sunucu hatası oluştu. Lütfen daha sonra tekrar deneyin.',
                    'Network Error': 'Ağ hatası oluştu. İnternet bağlantınızı kontrol edin.',
                    'API Error': 'API hatası oluştu. Lütfen daha sonra tekrar deneyin.',
                    'Failed to fetch': 'Bağlantı hatası. İnternet bağlantınızı kontrol edin.',
                    'Network request failed': 'Ağ isteği başarısız. İnternet bağlantınızı kontrol edin.'
                };
                
                for (const [en, tr] of Object.entries(errorTranslations)) {
                    if (error.message.includes(en)) {
                        error.message = error.message.replace(en, tr);
                        break;
                    }
                }
            }
            
            throw error;
        }
    }

    static async get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    }

    static async post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    static async put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    static async patch(endpoint, data) {
        return this.request(endpoint, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    }

    static async delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }

    static async refreshToken() {
        try {
            const refreshToken = TokenManager.getRefreshToken();
            if (!refreshToken) return false;

            const response = await fetch(`${API_BASE_URL}/token/refresh/`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ refresh: refreshToken }),
            });

            if (response.ok) {
                const data = await response.json();
                TokenManager.setTokens(data.access, refreshToken);
                return true;
            }
            return false;
        } catch (error) {
            console.error('Token refresh error:', error);
            return false;
        }
    }
}

class AuthAPI {
    static async register(userData) {
        return APIClient.post('/register/', userData);
    }

    static async login(email, password) {
        return APIClient.post('/login/', { email, password });
    }

    static async getProfile() {
        return APIClient.get('/profile/');
    }

    static async updateProfile(data) {
        return APIClient.patch('/profile/', data);
    }

    static async getMyReviews() {
        return APIClient.get('/profile/my-reviews/');
    }
}

class MoviesAPI {
    static async getMovies(page = 1) {
        return APIClient.get(`/movies/?page=${page}`);
    }

    static async getMoviesByGenre(genres, page = 1) {
        const genreParams = genres.map(g => `genre=${g}`).join('&');
        return APIClient.get(`/movies/by-genre/?${genreParams}&page=${page}`);
    }

    static async getTVShows(page = 1) {
        return APIClient.get(`/tv/?page=${page}`);
    }

    static async getTVShowsByGenre(genres, page = 1) {
        const genreParams = genres.map(g => `genre=${g}`).join('&');
        return APIClient.get(`/tv/by-genre/?${genreParams}&page=${page}`);
    }

    static async getContentDetail(tmdbId) {
        return APIClient.get(`/contents/${tmdbId}/`);
    }

    static async search(query, contentType = null) {
        let url = `/search/?q=${encodeURIComponent(query)}`;
        if (contentType) {
            url += `&content_type=${contentType}`;
        }
        const response = await APIClient.get(url);
        return response;
    }

    static async getGenres(contentType) {
        return APIClient.get(`/genres/?content_type=${contentType}`);
    }

    static async getCast(tmdbId, role = null) {
        let url = `/contents/${tmdbId}/cast/`;
        if (role) {
            url += `?role=${role}`;
        }
        return APIClient.get(url);
    }
}

class FavoritesAPI {
    static async getFavorites() {
        return APIClient.get('/favorites/');
    }

    static async addFavorite(contentId) {
        return APIClient.post('/favorites/', { content: contentId });
    }

    static async removeFavorite(contentId) {
        return APIClient.delete(`/favorites/${contentId}/`);
    }

    static async isFavorite(tmdbId) {
        return APIClient.get(`/contents/${tmdbId}/is-favorite/`);
    }
}

class ReviewsAPI {
    static async getReviews(tmdbId) {
        return APIClient.get(`/contents/${tmdbId}/reviews/`);
    }

    static async createReview(tmdbId, data) {
        return APIClient.post(`/contents/${tmdbId}/reviews/`, data);
    }

    static async updateReview(tmdbId, reviewId, data) {
        return APIClient.patch(`/contents/${tmdbId}/reviews/${reviewId}/`, data);
    }

    static async deleteReview(tmdbId, reviewId) {
        return APIClient.delete(`/contents/${tmdbId}/reviews/${reviewId}/`);
    }
}

class BooksAPI {
    static async getBooks(page = 1) {
        return APIClient.get(`/books/?page=${page}`);
    }

    static async getBooksByCategory(categories, page = 1) {
        const categoryParams = categories.map(c => `category=${encodeURIComponent(c)}`).join('&');
        return APIClient.get(`/books/by-category/?${categoryParams}&page=${page}`);
    }

    static async getBookDetail(bookId) {
        return APIClient.get(`/books/${bookId}/`);
    }

    static async getBookCategories() {
        return APIClient.get('/books/categories/');
    }

    static async getBookAuthors(bookId) {
        return APIClient.get(`/books/${bookId}/authors/`);
    }
}

class BookFavoritesAPI {
    static async getBookFavorites() {
        return APIClient.get('/book-favorites/');
    }

    static async addBookFavorite(bookId) {
        return APIClient.post('/book-favorites/', { book: bookId });
    }

    static async removeBookFavorite(bookId) {
        return APIClient.delete(`/book-favorites/${bookId}/`);
    }

    static async isBookFavorite(bookId) {
        return APIClient.get(`/books/${bookId}/is-favorite/`);
    }
}

class BookReviewsAPI {
    static async getBookReviews(bookId) {
        return APIClient.get(`/books/${bookId}/reviews/`);
    }

    static async createBookReview(bookId, data) {
        return APIClient.post(`/books/${bookId}/reviews/`, data);
    }

    static async updateBookReview(bookId, reviewId, data) {
        return APIClient.patch(`/books/${bookId}/reviews/${reviewId}/`, data);
    }

    static async deleteBookReview(bookId, reviewId) {
        return APIClient.delete(`/books/${bookId}/reviews/${reviewId}/`);
    }
}

class FriendsAPI {
    static async getFriends() {
        return APIClient.get('/friends/');
    }

    static async sendFriendRequest(username) {
        return APIClient.post('/friends/request/', { receiver_username: username });
    }

    static async getFriendRequests() {
        return APIClient.get('/friends/requests/');
    }

    static async acceptFriendRequest(requestId) {
        return APIClient.patch(`/friends/requests/${requestId}/accept/`);
    }

    static async rejectFriendRequest(requestId) {
        return APIClient.patch(`/friends/requests/${requestId}/reject/`);
    }

    static async removeFriend(friendshipId) {
        return APIClient.delete(`/friends/${friendshipId}/`);
    }

    static async searchUsers(query) {
        return APIClient.get(`/users/search/?q=${encodeURIComponent(query)}`);
    }
}

class RecommendationsAPI {
    static async getRecommendations(contentType, genre = null, limit = 30) {
        let url = `/recommendations/${contentType}/?limit=${limit}`;
        if (genre) {
            url += `&genre=${encodeURIComponent(genre)}`;
        }
        return APIClient.get(url);
    }

    static async getMovieRecommendations(genre = null, limit = 30) {
        return this.getRecommendations('movies', genre, limit);
    }

    static async getTVRecommendations(genre = null, limit = 20) {
        return this.getRecommendations('tv', genre, limit);
    }

    static async getBookRecommendations(genre = null, limit = 30) {
        return this.getRecommendations('books', genre, limit);
    }
}