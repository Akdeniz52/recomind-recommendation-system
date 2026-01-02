let currentMoviePage = 1;
let currentTVPage = 1;
let currentMovieGenre = null;
let currentTVGenre = null;
let moviePagination = { count: 0, next: null, previous: null };
let tvPagination = { count: 0, next: null, previous: null };

const genreTranslations = {
    movie: {
        'Action': 'Aksiyon',
        'Adventure': 'Macera',
        'Animation': 'Animasyon',
        'Comedy': 'Komedi',
        'Crime': 'Suç',
        'Drama': 'Drama',
        'Family': 'Aile',
        'Fantasy': 'Fantastik',
        'History': 'Tarih',
        'Horror': 'Korku',
        'Music': 'Müzik',
        'Mystery': 'Gizem',
        'Romance': 'Romantik',
        'Science Fiction': 'Bilim Kurgu',
        'Thriller': 'Gerilim',
        'War': 'Savaş',
        'Western': 'Batı'
    },
    tv: {
        'Action & Adventure': 'Aksiyon & Macera',
        'Animation': 'Animasyon',
        'Comedy': 'Komedi',
        'Crime': 'Suç',
        'Documentary': 'Belgesel',
        'Drama': 'Drama',
        'Family': 'Aile',
        'Kids': 'Çocuk',
        'Mystery': 'Gizem',
        'News': 'Haber',
        'Reality': 'Reality',
        'Sci-Fi & Fantasy': 'Bilim Kurgu & Fantastik',
        'Soap': 'Pembe Dizi',
        'Talk': 'Talk Show',
        'War & Politics': 'Savaş & Politika',
        'Western': 'Batı'
    }
};

function translateGenre(genre, contentType) {
    const translations = genreTranslations[contentType] || genreTranslations.movie;
    return translations[genre] || genre;
}

async function loadGenreDropdown(contentType, selectId) {
    try {
        const response = await MoviesAPI.getGenres(contentType);
        const genres = response.genres || [];
        
        const selectElement = document.getElementById(selectId);
        if (!selectElement) return;
        
        selectElement.innerHTML = '<option value="">Tüm Türler</option>';
        
        genres.forEach(genre => {
            const option = document.createElement('option');
            option.value = genre;
            option.textContent = translateGenre(genre, contentType);
            selectElement.appendChild(option);
        });
    } catch (error) {
        console.error('Genre dropdown yüklenirken hata:', error);
    }
}

async function loadMovies(page = 1) {
    try {
        currentMoviePage = page;
        currentMovieGenre = null;
        
        const response = await MoviesAPI.getMovies(page);
        const movies = response.results || response;
        
        if (response.count !== undefined) {
            moviePagination = {
                count: response.count,
                next: response.next,
                previous: response.previous
            };
        }
        
        displayContentGrid('moviesList', movies);
        renderPagination('movie', moviePagination, currentMoviePage);
        await loadGenreDropdown('movie', 'genreFilter');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
        showNotification('Filmler yüklenirken hata oluştu', 'error');
    }
}

async function loadTVShows(page = 1) {
    try {
        currentTVPage = page;
        currentTVGenre = null;
        
        const response = await MoviesAPI.getTVShows(page);
        const shows = response.results || response;
        
        if (response.count !== undefined) {
            tvPagination = {
                count: response.count,
                next: response.next,
                previous: response.previous
            };
        }
        
        displayContentGrid('tvList', shows);
        renderPagination('tv', tvPagination, currentTVPage);
        await loadGenreDropdown('tv', 'tvGenreFilter');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
        showNotification('Diziler yüklenirken hata oluştu', 'error');
    }
}

