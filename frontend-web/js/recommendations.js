function showRecommendationsTab(tab) {
    const tabButtons = document.querySelectorAll('#recommendationsPage .favorites-tab-btn');
    tabButtons.forEach(btn => btn.classList.remove('active'));
    
    const clickedBtn = document.querySelector(`#recommendationsPage .favorites-tab-btn[data-tab="${tab}"]`);
    if (clickedBtn) {
        clickedBtn.classList.add('active');
    }
    
    const moviesSection = document.getElementById('recommendationsMoviesSection');
    const tvSection = document.getElementById('recommendationsTVSection');
    const booksSection = document.getElementById('recommendationsBooksSection');
    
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

async function loadRecommendations() {
    const recommendationsMoviesList = document.getElementById('recommendationsMoviesList');
    const recommendationsTVList = document.getElementById('recommendationsTVList');
    const recommendationsBooksList = document.getElementById('recommendationsBooksList');
    const noRecommendations = document.getElementById('noRecommendations');
    const noRecommendationsMovies = document.getElementById('noRecommendationsMovies');
    const noRecommendationsTV = document.getElementById('noRecommendationsTV');
    const noRecommendationsBooks = document.getElementById('noRecommendationsBooks');

    if (recommendationsMoviesList) {
        recommendationsMoviesList.innerHTML = '<div class="search-loading" style="padding: 40px 20px; text-align: center; color: #8AB6D6;">🎬 Film önerileri hazırlanıyor...</div>';
    }
    if (recommendationsTVList) {
        recommendationsTVList.innerHTML = '<div class="search-loading" style="padding: 40px 20px; text-align: center; color: #8AB6D6;">📺 Dizi önerileri hazırlanıyor...</div>';
    }
    if (recommendationsBooksList) {
        recommendationsBooksList.innerHTML = '<div class="search-loading" style="padding: 40px 20px; text-align: center; color: #8AB6D6;">📚 Kitap önerileri hazırlanıyor...</div>';
    }
    
    if (noRecommendations) noRecommendations.style.display = 'none';
    if (noRecommendationsMovies) noRecommendationsMovies.style.display = 'none';
    if (noRecommendationsTV) noRecommendationsTV.style.display = 'none';
    if (noRecommendationsBooks) noRecommendationsBooks.style.display = 'none';

    try {
        let movies = [];
        let tvShows = [];
        let books = [];
        
        try {
            movies = await RecommendationsAPI.getMovieRecommendations(null, 30);
        } catch (error) {
            console.error('Film önerileri yüklenirken hata:', error);
            movies = [];
        }
        
        try {
            tvShows = await RecommendationsAPI.getTVRecommendations(null, 20);
        } catch (error) {
            console.error('Dizi önerileri yüklenirken hata:', error);
            tvShows = [];
        }
        
        try {
            books = await RecommendationsAPI.getBookRecommendations(null, 30);
        } catch (error) {
            console.error('Kitap önerileri yüklenirken hata:', error);
            books = [];
        }

        const hasAnyRecommendations = (movies && movies.length > 0) || 
                                      (tvShows && tvShows.length > 0) || 
                                      (books && books.length > 0);

        if (!hasAnyRecommendations) {
            if (recommendationsMoviesList) recommendationsMoviesList.innerHTML = '';
            if (recommendationsTVList) recommendationsTVList.innerHTML = '';
            if (recommendationsBooksList) recommendationsBooksList.innerHTML = '';
            
            if (noRecommendations) noRecommendations.style.display = 'block';
            if (noRecommendationsMovies) noRecommendationsMovies.style.display = 'none';
            if (noRecommendationsTV) noRecommendationsTV.style.display = 'none';
            if (noRecommendationsBooks) noRecommendationsBooks.style.display = 'none';
            
            const moviesSection = document.getElementById('recommendationsMoviesSection');
            if (moviesSection) {
                moviesSection.classList.add('active');
            }
        } else {
            if (recommendationsMoviesList) {
                if (movies && movies.length > 0) {
                    displayContentGrid('recommendationsMoviesList', movies);
                    if (noRecommendationsMovies) noRecommendationsMovies.style.display = 'none';
                } else {
                    recommendationsMoviesList.innerHTML = '';
                    if (noRecommendationsMovies) noRecommendationsMovies.style.display = 'block';
                }
            }

            if (recommendationsTVList) {
                if (tvShows && tvShows.length > 0) {
                    displayContentGrid('recommendationsTVList', tvShows);
                    if (noRecommendationsTV) noRecommendationsTV.style.display = 'none';
                } else {
                    recommendationsTVList.innerHTML = '';
                    if (noRecommendationsTV) noRecommendationsTV.style.display = 'block';
                }
            }

            if (recommendationsBooksList) {
                if (books && books.length > 0) {
                    displayContentGrid('recommendationsBooksList', books);
                    if (noRecommendationsBooks) noRecommendationsBooks.style.display = 'none';
                } else {
                    recommendationsBooksList.innerHTML = '';
                    if (noRecommendationsBooks) noRecommendationsBooks.style.display = 'block';
                }
            }

            if (noRecommendations) noRecommendations.style.display = 'none';
            
            const moviesSection = document.getElementById('recommendationsMoviesSection');
            const tvSection = document.getElementById('recommendationsTVSection');
            const booksSection = document.getElementById('recommendationsBooksSection');
            
            if (movies && movies.length > 0 && moviesSection) {
                moviesSection.classList.add('active');
            } else if (tvShows && tvShows.length > 0 && tvSection) {
                tvSection.classList.add('active');
                const tvTabBtn = document.querySelector('#recommendationsPage .favorites-tab-btn[data-tab="tv"]');
                const moviesTabBtn = document.querySelector('#recommendationsPage .favorites-tab-btn[data-tab="movies"]');
                if (tvTabBtn) tvTabBtn.classList.add('active');
                if (moviesTabBtn) moviesTabBtn.classList.remove('active');
            } else if (books && books.length > 0 && booksSection) {
                booksSection.classList.add('active');
                const booksTabBtn = document.querySelector('#recommendationsPage .favorites-tab-btn[data-tab="books"]');
                const moviesTabBtn = document.querySelector('#recommendationsPage .favorites-tab-btn[data-tab="movies"]');
                if (booksTabBtn) booksTabBtn.classList.add('active');
                if (moviesTabBtn) moviesTabBtn.classList.remove('active');
            } else if (moviesSection) {
                moviesSection.classList.add('active');
            }
        }
    } catch (error) {
        console.error('Öneriler yüklenirken hata:', error);
        showNotification('Öneriler yüklenirken hata oluştu: ' + (error.message || 'Bilinmeyen hata'), 'error');
    }
}

