let isSubmitting = false;

function translateErrorMessage(message) {
    if (!message || typeof message !== 'string') {
        return 'Bir hata oluştu. Lütfen tekrar deneyin.';
    }
    
    const errorTranslations = {
        'Unauthorized': 'Yetkiniz yok. Lütfen giriş yapın.',
        'Forbidden': 'Bu işlem için yetkiniz yok.',
        'Not Found': 'İstenen kaynak bulunamadı.',
        'Bad Request': 'Geçersiz istek. Lütfen bilgilerinizi kontrol edin.',
        'Internal Server Error': 'Sunucu hatası oluştu. Lütfen daha sonra tekrar deneyin.',
        'Network Error': 'Ağ hatası oluştu. İnternet bağlantınızı kontrol edin.',
        'API Error': 'API hatası oluştu. Lütfen daha sonra tekrar deneyin.',
        'Failed to fetch': 'Bağlantı hatası. İnternet bağlantınızı kontrol edin.',
        'Network request failed': 'Ağ isteği başarısız. İnternet bağlantınızı kontrol edin.',
        'This field is required.': 'Bu alan zorunludur.',
        'This field may not be blank.': 'Bu alan boş bırakılamaz.',
        'Enter a valid email address.': 'Geçerli bir e-posta adresi girin.',
        'Ensure this field has no more than': 'Bu alan için maksimum karakter sayısı aşıldı.',
        'Ensure this field has at least': 'Bu alan için minimum karakter sayısı karşılanmadı.',
        'A user with that username already exists.': 'Bu kullanıcı adı zaten kullanılıyor.',
        'user with this email already exists.': 'Bu e-posta adresi zaten kullanılıyor.'
    };
    
    if (errorTranslations[message]) {
        return errorTranslations[message];
    }
    
    for (const [en, tr] of Object.entries(errorTranslations)) {
        if (message.toLowerCase().includes(en.toLowerCase())) {
            return tr;
        }
    }
    
    if (/[çğıöşüÇĞIİÖŞÜ]/.test(message)) {
        return message;
    }
    
    return message || 'Bir hata oluştu. Lütfen tekrar deneyin.';
}

if (typeof window !== 'undefined') {
    window.addEventListener('load', () => {
        isSubmitting = false;
    });
}

function toggleAuth() {
    isRegistering = !isRegistering;
    isSubmitting = false;
    const authTitle = document.getElementById('authTitle');
    const authSubtitle = document.getElementById('authSubtitle');
    const registerFields = document.getElementById('registerFields');
    const authButtonText = document.getElementById('authButtonText');
    const authToggleText = document.getElementById('authToggleText');
    const authToggleLink = document.getElementById('authToggleLink');

    const authBox = document.querySelector('.auth-box');
    
    if (isRegistering) {
        authTitle.textContent = 'Kayıt Ol';
        if (authSubtitle) authSubtitle.textContent = "RecoMind'a katılın ve keşfetmeye başlayın";
        registerFields.style.display = 'grid';
        if (authBox) authBox.classList.add('register-mode');
        if (authButtonText) authButtonText.textContent = 'Kayıt Ol';
        if (authToggleText) authToggleText.textContent = 'Hesabın var mı?';
        if (authToggleLink) authToggleLink.textContent = 'Giriş Yap';
        try { setRegisterFieldsDisabled(false); } catch(e) {}
    } else {
        authTitle.textContent = 'Giriş Yap';
        if (authSubtitle) authSubtitle.textContent = "RecoMind'a hoş geldiniz";
        registerFields.style.display = 'none';
        if (authBox) authBox.classList.remove('register-mode');
        if (authButtonText) authButtonText.textContent = 'Giriş Yap';
        if (authToggleText) authToggleText.textContent = 'Hesabın yok mu?';
        if (authToggleLink) authToggleLink.textContent = 'Kayıt Ol';
        try { setRegisterFieldsDisabled(true); } catch(e) {}
    }

    document.getElementById('authForm').reset();
}

