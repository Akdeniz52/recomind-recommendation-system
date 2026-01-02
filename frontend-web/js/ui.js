function hideAllPages() {
    document.querySelectorAll('.page').forEach(page => {
        page.style.display = 'none';
    });
}

const routeMap = {
    'homePage': '#/',
    'moviesPage': '#/movies',
    'tvPage': '#/tv',
    'booksPage': '#/books',
    'favoritesPage': '#/favorites',
    'recommendationsPage': '#/recommendations',
    'profilePage': '#/profile',
    'authPage': '#/auth',
    'searchResultsPage': '#/search',
    'detailPage': '#/detail'
};

const pathToPageMap = Object.fromEntries(
    Object.entries(routeMap).map(([k, v]) => [v.substring(1), k])
);

let isUpdatingHash = false;

function getPageIdFromUrl() {
    const hash = window.location.hash || '#/';
    const hashPath = hash.split('?')[0];
    const path = hashPath.substring(1);
    
    const hashQuery = hash.includes('?') ? hash.split('?')[1] : '';
    const searchParams = new URLSearchParams(hashQuery);
    
    if (path === '/detail' || path.startsWith('/detail')) {
        return 'detailPage';
    }
    
    if (path === '/search' || searchParams.has('q')) {
        return 'searchResultsPage';
    }
    
    return pathToPageMap[path] || 'homePage';
}

function getUrlParams() {
    const hash = window.location.hash || '#/';
    const hashQuery = hash.includes('?') ? hash.split('?')[1] : '';
    return new URLSearchParams(hashQuery);
}

function initializeRouting() {
    if (!window.location.hash) {
        isUpdatingHash = true;
        window.location.hash = '#/';
    }
    
    const pageId = getPageIdFromUrl();
    const isAuthenticated = TokenManager.isAuthenticated();
    
    const protectedPages = ['favoritesPage', 'recommendationsPage', 'profilePage'];
    
    if (protectedPages.includes(pageId) && !isAuthenticated) {
        showPage('authPage', true);
        return;
    }
    
    switch(pageId) {
        case 'homePage':
            showHome();
            break;
        case 'moviesPage':
            showMovies();
            break;
        case 'tvPage':
            showTV();
            break;
        case 'booksPage':
            showBooks();
            break;
        case 'favoritesPage':
            showFavorites();
            break;
        case 'recommendationsPage':
            showRecommendations();
            break;
        case 'profilePage':
            showProfile();
            break;
        case 'authPage':
            showPage('authPage', false);
            break;
        case 'searchResultsPage':
            const searchParams = getUrlParams();
            const query = searchParams.get('q');
            if (query) {
                showPage('searchResultsPage', false);
                const titleElement = document.getElementById('searchResultsTitle');
                if (titleElement) {
                    const contentTypeLabel = typeof selectedContentType !== 'undefined' && selectedContentType === 'movie' ? 'Film' : 
                                             typeof selectedContentType !== 'undefined' && selectedContentType === 'tv' ? 'Dizi' :
                                             typeof selectedContentType !== 'undefined' && selectedContentType === 'book' ? 'Kitap' : 'Film, Dizi & Kitap';
                    titleElement.textContent = `"${query}" için ${contentTypeLabel} Sonuçları`;
                }
                if (typeof performFullSearch === 'function') {
                    performFullSearch(query);
                }
            } else {
                showHome();
            }
            break;
        case 'detailPage':
            const detailParams = getUrlParams();
            const tmdbId = detailParams.get('tmdb_id');
            const bookId = detailParams.get('book_id');
            const type = detailParams.get('type');
            if (bookId && type === 'book') {
                showPage('detailPage', false);
                if (typeof viewBookDetail === 'function') {
                    viewBookDetail(bookId);
                }
            } else if (tmdbId && type) {
                showPage('detailPage', false);
                if (typeof loadContentDetail === 'function') {
                    loadContentDetail(tmdbId, type);
                } else {
                    if (typeof viewDetail === 'function') {
                        viewDetail(tmdbId, type);
                    }
                }
            } else {
                showHome();
            }
            break;
        default:
            showHome();
    }
}

