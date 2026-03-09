const audio = document.getElementById('audio');
const playBtn = document.getElementById('play');
const prevBtn = document.getElementById('prev');
const nextBtn = document.getElementById('next');
const playIcon = document.getElementById('play-icon');
const titleEl = document.getElementById('title');
const artistEl = document.getElementById('artist');
const coverEl = document.getElementById('cover');
const bgBlurEl = document.getElementById('bg-blur');
const progressEl = document.getElementById('progress');
const progressContainer = document.getElementById('progress-container');
const currentTimeEl = document.getElementById('current-time');
const durationEl = document.getElementById('duration');
const volumeSlider = document.getElementById('volume');
const volIcon = document.getElementById('vol-icon');
const playlistContainer = document.getElementById('playlist');
const songCountEl = document.getElementById('song-count');
const shuffleBtn = document.getElementById('shuffle');
const repeatBtn = document.getElementById('repeat');
const favBtn = document.getElementById('fav-btn');
const themeBtn = document.getElementById('theme-btn');
const coverWrapper = document.querySelector('.cover-wrapper');

let songs = [];
let songIndex = 0;
let isPlaying = false;
let isShuffle = false;
let isRepeat = false;
let favorites = JSON.parse(localStorage.getItem('sonic_favorites')) || [];

// Apply saved theme
const savedTheme = localStorage.getItem('sonic_theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
updateThemeIcon(savedTheme);

// Fetch songs
async function fetchSongs() {
    try {
        const res = await fetch('data/playlist.json');
        songs = await res.json();
        
        // If data loaded successfully
        if(songs.length > 0) {
            songCountEl.textContent = `${songs.length} songs`;
            loadSong(songs[songIndex]);
            renderPlaylist();
        }
    } catch (err) {
        console.error("Failed to load playlist", err);
        titleEl.textContent = "Error loading songs";
    }
}

// Load song details
function loadSong(song) {
    titleEl.textContent = song.title;
    artistEl.textContent = song.artist;
    audio.src = song.src;
    coverEl.src = song.cover;
    bgBlurEl.style.backgroundImage = `url('${song.cover}')`;
    
    // Update favorite button
    updateFavButton();
    highlightPlaylist();
}

// Play song
function playSong() {
    isPlaying = true;
    audio.play();
    playIcon.className = "fa-solid fa-pause";
    coverWrapper.classList.add('playing');
}

// Pause song
function pauseSong() {
    isPlaying = false;
    audio.pause();
    playIcon.className = "fa-solid fa-play";
    coverWrapper.classList.remove('playing');
}

// Toggle Play/Pause
playBtn.addEventListener('click', () => {
    if (isPlaying) {
        pauseSong();
    } else {
        playSong();
    }
});

// Previous song
function prevSong() {
    if (isShuffle) {
        songIndex = Math.floor(Math.random() * songs.length);
    } else {
        songIndex--;
        if (songIndex < 0) {
            songIndex = songs.length - 1;
        }
    }
    loadSong(songs[songIndex]);
    if(isPlaying) playSong();
}

// Next song
function nextSong() {
    if (isShuffle) {
        let newIndex = songIndex;
        while(newIndex === songIndex && songs.length > 1) {
            newIndex = Math.floor(Math.random() * songs.length);
        }
        songIndex = newIndex;
    } else {
        songIndex++;
        if (songIndex > songs.length - 1) {
            songIndex = 0;
        }
    }
    loadSong(songs[songIndex]);
    if(isPlaying) playSong();
}

prevBtn.addEventListener('click', prevSong);
nextBtn.addEventListener('click', nextSong);

// Render Playlist
function renderPlaylist() {
    playlistContainer.innerHTML = '';
    songs.forEach((song, index) => {
        const item = document.createElement('div');
        item.classList.add('song-item');
        item.setAttribute('data-index', index);
        
        item.innerHTML = `
            <img src="${song.cover}" alt="cover" class="song-item-cover">
            <div class="song-item-info">
                <div class="song-item-title">${song.title}</div>
                <div class="song-item-artist">${song.artist}</div>
            </div>
            <div class="song-item-duration">${song.duration}</div>
        `;
        
        item.addEventListener('click', () => {
            songIndex = index;
            loadSong(songs[songIndex]);
            playSong();
        });
        
        playlistContainer.appendChild(item);
    });
    highlightPlaylist();
}

function highlightPlaylist() {
    const items = document.querySelectorAll('.song-item');
    items.forEach(item => item.classList.remove('active'));
    
    if(items[songIndex]) {
        items[songIndex].classList.add('active');
        // Scroll into view
        items[songIndex].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

// Update Progress
function updateProgress(e) {
    const { duration, currentTime } = e.srcElement;
    
    // Prevent NaN
    if(isNaN(duration)) return;
    
    const progressPercent = (currentTime / duration) * 100;
    progressEl.style.setProperty('--progress', `${progressPercent}%`);
    
    // Format time
    currentTimeEl.textContent = formatTime(currentTime);
    durationEl.textContent = formatTime(duration);
}

// Format time Helper
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

// Set Progress on click
function setProgress(e) {
    const width = this.clientWidth;
    const clickX = e.offsetX;
    const duration = audio.duration;
    
    if(isNaN(duration)) return;
    audio.currentTime = (clickX / width) * duration;
}

audio.addEventListener('timeupdate', updateProgress);
progressContainer.addEventListener('click', setProgress);

// Load metadata to get duration early
audio.addEventListener('loadedmetadata', () => {
    durationEl.textContent = formatTime(audio.duration);
});

// Song end
audio.addEventListener('ended', () => {
    if (isRepeat) {
        audio.currentTime = 0;
        playSong();
    } else {
        nextSong();
    }
});

// Volume Control
volumeSlider.addEventListener('input', (e) => {
    const value = e.target.value;
    audio.volume = value;
    
    // Update icon
    if(value == 0) {
        volIcon.className = 'fa-solid fa-volume-xmark';
    } else if (value < 0.5) {
        volIcon.className = 'fa-solid fa-volume-low';
    } else {
        volIcon.className = 'fa-solid fa-volume-high';
    }
});

// Shuffle & Repeat
shuffleBtn.addEventListener('click', () => {
    isShuffle = !isShuffle;
    shuffleBtn.classList.toggle('active');
});

repeatBtn.addEventListener('click', () => {
    isRepeat = !isRepeat;
    repeatBtn.classList.toggle('active');
});

// Favorites
function updateFavButton() {
    const currentSongId = songs[songIndex]?.id;
    if (favorites.includes(currentSongId)) {
        favBtn.innerHTML = '<i class="fa-solid fa-heart"></i>';
        favBtn.classList.add('favorited');
    } else {
        favBtn.innerHTML = '<i class="fa-regular fa-heart"></i>';
        favBtn.classList.remove('favorited');
    }
}

favBtn.addEventListener('click', () => {
    if(songs.length === 0) return;
    
    const currentSongId = songs[songIndex].id;
    const idx = favorites.indexOf(currentSongId);
    
    if (idx > -1) {
        favorites.splice(idx, 1);
    } else {
        favorites.push(currentSongId);
    }
    
    localStorage.setItem('sonic_favorites', JSON.stringify(favorites));
    updateFavButton();
});

// Theme Toggle
themeBtn.addEventListener('click', () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('sonic_theme', newTheme);
    
    updateThemeIcon(newTheme);
});

function updateThemeIcon(theme) {
    if (theme === 'dark') {
        themeBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
    } else {
        themeBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
    }
}

// Initial Fetch
fetchSongs();
