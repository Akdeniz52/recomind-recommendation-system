function displayContentGrid(containerId, contents) {
    const container = document.getElementById(containerId);
    
    if (!container) {
        console.error('❌ Container bulunamadı:', containerId);
        return;
    }

    if (!contents || !Array.isArray(contents) || contents.length === 0) {
        container.innerHTML = '<p class="no-data">Sonuç bulunamadı</p>';
        return;
    }

    console.log('🎨 Grid\'e gösteriliyor:', contents.length, 'öğe');
    container.innerHTML = contents.map(renderContentCard).join('');
}

function renderContentCard(content) {
    const isBook = content.book_id !== undefined;
    const isFavorite = content.is_favorite === true;
    const heartClass = isFavorite ? 'heart-icon filled' : 'heart-icon';
    const buttonText = isFavorite ? 'Çıkar' : 'Ekle';
    
    if (isBook) {
        // Kitap kartı
        const id = content.book_id;
        const imageUrl = content.cover_url || 'assets/images/book-placeholder.png';
        const year = content.year || 'N/A';
        const authors = formatAuthors(content.authors);
        const safeTitle = JSON.stringify(content.title || '').slice(1, -1);
        const safeTitleHtml = escapeHtml(content.title || '');
        
        return `
            <div class="content-card">
                <img class="content-image"
                    src="${imageUrl}"
                    alt="${safeTitleHtml}"
                    onerror="this.src='assets/images/book-placeholder.png'">

                <div class="content-card-body">
                    <h3 class="content-title">${safeTitleHtml}</h3>

                    <div class="content-meta">
                        <span>${year}</span>
                    </div>
                    
                    ${authors ? `<div class="content-authors" style="font-size: 0.85rem; color: var(--text-secondary); margin: 0.5rem 0;">${authors}</div>` : ''}

                    <div class="content-genres">
                        ${formatCategories(content.categories, 3)}
                    </div>

                    <div class="content-footer">
                        <button class="btn btn-primary btn-view"
                            onclick='viewBookDetail(${JSON.stringify(id)})'>
                            Detaylar
                        </button>

                        <button class="btn btn-accent btn-add-favorite"
                            data-book-id="${id}"
                            data-is-favorite="${isFavorite}"
                            onclick='toggleHeartIcon(this); quickAddBookFavorite(${JSON.stringify(id)}, ${JSON.stringify(content.title || '')}, this)'>

                            <svg class="${heartClass}" viewBox="0 0 24 24" fill="${isFavorite ? 'white' : 'none'}"
                                stroke="white" stroke-width="2">
                                <path d="M12 21s-6.716-4.727-10-9.5C-1.333 7.333 1.333 2 6 2c2.53 0 4 2 
                                6 4 2-2 3.47-4 6-4 4.667 0 7.333 5.333 4 9.5
                                C18.716 16.273 12 21 12 21z"/>
                            </svg>

                            ${buttonText}
                        </button>
                    </div>
                </div>
            </div>
        `;
    } else {
        return `
            <div class="content-card">
                <img class="content-image"
                    src="${content.image_url || 'https://via.placeholder.com/200x300'}"
                    alt="${content.title}"
                    onerror="this.src='https://via.placeholder.com/200x300'">

                <div class="content-card-body">
                    
                    <h3 class="content-title">${content.title}</h3>

                    <div class="content-meta">
                        <span>${content.release_year || 'N/A'}</span>
                        <span class="content-rating">⭐ ${content.rating ? content.rating.toFixed(1) : 'N/A'}</span>
                    </div>

                    <div class="content-genres">
                        ${formatGenres(content.genres, content.content_type || 'movie')}
                    </div>

                    <div class="content-footer">
                        <button class="btn btn-primary btn-view"
                            onclick="viewDetail('${content.tmdb_id}')">
                            Detaylar
                        </button>

                        <button class="btn btn-accent btn-add-favorite"
                            data-tmdb-id="${content.tmdb_id}"
                            data-is-favorite="${isFavorite}"
                            onclick="toggleHeartIcon(this); quickAddFavorite('${content.tmdb_id}', '${content.title}', this)">

                            <svg class="${heartClass}" viewBox="0 0 24 24" fill="${isFavorite ? 'white' : 'none'}"
                                stroke="white" stroke-width="2">
                                <path d="M12 21s-6.716-4.727-10-9.5C-1.333 7.333 1.333 2 6 2c2.53 0 4 2 
                                6 4 2-2 3.47-4 6-4 4.667 0 7.333 5.333 4 9.5
                                C18.716 16.273 12 21 12 21z"/>
                            </svg>

                            ${buttonText}
                        </button>
                    </div>
                </div>
            </div>
        `;
    }
}

function formatGenres(genres, contentType = 'movie', maxToShow = 3) {
    if (!genres) return "";

    if (typeof genres === "string") {
        try {
            genres = JSON.parse(genres.replace(/'/g, '"'));
        } catch {
            genres = genres.split(",").map(g => g.trim());
        }
    }

    if (!Array.isArray(genres)) return "";

    let html = "";

    const genresToShow = (maxToShow === null || maxToShow === undefined) 
        ? genres 
        : genres.slice(0, maxToShow);

    genresToShow.forEach(g => {
        const translatedGenre = translateGenre(g, contentType);
        html += `<span class="genre-badge">${translatedGenre}</span>`;
    });

    if (maxToShow !== null && maxToShow !== undefined && genres.length > maxToShow) {
        html += `<span class="genre-badge extra">+${genres.length - maxToShow}</span>`;
    }

    return html;
}

function renderPagination(type, pagination, currentPage) {
    const containerId = type === 'movie' ? 'moviesPagination' : (type === 'tv' ? 'tvPagination' : 'booksPagination');
    const container = document.getElementById(containerId);
    
    if (!container) return;
    
    if (!pagination || pagination.count === 0 || pagination.count <= 20) {
        container.innerHTML = '';
        return;
    }
    
    const totalPages = Math.ceil(pagination.count / 20);
    const hasPrevious = pagination.previous !== null;
    const hasNext = pagination.next !== null;
    
    let html = '<div class="pagination">';
    
    html += `<button class="pagination-btn" ${!hasPrevious ? 'disabled' : ''} onclick="goToPage('${type}', ${currentPage - 1})">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M15 18l-6-6 6-6"/>
        </svg>
        Önceki
    </button>`;
    
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage < maxVisiblePages - 1) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    if (startPage > 1) {
        html += `<button class="pagination-btn" onclick="goToPage('${type}', 1)">1</button>`;
        if (startPage > 2) {
            html += `<span class="pagination-ellipsis">...</span>`;
        }
    }
    
    for (let i = startPage; i <= endPage; i++) {
        html += `<button class="pagination-btn ${i === currentPage ? 'active' : ''}" onclick="goToPage('${type}', ${i})">${i}</button>`;
    }
    
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            html += `<span class="pagination-ellipsis">...</span>`;
        }
        html += `<button class="pagination-btn" onclick="goToPage('${type}', ${totalPages})">${totalPages}</button>`;
    }
    
    html += `<button class="pagination-btn" ${!hasNext ? 'disabled' : ''} onclick="goToPage('${type}', ${currentPage + 1})">
        Sonraki
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M9 18l6-6-6-6"/>
        </svg>
    </button>`;
    
    html += '</div>';
    
    container.innerHTML = html;
}