async function loadHomeCategories() {
    try {
        const [moviesResponse, tvResponse] = await Promise.all([
            MoviesAPI.getMovies(1),
            MoviesAPI.getTVShows(1)
        ]);

        const movies = (moviesResponse.results || moviesResponse || []);
        const tvShows = (tvResponse.results || tvResponse || []);

        const movieArray = Array.isArray(movies) ? movies : [];
        renderCategoryMosaic('moviesMosaic', movieArray.slice(0, 24));
        
        const tvArray = Array.isArray(tvShows) ? tvShows : [];
        renderCategoryMosaic('tvMosaic', tvArray.slice(0, 24));
        
        try {
            const booksResponse = await BooksAPI.getBooks(1);
            const books = (booksResponse.results || booksResponse || []);
            const booksArray = Array.isArray(books) ? books : [];
            renderCategoryMosaic('booksMosaic', booksArray.slice(0, 24));
        } catch (error) {
            console.error('Kitaplar yüklenirken hata:', error);
            renderCategoryMosaic('booksMosaic', []);
        }
    } catch (error) {
        console.error('Kategoriler yüklenirken hata:', error);
    }
}

function renderCategoryMosaic(containerId, items) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (!items || items.length === 0) {
        container.innerHTML = '';
        container.style.background = 'linear-gradient(135deg, #6c757d 0%, #495057 100%)';
        return;
    }

    let filteredItems = items;
    if (containerId === 'booksMosaic') {
        filteredItems = items.filter(item => item.cover_url && item.cover_url.trim() !== '');
    }

    if (!filteredItems || filteredItems.length === 0) {
        container.innerHTML = '';
        container.style.background = 'linear-gradient(135deg, #6c757d 0%, #495057 100%)';
        return;
    }

    const thumbnails = filteredItems.slice(0, 24);
    let html = '';

    thumbnails.forEach(item => {
        const isBook = containerId === 'booksMosaic';
        const imageUrl = item.cover_url || item.image_url || (isBook ? 'assets/images/book-placeholder.png' : 'https://via.placeholder.com/150x225?text=No+Image');
        const fallbackUrl = isBook ? 'assets/images/book-placeholder.png' : 'https://via.placeholder.com/150x225?text=No+Image';
        html += `<img src="${imageUrl}" alt="${escapeHtml(item.title || '')}" class="mosaic-thumb" onerror="this.src='${fallbackUrl}'">`;
    });

    container.innerHTML = html;
}

async function filterByGenre(type, page = 1) {
    try {
        const selectElement = type === 'movie' ? 
            document.getElementById('genreFilter') : 
            document.getElementById('tvGenreFilter');
        const genre = selectElement.value;

        if (page === 1) {
            if (type === 'movie') {
                currentMoviePage = 1;
                currentMovieGenre = genre || null;
            } else {
                currentTVPage = 1;
                currentTVGenre = genre || null;
            }
        }

        if (!genre) {
            if (type === 'movie') {
                await loadMovies(page);
            } else {
                await loadTVShows(page);
            }
            return;
        }

        let results;
        if (type === 'movie') {
            currentMoviePage = page;
            currentMovieGenre = genre;
            results = await MoviesAPI.getMoviesByGenre([genre], page);
        } else {
            currentTVPage = page;
            currentTVGenre = genre;
            results = await MoviesAPI.getTVShowsByGenre([genre], page);
        }

        if (results.count !== undefined) {
            if (type === 'movie') {
                moviePagination = {
                    count: results.count,
                    next: results.next,
                    previous: results.previous
                };
            } else {
                tvPagination = {
                    count: results.count,
                    next: results.next,
                    previous: results.previous
                };
            }
        }

        const containerId = type === 'movie' ? 'moviesList' : 'tvList';
        displayContentGrid(containerId, results.results || results);
        renderPagination(type, type === 'movie' ? moviePagination : tvPagination, page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
        showNotification('Filtreleme sırasında hata oluştu', 'error');
    }
}

async function goToPage(type, page) {
    if (page < 1) return;
    
    if (type === 'movie') {
        if (currentMovieGenre) {
            await filterByGenre('movie', page);
        } else {
            await loadMovies(page);
        }
    } else if (type === 'tv') {
        if (currentTVGenre) {
            await filterByGenre('tv', page);
        } else {
            await loadTVShows(page);
        }
    } else if (type === 'book') {
        if (currentBookCategory) {
            await filterByCategory('book', page);
        } else {
            await loadBooks(page);
        }
    }
}

