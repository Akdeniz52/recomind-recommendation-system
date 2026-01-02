let currentAuthors = [];
let currentAuthorsView = 'list';
let selectedAuthorId = null;

async function openAuthorsModal(book_id) {
    let modal = document.getElementById('authorsModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'authorsModal';
        modal.className = 'cast-modal';
        document.body.appendChild(modal);
    }
    
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    
    modal.innerHTML = `
        <div class="cast-modal-overlay" onclick="closeAuthorsModal()"></div>
        <div class="cast-modal-content">
            <div class="cast-modal-header">
                <h2 class="cast-modal-title">✍️ Yazarlar</h2>
                <button class="cast-modal-close" onclick="closeAuthorsModal()">×</button>
            </div>
            <div class="cast-modal-body">
                <p class="no-data">Yazarlar yükleniyor...</p>
            </div>
        </div>
    `;
    
    try {
        const authorsResponse = await BooksAPI.getBookAuthors(book_id);
        currentAuthors = normalizeCastResponse(authorsResponse);
        currentAuthorsView = 'list';
        selectedAuthorId = null;
        renderAuthorsList();
    } catch (error) {
        console.error('Yazarlar yüklenirken hata:', error);
        const modalBody = modal.querySelector('.cast-modal-body');
        if (modalBody) {
            modalBody.innerHTML = `
                <p class="no-data">Yazarlar yüklenirken bir hata oluştu.</p>
                <p class="no-data" style="font-size: 14px; margin-top: 8px;">${error.message || 'Bilinmeyen hata'}</p>
                <button class="btn btn-primary" onclick="openAuthorsModal('${book_id}')" style="margin-top: 16px;">
                    Tekrar Dene
                </button>
            `;
        }
    }
}

function renderAuthorsList() {
    const modal = document.getElementById('authorsModal');
    if (!modal) return;
    
    const modalBody = modal.querySelector('.cast-modal-body');
    if (!modalBody) return;
    
    if (!Array.isArray(currentAuthors)) {
        currentAuthors = [];
    }
    
    if (currentAuthors.length === 0) {
        modalBody.innerHTML = '<p class="no-data">Yazar bilgisi bulunamadı</p>';
        return;
    }
    
    modalBody.innerHTML = `
        <div class="cast-list">
            ${currentAuthors.map(authorMember => {
                const personId = escapeHtml(authorMember.person.person_id || '');
                const personName = escapeHtml(authorMember.person.name || 'İsimsiz');
                const role = escapeHtml(authorMember.role || 'Yazar');
                const profileUrl = authorMember.person.profile_url || '';
                const firstLetter = (authorMember.person.name || '?').charAt(0).toUpperCase();
                
                return `
                <div class="cast-item" onclick="showAuthorDetail('${personId}')">
                    <div class="cast-item-avatar">
                        ${profileUrl ? 
                            `<img src="${profileUrl}" 
                                  alt="${personName}" 
                                  class="cast-avatar-image"
                                  onerror="this.src='https://via.placeholder.com/60x60?text=No+Photo'">` : 
                            `<div class="cast-avatar-placeholder">${firstLetter}</div>`
                        }
                    </div>
                    <div class="cast-item-info">
                        <h4 class="cast-name">${personName}</h4>
                        <p class="cast-character">${role}</p>
                    </div>
                    <svg class="cast-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M9 18l6-6-6-6"/>
                    </svg>
                </div>
            `;
            }).join('')}
        </div>
    `;
    
    currentAuthorsView = 'list';
}

function showAuthorDetail(personId) {
    const authorMember = currentAuthors.find(a => a.person.person_id === personId);
    if (!authorMember) return;
    
    selectedAuthorId = personId;
    const person = authorMember.person;
    
    const modal = document.getElementById('authorsModal');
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
            <button class="person-detail-back" onclick="renderAuthorsList()">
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
    
    currentAuthorsView = 'detail';
}

function closeAuthorsModal() {
    const modal = document.getElementById('authorsModal');
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = '';
    }
    currentAuthors = [];
    currentAuthorsView = 'list';
    selectedAuthorId = null;
}

