let currentUser = null;
let currentContentDetail = null;
let isRegistering = false;
try {
    const storedUser = localStorage.getItem('current_user');
    if (storedUser) {
        currentUser = JSON.parse(storedUser);
    }
} catch (error) {
    console.warn('Kayıtlı kullanıcı bilgisi okunamadı', error);
}

try { console.log('app.js loaded'); } catch (e) {}
window.addEventListener('unhandledrejection', function(event) {
    try {
        const reason = event.reason || '';
        const msg = typeof reason === 'string' ? reason : (reason && reason.message) ? reason.message : '';
        if (msg && msg.includes('solanaActionsContentScript')) {
            console.warn('Suppressed extension unhandledrejection:', msg);
            event.preventDefault();
            return;
        }
        console.error('Unhandled promise rejection:', event.reason);
    } catch (e) {
        console.error('Error in unhandledrejection handler', e);
    }
});

window.addEventListener('error', function(event) {
    try {
        const src = (event && event.filename) || '';
        const msg = (event && event.message) || '';
        if (src && src.includes('solanaActionsContentScript')) {
            console.warn('Suppressed extension error from', src, msg);
            event.preventDefault && event.preventDefault();
            return;
        }
        console.error('Window error:', event.message, 'at', event.filename);
    } catch (e) {
        console.error('Error in global error handler', e);
    }
});

document.addEventListener('DOMContentLoaded', async () => {
    updateNavbar();
    setupEventListeners();
    const isAuthenticated = await checkAuthentication();
    initializeRouting();
    setupMobileMenu();
    setupContentTypeToggle();
    try { setRegisterFieldsDisabled(true); } catch(e) {}
});

function setupEventListeners() {
    const authForm = document.getElementById('authForm');
    if (authForm && !authForm._listenerAttached) {
        authForm.addEventListener('submit', handleAuth);
        authForm._listenerAttached = true;
    }

    const profileForm = document.getElementById('profileForm');
    if (profileForm) profileForm.addEventListener('submit', handleProfileUpdate);

    const navbarToggleEl = document.getElementById('navbarToggle');
    if (navbarToggleEl) navbarToggleEl.addEventListener('click', toggleMobileMenu);

    if (typeof setupSearchEventListeners === 'function') {
        setupSearchEventListeners();
    }
}

function setRegisterFieldsDisabled(disabled) {
    const ids = ['username','firstName','lastName','phone','birthDate','gender','country'];
    ids.forEach(id => {
        const el = document.getElementById(id);
        if (!el) return;
        el.disabled = disabled;
        if (disabled) {
            el.removeAttribute('required');
        } else {
            if (['username','firstName','lastName'].includes(id)) el.setAttribute('required','');
        }
    });
}

function persistCurrentUser(user) {
    currentUser = user;
    if (user) {
        localStorage.setItem('current_user', JSON.stringify(user));
    } else {
        localStorage.removeItem('current_user');
    }
}

function showNotification(message, type = 'success') {
    const notification = document.getElementById('notification');
    if (!notification) return;
    
    notification.classList.remove('show');
    
    setTimeout(() => {
        notification.textContent = message;
        notification.className = `notification show ${type}`;
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 4000);
    }, 100);
}

function toggleHeartIcon(btn) {
    const svg = btn.querySelector(".heart-icon");
    const isFav = svg.classList.contains("filled");

    if (isFav) {
        svg.classList.remove("filled");
    } else {
        svg.classList.add("filled");
    }
}

function escapeHtml(value) {
    if (value === undefined || value === null) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

