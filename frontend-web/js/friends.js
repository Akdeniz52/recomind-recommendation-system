let userSearchTimeout = null;

async function loadFriendsSection() {
    await Promise.all([
        loadFriends(),
        loadFriendRequests()
    ]);
}

async function loadFriends() {
    try {
        const response = await FriendsAPI.getFriends();
        const friends = Array.isArray(response) ? response : (response.results || []);
        const friendsList = document.getElementById('friendsList');
        const noFriends = document.getElementById('noFriends');
        
        if (!friendsList) return;
        
        friendsList.innerHTML = '';
        
        if (!friends || friends.length === 0) {
            noFriends.style.display = 'block';
            return;
        }
        
        noFriends.style.display = 'none';
        
        friends.forEach(friendship => {
            const currentUsername = currentUser?.username || '';
            const friend = friendship.requester_username === currentUsername 
                ? friendship.receiver 
                : friendship.requester;
            const friendUsername = friendship.requester_username === currentUsername 
                ? friendship.receiver_username 
                : friendship.requester_username;
            
            const friendCard = createFriendCard(friend, friendUsername, friendship.id);
            friendsList.appendChild(friendCard);
        });
    } catch (error) {
        console.error('Error loading friends:', error);
        showNotification('Arkadaşlar yüklenirken hata oluştu', 'error');
    }
}

async function loadFriendRequests() {
    try {
        const response = await FriendsAPI.getFriendRequests();
        const requests = Array.isArray(response) ? response : (response.results || []);
        const requestsList = document.getElementById('friendRequestsList');
        const noRequests = document.getElementById('noFriendRequests');
        
        if (!requestsList) return;
        
        requestsList.innerHTML = '';
        
        if (!requests || requests.length === 0) {
            noRequests.style.display = 'block';
            return;
        }
        
        noRequests.style.display = 'none';
        
        requests.forEach(request => {
            const requestCard = createFriendRequestCard(request);
            requestsList.appendChild(requestCard);
        });
    } catch (error) {
        console.error('Error loading friend requests:', error);
        showNotification('Arkadaşlık istekleri yüklenirken hata oluştu', 'error');
    }
}

function createFriendCard(friend, username, friendshipId) {
    const card = document.createElement('div');
    card.className = 'friend-card';
    
    const fullName = friend.first_name && friend.last_name 
        ? `${friend.first_name} ${friend.last_name}` 
        : username;
    
    card.innerHTML = `
        <div class="friend-info">
            <div class="friend-avatar">${username.charAt(0).toUpperCase()}</div>
            <div class="friend-details">
                <div class="friend-name">${fullName}</div>
                <div class="friend-username">@${username}</div>
            </div>
        </div>
        <button class="btn-remove-friend" onclick="handleRemoveFriend(${friendshipId})" title="Arkadaşlığı Kaldır">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M18 6L6 18M6 6l12 12"></path>
            </svg>
        </button>
    `;
    
    return card;
}

function createFriendRequestCard(request) {
    const card = document.createElement('div');
    card.className = 'friend-request-card';
    
    const requester = request.requester;
    const fullName = requester.first_name && requester.last_name 
        ? `${requester.first_name} ${requester.last_name}` 
        : request.requester_username;
    
    card.innerHTML = `
        <div class="friend-info">
            <div class="friend-avatar">${request.requester_username.charAt(0).toUpperCase()}</div>
            <div class="friend-details">
                <div class="friend-name">${fullName}</div>
                <div class="friend-username">@${request.requester_username}</div>
            </div>
        </div>
        <div class="friend-request-actions">
            <button class="btn-accept" onclick="handleAcceptRequest(${request.id})" title="Kabul Et">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
            </button>
            <button class="btn-reject" onclick="handleRejectRequest(${request.id})" title="Reddet">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M18 6L6 18M6 6l12 12"></path>
                </svg>
            </button>
        </div>
    `;
    
    return card;
}

async function handleAcceptRequest(requestId) {
    try {
        await FriendsAPI.acceptFriendRequest(requestId);
        showNotification('Arkadaşlık isteği kabul edildi', 'success');
        await loadFriendsSection();
    } catch (error) {
        showNotification(error.message || 'İstek kabul edilirken hata oluştu', 'error');
    }
}

async function handleRejectRequest(requestId) {
    try {
        await FriendsAPI.rejectFriendRequest(requestId);
        showNotification('Arkadaşlık isteği reddedildi', 'success');
        await loadFriendRequests();
    } catch (error) {
        showNotification(error.message || 'İstek reddedilirken hata oluştu', 'error');
    }
}