window.addEventListener('hashchange', () => {
    if (isUpdatingHash) {
        isUpdatingHash = false;
        return;
    }
    
    const pageId = getPageIdFromUrl();
    const isAuthenticated = TokenManager.isAuthenticated();
    const protectedPages = ['favoritesPage', 'recommendationsPage', 'profilePage'];
    
    if (protectedPages.includes(pageId) && !isAuthenticated) {
        showPage('authPage', true);
        return;
    }
    
    switch(pageId) {
        case 'homePage':
            showHome();
            break;
        case 'moviesPage':
            showMovies();
            break;
        case 'tvPage':
            showTV();
            break;
        case 'booksPage':
            showBooks();
            break;
        case 'favoritesPage':
            showFavorites();
            break;
        case 'recommendationsPage':
            showRecommendations();
            break;
        case 'profilePage':
            showProfile();
            break;
        case 'authPage':
            showPage('authPage', false);
            break;
        case 'searchResultsPage':
            const searchParams = getUrlParams();
            const query = searchParams.get('q');
            if (query) {
                showPage('searchResultsPage', false);
                const titleElement = document.getElementById('searchResultsTitle');
                if (titleElement) {
                    const contentTypeLabel = typeof selectedContentType !== 'undefined' && selectedContentType === 'movie' ? 'Film' : 
                                             typeof selectedContentType !== 'undefined' && selectedContentType === 'tv' ? 'Dizi' :
                                             typeof selectedContentType !== 'undefined' && selectedContentType === 'book' ? 'Kitap' : 'Film, Dizi & Kitap';
                    titleElement.textContent = `"${query}" için ${contentTypeLabel} Sonuçları`;
                }
                if (typeof performFullSearch === 'function') {
                    performFullSearch(query);
                }
            } else {
                showHome();
            }
            break;
        case 'detailPage':
            const detailParams = getUrlParams();
            const tmdbId = detailParams.get('tmdb_id');
            const bookId = detailParams.get('book_id');
            const type = detailParams.get('type');
            if (bookId && type === 'book') {
                showPage('detailPage', false);
                if (typeof viewBookDetail === 'function') {
                    viewBookDetail(bookId);
                }
            } else if (tmdbId && type) {
                showPage('detailPage', false);
                if (typeof loadContentDetail === 'function') {
                    loadContentDetail(tmdbId, type);
                } else if (typeof viewDetail === 'function') {
                    viewDetail(tmdbId, type);
                }
            } else {
                showHome();
            }
            break;
        default:
            showHome();
    }
});

function openLogin() {
    if (isRegistering) {
        toggleAuth();
    }
    showPage('authPage', false);
}

function openRegister() {
    if (!isRegistering) {
        toggleAuth();
    }
    showPage('authPage', false);
}


async function showHome() {
    showPage('homePage', false);
    renderHomeHero();
    await loadHomeCategories();
}

function renderHomeHero() {
    const heroContainer = document.getElementById('homeHero');
    if (!heroContainer) return;

    const isAuthenticated = TokenManager.isAuthenticated();
    const firstName = currentUser?.first_name || '';
    const username = currentUser?.username || '';
    const displayName = firstName || username;

    if (isAuthenticated && displayName) {
        heroContainer.innerHTML = `
            <h1 class="home-hero-title">
                Hoşgeldin <span class="home-hero-username">${escapeHtml(displayName)}</span>
            </h1>
            <p class="home-hero-subtitle">Yapay zekâ ile tam sana göre film, dizi ve kitap önerileri</p>
            <p class="home-hero-subtitle-secondary">Filmler, diziler ve kitaplar… Hepsi sana göre seçildi</p>
        `;
    } else {
        heroContainer.innerHTML = `
            <h1 class="home-hero-title">Yapay zekâ ile tam sana göre film, dizi ve kitap önerileri</h1>
            <p class="home-hero-subtitle">Filmler, diziler ve kitaplar… Hepsi sana göre seçildi</p>
        `;
    }
}

