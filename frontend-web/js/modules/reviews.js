let currentReviews = [];
let currentUserReview = null;

function renderReviewForm() {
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
        ? `<button type="button" class="btn btn-secondary" onclick="deleteReview()">Yorumu Sil</button>`
        : '';

    return `
        <form id="reviewForm" class="review-form" onsubmit="submitReview(event)">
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

function renderReviewsSection(reviews) {
    if (!reviews || reviews.length === 0) {
        return `<p class="no-data">Henüz yorum yok. İlk yorumu sen yaz!</p>`;
    }

    return `
        <div class="review-list">
            ${reviews.map(renderReviewCard).join('')}
        </div>
    `;
}

function renderReviewCard(review) {
    const userLabel = escapeHtml(review.user || 'Anonim');
    const createdDate = formatReviewDate(review.created_at);

    return `
        <div class="review-card">
            <div class="review-card-header">
                <div>
                    <strong>${userLabel}</strong>
                    ${createdDate ? `<span class="review-date">${createdDate}</span>` : ''}
                </div>
                <div class="review-rating-badge">${review.rating}/10</div>
            </div>
            <p class="review-text">${escapeHtml(review.comment || '')}</p>
        </div>
    `;
}

function formatReviewDate(value) {
    if (!value) return '';
    try {
        return new Date(value).toLocaleDateString('tr-TR', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        });
    } catch (error) {
        return '';
    }
}

function focusReviewForm() {
    const form = document.getElementById('reviewForm');
    if (form) {
        form.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const ratingInput = document.getElementById('reviewRating');
        if (ratingInput) ratingInput.focus();
    }
}

async function submitReview(event) {
    event.preventDefault();
    if (!currentContentDetail) return;
    
    if (currentContentDetail.book_id) {
        await submitBookReview(event);
        return;
    }

    const rating = Number(document.getElementById('reviewRating').value);
    const comment = document.getElementById('reviewComment').value.trim();

    if (!rating || rating < 1 || rating > 10) {
        showNotification('Puan 1 ile 10 arasında olmalıdır.', 'error');
        return;
    }

    try {
        if (currentUserReview) {
            await ReviewsAPI.updateReview(currentContentDetail.tmdb_id, currentUserReview.id, { rating, comment });
            showNotification('Yorumun güncellendi.', 'success');
        } else {
            await ReviewsAPI.createReview(currentContentDetail.tmdb_id, { rating, comment });
            showNotification('Yorumun kaydedildi.', 'success');
        }
        await refreshCurrentDetail();
    } catch (error) {
        showNotification(error.message || 'Yorum kaydedilirken hata oluştu.', 'error');
    }
}

async function deleteReview() {
    if (!currentContentDetail || !currentUserReview) return;
    
    if (currentContentDetail.book_id) {
        await deleteBookReview();
        return;
    }
    
    const confirmed = confirm('Yorumunu silmek istediğine emin misin?');
    if (!confirmed) return;

    try {
        await ReviewsAPI.deleteReview(currentContentDetail.tmdb_id, currentUserReview.id);
        showNotification('Yorumun silindi.', 'success');
        await refreshCurrentDetail();
    } catch (error) {
        showNotification(error.message || 'Yorum silinirken hata oluştu.', 'error');
    }
}

async function refreshCurrentDetail() {
    if (!currentContentDetail) return;
    if (currentContentDetail.book_id) {
        await viewBookDetail(currentContentDetail.book_id);
    } else {
        await viewDetail(currentContentDetail.tmdb_id);
    }
}

function normalizeReviewsResponse(response) {
    if (!response) return [];
    if (Array.isArray(response)) return response;
    if (Array.isArray(response.results)) return response.results;
    return [];
}

function getCurrentUserReview(reviews) {
    if (!currentUser || !currentUser.username) return null;
    const username = currentUser.username.toLowerCase();
    return reviews.find(review => (review.user || '').toLowerCase() === username) || null;
}

