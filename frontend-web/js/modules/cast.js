let currentCast = [];
let currentCastView = 'list'; // 'list' veya 'detail'
let selectedPersonId = null;

function normalizeCastResponse(response) {
    if (!response) return [];
    if (Array.isArray(response)) return response;
    if (response.results && Array.isArray(response.results)) return response.results;
    return [];
}

async function openCastModal(tmdb_id) {
    let modal = document.getElementById('castModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'castModal';
        modal.className = 'cast-modal';
        document.body.appendChild(modal);
    }

    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';

    modal.innerHTML = `
        <div class="cast-modal-overlay" onclick="closeCastModal()"></div>
        <div class="cast-modal-content">
            <div class="cast-modal-header">
                <h2 class="cast-modal-title">🎭 Oyuncular</h2>
                <button class="cast-modal-close" onclick="closeCastModal()">×</button>
            </div>
            <div class="cast-modal-body">
                <p class="no-data">Oyuncular yükleniyor...</p>
            </div>
        </div>
    `;

    try {
        const castResponse = await MoviesAPI.getCast(tmdb_id, 'actor');
        currentCast = normalizeCastResponse(castResponse);
        currentCastView = 'list';
        selectedPersonId = null;

        renderCastList();
    } catch (castError) {
        console.error('Oyuncular yüklenirken hata:', castError);
        const modalBody = modal.querySelector('.cast-modal-body');
        if (modalBody) {
            modalBody.innerHTML = `
                <p class="no-data">Oyuncular yüklenirken bir hata oluştu.</p>
                <p class="no-data" style="font-size: 14px; margin-top: 8px;">${castError.message || 'Bilinmeyen hata'}</p>
                <button class="btn btn-primary" onclick="openCastModal('${tmdb_id}')" style="margin-top: 16px;">
                    Tekrar Dene
                </button>
            `;
        }
    }
}

function renderCastList() {
    const modal = document.getElementById('castModal');
    if (!modal) return;

    const modalBody = modal.querySelector('.cast-modal-body');
    if (!modalBody) return;

    if (!Array.isArray(currentCast)) {
        console.error('currentCast is not an array:', currentCast);
        currentCast = [];
    }

    if (currentCast.length === 0) {
        modalBody.innerHTML = '<p class="no-data">Oyuncu bilgisi bulunamadı</p>';
        return;
    }

    modalBody.innerHTML = `
        <div class="cast-list">
            ${currentCast.map(castMember => `
                <div class="cast-item" onclick="showPersonDetail('${castMember.person.person_id}')">
                    <div class="cast-item-avatar">
                        ${castMember.person.profile_url ? 
                            `<img src="${castMember.person.profile_url}" 
                                  alt="${escapeHtml(castMember.person.name || '')}" 
                                  class="cast-avatar-image"
                                  onerror="this.src='https://via.placeholder.com/60x60?text=No+Photo'">` : 
                            `<div class="cast-avatar-placeholder">${(castMember.person.name || '?').charAt(0).toUpperCase()}</div>`
                        }
                    </div>
                    <div class="cast-item-info">
                        <h4 class="cast-name">${escapeHtml(castMember.person.name || 'İsimsiz')}</h4>
                        ${castMember.character_name ? 
                            `<p class="cast-character">${escapeHtml(castMember.character_name)}</p>` : 
                            '<p class="cast-character">Oyuncu</p>'
                        }
                    </div>
                    <svg class="cast-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M9 18l6-6-6-6"/>
                    </svg>
                </div>
            `).join('')}
        </div>
    `;

    currentCastView = 'list';
}

function showPersonDetail(personId) {
    const castMember = currentCast.find(c => c.person.person_id === personId);
    if (!castMember) return;

    selectedPersonId = personId;
    const person = castMember.person;

    const modal = document.getElementById('castModal');
    if (!modal) return;

    const modalBody = modal.querySelector('.cast-modal-body');
    if (!modalBody) return;

    const formatDate = (dateString) => {
        if (!dateString) return '';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('tr-TR', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        } catch (error) {
            return dateString;
        }
    };

    modalBody.innerHTML = `
        <div class="person-detail-view">
            <button class="person-detail-back" onclick="renderCastList()">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M15 18l-6-6 6-6"/>
                </svg>
                Geri
            </button>
            <div class="person-detail-header">
                ${person.profile_url ? 
                    `<img src="${person.profile_url}" 
                          alt="${escapeHtml(person.name || '')}" 
                          class="person-detail-image"
                          onerror="this.src='https://via.placeholder.com/200x300?text=No+Photo'">` : 
                    '<div class="person-detail-image-placeholder">Fotoğraf Yok</div>'
                }
                <div class="person-detail-info">
                    <h2 class="person-detail-name">${escapeHtml(person.name || 'İsimsiz')}</h2>
                    ${person.birthday ? 
                        `<p class="person-detail-meta">📅 ${formatDate(person.birthday)}</p>` : ''}
                    ${person.birthplace ? 
                        `<p class="person-detail-meta">📍 ${escapeHtml(person.birthplace)}</p>` : ''}
                </div>
            </div>
            ${person.biography ? 
                `<div class="person-detail-biography">
                    <h3>Biyografi</h3>
                    <p>${escapeHtml(person.biography)}</p>
                </div>` : 
                '<p class="no-data">Biyografi bilgisi bulunamadı</p>'
            }
        </div>
    `;

    currentCastView = 'detail';
}

function closeCastModal() {
    const modal = document.getElementById('castModal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = '';
    }
    currentCast = [];
    currentCastView = 'list';
    selectedPersonId = null;
}

document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        closeCastModal();
    }
});

