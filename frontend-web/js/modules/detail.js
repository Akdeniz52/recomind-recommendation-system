function renderDetailPage(content) {
    if (content.book_id !== undefined) {
        renderBookDetailPage(content);
        return;
    }
    
    const container = document.getElementById("detailPage");

    const description =
        content.overview ||
        content.description ||
        content.tagline ||
        "Açıklama bulunamadı.";

    const rating =
        content.imdb_rating ||
        content.rating ||
        content.vote_average ||
        "N/A";

    const typeLabel = content.content_type === "tv" ? "Dizi" : "Film";
    const runtimeText = content.runtime ? `${content.runtime} dk` : "";
    const language = content.original_language
        ? content.original_language.toUpperCase()
        : "";
    const status = content.status || "";
    const votes = content.vote_count ? `${content.vote_count} oy` : "";
    const backHash = content.content_type === "tv" ? "#/tv" : "#/movies";

    container.innerHTML = `
        <div class="detail-page">

            <div class="detail-header">
                <a href="${backHash}" class="btn-back">← Geri</a>
                <div>
                    <h1 class="detail-title">${content.title}</h1>
                    ${content.tagline ? `<p class="detail-tagline">${content.tagline}</p>` : ""}
                </div>
            </div>

            <div class="detail-body">

                <div class="detail-poster-wrapper">
                    <img class="detail-poster" 
                        src="${content.image_url || content.backdrop_url || 'https://via.placeholder.com/350x500'}"
                        alt="${content.title}">
                </div>

                <div class="detail-info">
                    <p class="detail-meta">
                        ${typeLabel} · ${content.release_year || ""} 
                        ${runtimeText ? " · " + runtimeText : ""}
                        ${language ? " · " + language : ""}
                    </p>

                    <p class="detail-rating-line">
                        ⭐ <span class="detail-rating-value">${rating}</span>
                        ${votes ? `<span class="detail-votes"> (${votes})</span>` : ""}
                        ${status ? `<span class="detail-status"> · ${status}</span>` : ""}
                    </p>

                    <div class="detail-genres">
                        ${formatGenres(content.genres, content.content_type || 'movie', null)}
                    </div>

                    <p class="detail-description">${description}</p>

                    <div class="detail-actions">
                        <button class="btn btn-accent" id="detailFavoriteBtn"
                            onclick="quickAddFavorite('${content.tmdb_id}', '${content.title}', null, true)">
                            ${content.is_favorite === true ? 'Favoriden Çıkar' : 'Favorilere Ekle'}
                        </button>
                        <button class="btn btn-primary" id="castButton"
                            onclick="openCastModal('${content.tmdb_id}')">
                            🎭 Oyuncular
                        </button>
                    </div>

                    <div class="detail-rating-summary">
                        ${renderRatingSummary(content)}
                    </div>
                </div>
            </div>

            <div class="detail-reviews-wrapper">
                <div class="detail-review-column">
                    <div class="detail-review-header">
                        <h2 class="detail-section-title">Yorumunu Bırak</h2>
                        <p class="detail-section-hint">Puanın topluluk ortalamasına katkı sağlar.</p>
                    </div>
                    ${renderReviewForm()}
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

async function loadContentDetail(tmdbId, type) {
    await viewDetail(tmdbId, type);
}

async function viewDetail(tmdb_id, content_type = null) {
    try {
        if (content_type === 'book') {
            await viewBookDetail(tmdb_id);
            return;
        }
        
        const [detail, reviewsResponse, favoriteStatus] = await Promise.all([
            MoviesAPI.getContentDetail(tmdb_id),
            ReviewsAPI.getReviews(tmdb_id).catch(() => []),
            FavoritesAPI.isFavorite(tmdb_id).catch(() => ({ is_favorite: false }))
        ]);

        detail.is_favorite = favoriteStatus ? (favoriteStatus.is_favorite || false) : false;

        const reviewList = normalizeReviewsResponse(reviewsResponse);
        currentContentDetail = detail;
        currentReviews = reviewList;
        currentUserReview = getCurrentUserReview(reviewList);
        
        const type = content_type || detail.content_type || 'movie';
        
        const newHash = `#/detail?tmdb_id=${tmdb_id}&type=${type}`;
        const currentHash = window.location.hash || '#/';
        if (currentHash !== newHash) {
            if (typeof isUpdatingHash !== 'undefined') {
                isUpdatingHash = true;
            }
            window.location.hash = newHash;
        }
        
        renderDetailPage(detail);
        showPage('detailPage', false);
    } catch (error) {
        console.error("Detail error:", error);
        showNotification('Detay sayfası yüklenirken hata oluştu', 'error');
    }
}

function renderRatingSummary(content) {
    const avg = Number(content.average_rating || 0);
    const avgDisplay = Number.isFinite(avg) ? avg.toFixed(1) : '0.0';
    const ratingCount = content.rating_count || 0;

    return `
        <div class="rating-summary">
            <div class="rating-score-box">
                <span class="rating-score">${avgDisplay}</span>
                <span class="rating-score-max">/10</span>
            </div>
            <div class="rating-summary-text">
                <p>${ratingCount} kullanıcının oyu</p>
                <button class="btn btn-primary" type="button" onclick="focusReviewForm()">
                    Puan ver / Yorum yap
                </button>
            </div>
        </div>
    `;
}