async function handleRemoveFriend(friendshipId) {
    if (!confirm('Bu kişiyi arkadaş listenizden kaldırmak istediğinize emin misiniz?')) {
        return;
    }
    
    try {
        await FriendsAPI.removeFriend(friendshipId);
        showNotification('Arkadaşlık kaldırıldı', 'success');
        await loadFriends();
    } catch (error) {
        showNotification(error.message || 'Arkadaşlık kaldırılırken hata oluştu', 'error');
    }
}

async function handleSendFriendRequest(username) {
    try {
        await FriendsAPI.sendFriendRequest(username);
        showNotification('Arkadaşlık isteği gönderildi', 'success');
        const searchInput = document.getElementById('userSearchInput');
        if (searchInput) searchInput.value = '';
        const resultsContainer = document.getElementById('userSearchResults');
        if (resultsContainer) resultsContainer.innerHTML = '';
    } catch (error) {
        const errorMsg = error.message || 'İstek gönderilirken hata oluştu';
        showNotification(errorMsg, 'error');
    }
}

async function searchUsers(query) {
    if (!query || query.length < 2) {
        const resultsContainer = document.getElementById('userSearchResults');
        if (resultsContainer) {
            resultsContainer.innerHTML = '';
            resultsContainer.classList.remove('active');
        }
        return;
    }
    
    try {
        const response = await FriendsAPI.searchUsers(query);
        
        let users = [];
        if (Array.isArray(response)) {
            users = response;
        } else if (response && typeof response === 'object') {
            if (Array.isArray(response.results)) {
                users = response.results;
            } else if (Array.isArray(response)) {
                users = response;
            }
        }
        
        displayUserSearchResults(users);
    } catch (error) {
        console.error('Error searching users:', error);
        const resultsContainer = document.getElementById('userSearchResults');
        if (resultsContainer) {
            resultsContainer.innerHTML = '<div class="user-search-no-results">Arama sırasında hata oluştu</div>';
            resultsContainer.classList.add('active');
        }
    }
}

function displayUserSearchResults(users) {
    const resultsContainer = document.getElementById('userSearchResults');
    if (!resultsContainer) return;
    
    resultsContainer.innerHTML = '';
    
    if (!users || users.length === 0) {
        resultsContainer.innerHTML = '<div class="user-search-no-results">Kullanıcı bulunamadı</div>';
        resultsContainer.classList.add('active');
        return;
    }
    
    users.forEach(user => {
        const resultItem = document.createElement('div');
        resultItem.className = 'user-search-result-item';
        
        const fullName = user.first_name && user.last_name 
            ? `${user.first_name} ${user.last_name}` 
            : user.username;
        
        resultItem.innerHTML = `
            <div class="user-search-info">
                <div class="user-search-avatar">${user.username.charAt(0).toUpperCase()}</div>
                <div class="user-search-details">
                    <div class="user-search-name">${fullName}</div>
                    <div class="user-search-username">@${user.username}</div>
                </div>
            </div>
            <button class="btn-send-request" onclick="handleSendFriendRequest('${user.username}')">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                    <circle cx="8.5" cy="7" r="4"></circle>
                    <line x1="20" y1="8" x2="20" y2="14"></line>
                    <line x1="23" y1="11" x2="17" y2="11"></line>
                </svg>
                İstek Gönder
            </button>
        `;
        
        resultsContainer.appendChild(resultItem);
    });
    
    resultsContainer.classList.add('active');
}

function setupUserSearch() {
    const searchInput = document.getElementById('userSearchInput');
    const searchButton = document.getElementById('userSearchButton');
    
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            clearTimeout(userSearchTimeout);
            const query = e.target.value.trim();
            
            if (query.length >= 2) {
                userSearchTimeout = setTimeout(() => {
                    searchUsers(query);
                }, 500);
            } else {
                const resultsContainer = document.getElementById('userSearchResults');
                if (resultsContainer) {
                    resultsContainer.innerHTML = '';
                    resultsContainer.classList.remove('active');
                }
            }
        });
        
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const query = e.target.value.trim();
                if (query.length >= 2) {
                    searchUsers(query);
                }
            }
        });
    }
    
    if (searchButton) {
        searchButton.addEventListener('click', () => {
            const query = searchInput.value.trim();
            if (query.length >= 2) {
                searchUsers(query);
            }
        });
    }
    
    if (!document._userSearchClickHandler) {
        document.addEventListener('click', (e) => {
            const searchWrapper = document.querySelector('.friends-search-wrapper');
            const resultsContainer = document.getElementById('userSearchResults');
            
            if (searchWrapper && searchWrapper.contains(e.target)) {
                return;
            }
            
            if (resultsContainer && resultsContainer.contains(e.target)) {
                return;
            }
            
            if (resultsContainer && resultsContainer.classList.contains('active')) {
                resultsContainer.classList.remove('active');
            }
        }, true);
        document._userSearchClickHandler = true;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    setupUserSearch();
});