function showMovies() {
    showPage('moviesPage', false);
    loadMovies();
}

function showTV() {
    showPage('tvPage', false);
    loadTVShows();
}

function showBooks() {
    showPage('booksPage', false);
    loadBooks();
}

function showDetailPage() {
    showPage('detailPage');
}

function updateNavbar() {
    const token = localStorage.getItem("access_token");

    if (token) {
        document.querySelectorAll(".nav-auth").forEach(el => el.style.display = "none");
        document.querySelectorAll(".nav-user").forEach(el => el.style.display = "block");
    } else {
        document.querySelectorAll(".nav-auth").forEach(el => el.style.display = "block");
        document.querySelectorAll(".nav-user").forEach(el => el.style.display = "none");
    }
}


async function showFavorites() {
    showPage('favoritesPage', false);
    await loadFavorites();
}

async function showRecommendations() {
    showPage('recommendationsPage', false);
    await loadRecommendations();
}

async function showProfile() {
    showPage('profilePage', false);
    await loadProfile();
    if (typeof loadFriendsSection === 'function') {
        await loadFriendsSection();
    }
}

function showPage(pageId, updateUrl = true) {
    const target = document.getElementById(pageId);
    if (!target) return;

    let currentPage = null;
    document.querySelectorAll('.page').forEach(page => {
        const style = window.getComputedStyle(page);
        if (style.display !== 'none' && page !== target) {
            currentPage = page;
        }
    });
    
    if (currentPage && currentPage.id === pageId) {
        if (updateUrl && routeMap[pageId]) {
            const newHash = routeMap[pageId];
            const currentHash = window.location.hash || '#/';
            if (currentHash !== newHash) {
                isUpdatingHash = true;
                window.location.hash = newHash;
            }
        }
        return;
    }

    if (updateUrl && routeMap[pageId]) {
        const newHash = routeMap[pageId];
        const currentHash = window.location.hash || '#/';
        if (currentHash !== newHash) {
            isUpdatingHash = true;
            window.location.hash = newHash;
        }
    }

    if (currentPage && currentPage !== target) {
        currentPage.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
        currentPage.style.opacity = '0';
        currentPage.style.transform = 'translateY(-10px)';
        
        setTimeout(() => {
            currentPage.style.display = 'none';
            currentPage.style.opacity = '';
            currentPage.style.transform = '';
            currentPage.style.transition = '';
            
            target.style.display = 'block';
            setTimeout(() => {
                target.style.opacity = '0';
                target.style.transform = 'translateY(20px)';
                requestAnimationFrame(() => {
                    target.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
                    target.style.opacity = '1';
                    target.style.transform = 'translateY(0)';
                    
                    setTimeout(() => {
                        target.style.transition = '';
                    }, 300);
                });
            }, 10);
        }, 200);
    } else {
        document.querySelectorAll('.page').forEach(page => {
            if (page !== target) {
                page.style.display = 'none';
            }
        });
        
        target.style.display = 'block';
        target.style.opacity = '0';
        target.style.transform = 'translateY(20px)';
        
        requestAnimationFrame(() => {
            target.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
            target.style.opacity = '1';
            target.style.transform = 'translateY(0)';
            
            setTimeout(() => {
                target.style.transition = '';
            }, 300);
        });
    }

    setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 100);
}


function setupMobileMenu() {
    const navbarToggle = document.getElementById('navbarToggle');
    const navbarMenu = document.getElementById('navbarMenu');

    if (navbarToggle && navbarMenu) {
        navbarToggle.addEventListener('click', () => {
            navbarMenu.classList.toggle('active');
        });

        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                navbarMenu.classList.remove('active');
            });
        });
    }
}

function toggleMobileMenu() {
    const menu = document.getElementById('navbarMenu');
    menu.classList.toggle('active');
}