async function handleAuth(e) {
    e.preventDefault();
    
    if (isSubmitting) {
        console.log('Form zaten submit ediliyor, tekrar gönderim engellendi');
        return;
    }
    
    isSubmitting = true;
    
    const submitButton = document.querySelector('#authForm button[type="submit"]');
    const authButtonText = document.getElementById('authButtonText');
    const originalButtonText = authButtonText ? authButtonText.textContent : (isRegistering ? 'Kayıt Ol' : 'Giriş Yap');
    
    if (submitButton) {
        submitButton.disabled = true;
        if (authButtonText) {
            authButtonText.textContent = '⏳ İşleniyor...';
        }
    }

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    console.log('handleAuth called', { email: email, passwordPresent: !!password, isRegistering });

    try {
        if (isRegistering) {
            const username = document.getElementById('username').value;
            const firstName = document.getElementById('firstName').value;
            const lastName = document.getElementById('lastName').value;
            const phone = document.getElementById('phone').value;
            const birthDate = document.getElementById('birthDate').value;
            const gender = document.getElementById('gender').value;
            const country = document.getElementById('country').value;

            const response = await AuthAPI.register({
                username,
                first_name: firstName,
                last_name: lastName,
                email,
                password,
                phone: phone || null,
                birth_date: birthDate || null,
                gender: gender || null,
                country: country || null,
            });

            showNotification('Başarıyla kayıt oluşturuldu', 'success');
            isRegistering = false;
            toggleAuth();
            isSubmitting = false;
            if (submitButton) {
                submitButton.disabled = false;
            }
            const newAuthButtonText = document.getElementById('authButtonText');
            if (newAuthButtonText) {
                newAuthButtonText.textContent = 'Giriş Yap';
            }
        } else {
            const response = await AuthAPI.login(email, password);
            TokenManager.setTokens(response.access, response.refresh);
            
            try {
                const profile = await AuthAPI.getProfile();
                persistCurrentUser({
                    username: profile.username,
                    email: profile.email,
                    first_name: profile.first_name || '',
                });
            } catch (error) {
                persistCurrentUser({
                    username: response.username,
                    email: response.email,
                    first_name: '',
                });
            }
            updateNavbar();
            
            isSubmitting = false;
            
            if (submitButton) {
                submitButton.disabled = false;
            }
            if (authButtonText) {
                authButtonText.textContent = originalButtonText;
            }
            
            showNotification('Başarıyla giriş yapıldı', 'success');
            
            setTimeout(() => {
                if (typeof showHome === 'function') {
                    showHome();
                } else {
                    if (typeof isUpdatingHash !== 'undefined') {
                        isUpdatingHash = false;
                    }
                    window.location.hash = '#/';
                }
            }, 100);
        }
    } catch (error) {
        isSubmitting = false;
        if (submitButton) {
            submitButton.disabled = false;
        }
        const errorAuthButtonText = document.getElementById('authButtonText');
        if (errorAuthButtonText) {
            errorAuthButtonText.textContent = originalButtonText;
        }
        let errorMessage = 'Bir hata oluştu. Lütfen tekrar deneyin.';
        
        if (error.message) {
            if (error.message.includes('<!DOCTYPE html>') || error.message.includes('IntegrityError')) {
                errorMessage = 'Bu kullanıcı adı veya e-posta zaten kullanılıyor. Lütfen farklı bilgiler deneyin.';
            } else {
                try {
                    const errorData = JSON.parse(error.message);
                    if (errorData.username) {
                        errorMessage = errorData.username[0] || 'Bu kullanıcı adı zaten kullanılıyor.';
                    } else if (errorData.email) {
                        errorMessage = errorData.email[0] || 'Bu e-posta adresi zaten kullanılıyor.';
                    } else if (errorData.non_field_errors) {
                        errorMessage = errorData.non_field_errors[0] || 'Kayıt sırasında bir hata oluştu. Lütfen bilgilerinizi kontrol edin.';
                    } else if (errorData.detail) {
                        errorMessage = translateErrorMessage(errorData.detail);
                    } else if (typeof errorData === 'object') {
                        const firstError = Object.values(errorData)[0];
                        if (Array.isArray(firstError)) {
                            errorMessage = translateErrorMessage(firstError[0]);
                        } else if (typeof firstError === 'string') {
                            errorMessage = translateErrorMessage(firstError);
                        } else {
                            errorMessage = 'Bir hata oluştu. Lütfen bilgilerinizi kontrol edin.';
                        }
                    } else {
                        errorMessage = translateErrorMessage(error.message);
                    }
                } catch (parseError) {
                    errorMessage = translateErrorMessage(error.message);
                }
            }
        }
        
        showNotification(errorMessage, 'error');
    }
}

function logout() {
    TokenManager.clearTokens();
    persistCurrentUser(null);
    updateNavbar();
    window.location.hash = '#/auth';
    isRegistering = false;
    toggleAuth();
    showNotification('Çıkış yapıldı', 'success');
}

async function checkAuthentication() {
    if (!TokenManager.isAuthenticated()) {
        const path = window.location.pathname;
        if (path !== '/auth') {
            showPage('authPage', false);
        }
        return Promise.resolve(false);
    }

    try {
        const profile = await AuthAPI.getProfile();
        persistCurrentUser({
            username: profile.username,
            email: profile.email,
            first_name: profile.first_name || '',
        });
        updateNavbar();
        return Promise.resolve(true);
    } catch (error) {
        console.error('Auth kontrolü sırasında hata', error);
        TokenManager.clearTokens();
        persistCurrentUser(null);
        const path = window.location.pathname;
        if (path !== '/auth') {
            showPage('authPage', false);
        }
        showNotification('Oturum süresi doldu, lütfen tekrar giriş yapın.', 'error');
        return Promise.resolve(false);
    }
}

async function loadProfile() {
    try {
        const profile = await AuthAPI.getProfile();
        
        document.getElementById('profileUsername').value = profile.username;
        document.getElementById('profileEmail').value = profile.email;
        document.getElementById('profileFirstName').value = profile.first_name || '';
        document.getElementById('profileLastName').value = profile.last_name || '';
        document.getElementById('profilePhone').value = profile.phone || '';
        document.getElementById('profileBirthDate').value = profile.birth_date || '';
        document.getElementById('profileGender').value = profile.gender || '';
        document.getElementById('profileCountry').value = profile.country || '';
    } catch (error) {
        showNotification('Profil yüklenirken hata oluştu', 'error');
    }
}

