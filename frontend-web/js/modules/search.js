let selectedContentType = 'all';
let searchTimeout = null;

function setupContentTypeToggle() {
    const toggleButtons = document.querySelectorAll('.content-type-btn');
    
    toggleButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            toggleButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            selectedContentType = btn.dataset.type;
            
            const searchInput = document.getElementById('navbarSearchInput');
            if (searchInput && searchInput.value.trim().length >= 2) {
                performNavbarSearch(searchInput.value.trim());
            }
        });
    });
}

async function performNavbarSearch(query) {
    const resultsContainer = document.getElementById('navbarSearchResults');
    if (!resultsContainer) return;
    
    if (!query || query.trim().length < 2) {
        resultsContainer.classList.remove('active');
        return;
    }
    
    resultsContainer.classList.add('active');
    resultsContainer.innerHTML = '<div class="search-loading">Aranıyor...</div>';
    
    try {
        const contentType = selectedContentType === 'all' ? null : selectedContentType;
        const results = await MoviesAPI.search(query.trim(), contentType);
        
        let items = [];
        if (results && results.results && Array.isArray(results.results)) {
            items = results.results;
        } else if (Array.isArray(results)) {
            items = results;
        }
        
        if (items.length === 0) {
            resultsContainer.innerHTML = '<div class="search-no-results">Sonuç bulunamadı</div>';
            return;
        }
        
        const displayItems = items.slice(0, 5);
        resultsContainer.innerHTML = displayItems.map(item => {
            const data = item.data || item;
            const type = item.type || (data.content_type ? 'content' : (data.book_id ? 'book' : 'content'));
            const isBook = type === 'book';
            const id = isBook ? data.book_id : data.tmdb_id;
            const imageUrl = isBook ? (data.cover_url || 'assets/images/book-placeholder.png') : (data.image_url || 'https://via.placeholder.com/50x75');
            const fallbackUrl = isBook ? 'assets/images/book-placeholder.png' : 'https://via.placeholder.com/50x75';
            const year = isBook ? data.year : data.release_year;
            const rating = isBook ? data.average_rating : data.rating;
            const typeLabel = isBook ? 'Kitap' : (data.content_type === 'tv' ? 'Dizi' : 'Film');
            const onClick = isBook ? `viewBookDetail(${JSON.stringify(id)})` : `viewDetail(${JSON.stringify(id)})`;
            
            return `
                <div class="search-result-item" onclick='${onClick}; closeNavbarSearch();'>
                    <img 
                        src="${imageUrl}" 
                        alt="${escapeHtml(data.title || '')}"
                        class="search-result-image"
                        onerror="this.src='${fallbackUrl}'"
                    >
                    <div class="search-result-info">
                        <div class="search-result-title">${escapeHtml(data.title || 'Başlık yok')}</div>
                        <div class="search-result-meta">
                            <span>${year || 'N/A'}</span>
                            ${!isBook ? `<span>•</span><span>⭐ ${rating ? rating.toFixed(1) : 'N/A'}</span>` : ''}
                            <span>•</span>
                            <span>${typeLabel}</span>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
        
        if (items.length > 5) {
            const safeQuery = JSON.stringify(query.trim());
            resultsContainer.innerHTML += `
                <div class="search-result-item" style="justify-content: center; font-weight: 600; color: var(--primary-color);" onclick="showAllSearchResults(${safeQuery}); closeNavbarSearch();">
                    ${items.length - 5} sonuç daha... Tümünü Gör
                </div>
            `;
        }
    } catch (error) {
        console.error('Arama hatası:', error);
        resultsContainer.innerHTML = '<div class="search-no-results">Arama yapılırken bir hata oluştu</div>';
    }
}

function closeNavbarSearch() {
    const resultsContainer = document.getElementById('navbarSearchResults');
    if (resultsContainer) {
        resultsContainer.classList.remove('active');
    }
}

function showAllSearchResults(query) {
    const newHash = `#/search?q=${encodeURIComponent(query)}`;
    const currentHash = window.location.hash || '#/';
    if (currentHash !== newHash) {
        if (typeof isUpdatingHash !== 'undefined') {
            isUpdatingHash = true;
        }
        window.location.hash = newHash;
    } else {
        const titleElement = document.getElementById('searchResultsTitle');
        if (titleElement) {
            const contentTypeLabel = selectedContentType === 'movie' ? 'Film' : 
                                     selectedContentType === 'tv' ? 'Dizi' :
                                     selectedContentType === 'book' ? 'Kitap' : 'Film, Dizi & Kitap';
            titleElement.textContent = `"${query}" için ${contentTypeLabel} Sonuçları`;
        }
        performFullSearch(query);
    }
}

async function performFullSearch(query) {
    const container = document.getElementById('searchResultsList');
    if (!container) return;
    
    container.innerHTML = '<p class="no-data">Aranıyor...</p>';
    
    try {
        const contentType = selectedContentType === 'all' ? null : selectedContentType;
        const results = await MoviesAPI.search(query, contentType);
        
        let items = [];
        if (results && results.results && Array.isArray(results.results)) {
            items = results.results.map(item => {
                const data = item.data || item;
                if (!data.content_type && !data.book_id) {
                    data.content_type = item.type === 'book' ? 'book' : (data.content_type || 'movie');
                }
                return data;
            });
        } else if (Array.isArray(results)) {
            items = results;
        }
        
        if (items.length > 0 && TokenManager.isAuthenticated()) {
            try {
                const bookItems = items.filter(item => item.book_id);
                if (bookItems.length > 0) {
                    const favoritesResponse = await BookFavoritesAPI.getBookFavorites();
                    const favoriteBooks = (favoritesResponse.results || []).map(fav => fav.book_detail || fav.book);
                    const favoriteBookIds = new Set(favoriteBooks.map(book => book.book_id || book));
                    bookItems.forEach(book => {
                        book.is_favorite = favoriteBookIds.has(book.book_id);
                    });
                }
            } catch (error) {
                console.error('Arama sonuçlarında favori durumları yüklenirken hata:', error);
            }
        }
        
        if (items.length === 0) {
            container.innerHTML = '<p class="no-data">Sonuç bulunamadı</p>';
        } else {
            displayContentGrid('searchResultsList', items);
        }
    } catch (error) {
        console.error('Arama hatası:', error);
        container.innerHTML = '<p class="no-data">Arama yapılırken bir hata oluştu</p>';
    }
}

function setupSearchEventListeners() {
    const navbarSearchInput = document.getElementById('navbarSearchInput');
    const navbarSearchButton = document.getElementById('navbarSearchButton');
    
    if (navbarSearchInput) {
        navbarSearchInput.addEventListener('input', (e) => {
            clearTimeout(searchTimeout);
            const query = e.target.value.trim();
            
            if (query.length >= 2) {
                searchTimeout = setTimeout(() => {
                    performNavbarSearch(query);
                }, 500);
            } else {
                const resultsContainer = document.getElementById('navbarSearchResults');
                if (resultsContainer) {
                    resultsContainer.classList.remove('active');
                }
            }
        });
        
        navbarSearchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const query = e.target.value.trim();
                if (query.length >= 2) {
                    showAllSearchResults(query);
                    closeNavbarSearch();
                }
            }
        });
        
        if (!document._navbarSearchClickHandler) {
            document.addEventListener('click', (e) => {
                const searchWrapper = document.querySelector('.search-wrapper');
                const resultsContainer = document.getElementById('navbarSearchResults');
                
                if (searchWrapper && searchWrapper.contains(e.target)) {
                    return;
                }
                
                if (resultsContainer && resultsContainer.contains(e.target)) {
                    return;
                }
                
                if (resultsContainer && resultsContainer.classList.contains('active')) {
                    closeNavbarSearch();
                }
            }, true);
            document._navbarSearchClickHandler = true;
        }
    }
    
    if (navbarSearchButton) {
        navbarSearchButton.addEventListener('click', () => {
            const query = navbarSearchInput.value.trim();
            if (query.length >= 2) {
                showAllSearchResults(query);
                closeNavbarSearch();
            }
        });
    }
}

