function showFavoritesTab(tab) {
    const tabButtons = document.querySelectorAll('.favorites-tab-btn');
    tabButtons.forEach(btn => btn.classList.remove('active'));
    
    const clickedBtn = document.querySelector(`.favorites-tab-btn[data-tab="${tab}"]`);
    if (clickedBtn) {
        clickedBtn.classList.add('active');
    }
    
    const moviesSection = document.getElementById('favoritesMoviesSection');
    const tvSection = document.getElementById('favoritesTVSection');
    const booksSection = document.getElementById('favoritesBooksSection');
    
    if (moviesSection) moviesSection.classList.remove('active');
    if (tvSection) tvSection.classList.remove('active');
    if (booksSection) booksSection.classList.remove('active');
    if (tab === 'movies' && moviesSection) {
        moviesSection.classList.add('active');
    } else if (tab === 'tv' && tvSection) {
        tvSection.classList.add('active');
    } else if (tab === 'books' && booksSection) {
        booksSection.classList.add('active');
    }
}

async function loadFavorites() {
    try {
        const [contentFavorites, bookFavorites] = await Promise.all([
            FavoritesAPI.getFavorites().catch(() => ({ results: [] })),
            BookFavoritesAPI.getBookFavorites().catch(() => ({ results: [] }))
        ]);
        
        const favoritesMoviesList = document.getElementById('favoritesMoviesList');
        const favoritesTVList = document.getElementById('favoritesTVList');
        const favoritesBooksList = document.getElementById('favoritesBooksList');
        const noFavorites = document.getElementById('noFavorites');
        const noFavoriteMovies = document.getElementById('noFavoriteMovies');
        const noFavoriteTV = document.getElementById('noFavoriteTV');
        const noFavoriteBooks = document.getElementById('noFavoriteBooks');

        const contents = (contentFavorites.results || []).map(fav => {
            const content = fav.content_detail || fav;
            content.is_favorite = true;
            return content;
        });

        const books = (bookFavorites.results || []).map(fav => {
            const book = fav.book_detail || fav;
            book.is_favorite = true;
            return book;
        });
        const movies = contents.filter(content => 
            content.content_type === 'movie' || !content.content_type
        );
        const tvShows = contents.filter(content => 
            content.content_type === 'tv'
        );

        const hasAnyFavorites = movies.length > 0 || tvShows.length > 0 || books.length > 0;

        if (!hasAnyFavorites) {
            if (favoritesMoviesList) favoritesMoviesList.innerHTML = '';
            if (favoritesTVList) favoritesTVList.innerHTML = '';
            if (favoritesBooksList) favoritesBooksList.innerHTML = '';
            noFavorites.style.display = 'block';
            if (noFavoriteMovies) noFavoriteMovies.style.display = 'none';
            if (noFavoriteTV) noFavoriteTV.style.display = 'none';
            if (noFavoriteBooks) noFavoriteBooks.style.display = 'none';
        } else {
            if (favoritesMoviesList) {
                if (movies.length > 0) {
                    displayContentGrid('favoritesMoviesList', movies);
                    if (noFavoriteMovies) noFavoriteMovies.style.display = 'none';
                } else {
                    favoritesMoviesList.innerHTML = '';
                    if (noFavoriteMovies) noFavoriteMovies.style.display = 'block';
                }
            }

            if (favoritesTVList) {
                if (tvShows.length > 0) {
                    displayContentGrid('favoritesTVList', tvShows);
                    if (noFavoriteTV) noFavoriteTV.style.display = 'none';
                } else {
                    favoritesTVList.innerHTML = '';
                    if (noFavoriteTV) noFavoriteTV.style.display = 'block';
                }
            }

            if (favoritesBooksList) {
                if (books.length > 0) {
                    displayContentGrid('favoritesBooksList', books);
                    if (noFavoriteBooks) noFavoriteBooks.style.display = 'none';
                } else {
                    favoritesBooksList.innerHTML = '';
                    if (noFavoriteBooks) noFavoriteBooks.style.display = 'block';
                }
            }

            noFavorites.style.display = 'none';
            
            const moviesSection = document.getElementById('favoritesMoviesSection');
            const tvSection = document.getElementById('favoritesTVSection');
            const booksSection = document.getElementById('favoritesBooksSection');
            
            if (movies.length > 0 && moviesSection) {
                moviesSection.classList.add('active');
            } else if (tvShows.length > 0 && tvSection) {
                tvSection.classList.add('active');
                const tvTabBtn = document.querySelector('.favorites-tab-btn[data-tab="tv"]');
                const moviesTabBtn = document.querySelector('.favorites-tab-btn[data-tab="movies"]');
                if (tvTabBtn) tvTabBtn.classList.add('active');
                if (moviesTabBtn) moviesTabBtn.classList.remove('active');
            } else if (books.length > 0 && booksSection) {
                booksSection.classList.add('active');
                const booksTabBtn = document.querySelector('.favorites-tab-btn[data-tab="books"]');
                const moviesTabBtn = document.querySelector('.favorites-tab-btn[data-tab="movies"]');
                if (booksTabBtn) booksTabBtn.classList.add('active');
                if (moviesTabBtn) moviesTabBtn.classList.remove('active');
            } else if (moviesSection) {
                moviesSection.classList.add('active');
            }
        }
    } catch (error) {
        showNotification('Favoriler yüklenirken hata oluştu', 'error');
    }
}