async function handleProfileUpdate(e) {
    e.preventDefault();

    try {
        const updateData = {
            first_name: document.getElementById('profileFirstName').value,
            last_name: document.getElementById('profileLastName').value,
            phone: document.getElementById('profilePhone').value,
            birth_date: document.getElementById('profileBirthDate').value,
            gender: document.getElementById('profileGender').value,
            country: document.getElementById('profileCountry').value,
        };

        await AuthAPI.updateProfile(updateData);
        showNotification('Profil başarıyla güncellendi', 'success');
    } catch (error) {
        showNotification(error.message || 'Profil güncellenirken hata oluştu', 'error');
    }
}

async function showMyReviews() {
    const section = document.getElementById('myReviewsSection');
    if (!section) return;
    
    section.style.display = 'block';
    section.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    await loadMyReviews();
}

function hideMyReviews() {
    const section = document.getElementById('myReviewsSection');
    if (section) {
        section.style.display = 'none';
    }
}

async function loadMyReviews() {
    const container = document.getElementById('myReviewsList');
    const noDataMsg = document.getElementById('noMyReviews');
    
    if (!container || !noDataMsg) return;
    
    container.innerHTML = '<div class="loading-spinner">Yükleniyor...</div>';
    noDataMsg.style.display = 'none';
    
    try {
        const data = await AuthAPI.getMyReviews();
        displayMyReviews(data);
    } catch (error) {
        console.error('Yorumlar yüklenirken hata:', error);
        container.innerHTML = '';
        showNotification('Yorumlar yüklenirken hata oluştu', 'error');
    }
}

function displayMyReviews(data) {
    const container = document.getElementById('myReviewsList');
    const noDataMsg = document.getElementById('noMyReviews');
    
    if (!container || !noDataMsg) return;
    
    const contentReviews = data.content_reviews || [];
    const bookReviews = data.book_reviews || [];
    
    if (contentReviews.length === 0 && bookReviews.length === 0) {
        container.innerHTML = '';
        noDataMsg.style.display = 'block';
        return;
    }
    
    noDataMsg.style.display = 'none';
    
    let html = '';
    
    contentReviews.forEach(review => {
        const content = review.content;
        const typeLabel = content.content_type === 'tv' ? 'Dizi' : 'Film';
        const typeIcon = content.content_type === 'tv' ? '📺' : '🎬';
        const imageUrl = content.image_url || 'https://via.placeholder.com/60x90';
        const onClick = `viewDetail('${content.tmdb_id}', '${content.content_type}'); hideMyReviews();`;
        
        html += `
            <div class="review-item" onclick="${onClick}">
                <img src="${escapeHtml(imageUrl)}" 
                     alt="${escapeHtml(content.title || '')}" 
                     class="review-item-image"
                     onerror="this.src='https://via.placeholder.com/60x90'">
                <div class="review-item-info">
                    <div class="review-item-header">
                        <h4 class="review-item-title">${escapeHtml(content.title || 'Başlık yok')}</h4>
                        <span class="review-item-type">${typeIcon} ${typeLabel}</span>
                    </div>
                    <div class="review-item-rating">
                        <span class="rating-stars">${generateStars(review.rating)}</span>
                        <span class="rating-number">${review.rating}/10</span>
                    </div>
                    ${review.comment ? `<p class="review-item-comment">"${escapeHtml(review.comment)}"</p>` : ''}
                </div>
            </div>
        `;
    });
    
    bookReviews.forEach(review => {
        const book = review.book;
        const imageUrl = book.cover_url || 'assets/images/book-placeholder.png';
        const onClick = `viewBookDetail('${book.book_id}'); hideMyReviews();`;
        
        html += `
            <div class="review-item" onclick="${onClick}">
                <img src="${escapeHtml(imageUrl)}" 
                     alt="${escapeHtml(book.title || '')}" 
                     class="review-item-image"
                     onerror="this.src='assets/images/book-placeholder.png'">
                <div class="review-item-info">
                    <div class="review-item-header">
                        <h4 class="review-item-title">${escapeHtml(book.title || 'Başlık yok')}</h4>
                        <span class="review-item-type">📚 Kitap</span>
                    </div>
                    <div class="review-item-rating">
                        <span class="rating-stars">${generateStars(review.rating)}</span>
                        <span class="rating-number">${review.rating}/10</span>
                    </div>
                    ${review.comment ? `<p class="review-item-comment">"${escapeHtml(review.comment)}"</p>` : ''}
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

function generateStars(rating) {
    const fullStars = Math.floor(rating / 2);
    const hasHalfStar = (rating % 2) >= 1;
    let stars = '⭐'.repeat(fullStars);
    if (hasHalfStar) stars += '✨';
    return stars || '⭐';
}

