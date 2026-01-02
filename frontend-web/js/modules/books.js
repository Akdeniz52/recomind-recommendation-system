let currentBookPage = 1;
let currentBookCategory = null;
let bookPagination = { count: 0, next: null, previous: null };

const categoryTranslations = {
    'Fiction': 'Kurgu',
    'Non-Fiction': 'Kurgu Dışı',
    'Science Fiction': 'Bilim Kurgu',
    'Fantasy': 'Fantastik',
    'Mystery': 'Gizem',
    'Romance': 'Romantik',
    'Thriller': 'Gerilim',
    'Horror': 'Korku',
    'Biography': 'Biyografi',
    'History': 'Tarih',
    'Philosophy': 'Felsefe',
    'Psychology': 'Psikoloji',
    'Self-Help': 'Kişisel Gelişim',
    'Business': 'İş',
    'Science': 'Bilim',
    'Technology': 'Teknoloji',
    'Art': 'Sanat',
    'Poetry': 'Şiir',
    'Drama': 'Drama',
    'Comedy': 'Komedi'
};

function translateCategory(category) {
    return categoryTranslations[category] || category;
}

function formatCategories(categories, maxToShow = 3) {
    if (!categories) return "";
    
    if (typeof categories === "string") {
        try {
            categories = JSON.parse(categories.replace(/'/g, '"'));
        } catch {
            categories = categories.split(",").map(c => c.trim());
        }
    }
    
    if (!Array.isArray(categories)) return "";
    
    let html = "";
    const categoriesToShow = (maxToShow === null || maxToShow === undefined) 
        ? categories 
        : categories.slice(0, maxToShow);
    
    categoriesToShow.forEach(c => {
        const translatedCategory = translateCategory(c);
        html += `<span class="genre-badge">${translatedCategory}</span>`;
    });
    
    if (maxToShow !== null && maxToShow !== undefined && categories.length > maxToShow) {
        html += `<span class="genre-badge extra">+${categories.length - maxToShow}</span>`;
    }
    
    return html;
}

function formatAuthors(authors) {
    if (!authors) return "";
    
    if (typeof authors === "string") {
        try {
            authors = JSON.parse(authors.replace(/'/g, '"'));
        } catch {
            authors = authors.split(",").map(a => a.trim());
        }
    }
    
    if (!Array.isArray(authors)) {
        if (typeof authors === "string") {
            authors = authors.split(",").map(a => a.trim()).filter(a => a);
        } else {
            return "";
        }
    }
    
    if (authors.length === 0) return "";
    
    const displayAuthors = authors.slice(0, 2);
    let html = displayAuthors.map(a => escapeHtml(a)).join(", ");
    if (authors.length > 2) {
        html += ` <span style="color: var(--text-secondary);">+${authors.length - 2}</span>`;
    }
    
    return html;
}

async function loadBooks(page = 1) {
    try {
        currentBookPage = page;
        currentBookCategory = null;
        
        const response = await BooksAPI.getBooks(page);
        const books = response.results || response;
        
        if (response.count !== undefined) {
            bookPagination = {
                count: response.count,
                next: response.next,
                previous: response.previous
            };
        }
        
        if (TokenManager.isAuthenticated()) {
            try {
                const favoritesResponse = await BookFavoritesAPI.getBookFavorites();
                const favoriteBooks = (favoritesResponse.results || []).map(fav => fav.book_detail || fav.book);
                const favoriteBookIds = new Set(favoriteBooks.map(book => book.book_id || book));
                books.forEach(book => {
                    book.is_favorite = favoriteBookIds.has(book.book_id);
                });
            } catch (error) {
                console.error('Favori durumları yüklenirken hata:', error);
                // Hata durumunda devam et, sadece favori durumları olmayacak
            }
        }
        
        displayContentGrid('booksList', books);
        renderPagination('book', bookPagination, currentBookPage);
        await loadBookCategories();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
        showNotification('Kitaplar yüklenirken hata oluştu', 'error');
    }
}

async function loadBookCategories() {
    try {
        const response = await BooksAPI.getBookCategories();
        const categories = response.categories || [];
        
        const selectElement = document.getElementById('categoryFilter');
        if (!selectElement) return;
        
        selectElement.innerHTML = '<option value="">Tüm Kategoriler</option>';
        
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = translateCategory(category);
            selectElement.appendChild(option);
        });
    } catch (error) {
        console.error('Kategori dropdown yüklenirken hata:', error);
    }
}

async function filterByCategory(type, page = 1) {
    try {
        const selectElement = document.getElementById('categoryFilter');
        const category = selectElement.value;
        
        if (page === 1) {
            currentBookPage = 1;
            currentBookCategory = category || null;
        }
        
        if (!category) {
            await loadBooks(page);
            return;
        }
        
        currentBookPage = page;
        currentBookCategory = category;
        const results = await BooksAPI.getBooksByCategory([category], page);
        const books = results.results || results;
        
        if (results.count !== undefined) {
            bookPagination = {
                count: results.count,
                next: results.next,
                previous: results.previous
            };
        }
        
        if (TokenManager.isAuthenticated()) {
            try {
                const favoritesResponse = await BookFavoritesAPI.getBookFavorites();
                const favoriteBooks = (favoritesResponse.results || []).map(fav => fav.book_detail || fav.book);
                const favoriteBookIds = new Set(favoriteBooks.map(book => book.book_id || book));
                books.forEach(book => {
                    book.is_favorite = favoriteBookIds.has(book.book_id);
                });
            } catch (error) {
                console.error('Favori durumları yüklenirken hata:', error);
            }
        }
        
        displayContentGrid('booksList', books);
        renderPagination('book', bookPagination, page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
        showNotification('Filtreleme sırasında hata oluştu', 'error');
    }
}

async function viewBookDetail(book_id) {
    try {
        const [detail, reviewsResponse, favoriteStatus] = await Promise.all([
            BooksAPI.getBookDetail(book_id),
            BookReviewsAPI.getBookReviews(book_id).catch(() => []),
            BookFavoritesAPI.isBookFavorite(book_id).catch(() => ({ is_favorite: false }))
        ]);
        
        detail.is_favorite = favoriteStatus ? (favoriteStatus.is_favorite || false) : false;
        
        const reviewList = normalizeReviewsResponse(reviewsResponse);
        currentContentDetail = detail;
        currentReviews = reviewList;
        currentUserReview = getCurrentUserReview(reviewList);
        
        const newHash = `#/detail?book_id=${book_id}&type=book`;
        const currentHash = window.location.hash || '#/';
        if (currentHash !== newHash) {
            if (typeof isUpdatingHash !== 'undefined') {
                isUpdatingHash = true;
            }
            window.location.hash = newHash;
        }
        
        renderBookDetailPage(detail);
        showPage('detailPage', false);
    } catch (error) {
        console.error("Book detail error:", error);
        showNotification('Kitap detay sayfası yüklenirken hata oluştu', 'error');
    }
}

function renderBookDetailPage(book) {
    const container = document.getElementById("detailPage");
    
    const description = book.description_tr || book.description || "Açıklama bulunamadı.";
    const pages = book.pages ? `${book.pages} sayfa` : "";
    const language = book.language ? book.language.toUpperCase() : "";
    const year = book.year || "";
    const authors = formatAuthors(book.authors);
    const safeTitleHtml = escapeHtml(book.title || '');
    
    container.innerHTML = `
        <div class="detail-page">
            <div class="detail-header">
                <a href="#/books" class="btn-back">← Geri</a>
                <div>
                    <h1 class="detail-title">${safeTitleHtml}</h1>
                    ${authors ? `<p class="detail-tagline">${authors}</p>` : ""}
                </div>
            </div>
            
            <div class="detail-body">
                <div class="detail-poster-wrapper">
                    <img class="detail-poster" 
                        src="${book.cover_url || 'assets/images/book-placeholder.png'}"
                        alt="${safeTitleHtml}"
                        onerror="this.src='assets/images/book-placeholder.png'">
                </div>
                
                <div class="detail-info">
                    <p class="detail-meta">
                        Kitap · ${year} 
                        ${pages ? " · " + pages : ""}
                        ${language ? " · " + language : ""}
                    </p>
                    
                    <div class="detail-genres">
                        ${formatCategories(book.categories, null)}
                    </div>
                    
                    <p class="detail-description">${description}</p>
                    
                    <div class="detail-actions">
                        <button class="btn btn-accent" id="detailFavoriteBtn"
                            onclick='quickAddBookFavorite(${JSON.stringify(book.book_id)}, ${JSON.stringify(book.title || '')}, null, true)'>
                            ${book.is_favorite === true ? 'Favoriden Çıkar' : 'Favorilere Ekle'}
                        </button>
                        <button class="btn btn-primary" id="authorsButton"
                            onclick="openAuthorsModal('${book.book_id}')">
                            ✍️ Yazarlar
                        </button>
                    </div>
                    
                    <div class="detail-rating-summary">
                        ${renderRatingSummary(book)}
                    </div>
                </div>
            </div>
            
            <div class="detail-reviews-wrapper">
                <div class="detail-review-column">
                    <div class="detail-review-header">
                        <h2 class="detail-section-title">Yorumunu Bırak</h2>
                        <p class="detail-section-hint">Puanın topluluk ortalamasına katkı sağlar.</p>
                    </div>
                    ${renderBookReviewForm()}
                </div>
                <div class="detail-review-column">
                    <div class="detail-review-header">
                        <h2 class="detail-section-title">Topluluk Yorumları</h2>
                        <span class="review-count">${currentReviews.length} yorum</span>
                    </div>
                    ${renderReviewsSection(currentReviews)}
                </div>
            </div>
        </div>
    `;
}

function renderBookReviewForm() {
    if (!TokenManager.isAuthenticated()) {
        return `
            <div class="review-form locked">
                <p>Yorum yazmak için <button type="button" class="link-button" onclick="openLogin()">giriş yapın</button>.</p>
            </div>
        `;
    }
    
    const ratingValue = currentUserReview ? currentUserReview.rating : 7;
    const commentValue = currentUserReview ? currentUserReview.comment : '';
    const submitLabel = currentUserReview ? 'Yorumu Güncelle' : 'Yorumunu Gönder';
    const deleteButton = currentUserReview
        ? `<button type="button" class="btn btn-secondary" onclick="deleteBookReview()">Yorumu Sil</button>`
        : '';
    
    return `
        <form id="reviewForm" class="review-form" onsubmit="submitBookReview(event)">
            <div class="form-group">
                <label for="reviewRating">Puan (1 - 10)</label>
                <input type="number" id="reviewRating" min="1" max="10" value="${ratingValue}" required />
            </div>
            <div class="form-group">
                <label for="reviewComment">Yorumun (opsiyonel)</label>
                <textarea id="reviewComment" rows="4" placeholder="Düşüncelerini paylaş...">${escapeHtml(commentValue)}</textarea>
            </div>
            <div class="review-form-actions">
                <button type="submit" class="btn btn-accent">${submitLabel}</button>
                ${deleteButton}
            </div>
        </form>
    `;
}

async function submitBookReview(event) {
    event.preventDefault();
    if (!currentContentDetail || !currentContentDetail.book_id) return;
    
    const rating = Number(document.getElementById('reviewRating').value);
    const comment = document.getElementById('reviewComment').value.trim();
    
    if (!rating || rating < 1 || rating > 10) {
        showNotification('Puan 1 ile 10 arasında olmalıdır.', 'error');
        return;
    }
    
    try {
        if (currentUserReview) {
            await BookReviewsAPI.updateBookReview(currentContentDetail.book_id, currentUserReview.id, { rating, comment });
            showNotification('Yorumun güncellendi.', 'success');
        } else {
            await BookReviewsAPI.createBookReview(currentContentDetail.book_id, { rating, comment });
            showNotification('Yorumun kaydedildi.', 'success');
        }
        await refreshCurrentBookDetail();
    } catch (error) {
        showNotification(error.message || 'Yorum kaydedilirken hata oluştu.', 'error');
    }
}

async function deleteBookReview() {
    if (!currentContentDetail || !currentContentDetail.book_id || !currentUserReview) return;
    const confirmed = confirm('Yorumunu silmek istediğine emin misin?');
    if (!confirmed) return;
    
    try {
        await BookReviewsAPI.deleteBookReview(currentContentDetail.book_id, currentUserReview.id);
        showNotification('Yorumun silindi.', 'success');
        await refreshCurrentBookDetail();
    } catch (error) {
        showNotification(error.message || 'Yorum silinirken hata oluştu.', 'error');
    }
}

async function refreshCurrentBookDetail() {
    if (!currentContentDetail || !currentContentDetail.book_id) return;
    await viewBookDetail(currentContentDetail.book_id);
}