async function quickAddFavorite(tmdbId, title, buttonElement = null, isDetailPage = false) {
    try {
        if (!TokenManager.isAuthenticated()) {
            showNotification('Lütfen giriş yapınız', 'warning');
            return;
        }
        
        const isFav = await FavoritesAPI.isFavorite(tmdbId);
        
        if (isFav.is_favorite) {
            await FavoritesAPI.removeFavorite(tmdbId);
            showNotification(`${title} favorilerden çıkarıldı`, 'success');
            
            if (buttonElement) {
                const svg = buttonElement.querySelector('.heart-icon');
                const isCurrentlyFav = buttonElement.getAttribute('data-is-favorite') === 'true';
                
                if (svg) {
                    svg.classList.remove('filled');
                    svg.setAttribute('fill', 'none');
                }
                buttonElement.setAttribute('data-is-favorite', 'false');
                buttonElement.innerHTML = `
                    <svg class="heart-icon" viewBox="0 0 24 24" fill="none"
                        stroke="white" stroke-width="2">
                        <path d="M12 21s-6.716-4.727-10-9.5C-1.333 7.333 1.333 2 6 2c2.53 0 4 2 
                        6 4 2-2 3.47-4 6-4 4.667 0 7.333 5.333 4 9.5
                        C18.716 16.273 12 21 12 21z"/>
                    </svg>
                    Ekle
                `;
                buttonElement.setAttribute('onclick', `toggleHeartIcon(this); quickAddFavorite('${tmdbId}', '${title}', this)`);
            }
            
            if (isDetailPage && currentContentDetail) {
                currentContentDetail.is_favorite = false;
                const detailBtn = document.getElementById('detailFavoriteBtn');
                if (detailBtn) {
                    detailBtn.textContent = 'Favorilere Ekle';
                    detailBtn.setAttribute('onclick', `quickAddFavorite('${tmdbId}', '${title}', null, true)`);
                }
            }
        } else {
            await FavoritesAPI.addFavorite(tmdbId);
            showNotification(`${title} favorilere eklendi`, 'success');
            
            if (buttonElement) {
                const svg = buttonElement.querySelector('.heart-icon');
                
                if (svg) {
                    svg.classList.add('filled');
                    svg.setAttribute('fill', 'white');
                }
                buttonElement.setAttribute('data-is-favorite', 'true');
                buttonElement.innerHTML = `
                    <svg class="heart-icon filled" viewBox="0 0 24 24" fill="white"
                        stroke="white" stroke-width="2">
                        <path d="M12 21s-6.716-4.727-10-9.5C-1.333 7.333 1.333 2 6 2c2.53 0 4 2 
                        6 4 2-2 3.47-4 6-4 4.667 0 7.333 5.333 4 9.5
                        C18.716 16.273 12 21 12 21z"/>
                    </svg>
                    Çıkar
                `;
                buttonElement.setAttribute('onclick', `toggleHeartIcon(this); quickAddFavorite('${tmdbId}', '${title}', this)`);
            }
            
            if (isDetailPage && currentContentDetail) {
                currentContentDetail.is_favorite = true;
                const detailBtn = document.getElementById('detailFavoriteBtn');
                if (detailBtn) {
                    detailBtn.textContent = 'Favoriden Çıkar';
                    detailBtn.setAttribute('onclick', `quickAddFavorite('${tmdbId}', '${title}', null, true)`);
                }
            }
        }
        
        const favoritesPage = document.getElementById('favoritesPage');
        if (favoritesPage && favoritesPage.style.display !== 'none') {
            await loadFavorites();
        }
    } catch (error) {
        showNotification(error.message || 'Hata oluştu', 'error');
    }
}

