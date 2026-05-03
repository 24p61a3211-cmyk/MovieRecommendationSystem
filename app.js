/* ==================== MRS App - Main Application Logic ==================== */

const App = {
  currentUser: null,
  currentMood: null,
  filteredMovies: [],

  init() {
    this.cacheDom();
    this.bindEvents();
    this.checkAuth();
    setTimeout(() => {
      document.getElementById('loading-screen').classList.add('fade-out');
      setTimeout(() => document.getElementById('loading-screen').style.display = 'none', 800);
    }, 1800);
  },

  cacheDom() {
    this.pages = {
      login: document.getElementById('login-page'),
      mood: document.getElementById('mood-page'),
      question: document.getElementById('question-page'),
      results: document.getElementById('results-page')
    };
    this.loginForm = document.getElementById('login-form');
    this.loginError = document.getElementById('login-error');
    this.loginTitle = document.getElementById('login-title');
    this.loginBtn = document.getElementById('login-btn');
    this.toggleLink = document.getElementById('toggle-auth');
    this.nameField = document.getElementById('name-field');
    this.moodGrid = document.getElementById('mood-grid');
    this.questionContainer = document.getElementById('question-container');
    this.movieGrid = document.getElementById('movie-grid');
    this.resultsMoodLabel = document.getElementById('results-mood-label');
    this.modalOverlay = document.getElementById('modal-overlay');
    this.userInitial = document.getElementById('user-initial');
    this.userName = document.getElementById('user-name');
    this.isSignup = false;
  },

  bindEvents() {
    // Auth
    this.loginForm.addEventListener('submit', (e) => { e.preventDefault(); this.handleAuth(); });
    this.toggleLink.addEventListener('click', (e) => {
      if (e.target.tagName === 'A') {
        e.preventDefault();
        this.toggleAuthMode();
      }
    });

    // Modal close
    this.modalOverlay.addEventListener('click', (e) => {
      if (e.target === this.modalOverlay) this.closeModal();
    });
    document.getElementById('modal-close').addEventListener('click', () => this.closeModal());

    // Logout
    document.getElementById('logout-btn').addEventListener('click', (e) => { e.preventDefault(); this.logout(); });

    // Back to moods
    document.getElementById('back-to-moods').addEventListener('click', () => this.showPage('mood'));

    // Header scroll effect
    window.addEventListener('scroll', () => {
      const header = document.querySelector('.app-header');
      if (header) header.classList.toggle('scrolled', window.scrollY > 50);
    });

    // Escape key closes modal
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.closeModal();
    });
  },

  // ==================== AUTH ====================
  checkAuth() {
    const user = localStorage.getItem('mrs_user');
    if (user) {
      this.currentUser = JSON.parse(user);
      this.onLogin();
    } else {
      this.showPage('login');
    }
  },

  handleAuth() {
    const userId = document.getElementById('user-id').value.trim();
    const password = document.getElementById('user-password').value.trim();
    const name = document.getElementById('user-name-input')?.value?.trim();
    this.loginError.textContent = '';

    if (!userId || !password) {
      this.loginError.textContent = 'Please fill in all fields.';
      return;
    }

    if (this.isSignup) {
      if (!name) { this.loginError.textContent = 'Please enter your name.'; return; }
      if (password.length < 4) { this.loginError.textContent = 'Password must be at least 4 characters.'; return; }
      const users = JSON.parse(localStorage.getItem('mrs_users') || '{}');
      if (users[userId]) { this.loginError.textContent = 'User ID already exists. Try signing in.'; return; }
      users[userId] = { name, password, id: userId };
      localStorage.setItem('mrs_users', JSON.stringify(users));
      this.currentUser = users[userId];
      localStorage.setItem('mrs_user', JSON.stringify(this.currentUser));
      this.onLogin();
    } else {
      const users = JSON.parse(localStorage.getItem('mrs_users') || '{}');
      if (!users[userId] || users[userId].password !== password) {
        this.loginError.textContent = 'Invalid User ID or Password.';
        return;
      }
      this.currentUser = users[userId];
      localStorage.setItem('mrs_user', JSON.stringify(this.currentUser));
      this.onLogin();
    }
  },

  toggleAuthMode() {
    this.isSignup = !this.isSignup;
    this.loginError.textContent = '';
    if (this.isSignup) {
      this.loginTitle.textContent = 'Sign Up';
      this.loginBtn.textContent = 'Sign Up';
      this.nameField.style.display = 'block';
      this.toggleLink.innerHTML = 'Already have an account? <a href="#">Sign In</a>';
    } else {
      this.loginTitle.textContent = 'Sign In';
      this.loginBtn.textContent = 'Sign In';
      this.nameField.style.display = 'none';
      this.toggleLink.innerHTML = 'New to MRS? <a href="#">Sign Up now</a>';
    }
  },

  onLogin() {
    this.userInitial.textContent = this.currentUser.name.charAt(0).toUpperCase();
    this.userName.textContent = this.currentUser.name;
    this.renderMoods();
    this.showPage('mood');
  },

  logout() {
    localStorage.removeItem('mrs_user');
    this.currentUser = null;
    this.currentMood = null;
    this.showPage('login');
    document.getElementById('user-id').value = '';
    document.getElementById('user-password').value = '';
  },

  // ==================== PAGES ====================
  showPage(page) {
    Object.values(this.pages).forEach(p => { p.style.display = 'none'; });
    document.querySelectorAll('.app-header').forEach(h => h.style.display = page === 'login' ? 'none' : 'flex');

    switch(page) {
      case 'login': this.pages.login.style.display = 'flex'; break;
      case 'mood': this.pages.mood.style.display = 'block'; break;
      case 'question': this.pages.question.style.display = 'flex'; break;
      case 'results': this.pages.results.style.display = 'block'; break;
    }
    window.scrollTo(0, 0);
  },

  // ==================== MOODS ====================
  renderMoods() {
    this.moodGrid.innerHTML = MOODS.map(mood => `
      <div class="mood-card" onclick="App.selectMood('${mood.id}')" style="--card-bg:${mood.bg}" id="mood-${mood.id}">
        <div style="position:absolute;inset:0;background:${mood.bg};border-radius:inherit;"></div>
        <span class="mood-emoji">${mood.emoji}</span>
        <div class="mood-label">${mood.label}</div>
        <div class="mood-desc">${mood.desc}</div>
      </div>
    `).join('');
  },

  selectMood(moodId) {
    this.currentMood = MOODS.find(m => m.id === moodId);
    this.renderQuestion(moodId);
    this.showPage('question');
  },

  // ==================== QUESTIONS ====================
  renderQuestion(moodId) {
    const q = QUESTIONS[moodId][0];
    const mood = MOODS.find(m => m.id === moodId);
    this.questionContainer.innerHTML = `
      <span class="question-emoji">${mood.emoji}</span>
      <div class="question-text">${q.q}</div>
      <div class="question-options">
        ${q.options.map((opt, i) => `
          <div class="question-option" onclick="App.answerQuestion('${moodId}', ${i})" id="opt-${i}">
            ${opt.label}
          </div>
        `).join('')}
      </div>
    `;
  },

  answerQuestion(moodId, optionIdx) {
    const q = QUESTIONS[moodId][0];
    const filter = q.options[optionIdx].filter;
    const moodMovies = MOVIES.filter(m => m.moods.includes(moodId));
    this.filteredMovies = moodMovies.filter(filter);
    if (this.filteredMovies.length === 0) this.filteredMovies = moodMovies;
    this.renderResults();
    this.showPage('results');
  },

  // ==================== RESULTS ====================
  renderResults() {
    this.resultsMoodLabel.innerHTML = `Movies for your <span>${this.currentMood.emoji} ${this.currentMood.label}</span> mood`;
    this.movieGrid.innerHTML = this.filteredMovies.map(movie => `
      <div class="movie-card" onclick="App.openModal(${movie.id})" id="movie-card-${movie.id}">
        <img src="${movie.poster}" alt="${movie.title}" loading="lazy"
             onerror="this.style.display='none';this.nextElementSibling.style.display='flex';">
        <div class="poster-fallback" style="display:none;">
          <span class="fallback-icon">🎬</span>
          <span class="fallback-title">${movie.title}</span>
          <span class="fallback-year">${movie.year}</span>
        </div>
        <div class="movie-card-overlay">
          <div class="movie-card-title">${movie.title}</div>
          <div class="movie-card-meta">
            <span class="movie-card-rating">★ ${movie.rating}</span>
            <span>${movie.year}</span>
          </div>
        </div>
        <div class="movie-card-play"></div>
      </div>
    `).join('');
  },

  // ==================== MODAL ====================
  openModal(movieId) {
    const movie = MOVIES.find(m => m.id === movieId);
    if (!movie) return;

    document.getElementById('modal-poster').src = movie.poster;
    document.getElementById('modal-poster').onerror = function() {
      this.style.display = 'none';
    };
    document.getElementById('modal-title').textContent = movie.title;
    document.getElementById('modal-rating').textContent = '★ ' + movie.rating;
    document.getElementById('modal-year').textContent = movie.year;
    document.getElementById('modal-genres').textContent = movie.genre.join(' • ');
    document.getElementById('modal-synopsis').textContent = movie.synopsis;
    document.getElementById('modal-netflix-link').href = movie.netflix;
    this.modalOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  },

  closeModal() {
    this.modalOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }
};

// Initialize on DOM ready - handle both cases
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => App.init());
} else {
  App.init();
}