async function quickAddBookFavorite(bookId, title, buttonElement = null, isDetailPage = false) {
    try {
        if (!TokenManager.isAuthenticated()) {
            showNotification('Lütfen giriş yapınız', 'warning');
            return;
        }
        
        const isFav = await BookFavoritesAPI.isBookFavorite(bookId);
        
        if (isFav.is_favorite) {
            await BookFavoritesAPI.removeBookFavorite(bookId);
            showNotification(`${title} favorilerden çıkarıldı`, 'success');
            
            if (buttonElement) {
                const svg = buttonElement.querySelector('.heart-icon');
                const isCurrentlyFav = buttonElement.getAttribute('data-is-favorite') === 'true';
                
                if (svg) {
                    svg.classList.remove('filled');
                    svg.setAttribute('fill', 'none');
                }
                buttonElement.setAttribute('data-is-favorite', 'false');
                buttonElement.innerHTML = `
                    <svg class="heart-icon" viewBox="0 0 24 24" fill="none"
                        stroke="white" stroke-width="2">
                        <path d="M12 21s-6.716-4.727-10-9.5C-1.333 7.333 1.333 2 6 2c2.53 0 4 2 
                        6 4 2-2 3.47-4 6-4 4.667 0 7.333 5.333 4 9.5
                        C18.716 16.273 12 21 12 21z"/>
                    </svg>
                    Ekle
                `;
                buttonElement.setAttribute('onclick', `toggleHeartIcon(this); quickAddBookFavorite(${JSON.stringify(bookId)}, ${JSON.stringify(title)}, this)`);
            }
            
            if (isDetailPage && currentContentDetail) {
                currentContentDetail.is_favorite = false;
                const detailBtn = document.getElementById('detailFavoriteBtn');
                if (detailBtn) {
                    detailBtn.textContent = 'Favorilere Ekle';
                    detailBtn.setAttribute('onclick', `quickAddBookFavorite(${JSON.stringify(bookId)}, ${JSON.stringify(title)}, null, true)`);
                }
            }
        } else {
            await BookFavoritesAPI.addBookFavorite(bookId);
            showNotification(`${title} favorilere eklendi`, 'success');
            
            if (buttonElement) {
                const svg = buttonElement.querySelector('.heart-icon');
                
                if (svg) {
                    svg.classList.add('filled');
                    svg.setAttribute('fill', 'white');
                }
                buttonElement.setAttribute('data-is-favorite', 'true');
                buttonElement.innerHTML = `
                    <svg class="heart-icon filled" viewBox="0 0 24 24" fill="white"
                        stroke="white" stroke-width="2">
                        <path d="M12 21s-6.716-4.727-10-9.5C-1.333 7.333 1.333 2 6 2c2.53 0 4 2 
                        6 4 2-2 3.47-4 6-4 4.667 0 7.333 5.333 4 9.5
                        C18.716 16.273 12 21 12 21z"/>
                    </svg>
                    Çıkar
                `;
                buttonElement.setAttribute('onclick', `toggleHeartIcon(this); quickAddBookFavorite(${JSON.stringify(bookId)}, ${JSON.stringify(title)}, this)`);
            }
            
            if (isDetailPage && currentContentDetail) {
                currentContentDetail.is_favorite = true;
                const detailBtn = document.getElementById('detailFavoriteBtn');
                if (detailBtn) {
                    detailBtn.textContent = 'Favoriden Çıkar';
                    detailBtn.setAttribute('onclick', `quickAddBookFavorite(${JSON.stringify(bookId)}, ${JSON.stringify(title)}, null, true)`);
                }
            }
        }
        
        const favoritesPage = document.getElementById('favoritesPage');
        if (favoritesPage && favoritesPage.style.display !== 'none') {
            await loadFavorites();
        }
    } catch (error) {
        showNotification(error.message || 'Hata oluştu', 'error');
    }
}

