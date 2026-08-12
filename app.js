'use strict';

const storage = {
  getItem(key) {
    try { return window.localStorage.getItem(key); } catch (_) { return null; }
  },
  setItem(key, value) {
    try { window.localStorage.setItem(key, String(value)); return true; } catch (_) { return false; }
  },
  removeItem(key) {
    try { window.localStorage.removeItem(key); return true; } catch (_) { return false; }
  }
};

// ============================================================
//  ТЕМА
// ============================================================
function toggleTheme() {
  const html = document.documentElement;
  const current = html.dataset.theme || 'light';
  const next = current === 'light' ? 'dark' : 'light';
  html.dataset.theme = next;
  storage.setItem('theme', next);
  document.getElementById('themeToggle').textContent = next === 'dark' ? '☀️' : '🌙';
  setTimeout(() => { updateHubChart(); if(document.getElementById('view-calculator').classList.contains('active')) updateCalc(); if(document.getElementById('view-challenge').classList.contains('active')) renderChallengeChart(); }, 100);
}
(function initTheme() {
  const saved = storage.getItem('theme') || 'light';
  document.documentElement.dataset.theme = saved;
  document.getElementById('themeToggle').textContent = saved === 'dark' ? '☀️' : '🌙';
})();

// ============================================================
//  НАВИГАЦИЯ
// ============================================================
// ============================================================
//  ТОСТЫ + КОНФЕТТИ (для достижений и завершения активностей)
// ============================================================
function showToast(text) {
  const stack = document.getElementById('toastStack');
  if (!stack) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 3100);
}
function celebrate() {
  const colors = ['#16a34a', '#0d9488', '#8b5cf6', '#f59e0b', '#e11d48', '#4ade80'];
  for (let i = 0; i < 40; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    const size = 6 + Math.random() * 6;
    piece.style.left = Math.random() * 100 + 'vw';
    piece.style.width = size + 'px';
    piece.style.height = (size * 0.4) + 'px';
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDuration = (2.2 + Math.random() * 1.4) + 's';
    piece.style.animationDelay = (Math.random() * 0.3) + 's';
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 4000);
  }
}

// ============================================================
//  SCROLL REVEAL
// ============================================================
let _revealObserver = null;
function initScrollReveal() {
  document.querySelectorAll('.hub-card, .stat-card, .topic-card, .result-card, .fact-of-day, .live-stats, .chart-card, .game-card, .stat-block')
    .forEach(el => el.classList.add('reveal-on-scroll'));
  if (!_revealObserver) {
    _revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('revealed'); _revealObserver.unobserve(entry.target); } });
    }, { threshold: 0.08 });
  }
  document.querySelectorAll('.reveal-on-scroll:not(.revealed)').forEach(el => _revealObserver.observe(el));
}

// ============================================================
//  ПРИВЕТСТВИЕ / ПЕРСОНАЛИЗАЦИЯ
// ============================================================
function openWelcomeModal() {
  document.getElementById('welcomeNameInput').value = storage.getItem('userName') || '';
  document.getElementById('welcomeModal').classList.add('active');
  setTimeout(() => document.getElementById('welcomeNameInput').focus(), 100);
}
function saveWelcomeName() {
  const val = document.getElementById('welcomeNameInput').value.trim();
  if (val) storage.setItem('userName', val);
  storage.setItem('welcomeSeen', 'true');
  document.getElementById('welcomeModal').classList.remove('active');
  applyGreeting();
}
function skipWelcomeName() {
  storage.setItem('welcomeSeen', 'true');
  document.getElementById('welcomeModal').classList.remove('active');
  applyGreeting();
}
function applyGreeting() {
  const name = storage.getItem('userName');
  const hgEl = document.getElementById('headerGreeting');
  const heroEl = document.getElementById('heroGreeting');
  const hour = new Date().getHours();
  const timeGreeting = hour < 6 ? 'Доброй ночи' : hour < 12 ? 'Доброе утро' : hour < 18 ? 'Добрый день' : 'Добрый вечер';
  if (name) { document.getElementById('hgName').textContent = name; hgEl.style.display = 'flex'; }
  else { hgEl.style.display = 'none'; }
  const visits = parseInt(storage.getItem('visitCount') || '0') + 1;
  storage.setItem('visitCount', visits);
  const streak = parseInt(storage.getItem('challengeStreak') || '0');
  let text;
  if (!name) { text = visits <= 1 ? 'Добро пожаловать на портал экологии' : timeGreeting + '! Продолжаем изучать планету'; }
  else if (visits <= 1) { text = timeGreeting + ', ' + name + '! Рады видеть тебя здесь впервые'; }
  else if (streak >= 2) { text = 'С возвращением, ' + name + '! Серия челленджей: ' + streak + ' дн. подряд'; }
  else { text = timeGreeting + ', ' + name + '! Это уже ' + visits + '-й визит - продолжаем?'; }
  heroEl.textContent = text;
  heroEl.style.display = 'block';
}

function showView(id) {
  if (id !== 'view-arcade' && typeof arcadeRunning !== 'undefined' && arcadeRunning) {
    arcadeRunning = false;
    cancelAnimationFrame(arcadeRAF);
  }
  document.querySelectorAll('.app-view').forEach(el => el.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  updateScoreDisplay();
  updateHubStats();
  setTimeout(initScrollReveal, 50);
  updateBottomNav(id);
}

// ============================================================
//  НИЖНЯЯ НАВИГАЦИЯ
// ============================================================
const BOTTOM_NAV_MAP = { 'view-hub': 'nav-home', 'view-library': 'nav-library', 'view-lecture-article': 'nav-library', 'view-trivia': 'nav-trivia', 'view-games': 'nav-games', 'view-arcade': 'nav-games', 'view-memory': 'nav-games', 'view-sort': 'nav-games', 'view-stats': 'nav-stats' };
function updateBottomNav(id) {
  const target = BOTTOM_NAV_MAP[id] || null;
  document.querySelectorAll('.bottom-nav-item').forEach(el => el.classList.toggle('active', el.id === target));
}

// ============================================================
//  СИСТЕМА ОЧКОВ
// ============================================================
function safeJSON(value, fallback) {
  try {
    const parsed = JSON.parse(value);
    return parsed === null || typeof parsed !== 'object' ? fallback : parsed;
  } catch (_) {
    return fallback;
  }
}
function safeInt(value, fallback = 0) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}
const STORAGE_VERSION = 4;
(function migrateStorage() {
  const key = 'ecoPopStorageVersion';
  const current = safeInt(storage.getItem(key), 0);
  if (current < STORAGE_VERSION) {
    // Старые тестовые очки не переносятся в новую систему.
    if (current === 0) storage.removeItem('ecoScore');
    storage.setItem(key, STORAGE_VERSION);
  }
})();
const ecoScore = {
  get: () => parseInt(storage.getItem('ecoScore') || '0'),
  add: (points) => {
    const current = ecoScore.get();
    const newScore = current + points;
    storage.setItem('ecoScore', newScore);
    logScoreHistory(newScore);
    updateScoreDisplay();
    updateHubStats();
    checkBadges();
    return newScore;
  }
};
function logScoreHistory(score) {
  const today = new Date().toISOString().slice(0, 10);
  const log = safeJSON(storage.getItem('scoreLog'), []);
  const last = log[log.length - 1];
  if (last && last.date === today) { last.score = score; }
  else { log.push({ date: today, score: score }); }
  if (log.length > 60) log.shift();
  storage.setItem('scoreLog', JSON.stringify(log));
}
function updateScoreDisplay() {
  const score = ecoScore.get();
  document.querySelectorAll('.header-score, #headerScore').forEach(el => { el.textContent = '⭐ ' + score; });
}
function updateHubStats() {
  document.getElementById('statScore').textContent = ecoScore.get();
  document.getElementById('statLectures').textContent = getTotalLecturesDone();
  document.getElementById('statChallenges').textContent = safeJSON(storage.getItem('doneChallenges'), []).length;
}

// ============================================================
//  ДОСТИЖЕНИЯ
// ============================================================
const BADGES = [
  { id: 'first_lecture', name: 'Первая лекция', icon: '📖', desc: 'Пройди первую лекцию' },
  { id: 'eco_learner', name: 'Эко-ученик', icon: '🌱', desc: 'Пройди 6 лекций' },
  { id: 'quiz_master', name: 'Мастер викторины', icon: '🧠', desc: 'Правильно ответь на 30 вопросов' },
  { id: 'challenger', name: 'Челленджер', icon: '🔥', desc: 'Выполни 3 челленджа' },
  { id: 'carbon_hero', name: 'Герой климата', icon: '🌍', desc: 'Рассчитай углеродный след' },
  { id: 'gamer', name: 'Эко-геймер', icon: '🎮', desc: 'Сыграй во все игры' },
  { id: 'storyteller', name: 'Рассказчик', icon: '📝', desc: 'Создай свою историю' },
  { id: 'eco_guru', name: 'Эко-гуру', icon: '🌟', desc: 'Набери 1000 очков' },
];
function getUnlockedBadges() { return safeJSON(storage.getItem('badges'), []); }
function unlockBadge(id) {
  const unlocked = getUnlockedBadges();
  if (!unlocked.includes(id)) {
    unlocked.push(id);
    storage.setItem('badges', JSON.stringify(unlocked));
    updateBadgeSummary();
    const badge = BADGES.find(b => b.id === id);
    if (badge) setTimeout(() => { celebrate(); showToast(badge.icon + ' Новое достижение: ' + badge.name); }, 300);
  }
}
function checkBadges() {
  const score = ecoScore.get();
  const lecturesDone = getTotalLecturesDone();
  const triviaCorrect = parseInt(storage.getItem('triviaCorrect') || '0');
  const challengesDone = safeJSON(storage.getItem('doneChallenges'), []).length;
  const hasCalc = storage.getItem('calcDone') === 'true';
  const hasCreative = storage.getItem('creativeDone') === 'true';
  if (lecturesDone >= 1) unlockBadge('first_lecture');
  if (lecturesDone >= 6) unlockBadge('eco_learner');
  if (triviaCorrect >= 30) unlockBadge('quiz_master');
  if (challengesDone >= 3) unlockBadge('challenger');
  if (hasCalc) unlockBadge('carbon_hero');
  if (hasCreative) unlockBadge('storyteller');
  if (score >= 1000) unlockBadge('eco_guru');
}
function updateBadgeSummary() {
  const unlocked = getUnlockedBadges();
  document.getElementById('badgeSummary').textContent = '🏆 Достижений: ' + unlocked.length + ' / ' + BADGES.length;
}
function renderBadges() {
  const grid = document.getElementById('badgesGrid');
  const unlocked = getUnlockedBadges();
  grid.innerHTML = BADGES.map(b => `
    <div class="badge-item ${unlocked.includes(b.id) ? '' : 'locked'}">
      <div class="badge-icon">${b.icon}</div>
      <div class="badge-name">${b.name}</div>
    </div>
  `).join('');
}

// ============================================================
//  СТАТИСТИКА (профиль)
// ============================================================
const LEVELS = [
  { min: 0, name: 'Новичок' }, { min: 100, name: 'Ученик природы' }, { min: 300, name: 'Знаток экологии' },
  { min: 600, name: 'Эко-эксперт' }, { min: 1000, name: 'Хранитель планеты' }, { min: 1800, name: 'Эко-гуру' }
];

function renderStats() {
  const score = ecoScore.get();
  const lecturesDone = getTotalLecturesDone();
  const triviaCorrect = parseInt(storage.getItem('triviaCorrect') || '0');
  const challengesDone = safeJSON(storage.getItem('doneChallenges'), []).length;
  const streak = parseInt(storage.getItem('challengeStreak') || '0');
  const badgesUnlocked = getUnlockedBadges().length;
  const visits = parseInt(storage.getItem('visitCount') || '1');
  const calcTotal = storage.getItem('calcTotal');
  const arcadeHigh = parseInt(storage.getItem('arcadeHighScore') || '0');

  let levelIdx = 0;
  for (let i = 0; i < LEVELS.length; i++) if (score >= LEVELS[i].min) levelIdx = i;
  const level = LEVELS[levelIdx];
  const next = LEVELS[levelIdx + 1];
  document.getElementById('statsLevel').textContent = level.name;
  document.getElementById('statsScoreBig').textContent = score.toLocaleString('ru-RU');
  if (next) {
    const pct = Math.min(100, Math.round(((score - level.min) / (next.min - level.min)) * 100));
    document.getElementById('statsLevelBar').style.width = pct + '%';
    document.getElementById('statsNextLevel').textContent = 'До уровня «' + next.name + '»: ' + (next.min - score) + ' очков';
  } else {
    document.getElementById('statsLevelBar').style.width = '100%';
    document.getElementById('statsNextLevel').textContent = 'Максимальный уровень достигнут!';
  }

  const blocks = [
    { icon: 'book', color: 'linear-gradient(135deg,#0d8a3f,#7c3aed)', value: lecturesDone + ' / 14', label: 'Лекций пройдено' },
    { icon: 'quiz', color: 'linear-gradient(135deg,#10b981,#0d9488)', value: triviaCorrect + ' / 50', label: 'Верных ответов' },
    { icon: 'trophy', color: 'linear-gradient(135deg,#f59e0b,#f97316)', value: badgesUnlocked + ' / ' + BADGES.length, label: 'Достижений' },
    { icon: 'flame', color: 'linear-gradient(135deg,#e11d48,#ec4899)', value: streak + ' дн.', label: 'Серия челленджей' },
    { icon: 'leaf', color: 'linear-gradient(135deg,#0891b2,#0d9488)', value: calcTotal ? calcTotal + ' т' : '-', label: 'Углеродный след/год' },
    { icon: 'visits', color: 'linear-gradient(135deg,#7c3aed,#4f46e5)', value: visits, label: 'Визитов на сайт' }
  ];
  const iconSvgs = {
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="7" height="16" rx="1"/><rect x="13" y="4" width="7" height="16" rx="1"/></svg>',
    quiz: '<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 2-2.5 2-2.5 4"/><circle cx="12" cy="17" r="0.6" fill="white" stroke="none"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 5H5a2 2 0 0 0 0 4h1"/><path d="M16 5h3a2 2 0 0 1 0 4h-1"/><line x1="12" y1="13" x2="12" y2="17"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="17" x2="12" y2="20"/></svg>',
    flame: '<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2c1 4-3 5-3 9a3 3 0 0 0 6 0c1 1 2 2.5 2 4.5A5 5 0 0 1 7 15.5C7 10 12 8 12 2Z"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21c8 0 14-6 14-14V5h-2C9 5 5 11 5 19v2Z"/><path d="M5 21c0-5 3-9 7-11"/></svg>',
    visits: '<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>'
  };
  document.getElementById('statsGrid').innerHTML = blocks.map(b => `
    <div class="stat-block">
      <div class="stat-block-icon" style="background:${b.color};">${iconSvgs[b.icon]}</div>
      <div><div class="stat-block-value">${b.value}</div><div class="stat-block-label">${b.label}</div></div>
    </div>
  `).join('');

  const badgeBox = document.getElementById('statsBadgeChart');
  if (badgeBox) {
    const totalBadges = Math.max(1, BADGES.length);
    const pct = Math.round(badgesUnlocked / totalBadges * 100);
    badgeBox.innerHTML = '<div class="badge-progress-chart"><div class="badge-ring" style="--pct:' + pct + '%"><div><strong>' + badgesUnlocked + '</strong><span>из ' + BADGES.length + '</span></div></div><div class="badge-progress-copy"><b>' + pct + '% достижений</b><span>Открывай лекции, отвечай на вопросы и выполняй задания, чтобы открыть остальные.</span></div></div>';
  }

  const impactTrees = Math.max(1, Math.round(score / 25));
  document.getElementById('impactCard').innerHTML = `
    <div class="impact-card-icon">🌳</div>
    <div class="impact-card-text">Твои очки - это игровая метафора, но для наглядности: если бы каждые 25 очков соответствовали посаженному дереву, у тебя было бы <strong>${impactTrees} ${impactTrees === 1 ? 'дерево' : impactTrees < 5 ? 'дерева' : 'деревьев'}</strong>. Каждая пройденная лекция и решённый вопрос - это реальные знания, которые никуда не исчезнут.</div>
  `;
}
function shareStats() {
  const score = ecoScore.get();
  const lecturesDone = getTotalLecturesDone();
  const text = 'Мой прогресс на портале "Экология Внутри": ' + score + ' очков, ' + lecturesDone + ' лекций пройдено. Присоединяйся!';
  if (navigator.share) {
    navigator.share({ title: 'Экология Внутри', text }).catch(() => {});
  } else {
    navigator.clipboard.writeText(text).then(() => showToast('Текст скопирован в буфер обмена'));
  }
}

// ============================================================
//  БИБЛИОТЕКА (14 лекций)
// ============================================================
const LECTURES_DATA = {
  ecology: {
    id: 'ecology', title: '🌍 Основы экологии', desc: 'Познакомься с базовыми понятиями экологии, биоразнообразием и устройством природы', color: '#0d8a3f',
    image: 'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E',
    articles: [
      { id: 'ecosystem', title: 'Что такое экосистема?', icon: '🌿',
        content: `<img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" alt="Лесная экосистема">
          <h2>🌿 Что такое экосистема?</h2>
          <p><strong>Экосистема</strong> - это сообщество живых организмов (биоценоз) и их среды обитания (биотоп), связанных обменом веществ и энергии. Это фундаментальное понятие, введённое ботаником Артуром Тэнсли в 1935 году.</p>
          <div class="fact-box"><p><strong>📊 Факт:</strong> В мире насчитывается более <span class="data-highlight">1 млн</span> различных экосистем - от тропических лесов до глубоководных желобов Марианской впадины. Каждая из них уникальна и неповторима.</p></div>
          <h3>🧩 Три компонента экосистемы</h3>
          <div class="info-grid">
            <div class="info-card"><div class="info-num">🌱</div><div class="info-label"><strong>Производители</strong><br>Растения, водоросли, цианобактерии. Превращают солнечную энергию в органическое вещество через фотосинтез.</div></div>
            <div class="info-card"><div class="info-num">🐾</div><div class="info-label"><strong>Потребители</strong><br>Животные, грибы, бактерии. Питаются готовой органикой или другими организмами.</div></div>
            <div class="info-card"><div class="info-num">💀</div><div class="info-label"><strong>Редуценты</strong><br>Бактерии и грибы. Разлагают мёртвую органику, возвращая питательные вещества в почву.</div></div>
            <div class="info-card"><div class="info-num">☀️</div><div class="info-label"><strong>Источник энергии</strong><br>Солнце - практически единственный источник энергии для большинства экосистем Земли.</div></div>
          </div>
          <div class="chain-visual">☀️ Солнце → 🌱 Производители → 🐛 Первичные потребители → 🐦 Вторичные потребители → 🦊 Третичные потребители → 💀 Редуценты → 🔄 Питательные вещества возвращаются к производителям</div>
          <p>Современные исследования показывают, что экосистемы Земли поглощают около <strong>50% антропогенных выбросов CO₂</strong> (IPCC, 2021). Океаны и леса выступают как гигантские «углеродные насосы», стабилизируя климат планеты.</p>
          
          <img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" style="margin:26px 0;" alt="Иллюстрация к теме">
          <div class="source-line">Источники: IPCC AR6 (2021), Encyclopedia of Ecology (Elsevier)</div>
          <div class="quiz-block"><p style="font-weight:700;margin-bottom:12px;">🧠 Проверь себя:</p>
            <div class="q-item" data-correct="2"><p style="font-weight:600;font-size:14.5px;margin-bottom:10px;">Что такое экосистема?</p>
              <button class="q-opt" data-idx="0">Группа животных в лесу</button>
              <button class="q-opt" data-idx="1">Только растения на участке</button>
              <button class="q-opt" data-idx="2">Сообщество организмов и их среды обитания</button>
              <button class="q-opt" data-idx="3">Только вода в океане</button>
            </div></div>` },
      { id: 'food_chains', title: 'Пищевые цепи и энергия', icon: '🔗',
        content: `<img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" alt="Пищевая цепь">
          <h2>🔗 Пищевые цепи и энергия</h2>
          <p><strong>Пищевая цепь</strong> - это последовательность организмов, где каждый служит пищей для следующего. В реальности природные сообщества образуют сложные <strong>пищевые сети</strong> - переплетение множества цепей.</p>
          <div class="fact-box"><p><strong>📊 Факт:</strong> В океане пищевая цепь может иметь до <span class="data-highlight">6 звеньев</span>: фитопланктон → зоопланктон → мелкая рыба → крупная рыба → тюлень → касатка. При этом передаётся лишь <strong>10% энергии</strong> на каждом уровне (правило Линдемана).</p></div>
          <h3>⚡ Закон 10%</h3>
          <p>Экологический закон, сформулированный Раймондом Линдеманом в 1942 году, гласит: при переходе энергии от одного трофического уровня к другому сохраняется лишь около 10%. Остальное теряется в виде тепла при дыхании и метаболизме.</p>
          <div class="chain-visual">🌾 Зерно (1000 ккал) → 🐭 Мышь (100 ккал) → 🐍 Уж (10 ккал) → 🦅 Орёл (1 ккал)</div>
          <p>Именно поэтому хищники редко образуют длинные цепи - энергии просто не хватает. В тропических лесах Амазонии учёные обнаружили цепочки длиной до <strong>5-6 звеньев</strong>, тогда как в тундре обычно 3-4 звена.</p>
          
          <img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" style="margin:26px 0;" alt="Иллюстрация к теме">
          <div class="source-line">Источники: Lindeman (1942), Ecology Letters (2020)</div>
          <div class="quiz-block"><p style="font-weight:700;margin-bottom:12px;">🧠 Проверь себя:</p>
            <div class="q-item" data-correct="1"><p style="font-weight:600;font-size:14.5px;margin-bottom:10px;">Сколько энергии передаётся на следующий трофический уровень?</p>
              <button class="q-opt" data-idx="0">50%</button>
              <button class="q-opt" data-idx="1">Около 10%</button>
              <button class="q-opt" data-idx="2">90%</button>
              <button class="q-opt" data-idx="3">25%</button>
            </div></div>` },
      { id: 'biomes', title: 'Биомы Земли', icon: '🌎',
        content: `<img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" alt="Биомы">
          <h2>🌎 Биомы Земли</h2>
          <p><strong>Биом</strong> - это крупное природное сообщество, определяемое климатом, почвами, растительностью и фауной. Биомы охватывают огромные территории и являются основными экологическими зонами планеты.</p>
          <div class="info-grid">
            <div class="info-card"><div class="info-num">🌲</div><div class="info-label"><strong>Тайга</strong><br>Крупнейший наземный биом. Занимает 17% суши. Хранит ~30% наземного углерода.</div></div>
            <div class="info-card"><div class="info-num">🌴</div><div class="info-label"><strong>Тропические леса</strong><br>6% поверхности Земли, но ~50% всех видов. «Аптека планеты».</div></div>
            <div class="info-card"><div class="info-num">🌾</div><div class="info-label"><strong>Саванны</strong><br>20% суши. Дом для крупнейших млекопитающих: слонов, жирафов, львов.</div></div>
            <div class="info-card"><div class="info-num">❄️</div><div class="info-label"><strong>Тундра</strong><br>Вечная мерзлота хранит ~1.5 трлн тонн углерода - вдвое больше, чем в атмосфере.</div></div>
          </div>
          <div class="fact-box"><p><strong>📊 Факт:</strong> Тропические леса Амазонии производят около <span class="data-highlight">20%</span> кислорода планеты и поглощают около 2 млрд тонн CO₂ ежегодно (NASA, 2023).</p></div>
          <p>Современные климатические модели показывают, что к 2100 году до <strong>40% нынешних биомов</strong> могут существенно измениться из-за глобального потепления. Тундра может исчезнуть полностью, уступив место тайге.</p>
          
          <img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" style="margin:26px 0;" alt="Иллюстрация к теме">
          <div class="source-line">Источники: NASA Earth Observatory, WWF Living Planet Report 2024</div>
          <div class="quiz-block"><p style="font-weight:700;margin-bottom:12px;">🧠 Проверь себя:</p>
            <div class="q-item" data-correct="1"><p style="font-weight:600;font-size:14.5px;margin-bottom:10px;">Какой биом хранит больше всего наземного углерода?</p>
              <button class="q-opt" data-idx="0">Тропические леса</button>
              <button class="q-opt" data-idx="1">Тайга</button>
              <button class="q-opt" data-idx="2">Саванны</button>
              <button class="q-opt" data-idx="3">Тундра</button>
            </div></div>` }
    ]
  },
  climate: {
    id: 'climate', title: '🌡️ Изменение климата', desc: 'Почему температура растёт, что говорит IPCC и что нас ждёт в будущем', color: '#f59e0b',
    image: 'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E',
    articles: [
      { id: 'greenhouse', title: 'Парниковый эффект', icon: '🔥',
        content: `<img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" alt="Глобальное потепление">
          <h2>🔥 Парниковый эффект</h2>
          <p><strong>Парниковый эффект</strong> - естественный процесс нагрева Земли благодаря парниковым газам (CO₂, метан CH₄, закись азота N₂O, водяной пар). Без него средняя температура на планете составила бы <strong>-18°C</strong> вместо нынешних +15°C.</p>
          <div class="fact-box"><p><strong>📊 Факт (IPCC, 2023):</strong> Концентрация CO₂ в атмосфере выросла на <span class="data-highlight">50%</span> с доиндустриальной эпохи - с 280 до 420 ppm. Это самый высокий уровень за последние 2 млн лет.</p></div>
          <h3>🔄 Механизм</h3>
          <div class="chain-visual">☀️ Солнечное излучение проходит через атмосферу → 🌍 Земля поглощает его и нагревается → 🔥 Земля испускает инфракрасное излучение → 💨 Парниковые газы задерживают часть тепла → 🌡️ Температура повышается</div>
          <p>Проблема в том, что человеческая деятельность <strong>усиливает</strong> этот эффект. Сжигание ископаемого топлива, вырубка лесов и промышленное сельское хозяйство ежегодно добавляют в атмосферу более <strong>40 млрд тонн CO₂</strong>.</p>
          <div class="info-grid">
            <div class="info-card"><div class="info-num">420</div><div class="info-label">ppm CO₂ в атмосфере (2024)</div></div>
            <div class="info-card"><div class="info-num">+1.1°C</div><div class="info-label">Рост температуры с 1850 года</div></div>
          </div>
          
          <img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" style="margin:26px 0;" alt="Иллюстрация к теме">
          <div class="source-line">Источники: IPCC AR6 Synthesis Report (2023), NOAA Global Monitoring Laboratory</div>
          <div class="quiz-block"><p style="font-weight:700;margin-bottom:12px;">🧠 Проверь себя:</p>
            <div class="q-item" data-correct="0"><p style="font-weight:600;font-size:14.5px;margin-bottom:10px;">Что такое парниковый эффект?</p>
              <button class="q-opt" data-idx="0">Естественный процесс нагрева Земли</button>
              <button class="q-opt" data-idx="1">Искусственное охлаждение</button>
              <button class="q-opt" data-idx="2">Вырубка лесов</button>
              <button class="q-opt" data-idx="3">Загрязнение океана</button>
            </div></div>` },
      { id: 'glaciers', title: 'Таяние ледников', icon: '🧊',
        content: `<img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" alt="Таяние льдов">
          <h2>🧊 Таяние ледников</h2>
          <p>Ледники тают с рекордной скоростью. Гренландия теряет <strong>270 млрд тонн</strong> льда в год, а Антарктида - около 150 млрд тонн (данные NASA, 2023). Это приводит к подъёму уровня моря и разрушению прибрежных экосистем.</p>
          <div class="fact-box"><p><strong>📊 Факт:</strong> Если все ледники Гренландии растают, уровень моря поднимется на <span class="data-highlight">7 метров</span>. Это затопит дельты Нила, Меконга, Бангладеш и многие прибрежные мегаполисы.</p></div>
          <h3>🐻‍❄️ Животные в опасности</h3>
          <p>Белые медведи теряют среду обитания - им приходится проплывать до <strong>700 км</strong> в поисках льдин. Моржи и тюлени также страдают от сокращения площади льда. В 2023 году учёные зафиксировали рекордно низкую площадь морского льда в Арктике.</p>
          <div class="info-grid">
            <div class="info-card"><div class="info-num">270</div><div class="info-label">млрд тонн льда теряет Гренландия ежегодно</div></div>
            <div class="info-card"><div class="info-num">3.4</div><div class="info-label">мм в год - средний рост уровня моря</div></div>
          </div>
          
          <img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" style="margin:26px 0;" alt="Иллюстрация к теме">
          <div class="source-line">Источники: NASA GRACE/GRACE-FO, Nature Climate Change (2023)</div>
          <div class="quiz-block"><p style="font-weight:700;margin-bottom:12px;">🧠 Проверь себя:</p>
            <div class="q-item" data-correct="1"><p style="font-weight:600;font-size:14.5px;margin-bottom:10px;">Сколько льда теряет Гренландия ежегодно?</p>
              <button class="q-opt" data-idx="0">50 млрд тонн</button>
              <button class="q-opt" data-idx="1">270 млрд тонн</button>
              <button class="q-opt" data-idx="2">500 млрд тонн</button>
              <button class="q-opt" data-idx="3">1 трлн тонн</button>
            </div></div>` },
      { id: 'extreme', title: 'Экстремальная погода', icon: '⛈️',
        content: `<img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" alt="Экстремальная погода">
          <h2>⛈️ Экстремальная погода</h2>
          <p>Изменение климата напрямую влияет на частоту и интенсивность экстремальных погодных явлений. IPCC с высокой степенью уверенности утверждает, что жара, засухи и сильные осадки становятся более интенсивными.</p>
          <div class="fact-box"><p><strong>📊 Факт:</strong> Лето 2023 года стало самым жарким за всю историю наблюдений. В Канаде площадь лесных пожаров превысила <span class="data-highlight">18 млн гектаров</span> - в 6 раз больше среднего.</p></div>
          <h3>🔥 Последствия</h3>
          <ul>
            <li><strong>Пожары:</strong> В 2023-2024 годах рекордные пожары охватили Канаду, Грецию, Гавайи и Чили.</li>
            <li><strong>Засухи:</strong> Река Парана в Аргентине обмелела на 80%, пострадали 40 млн человек.</li>
            <li><strong>Наводнения:</strong> В Пакистане в 2022 году наводнение затронуло 33 млн человек - треть страны.</li>
            <li><strong>Ураганы:</strong> Ураган «Иэн» (2022) нанёс ущерб на $113 млрд - один из самых разрушительных в истории США.</li>
          </ul>
          <p>Экономический ущерб от климатических катастроф достигает <strong>$300 млрд в год</strong> (Swiss Re, 2023). К 2050 году этот показатель может утроиться.</p>
          
          <img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" style="margin:26px 0;" alt="Иллюстрация к теме">
          <div class="source-line">Источники: IPCC AR6 WGII (2022), WMO Atlas of Mortality (2021), Swiss Re Institute</div>
          <div class="quiz-block"><p style="font-weight:700;margin-bottom:12px;">🧠 Проверь себя:</p>
            <div class="q-item" data-correct="2"><p style="font-weight:600;font-size:14.5px;margin-bottom:10px;">Какое лето стало самым жарким за всю историю наблюдений?</p>
              <button class="q-opt" data-idx="0">2016</button>
              <button class="q-opt" data-idx="1">2020</button>
              <button class="q-opt" data-idx="2">2023</button>
              <button class="q-opt" data-idx="3">2019</button>
            </div></div>` }
    ]
  },
  ocean: {
    id: 'ocean', title: '🌊 Океан в опасности', desc: 'Как пластик, кислотность и потепление угрожают морским экосистемам', color: '#0ea5e9',
    image: 'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E',
    articles: [
      { id: 'plastic_ocean', title: 'Пластик в океане', icon: '🧴',
        content: `<img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" alt="Пластик в океане">
          <h2>🧴 Пластик в океане</h2>
          <p>Ежегодно в океан попадает <strong>до 12 млн тонн</strong> пластикового мусора - это эквивалент одного грузовика каждую минуту (UNEP, 2023). Большая часть пластика - это одноразовая упаковка, рыболовные сети и микропластик из косметики.</p>
          <div class="fact-box"><p><strong>📊 Факт:</strong> В Тихом океане находится Большое Тихоокеанское мусорное пятно площадью <span class="data-highlight">1.6 млн км²</span> - больше, чем площадь Франции, Германии и Испании вместе взятых (The Ocean Cleanup, 2023).</p></div>
          <h3>🐢 Влияние на животных</h3>
          <p>Пластик распадается на <strong>микропластик</strong> (частицы до 5 мм), который находят в организмах глубоководных рыб, планктоне и даже в питьевой воде. Более <strong>800 видов</strong> морских животных страдают от пластика - от микроскопических организмов до китов.</p>
          <div class="info-grid">
            <div class="info-card"><div class="info-num">12</div><div class="info-label">млн тонн пластика в океан ежегодно</div></div>
            <div class="info-card"><div class="info-num">800+</div><div class="info-label">видов животных страдают от пластика</div></div>
          </div>
          
          <img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" style="margin:26px 0;" alt="Иллюстрация к теме">
          <div class="source-line">Источники: UNEP Drowning in Plastics (2023), The Ocean Cleanup</div>
          <div class="quiz-block"><p style="font-weight:700;margin-bottom:12px;">🧠 Проверь себя:</p>
            <div class="q-item" data-correct="2"><p style="font-weight:600;font-size:14.5px;margin-bottom:10px;">Сколько пластика попадает в океан ежегодно?</p>
              <button class="q-opt" data-idx="0">1 млн тонн</button>
              <button class="q-opt" data-idx="1">5 млн тонн</button>
              <button class="q-opt" data-idx="2">12 млн тонн</button>
              <button class="q-opt" data-idx="3">50 млн тонн</button>
            </div></div>` },
      { id: 'coral_bleaching', title: 'Кислотность и кораллы', icon: '🪸',
        content: `<img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" alt="Коралловый риф">
          <h2>🪸 Кислотность океана и кораллы</h2>
          <p>Океан поглощает около <strong>30% выбросов CO₂</strong>, что приводит к его закислению. С начала индустриальной эры pH поверхностных вод океана снизился на 0.1 - это соответствует увеличению кислотности на <strong>30%</strong> (NOAA, 2023).</p>
          <div class="fact-box"><p><strong>📊 Факт:</strong> В 2023-2024 годах произошло массовое обеление кораллов Большого Барьерного рифа - пострадало более <span class="data-highlight">60%</span> коралловых колоний. Это пятый массовый бичинг с 1998 года.</p></div>
          <h3>⚠️ Почему это важно?</h3>
          <p>Коралловые рифы занимают менее 1% океанского дна, но обеспечивают среду обитания для <strong>25% всех морских видов</strong>. Они защищают берега от штормов и приносят экономике $375 млрд в год через туризм и рыболовство.</p>
          <div class="chain-visual">🌡️ Повышение CO₂ → 🌊 Закисление океана → 🪸 Разрушение кораллов → 🐠 Исчезновение рыб → 🎣 Кризис рыболовства</div>
          
          <img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" style="margin:26px 0;" alt="Иллюстрация к теме">
          <div class="source-line">Источники: NOAA Ocean Acidification Program, Great Barrier Reef Foundation (2024)</div>
          <div class="quiz-block"><p style="font-weight:700;margin-bottom:12px;">🧠 Проверь себя:</p>
            <div class="q-item" data-correct="0"><p style="font-weight:600;font-size:14.5px;margin-bottom:10px;">Какой процент CO₂ поглощает океан?</p>
              <button class="q-opt" data-idx="0">30%</button>
              <button class="q-opt" data-idx="1">10%</button>
              <button class="q-opt" data-idx="2">50%</button>
              <button class="q-opt" data-idx="3">70%</button>
            </div></div>` }
    ]
  },
  forests: {
    id: 'forests', title: '🌲 Леса планеты', desc: 'Почему леса исчезают и как это влияет на климат', color: '#16a34a',
    image: 'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E',
    articles: [
      { id: 'deforestation', title: 'Вырубка лесов', icon: '🪓',
        content: `<img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" alt="Вырубка леса">
          <h2>🪓 Вырубка лесов</h2>
          <p>Ежегодно в мире вырубается около <strong>10 млн гектаров</strong> леса - площадь, сопоставимая с территорией Исландии (FAO, 2023). Основные причины: расширение сельскохозяйственных угодий, лесозаготовки, пожары и городская застройка.</p>
          <div class="fact-box"><p><strong>📊 Факт:</strong> С 1990 года планета потеряла <span class="data-highlight">178 млн га</span> леса - площадь, равная территории Ливии. При этом скорость вырубки в тропиках остаётся критически высокой.</p></div>
          <h3>🌍 Последствия</h3>
          <ul>
            <li><strong>Климат:</strong> Леса поглощают 2.6 млрд тонн CO₂ в год. Их утрата ускоряет потепление.</li>
            <li><strong>Биоразнообразие:</strong> 80% наземных видов обитают в лесах. Вырубка - главная причина вымирания.</li>
            <li><strong>Водный цикл:</strong> Деревья выпускают в атмосферу до 80% влаги в тропиках. Без лесов начинаются засухи.</li>
          </ul>
          <div class="info-grid">
            <div class="info-card"><div class="info-num">10</div><div class="info-label">млн га леса вырубается ежегодно</div></div>
            <div class="info-card"><div class="info-num">80%</div><div class="info-label">наземных видов живут в лесах</div></div>
          </div>
          
          <img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" style="margin:26px 0;" alt="Иллюстрация к теме">
          <div class="source-line">Источники: FAO Global Forest Resources Assessment 2025, World Resources Institute</div>
          <div class="quiz-block"><p style="font-weight:700;margin-bottom:12px;">🧠 Проверь себя:</p>
            <div class="q-item" data-correct="2"><p style="font-weight:600;font-size:14.5px;margin-bottom:10px;">Сколько лесов вырубается ежегодно?</p>
              <button class="q-opt" data-idx="0">1 млн га</button>
              <button class="q-opt" data-idx="1">5 млн га</button>
              <button class="q-opt" data-idx="2">10 млн га</button>
              <button class="q-opt" data-idx="3">20 млн га</button>
            </div></div>` },
      { id: 'amazon', title: 'Амазония - лёгкие планеты', icon: '🌳',
        content: `<img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" alt="Амазония">
          <h2>🌳 Амазония - лёгкие планеты</h2>
          <p>Амазонский rainforest покрывает <strong>5.5 млн км²</strong> и содержит 10% всех видов на Земле. Это крупнейший тропический лес, регулирующий климат всей планеты. Его называют «лёгкими планеты» за способность производить кислород и поглощать углерод.</p>
          <div class="fact-box"><p><strong>📊 Факт:</strong> Амазония поглощает около <span class="data-highlight">2 млрд тонн CO₂</span> в год. Однако из-за вырубки и засух часть региона уже превратилась из «поглотителя» в «источник» углерода (Nature, 2021).</p></div>
          <h3>⚠️ Точка невозврата</h3>
          <p>Учёные предупреждают, что при вырубке более <strong>20-25%</strong> леса Амазония может достичь «точки невозврата» - самоусиливающегося процесса опустынивания. К 2023 году уже уничтожено около 17% первичного леса.</p>
          <div class="chain-visual">🌳 Вырубка → ☀️ Больше солнца попадает на почву → 🌡️ Повышение температуры → 💨 Меньше осадков → 🔥 Пожары → 🏜️ Саванизация</div>
          
          <img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" style="margin:26px 0;" alt="Иллюстрация к теме">
          <div class="source-line">Источники: INPE (Бразилия), Nature (2021), WWF Living Amazon Report</div>
          <div class="quiz-block"><p style="font-weight:700;margin-bottom:12px;">🧠 Проверь себя:</p>
            <div class="q-item" data-correct="1"><p style="font-weight:600;font-size:14.5px;margin-bottom:10px;">Какой лес называют «лёгкими планеты»?</p>
              <button class="q-opt" data-idx="0">Тайга</button>
              <button class="q-opt" data-idx="1">Амазония</button>
              <button class="q-opt" data-idx="2">Джунгли Конго</button>
              <button class="q-opt" data-idx="3">Борнео</button>
            </div></div>` }
    ]
  },
  energy: {
    id: 'energy', title: '⚡ Энергия и отходы', desc: 'Возобновляемая энергетика, переработка и круговая экономика', color: '#2563eb',
    image: 'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E',
    articles: [
      { id: 'renewable', title: 'Возобновляемая энергия', icon: '☀️',
        content: `<img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" alt="Солнечные панели">
          <h2>☀️ Возобновляемая энергия</h2>
          <p>В 2023 году мировые мощности ВИЭ превысили <strong>3800 ГВт</strong>, а доля возобновляемых источников в глобальном производстве электроэнергии достигла <strong>30%</strong> (IRENA, 2024). Солнечная и ветровая энергетика стали самыми дешёвыми источниками электричества в большинстве стран мира.</p>
          <div class="fact-box"><p><strong>📊 Факт:</strong> Стоимость солнечной энергии снизилась на <span class="data-highlight">89%</span> с 2010 года. В некоторых регионах она стоит менее $0.03 за кВт·ч - дешевле угля и газа.</p></div>
          <h3>🔋 Ключевые цифры</h3>
          <div class="info-grid">
            <div class="info-card"><div class="info-num">30%</div><div class="info-label">электроэнергии в мире - ВИЭ (2023)</div></div>
            <div class="info-card"><div class="info-num">77%</div><div class="info-label">новых мощностей в 2023 - ВИЭ</div></div>
            <div class="info-card"><div class="info-num">0</div><div class="info-label">выбросов CO₂ при работе солнечных панелей</div></div>
            <div class="info-card"><div class="info-num">95%</div><div class="info-label">экономии энергии при переработке алюминия</div></div>
          </div>
          <p>Однако переход на ВИЭ требует решения проблемы хранения энергии. Литий-ионные батареи, водородные технологии и накопители на основе сжатого воздуха - ключевые направления развития.</p>
          
          <img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" style="margin:26px 0;" alt="Иллюстрация к теме">
          <div class="source-line">Источники: IRENA Renewable Capacity Statistics 2024, IEA World Energy Outlook 2023</div>
          <div class="quiz-block"><p style="font-weight:700;margin-bottom:12px;">🧠 Проверь себя:</p>
            <div class="q-item" data-correct="2"><p style="font-weight:600;font-size:14.5px;margin-bottom:10px;">Какой источник энергии самый чистый?</p>
              <button class="q-opt" data-idx="0">Уголь</button>
              <button class="q-opt" data-idx="1">Нефть</button>
              <button class="q-opt" data-idx="2">Солнечная</button>
              <button class="q-opt" data-idx="3">Природный газ</button>
            </div></div>` },
      { id: 'recycling', title: 'Переработка и круговая экономика', icon: '♻️',
        content: `<img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" alt="Переработка">
          <h2>♻️ Переработка и круговая экономика</h2>
          <p>Средний житель планеты производит около <strong>0.74 кг мусора в день</strong> - это 270 кг в год (World Bank, 2023). К 2050 году глобальное производство отходов может вырасти на 70%, если не изменить подходы.</p>
          <div class="fact-box"><p><strong>📊 Факт:</strong> Алюминий можно перерабатывать бесконечно, экономя <span class="data-highlight">95%</span> энергии по сравнению с первичным производством. Переработка одной алюминиевой банки экономит энергию, достаточную для работы телевизора 3 часа.</p></div>
          <h3>🔄 Иерархия отходов</h3>
          <div class="chain-visual">1️⃣ Предотвращение → 2️⃣ Повторное использование → 3️⃣ Переработка → 4️⃣ Восстановление энергии → 5️⃣ Захоронение (последний вариант)</div>
          <p><strong>Круговая экономика</strong> - это модель, при которой продукты и материалы используются максимально долго. Европейский Союз планирует к 2030 году перерабатывать 65% бытовых отходов. В Германии этот показатель уже превышает 67%.</p>
          
          <img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" style="margin:26px 0;" alt="Иллюстрация к теме">
          <div class="source-line">Источники: World Bank What a Waste 2.0, Ellen MacArthur Foundation</div>
          <div class="quiz-block"><p style="font-weight:700;margin-bottom:12px;">🧠 Проверь себя:</p>
            <div class="q-item" data-correct="2"><p style="font-weight:600;font-size:14.5px;margin-bottom:10px;">Какой материал перерабатывается лучше всего?</p>
              <button class="q-opt" data-idx="0">Пластик</button>
              <button class="q-opt" data-idx="1">Стекло</button>
              <button class="q-opt" data-idx="2">Алюминий</button>
              <button class="q-opt" data-idx="3">Бумага</button>
            </div></div>` }
    ]
  },
  culture: {
    id: 'culture', title: '🎬 Экология в кино и играх', desc: 'Как фильмы, мультфильмы и видеоигры говорят об экологии - и что из этого правда', color: '#7c3aed',
    image: 'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E',
    articles: [
      { id: 'wall-e-science', title: 'ВАЛЛ·И: правда и вымысел', icon: '🤖',
        content: `<img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" alt="Заброшенный индустриальный пейзаж">
          <h2>🤖 ВАЛЛ·И: что в мультфильме правда, а что вымысел</h2>
          <p>Мультфильм Pixar 2008 года показывает Землю, погребённую под горами мусора - образ настолько запоминающийся, что стал культурным символом экологического кризиса. Но насколько он научно обоснован?</p>
          <div class="myth-fact-row">
            <div class="mf-col mf-myth"><span class="mf-label">В фильме</span><p>Роботы-уборщики годами прессуют мусор в кубы, а Земля становится необитаемой из-за отходов.</p></div>
            <div class="mf-col mf-fact"><span class="mf-label">В реальности</span><p>Планета не станет непригодной из-за одного лишь мусора, но свалки уже сейчас занимают территории, сопоставимые по площади с небольшими странами, и выделяют метан при разложении органики (US EPA).</p></div>
          </div>
          <div class="myth-fact-row">
            <div class="mf-col mf-myth"><span class="mf-label">В фильме</span><p>Люди улетают на космическом лайнере и живут там 700 лет.</p></div>
            <div class="mf-col mf-fact"><span class="mf-label">В реальности</span><p>Колонизация другой среды обитания для 8 млрд человек технически недостижима в обозримом будущем - это художественное допущение, а не прогноз.</p></div>
          </div>
          <div class="fact-box"><p><strong>📊 Факт:</strong> Реальный аналог проблемы существует: остров-свалка Тило-Тило на Тихоокеанском атолле Ифалик - рукотворный островок, построенный полностью из спрессованного мусора, куда местные жители были вынуждены переселиться после наводнений (Reuters, 2018).</p></div>
          <p>Художники Pixar признавались, что вдохновлялись реальными индустриальными пейзажами и советскими луноходами при создании облика робота - то есть даже дизайн фильма опирался на настоящую документалистику, а не только на фантазию.</p>
          
          <img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" style="margin:26px 0;" alt="Иллюстрация к теме">
          <div class="source-line">Источники: US EPA Landfill Methane Outreach, Reuters (2018), интервью аниматоров Pixar (2008)</div>
          <div class="quiz-block"><p style="font-weight:700;margin-bottom:12px;">🧠 Проверь себя:</p>
            <div class="q-item" data-correct="1"><p style="font-weight:600;font-size:14.5px;margin-bottom:10px;">На дизайн какого реального объекта опирались художники, создавая ВАЛЛ·И?</p>
              <button class="q-opt" data-idx="0">Марсоход NASA</button>
              <button class="q-opt" data-idx="1">Советские луноходы</button>
              <button class="q-opt" data-idx="2">Робот-пылесос</button>
              <button class="q-opt" data-idx="3">Промышленный кран</button>
            </div></div>` },
      { id: 'games-eco', title: 'Экология в видеоиграх', icon: '🎮',
        content: `<img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" alt="Игровой контроллер">
          <h2>🎮 Как видеоигры учат экологии - с реальными примерами</h2>
          <p>Игровая индустрия давно перестала быть просто развлечением: разработчики всё чаще встраивают в игры настоящие экологические механики и даже сотрудничают с ООН и научными организациями.</p>
          <div class="timeline-block">
            <div class="tl-item"><div class="tl-year">2016</div><div class="tl-text"><strong>Minecraft: Education Edition</strong> добавляет уроки по устойчивому развитию - школьники в 100+ странах строят модели возобновляемой энергетики (Microsoft, отчёт 2020).</div></div>
            <div class="tl-item"><div class="tl-year">2018</div><div class="tl-text">Проект ООН <strong>Block by Block</strong> использует Minecraft для совместного проектирования городских парков вместе с реальными жителями - реализовано свыше 40 общественных пространств.</div></div>
            <div class="tl-item"><div class="tl-year">2020</div><div class="tl-text"><strong>Animal Crossing: New Horizons</strong> стала феноменом во время пандемии - игроки массово изучали настоящих насекомых и рыб через встроенный игровой музей.</div></div>
            <div class="tl-item"><div class="tl-year">2022</div><div class="tl-text"><strong>Terra Nil</strong> - стратегия, где вместо строительства города игрок восстанавливает мёртвую экосистему: очищает почву, возвращает воду и биоразнообразие.</div></div>
          </div>
          <div class="fact-box"><p><strong>📊 Факт:</strong> Инициатива <span class="data-highlight">Playing for the Planet</span> при поддержке UNEP объединяет более 30 игровых студий (включая Sony и Ubisoft), которые обязались вместе сократить выбросы CO₂ на <strong>30 млн тонн</strong> к 2030 году.</p></div>
          <p>Игры работают там, где не справляются лекции: механика "попробуй и посмотри последствия" позволяет буквально прожить сценарий изменения климата за час игры, а не прочитать о нём в учебнике.</p>
          
          <img src="data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E" class="img-article" style="margin:26px 0;" alt="Иллюстрация к теме">
          <div class="source-line">Источники: UNEP Playing for the Planet Alliance (2023), Microsoft Education Impact Report (2020)</div>
          <div class="quiz-block"><p style="font-weight:700;margin-bottom:12px;">🧠 Проверь себя:</p>
            <div class="q-item" data-correct="2"><p style="font-weight:600;font-size:14.5px;margin-bottom:10px;">Какая организация ООН объединяет игровые студии в альянс Playing for the Planet?</p>
              <button class="q-opt" data-idx="0">ЮНЕСКО</button>
              <button class="q-opt" data-idx="1">ВОЗ</button>
              <button class="q-opt" data-idx="2">UNEP (Программа ООН по окружающей среде)</button>
              <button class="q-opt" data-idx="3">ЮНИСЕФ</button>
            </div></div>` }
    ]
  }
};

function getTotalLecturesDone() {
  let total = 0;
  Object.keys(LECTURES_DATA).forEach(id => {
    const done = safeJSON(storage.getItem('library_' + id), []);
    total += Array.isArray(done) ? done.length : 0;
  });
  return total;
}

function renderLibrary() {
  const grid = document.getElementById('libraryGrid');
  grid.innerHTML = '';
  Object.values(LECTURES_DATA).forEach(topic => {
    const parsedDone = safeJSON(storage.getItem('library_' + topic.id), []);
    const done = Array.isArray(parsedDone) ? parsedDone : [];
    const pct = topic.articles.length > 0 ? Math.round((done.length / topic.articles.length) * 100) : 0;
    const card = document.createElement('div');
    card.className = 'topic-card';
    card.style.borderColor = topic.color;
    card.innerHTML = `
      <img src='${topic.image}' class="topic-img" alt="${topic.title}">
      <div class="topic-body">
        <div class="topic-title">${topic.title}</div>
        <div class="topic-desc">${topic.desc}</div>
        <div class="topic-meta"><span>📚 ${topic.articles.length} лекций</span><span style="color:${topic.color};">${pct}%</span></div>
        <div class="topic-progress"><div class="topic-progress-fill" style="width:${pct}%;background:${topic.color};"></div></div>
      </div>`;
    card.onclick = () => openTopic(topic.id);
    grid.appendChild(card);
  });
  updateLibraryProgress();
  updateBadgeSummary();
}

function updateLibraryProgress() {
  let total = 0, done = 0;
  Object.keys(LECTURES_DATA).forEach(id => {
    const topic = LECTURES_DATA[id];
    total += topic.articles.length;
    const parsedDone = safeJSON(storage.getItem('library_' + id), []);
    done += Array.isArray(parsedDone) ? parsedDone.length : 0;
  });
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  document.getElementById('libraryProgress').textContent = '📚 ' + pct + '% изучено';
}

function openTopic(topicId) {
  const topic = LECTURES_DATA[topicId];
  const content = document.getElementById('lectureContent');
  const parsedDone = safeJSON(storage.getItem('library_' + topicId), []);
  const done = Array.isArray(parsedDone) ? parsedDone : [];
  let html = `<div class="lecture-body"><h2 style="font-family:var(--font-display);font-size:28px;margin-bottom:8px;">${topic.title}</h2><p style="color:var(--text-secondary);margin-bottom:20px;font-size:15px;">${topic.desc}</p>`;
  topic.articles.forEach((art, idx) => {
    const isDone = done.includes(art.id);
    html += `<div class="lecture-item" data-action="open-lecture" data-topic-id="${topicId}" data-art-id="${art.id}">
      <div class="lec-icon">${art.icon}</div><div class="lec-info"><div class="lec-title">${art.title}</div><div class="lec-meta">Лекция ${idx+1} из ${topic.articles.length}</div></div>
      <div class="lec-status ${isDone ? 'done' : ''}">${isDone ? '✅ Пройдено' : '📖 Читать'}</div></div>`;
  });
  html += `</div>`;
  content.innerHTML = html;
  document.getElementById('lectureModal').classList.add('active');
}

function openLecture(topicId, articleId) {
  const topic = LECTURES_DATA[topicId];
  const article = topic.articles.find(a => a.id === articleId);
  if (!article) return;
  const content = document.getElementById('lectureContent');
  content.innerHTML = `<div class="lecture-body"><div class="lecture-content">${article.content}</div></div>`;
  const doneBtn = document.createElement('button');
  doneBtn.className = 'btn btn-success';
  doneBtn.style.cssText = 'margin:0 32px 32px;';
  doneBtn.textContent = '✅ Отметить как пройденное (+50 очков)';
  doneBtn.onclick = () => {
    const parsedDone = safeJSON(storage.getItem('library_' + topicId), []);
    const done = Array.isArray(parsedDone) ? parsedDone : [];
    if (!done.includes(articleId)) {
      done.push(articleId);
      storage.setItem('library_' + topicId, JSON.stringify(done));
      ecoScore.add(50);
      doneBtn.textContent = '✅ Пройдено! +50 очков';
      doneBtn.disabled = true;
      renderLibrary();
      updateLibraryProgress();
    }
  };
  content.querySelector('.lecture-body').appendChild(doneBtn);
  setTimeout(() => initLectureQuiz(), 100);
}

function initLectureQuiz() {
  document.querySelectorAll('.q-item').forEach(item => {
    const correct = parseInt(item.dataset.correct);
    const opts = item.querySelectorAll('.q-opt');
    let answered = false;
    opts.forEach(btn => {
      btn.onclick = () => {
        if (answered) return;
        answered = true;
        const idx = parseInt(btn.dataset.idx);
        if (idx === correct) {
          btn.classList.add('correct');
          ecoScore.add(10);
          const triviaCorrect = parseInt(storage.getItem('triviaCorrect') || '0');
          storage.setItem('triviaCorrect', triviaCorrect + 1);
          checkBadges();
        } else {
          btn.classList.add('wrong');
          opts[correct].classList.add('correct');
        }
        opts.forEach(b => b.style.pointerEvents = 'none');
      };
    });
  });
}

function closeLecture() { document.getElementById('lectureModal').classList.remove('active'); }

// ============================================================
//  ВИКТОРИНА (50 вопросов)
// ============================================================
const TRIVIA_QUESTIONS = [
  { q: 'Сколько лет разлагается пластиковая бутылка?', opts: ['10 лет', '100 лет', '450 лет', 'Никогда'], correct: 2, topic: '🌍 Общие', explain: 'Пластиковая бутылка разлагается около 450 лет, превращаясь в микропластик (UNEP).' },
  { q: 'Какой процент кислорода даёт океан?', opts: ['10%', '30%', '50%', '90%'], correct: 2, topic: '🌍 Общие', explain: 'Океан производит около 50% кислорода планеты благодаря фитопланктону (NOAA).' },
  { q: 'Сколько времени разлагается стеклянная бутылка?', opts: ['100 лет', '500 лет', '1000 лет', 'Свыше 1 млн лет'], correct: 3, topic: '🌍 Общие', explain: 'Стекло практически не разлагается - его частицы сохраняются сотни тысяч лет.' },
  { q: 'Какой транспорт выбрасывает меньше всего CO₂ на пассажира?', opts: ['Автомобиль', 'Самолёт', 'Поезд', 'Такси'], correct: 2, topic: '🌍 Общие', explain: 'Электрические поезда - один из самых экологичных видов транспорта (IEA).' },
  { q: 'Сколько лет дерево поглощает 1 тонну CO₂?', opts: ['1 год', '40 лет', '200 лет', 'Никогда'], correct: 1, topic: '🌍 Общие', explain: 'Дерево поглощает 20-25 кг CO₂/год, на тонну уходят десятилетия.' },
  { q: 'На сколько выросла концентрация CO₂ с доиндустриальной эпохи?', opts: ['10%', '30%', '50%', '100%'], correct: 2, topic: '🌡️ Климат', explain: 'С 280 до 420 ppm - рост на 50% (IPCC AR6, 2023).' },
  { q: 'Какой газ сильнее всего влияет на парниковый эффект?', opts: ['Кислород', 'Азот', 'CO₂', 'Аргон'], correct: 2, topic: '🌡️ Климат', explain: 'CO₂ - главный антропогенный парниковый газ, хотя метан в 28 раз сильнее по теплотворности.' },
  { q: 'Сколько льда теряет Гренландия ежегодно?', opts: ['50 млрд т', '270 млрд т', '500 млрд т', '1 трлн т'], correct: 1, topic: '🌡️ Климат', explain: 'Гренландия теряет 270 млрд тонн льда в год (NASA GRACE, 2023).' },
  { q: 'На сколько поднимется уровень моря при полном таянии Гренландии?', opts: ['1 м', '3 м', '7 м', '20 м'], correct: 2, topic: '🌡️ Климат', explain: '7 метров - затопит дельты многих рек и прибрежные города.' },
  { q: 'Какой год был самым тёплым за всю историю наблюдений?', opts: ['2016', '2020', '2023', '2024'], correct: 2, topic: '🌡️ Климат', explain: '2023 год - самый тёплый за всю историю метеонаблюдений (WMO).' },
  { q: 'Сколько пластика попадает в океан ежегодно?', opts: ['1 млн т', '5 млн т', '12 млн т', '50 млн т'], correct: 2, topic: '🌊 Океан', explain: 'Около 12 млн тонн - один грузовик в минуту (UNEP, 2023).' },
  { q: 'Какой размер у микропластика?', opts: ['До 1 мм', 'До 5 мм', 'До 1 см', 'До 5 см'], correct: 1, topic: '🌊 Океан', explain: 'Микропластик - частицы размером до 5 мм (UNEP).' },
  { q: 'Где находится Большое Тихоокеанское мусорное пятно?', opts: ['В Атлантике', 'В Тихом океане', 'В Индийском', 'В Северном Ледовитом'], correct: 1, topic: '🌊 Океан', explain: 'В Тихом океане, между Гавайями и Калифорнией (The Ocean Cleanup).' },
  { q: 'Какова площадь мусорного пятна в Тихом океане?', opts: ['0.5 млн км²', '1.6 млн км²', '3 млн км²', '10 млн км²'], correct: 1, topic: '🌊 Океан', explain: '1.6 млн км² - больше Франции, Германии и Испании вместе.' },
  { q: 'Сколько видов морских животных страдают от пластика?', opts: ['100', '700', '1000', 'Более 800'], correct: 3, topic: '🌊 Океан', explain: 'Более 800 видов морских животных страдают от пластика (IUCN).' },
  { q: 'Сколько лесов вырубается ежегодно?', opts: ['1 млн га', '5 млн га', '10 млн га', '15 млн га'], correct: 2, topic: '🌲 Леса', explain: 'Около 10 млн гектаров леса вырубается ежегодно (FAO, 2023).' },
  { q: 'Какой лес называют «лёгкими планеты»?', opts: ['Тайга', 'Амазония', 'Джунгли Конго', 'Борнео'], correct: 1, topic: '🌲 Леса', explain: 'Амазония производит около 20% кислорода планеты (NASA).' },
  { q: 'Сколько видов животных исчезает ежедневно из-за вырубки лесов?', opts: ['10', '50', '100', '200'], correct: 2, topic: '🌲 Леса', explain: 'Из-за вырубки лесов ежедневно исчезает до 100 видов (WWF).' },
  { q: 'Какой процент суши покрывают леса?', opts: ['20%', '30%', '40%', '50%'], correct: 1, topic: '🌲 Леса', explain: 'Леса покрывают около 30% поверхности суши (FAO).' },
  { q: 'Сколько CO₂ поглощает гектар леса в год?', opts: ['1 т', '5 т', '10 т', '20 т'], correct: 2, topic: '🌲 Леса', explain: 'Гектар леса поглощает около 10 тонн CO₂ в год (IPCC).' },
  { q: 'Какой источник энергии самый чистый?', opts: ['Уголь', 'Нефть', 'Солнечная', 'Природный газ'], correct: 2, topic: '⚡ Энергия', explain: 'Солнечная энергия не производит прямых выбросов CO₂ при работе (IRENA).' },
  { q: 'Сколько энергии дают ветряные турбины в мире?', opts: ['5%', '10%', '20%', '30%'], correct: 1, topic: '⚡ Энергия', explain: 'Около 10% мировой электроэнергии дают ветряки (IEA, 2023).' },
  { q: 'Какой процент электроэнергии дают ВИЭ в мире?', opts: ['15%', '25%', '30%', '40%'], correct: 1, topic: '⚡ Энергия', explain: 'Около 30% мировой электроэнергии - возобновляемая (IRENA, 2024).' },
  { q: 'Сколько CO₂ выбрасывает угольная электростанция на 1 кВт·ч?', opts: ['100 г', '500 г', '1000 г', '1500 г'], correct: 2, topic: '⚡ Энергия', explain: 'Угольная станция выбрасывает около 1000 г CO₂/кВт·ч (Carbon Brief).' },
  { q: 'Сколько видов животных находятся под угрозой исчезновения?', opts: ['1000', '5000', '10 000', 'Более 45 000'], correct: 3, topic: '🐾 Животные', explain: 'Более 45 000 видов находятся под угрозой исчезновения (IUCN Red List, 2024).' },
  { q: 'Сколько белых медведей осталось в Арктике?', opts: ['10 тыс', '22 тыс', '50 тыс', '100 тыс'], correct: 1, topic: '🐾 Животные', explain: 'Около 22 000 белых медведей осталось в дикой природе (WWF).' },
  { q: 'Какой вид дельфина исчез из-за человека в 2006 году?', opts: ['Дельфин-афалина', 'Речной дельфин Янцзы', 'Белуха', 'Нарвал'], correct: 1, topic: '🐾 Животные', explain: 'Речной дельфин Янцзы (Baiji) официально признан вымершим (IUCN).' },
  { q: 'Сколько мусора производит человек в год?', opts: ['100 кг', '200 кг', '270 кг', 'Более 1 тонны'], correct: 2, topic: '♻️ Отходы', explain: 'Средний человек производит около 270 кг мусора в год (World Bank).' },
  { q: 'Какой материал перерабатывается лучше всего?', opts: ['Пластик', 'Стекло', 'Алюминий', 'Бумага'], correct: 2, topic: '♻️ Отходы', explain: 'Алюминий перерабатывается бесконечно, экономя 95% энергии (Aluminum Association).' },
  { q: 'Сколько мусора перерабатывается в мире?', opts: ['5%', '10%', '20%', '30%'], correct: 2, topic: '♻️ Отходы', explain: 'Около 20% мусора перерабатывается в мире (UNEP).' },
  { q: '🎬 В каком фильме 2009 года показана борьба за природу на планете Пандора?', opts: ['«Аватар»', '«ВАЛЛ·И»', '«Лоракс»', '«Смешарики»'], correct: 0, topic: '🎬 Поп-культура', explain: '«Аватар» Джеймса Кэмерона - фильм о защите природы коренного населения от эксплуатации ресурсов.' },
  { q: '🎬 Какой персонаж мультфильма говорит «Я говорю за деревья, у которых нет языка»?', opts: ['ВАЛЛ·И', 'Лоракс', 'Капитан Планета', 'Грут'], correct: 1, topic: '🎬 Поп-культура', explain: 'Лоракс - персонаж Доктора Сьюза, ставший символом защиты лесов.' },
  { q: '🎬 В мультфильме «ВАЛЛ·И» сколько лет робот убирал Землю?', opts: ['100 лет', '300 лет', '700 лет', '1000 лет'], correct: 2, topic: '🎬 Поп-культура', explain: 'По сюжету Pixar - 700 лет. Робот-уборщик остался один на заброшенной планете.' },
  { q: '🎵 Какая певица известна эко-активизмом и запуском инициативы «Overheated»?', opts: ['Тейлор Свифт', 'Билли Айлиш', 'Ариана Гранде', 'Леди Гага'], correct: 1, topic: '🎬 Поп-культура', explain: 'Билли Айлиш активно продвигает экологичные туры и устойчивую моду.' },
  { q: '🎬 Какой актёр основал фонд по защите климата и снялся в «Неудобной правде»?', opts: ['Брэд Питт', 'Леонардо ДиКаприо', 'Мэтт Деймон', 'Джордж Клуни'], correct: 1, topic: '🎬 Поп-культура', explain: 'Леонардо ДиКаприо - активный защитник природы, основатель LDF Foundation.' },
  { q: '🎮 В игре Minecraft какое обновление добавило защиту пчёл и ульи?', opts: ['1.12', '1.14', '1.15', '1.17'], correct: 2, topic: '🎬 Поп-культура', explain: 'Обновление «Buzzy Bees» (1.15) в 2019 году добавило пчёл, ульи и мёд.' },
  { q: '📺 Какой мультсериал 90-х учил детей экологии через 5 колец стихий?', opts: ['«Смешарики»', '«Капитан Планета»', '«Том и Джерри»', '«Ну, погоди!»'], correct: 1, topic: '🎬 Поп-культура', explain: '«Капитан Планета и планетяне» - культовый сериал о защите природы.' },
  { q: '🎬 Какой мультфильм Pixar 2023 года рассказывает о стихиях природы?', opts: ['«Душа»', '«Лука»', '«Стихии»', '«Вперёд»'], correct: 2, topic: '🎬 Поп-культура', explain: '«Elemental» («Стихии») - история о персонажах-стихиях: Огне, Воде, Земле и Воздухе.' },
  { q: '📺 Какой документальный сериал Netflix с Дэвидом Аттенборо рассказывает о природе?', opts: ['«Планета Земля»', '«Наш планет»', '«Синяя планета»', '«Жизнь»'], correct: 1, topic: '🎬 Поп-культура', explain: '«Our Planet» («Наш планет») - масштабный проект Netflix и WWF 2019 года.' },
  { q: '🎬 Какой суперзлодей DC борется за защиту природы и растений?', opts: ['Джокер', 'Ядовитый Плющ', 'Харли Квинн', 'Двуликий'], correct: 1, topic: '🎬 Поп-культура', explain: 'Poison Ivy (Ядовитый Плющ) - экотеррористка, защищающая растительный мир.' },
  { q: '👟 Какой бренд создал линейку кроссовок из переработанного океанского пластика?', opts: ['Nike', 'Adidas Parley', 'Puma', 'Reebok'], correct: 1, topic: '🎬 Поп-культура', explain: 'Adidas Parley - коллаборация с организацией Parley for the Oceans.' },
  { q: '🎬 В каком фильме 2004 года показан затопленный Нью-Йорк из-за таяния льдов?', opts: ['«2012»', '«Послезавтра»', '«Армагеддон»', '«Геошторм»'], correct: 1, topic: '🎬 Поп-культура', explain: '«The Day After Tomorrow» («Послезавтра») - фильм-катастрофа о климатическом коллапсе.' },
  { q: '🎬 Какой режиссёр «Аватара» инвестировал в океанские экспедиции и защиту морей?', opts: ['Стивен Спилберг', 'Джеймс Кэмерон', 'Кристофер Нолан', 'Питер Джексон'], correct: 1, topic: '🎬 Поп-культура', explain: 'Джеймс Кэмерон - океанограф и эколог, совершил погружение на дно Марианской впадины.' },
  { q: '📺 В каком мультсериале Ёжик заботится о природе и сажает деревья?', opts: ['«Фиксики»', '«Смешарики»', '«Маша и Медведь»', '«Лунтик»'], correct: 1, topic: '🎬 Поп-культура', explain: 'В «Смешариках» Ёжик - защитник природы, любитель кактусов и экологии.' },
  { q: '🎬 Какой фильм студии Ghibli 1997 года показывает борьбу за защиту леса?', opts: ['«Унесённые призраками»', '«Принцесса Мононоке»', '«Мой сосед Тоторо»', '«Ходячий замок»'], correct: 1, topic: '🎬 Поп-культура', explain: '«Принцесса Мононоке» Хаяо Миядзаки - эпическая история о конфликте природы и цивилизации.' },
  { q: '🎬 В каком документальном фильме 2016 года Леонардо ДиКаприо объехал мир, изучая климат?', opts: ['«Неудобная правда»', '«Before the Flood»', '«Our Planet»', '«Seaspiracy»'], correct: 1, topic: '🎬 Поп-культура', explain: '«Before the Flood» - документальный фильм о путешествии ДиКаприо и последствиях потепления.' },
  { q: '🐧 Какие животные из «Мадагаскара» в реальной жизни страдают от таяния льдов?', opts: ['Львы', 'Жирафы', 'Пингвины', 'Зебры'], correct: 2, topic: '🎬 Поп-культура', explain: 'Императорские пингвины страдают от разрушения льдин в Антарктике (WWF).' },
  { q: '🎬 Какой фильм 2006 года с Элом Гором рассказал миру о климатическом кризисе?', opts: ['«Before the Flood»', '«Неудобная правда»', '«An Inconvenient Sequel»', '«Chasing Ice»'], correct: 1, topic: '🎬 Поп-культура', explain: '«An Inconvenient Truth» («Неудобная правда») получил Оскар и изменил общественное мнение.' },
  { q: '🌍 Какая страна первой в мире запретила пластиковые пакеты в 2002 году?', opts: ['Кения', 'Бангладеш', 'Франция', 'Индия'], correct: 1, topic: '🌍 Общие', explain: 'Бангладеш запретила тонкие пластиковые пакеты в 2002 году из-за проблем с дренажом.' },
];

let triviaIdx = 0, triviaScore = 0, triviaAnswered = false;

function triviaInit() {
  triviaIdx = 0; triviaScore = 0;
  const correct = parseInt(storage.getItem('triviaCorrect') || '0');
  document.getElementById('triviaScorePill').textContent = '⭐ ' + correct + ' / 50';
  document.getElementById('triviaQuizBox').style.display = 'block';
  document.getElementById('triviaResultBox').style.display = 'none';
  triviaRender();
}

function triviaRender() {
  triviaAnswered = false;
  const item = TRIVIA_QUESTIONS[triviaIdx];
  if (!item) { triviaShowResult(); return; }
  document.getElementById('triviaProgress').textContent = 'Вопрос ' + (triviaIdx + 1) + ' из ' + TRIVIA_QUESTIONS.length;
  document.getElementById('triviaTopic').textContent = item.topic;
  document.getElementById('triviaProgressFill').style.width = Math.round((triviaIdx / TRIVIA_QUESTIONS.length) * 100) + '%';
  const wow = item.topic === '🎬 Поп-культура';
  document.getElementById('triviaWowBadge').innerHTML = wow ? '<span class="wow-badge">✨ Вау-вопрос</span>' : '';
  document.getElementById('triviaQuestion').textContent = item.q;
  document.getElementById('triviaExplain').style.display = 'none';
  document.getElementById('triviaNextBtn').style.display = 'none';
  const box = document.getElementById('triviaOptions');
  box.innerHTML = '';
  item.opts.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'trivia-opt';
    btn.textContent = opt;
    btn.onclick = () => triviaAnswer(i, btn);
    box.appendChild(btn);
  });
}

function triviaAnswer(i, btn) {
  if (triviaAnswered) return;
  triviaAnswered = true;
  const item = TRIVIA_QUESTIONS[triviaIdx];
  const allBtns = document.querySelectorAll('.trivia-opt');
  allBtns.forEach(b => { b.style.pointerEvents = 'none'; b.style.opacity = '0.8'; });
  if (i === item.correct) {
    btn.style.borderColor = '#22c55e'; btn.style.background = '#f0fdf4';
    triviaScore++;
    const correct = parseInt(storage.getItem('triviaCorrect') || '0');
    storage.setItem('triviaCorrect', correct + 1);
    ecoScore.add(10);
  } else {
    btn.style.borderColor = '#ef4444'; btn.style.background = '#fef2f2';
    allBtns[item.correct].style.borderColor = '#22c55e'; allBtns[item.correct].style.background = '#f0fdf4';
  }
  document.getElementById('triviaScorePill').textContent = '⭐ ' + triviaScore + ' / ' + TRIVIA_QUESTIONS.length;
  const ex = document.getElementById('triviaExplain');
  ex.textContent = '💡 ' + item.explain;
  ex.style.display = 'block';
  document.getElementById('triviaNextBtn').style.display = 'inline-flex';
  document.getElementById('triviaNextBtn').textContent = (triviaIdx === TRIVIA_QUESTIONS.length - 1) ? 'Посмотреть результат →' : 'Дальше →';
}

function triviaNext() {
  triviaIdx++;
  if (triviaIdx >= TRIVIA_QUESTIONS.length) { triviaShowResult(); return; }
  triviaRender();
}

function triviaShowResult() {
  document.getElementById('triviaQuizBox').style.display = 'none';
  document.getElementById('triviaResultBox').style.display = 'block';
  const total = TRIVIA_QUESTIONS.length;
  const pct = triviaScore / total;
  let emoji, title, desc;
  if (pct >= 0.9) { emoji = '🏆'; title = 'Эко-Гуру! ' + triviaScore + '/' + total; desc = 'Ты знаешь экологию на отлично - от науки до поп-культуры! Проверенные факты - твоя суперсила.'; }
  else if (pct >= 0.7) { emoji = '🌟'; title = 'Отлично! ' + triviaScore + '/' + total; desc = 'Хорошие знания! Ты понимаешь основные экологические проблемы и их отражение в культуре.'; }
  else if (pct >= 0.5) { emoji = '🌱'; title = 'Неплохо! ' + triviaScore + '/' + total; desc = 'Хорошее начало! Пройди викторину ещё раз, чтобы закрепить факты.'; }
  else { emoji = '📖'; title = 'Есть куда расти: ' + triviaScore + '/' + total; desc = 'Не расстраивайся! Теперь ты знаешь больше. Попробуй ещё раз.'; }
  document.getElementById('triviaResultEmoji').textContent = emoji;
  document.getElementById('triviaResultTitle').textContent = title;
  document.getElementById('triviaResultDesc').textContent = desc;
  if (triviaScore >= 30) unlockBadge('quiz_master');
}

// ============================================================
//  ЭКО-КАЛЬКУЛЯТОР
// ============================================================

function renderCalculator() {
  document.getElementById('calcCar').value = 100;
  document.getElementById('calcFlight').value = 5;
  document.getElementById('calcEnergy').value = 1500;
  document.querySelectorAll('.calc-meat').forEach(b => b.classList.remove('active'));
  document.querySelector('.calc-meat[data-val="3"]').classList.add('active');
  document.querySelectorAll('.calc-recycle').forEach(b => b.classList.remove('active'));
  document.querySelector('.calc-recycle[data-val="1"]').classList.add('active');
  updateCalc();
}

function updateCalc() {
  const car = parseInt(document.getElementById('calcCar').value);
  const flight = parseInt(document.getElementById('calcFlight').value);
  const energy = parseInt(document.getElementById('calcEnergy').value);
  const meat = parseFloat(document.querySelector('.calc-meat.active')?.dataset?.val || 3);
  const recycle = parseFloat(document.querySelector('.calc-recycle.active')?.dataset?.val || 1);

  document.getElementById('calcCarVal').textContent = car + ' км';
  document.getElementById('calcFlightVal').textContent = flight + ' ч';
  document.getElementById('calcEnergyVal').textContent = energy + ' ₽';

  const carCo2 = (car * 52 * 0.12) / 1000;
  const flightCo2 = (flight * 90) / 1000;
  const meatCo2 = meat === 0.5 ? 1.2 : meat === 1.5 ? 2.3 : 3.6;
  const energyCo2 = energy * 12 * 0.00045;
  const recycleMult = recycle === 0.5 ? 0.88 : recycle === 1 ? 1.0 : 1.12;

  let total = (carCo2 + flightCo2 + meatCo2 + energyCo2) * recycleMult;
  total = Math.round(total * 10) / 10;

  document.getElementById('calcTotal').textContent = total;

  let label, advice, color;
  if (total < 2.5) { label = '🟢 Низкий уровень'; advice = 'Это ориентир, а не оценка человека. Посмотри, какая часть результата влияет сильнее всего.'; color = '#22c55e'; }
  else if (total < 4.5) { label = '🟡 Средний уровень'; advice = 'Твой след близок к среднемировому. Попробуй уменьшить использование автомобиля или добавить растительных блюд.'; color = '#f59e0b'; }
  else if (total < 7) { label = '🟠 Выше среднего'; advice = 'Подумай о перелётах и питании. Каждый маленький шаг помогает - попробуй день без мяса или поездку на велосипеде.'; color = '#f97316'; }
  else { label = '🔴 Высокий уровень'; advice = 'Твой след значительно выше среднего. Рассмотри возможность использовать общественный транспорт, сократить перелёты и пересмотреть рацион.'; color = '#ef4444'; }

  document.getElementById('calcLabel').textContent = label;
  document.getElementById('calcLabel').style.color = color;
  document.getElementById('calcAdvice').textContent = advice;
  document.getElementById('calcCompare').textContent = 'Средний показатель по миру: ~4.5 тонн | В РФ: ~11.8 тонн';

  storage.setItem('calcDone', 'true');
  storage.setItem('calcTotal', total.toFixed(1));
  checkBadges();
  updateCalcCharts(carCo2, flightCo2, meatCo2, energyCo2, total);
}

function updateCalcCharts(car, flight, meat, energy, total) {
  const box = document.getElementById('calcChart');
  const compare = document.getElementById('calcCompareChart');
  if (!box || !compare) return;

  const parts = [
    ['Транспорт', car, '#3b82f6'],
    ['Авиация', flight, '#8b5cf6'],
    ['Питание', meat, '#f59e0b'],
    ['Энергия', energy, '#22c55e']
  ];
  const sum = Math.max(0.01, parts.reduce((a, x) => a + Number(x[1]), 0));
  box.innerHTML = '<div class="donut-chart" style="--p1:' + (parts[0][1]/sum*100) + '%;--p2:' + (parts[1][1]/sum*100) + '%;--p3:' + (parts[2][1]/sum*100) + '%"><div><strong>' + total + '</strong><span>т CO₂</span></div></div><div class="chart-legend">' +
    parts.map(p => '<span><i style="background:' + p[2] + '"></i>' + p[0] + ' <b>' + Number(p[1]).toFixed(1) + '</b></span>').join('') + '</div>';

  const countries = [['Ты', total],['Россия',11.8],['Мир',4.5],['ЕС',6.8],['Индия',1.9],['США',14.2]];
  const maxC = Math.max(...countries.map(x=>x[1]), 1);
  compare.innerHTML = '<div class="compare-bars">' + countries.map(c => {
    const pct = Math.max(3, c[1]/maxC*100);
    const cls = c[0] === 'Ты' ? ' is-you' : '';
    return '<div class="compare-row' + cls + '"><span>' + c[0] + '</span><div><i style="width:' + pct + '%"></i></div><b>' + c[1] + '</b></div>';
  }).join('') + '</div><div class="chart-note">Значения приведены как ориентир для сравнения, а не как персональная оценка выбросов.</div>';
}

function setMeat(btn, val) {
  document.querySelectorAll('.calc-meat').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  updateCalc();
}
function setRecycle(btn, val) {
  document.querySelectorAll('.calc-recycle').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  updateCalc();
}

// ============================================================
//  ЕЖЕДНЕВНЫЙ ЧЕЛЛЕНДЖ
// ============================================================
const CHALLENGES = [
  { id: 'ch1', icon: '🚶', title: 'Пройди 10 000 шагов', desc: 'Замени поездку на машине пешей прогулкой' },
  { id: 'ch2', icon: '💧', title: 'Сократи воду', desc: 'Прими душ на 2 минуты короче обычного' },
  { id: 'ch3', icon: '🛍️', title: 'Откажись от пакета', desc: 'Возьми свою сумку в магазин, не бери пластиковый пакет' },
  { id: 'ch4', icon: '🥗', title: 'День без мяса', desc: 'Попробуй провести день без мяса' },
  { id: 'ch5', icon: '♻️', title: 'Отсортируй мусор', desc: 'Раздели отходы на пластик, стекло, бумагу и органику' },
  { id: 'ch6', icon: '🌳', title: 'Посади растение', desc: 'Посади цветок или дерево у себя дома или на даче' },
  { id: 'ch7', icon: '📚', title: 'Прочитай лекцию', desc: 'Изучи одну лекцию в разделе «Библиотека»' },
  { id: 'ch8', icon: '🔋', title: 'Экономия энергии', desc: 'Выключи свет в комнате, где никого нет' },
];



function renderChallenge() {
  const container = document.getElementById('challengeContainer');
  const today = new Date().toDateString();
  const lastChallenge = storage.getItem('challengeDate');
  let todayChallenge = storage.getItem('todayChallenge');
  const doneChallenges = safeJSON(storage.getItem('doneChallenges'), []);

  if (lastChallenge !== today || !todayChallenge) {
    const idx = Math.floor(Math.random() * CHALLENGES.length);
    todayChallenge = CHALLENGES[idx].id;
    storage.setItem('challengeDate', today);
    storage.setItem('todayChallenge', todayChallenge);
  }

  const challenge = CHALLENGES.find(c => c.id === todayChallenge) || CHALLENGES[0];
  const isDone = doneChallenges.includes(challenge.id);
  const streak = parseInt(storage.getItem('challengeStreak') || '0');

  container.innerHTML = `
    <div class="challenge-card">
      <div class="challenge-icon">${challenge.icon}</div>
      <h3>${challenge.title}</h3>
      <p>${challenge.desc}</p>
      ${isDone
        ? '<div class="challenge-done">✅ Выполнено! +25 очков</div>'
        : `<button class="btn btn-primary" data-action="complete-challenge" data-challenge-id="${challenge.id}">✅ Выполнить +25 очков</button>`
      }
      <div class="challenge-streak">🔥 Серия: ${streak} дней подряд</div>
      <div style="margin-top:10px;font-size:12px;color:var(--text-tertiary);">🔄 Новое задание завтра</div>
    </div>`;

  renderChallengeCalendar();
  renderChallengeChart();
  checkBadges();
}

function renderChallengeCalendar() {
  const container = document.getElementById('challengeCalendar');
  const doneDates = safeJSON(storage.getItem('challengeHistory'), []);
  const today = new Date();
  let html = '';
  for (let i = 13; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toDateString();
    const isDone = doneDates.includes(dateStr);
    const isToday = i === 0;
    const dayName = d.toLocaleDateString('ru', { weekday: 'narrow' });
    const dayNum = d.getDate();
    html += `<div class="challenge-day ${isDone ? 'done' : ''} ${isToday ? 'today' : ''}"><span style="font-size:9px;opacity:0.7;">${dayName}</span><span>${dayNum}</span></div>`;
  }
  container.innerHTML = html;
}

function renderChallengeChart() {
  const box = document.getElementById('challengeChart');
  if (!box) return;
  const doneDates = safeJSON(storage.getItem('challengeHistory'), []);
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0,0,0,0);
    d.setDate(d.getDate() - i);
    const done = Array.isArray(doneDates) && doneDates.includes(d.toDateString());
    days.push({ label: d.toLocaleDateString('ru-RU',{weekday:'short'}).replace('.',''), done });
  }
  box.innerHTML = '<div class="challenge-bars">' + days.map(d => '<div class="challenge-bar-col"><div class="challenge-bar ' + (d.done?'done':'') + '" style="height:' + (d.done?100:18) + '%"></div><span>' + d.label + '</span></div>').join('') + '</div><p class="chart-note">25 очков за выполненный день. Пустой столбец означает, что задание ещё не отмечено.</p>';
}

function completeChallenge(id) {
  const done = safeJSON(storage.getItem('doneChallenges'), []);
  if (!done.includes(id)) {
    done.push(id);
    storage.setItem('doneChallenges', JSON.stringify(done));
    ecoScore.add(25);
    const history = safeJSON(storage.getItem('challengeHistory'), []);
    const todayStr = new Date().toDateString();
    if (!history.includes(todayStr)) {
      history.push(todayStr);
      storage.setItem('challengeHistory', JSON.stringify(history));
      let streak = parseInt(storage.getItem('challengeStreak') || '0');
      streak++;
      storage.setItem('challengeStreak', streak);
    }
    renderChallenge();
    checkBadges();
  }
}

// ============================================================
//  АРКАДА
// ============================================================
let arcadeField, arcadeFieldW, arcadeFieldH, arcadeRAF, arcadeRunning = false;
let arcadeBinX = 175, arcadeItems = [], arcadeScoreVal = 0, arcadeLives = 3, arcadeSpeed = 1.6, arcadeSpawnTimer = 0;
const ARCADE_TRASH_PHOTOS = [
{ url: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20240%20240%22%3E%3Crect%20width%3D%22240%22%20height%3D%22240%22%20rx%3D%2240%22%20fill%3D%22%23d7f1e1%22%2F%3E%3Cpath%20d%3D%22M92%2042h56v25l-8%2014v100a18%2018%200%200%201-18%2018h-4a18%2018%200%200%201-18-18V81l-8-14Z%22%20fill%3D%22%2368b7a1%22%2F%3E%3Cpath%20d%3D%22M92%2082h56%22%20stroke%3D%22%2323604f%22%20stroke-width%3D%228%22%2F%3E%3C%2Fsvg%3E', badge: '🍾' },
{ url: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20240%20240%22%3E%3Crect%20width%3D%22240%22%20height%3D%22240%22%20rx%3D%2240%22%20fill%3D%22%23e2edf4%22%2F%3E%3Cpath%20d%3D%22M78%2055q42-20%2084%200l-10%20130q-42%2018-64%200Z%22%20fill%3D%22%2386a9bc%22%2F%3E%3Cellipse%20cx%3D%22120%22%20cy%3D%2255%22%20rx%3D%2242%22%20ry%3D%2210%22%20fill%3D%22%23c5d7df%22%2F%3E%3Cpath%20d%3D%22M93%20102h54%22%20stroke%3D%22%2335586b%22%20stroke-width%3D%229%22%2F%3E%3C%2Fsvg%3E', badge: '🥫' },
{ url: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20240%20240%22%3E%3Crect%20width%3D%22240%22%20height%3D%22240%22%20rx%3D%2240%22%20fill%3D%22%23f7eadb%22%2F%3E%3Cpath%20d%3D%22M70%2070h100l-12%20105q-38%2018-76%200Z%22%20fill%3D%22%23d8895a%22%2F%3E%3Cpath%20d%3D%22M88%2058h64%22%20stroke%3D%22%237a4b37%22%20stroke-width%3D%2210%22%20stroke-linecap%3D%22round%22%2F%3E%3Cpath%20d%3D%22M88%20105h64%22%20stroke%3D%22%23f6d3b8%22%20stroke-width%3D%228%22%2F%3E%3C%2Fsvg%3E', badge: '🥤' },
{ url: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20240%20240%22%3E%3Crect%20width%3D%22240%22%20height%3D%22240%22%20rx%3D%2240%22%20fill%3D%22%23f1eee2%22%2F%3E%3Cpath%20d%3D%22M68%2045h86l28%2028v125H68Z%22%20fill%3D%22%23fff%22%20stroke%3D%22%238b927f%22%20stroke-width%3D%228%22%2F%3E%3Cpath%20d%3D%22M154%2045v34h28M88%20112h74M88%20142h74M88%20172h50%22%20stroke%3D%22%238b927f%22%20stroke-width%3D%228%22%2F%3E%3C%2Fsvg%3E', badge: '📄' },
{ url: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20240%20240%22%3E%3Crect%20width%3D%22240%22%20height%3D%22240%22%20rx%3D%2240%22%20fill%3D%22%23f4d6e5%22%2F%3E%3Cpath%20d%3D%22M62%2075q58-35%20116%200l-12%20105q-46%2022-92%200Z%22%20fill%3D%22%23d94f85%22%2F%3E%3Cpath%20d%3D%22M80%20102h80M83%20135h74%22%20stroke%3D%22%23fff%22%20stroke-width%3D%228%22%20opacity%3D%22.8%22%2F%3E%3C%2Fsvg%3E', badge: '🍬' },
{ url: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20240%20240%22%3E%3Crect%20width%3D%22240%22%20height%3D%22240%22%20rx%3D%2240%22%20fill%3D%22%23dceaf2%22%2F%3E%3Cpath%20d%3D%22M60%2080h120l-12%20105H72Z%22%20fill%3D%22%2378a6ba%22%2F%3E%3Cpath%20d%3D%22M90%2082q0-48%2030-48t30%2048%22%20fill%3D%22none%22%20stroke%3D%22%233f6877%22%20stroke-width%3D%2210%22%2F%3E%3C%2Fsvg%3E', badge: '🛍️' },
{ url: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20240%20240%22%3E%3Crect%20width%3D%22240%22%20height%3D%22240%22%20rx%3D%2240%22%20fill%3D%22%23ece6cf%22%2F%3E%3Crect%20x%3D%2267%22%20y%3D%2262%22%20width%3D%22106%22%20height%3D%22122%22%20rx%3D%2212%22%20fill%3D%22%23697a65%22%2F%3E%3Crect%20x%3D%22104%22%20y%3D%2246%22%20width%3D%2232%22%20height%3D%2218%22%20rx%3D%226%22%20fill%3D%22%23697a65%22%2F%3E%3Cpath%20d%3D%22M120%2088v42M99%20109h42%22%20stroke%3D%22%23f6e27f%22%20stroke-width%3D%2212%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E', badge: '🔋' },
{ url: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20240%20240%22%3E%3Crect%20width%3D%22240%22%20height%3D%22240%22%20rx%3D%2240%22%20fill%3D%22%23efe1cf%22%2F%3E%3Cpath%20d%3D%22m58%2088%2062-32%2062%2032-62%2034Z%22%20fill%3D%22%23b98958%22%2F%3E%3Cpath%20d%3D%22M58%2088v75l62%2034v-75ZM182%2088v75l-62%2034v-75Z%22%20fill%3D%22%23c79a69%22%2F%3E%3C%2Fsvg%3E', badge: '📦' }
];

function arcadeInit() {
  arcadeField = document.getElementById('arcadeField');
  arcadeFieldW = arcadeField.clientWidth; arcadeFieldH = arcadeField.clientHeight;
  arcadeBinX = arcadeFieldW / 2;
  arcadeItems.forEach(it => it.el.remove());
  arcadeItems = []; arcadeScoreVal = 0; arcadeLives = 3; arcadeSpeed = 1.6; arcadeSpawnTimer = 0; arcadeRunning = false;
  document.getElementById('arcadeScore').textContent = 'Очки: 0';
  document.getElementById('arcadeLives').textContent = '❤️❤️❤️';
  document.getElementById('arcadeOverlay').style.display = 'flex';
  document.getElementById('arcadeOverlayTitle').textContent = 'Готов(а)?';
  document.getElementById('arcadeOverlayText').textContent = 'Двигай контейнер и лови мусор, но не лови токсичные бочки!';
  const bin = document.getElementById('arcadeBin');
  bin.style.transform = 'translateX(' + (arcadeBinX - 46) + 'px)';

  if (!window._arcadeBound) {
    window._arcadeBound = true;
    arcadeField.addEventListener('mousemove', e => {
      if (!arcadeRunning) return;
      const r = arcadeField.getBoundingClientRect();
      arcadeBinX = e.clientX - r.left;
    });
    arcadeField.addEventListener('touchmove', e => {
      if (!arcadeRunning) return;
      e.preventDefault();
      const r = arcadeField.getBoundingClientRect();
      arcadeBinX = e.touches[0].clientX - r.left;
    }, { passive: false });
    document.addEventListener('keydown', e => { if (!window.arcadeKeys) window.arcadeKeys = {}; if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') window.arcadeKeys[e.key] = true; });
    document.addEventListener('keyup', e => { if (window.arcadeKeys) window.arcadeKeys[e.key] = false; });
  }
}

function arcadeStart() {
  document.getElementById('arcadeOverlay').style.display = 'none';
  arcadeRunning = true;
  cancelAnimationFrame(arcadeRAF);
  arcadeLoop();
}

function arcadeSpawn() {
  const isToxic = Math.random() < 0.2;
  const el = document.createElement('div');
  el.className = 'arcade-item' + (isToxic ? ' toxic' : '');
  if (isToxic) {
    el.textContent = '☠️';
  } else {
    const pick = ARCADE_TRASH_PHOTOS[Math.floor(Math.random() * ARCADE_TRASH_PHOTOS.length)];
    el.innerHTML = "<img src='" + pick.url + "' alt='Мусор'><span class='item-badge'>" + pick.badge + "</span>";
  }
  arcadeField.appendChild(el);
  const x = 30 + Math.random() * (arcadeFieldW - 90);
  arcadeItems.push({ el, x, y: -60, toxic: isToxic, speed: arcadeSpeed + Math.random() * 0.8 });
}

function arcadeLoop() {
  if (!arcadeRunning) return;
  arcadeUpdate();
  arcadeRAF = requestAnimationFrame(arcadeLoop);
}

function arcadeUpdate() {
  const keys = window.arcadeKeys || {};
  if (keys['ArrowLeft']) arcadeBinX -= 7;
  if (keys['ArrowRight']) arcadeBinX += 7;
  arcadeBinX = Math.max(46, Math.min(arcadeFieldW - 46, arcadeBinX));
  document.getElementById('arcadeBin').style.transform = 'translateX(' + (arcadeBinX - 46) + 'px)';

  arcadeSpawnTimer++;
  const spawnRate = Math.max(28, 62 - Math.floor(arcadeScoreVal / 8));
  if (arcadeSpawnTimer > spawnRate) { arcadeSpawnTimer = 0; arcadeSpawn(); }

  for (let i = arcadeItems.length - 1; i >= 0; i--) {
    const it = arcadeItems[i];
    it.y += it.speed;
    it.el.style.transform = 'translate(' + it.x + 'px,' + it.y + 'px)';
    if (it.y > arcadeFieldH - 90 && it.y < arcadeFieldH - 40 && Math.abs((it.x + 28) - arcadeBinX) < 50) {
      it.el.remove(); arcadeItems.splice(i, 1);
      if (it.toxic) {
        arcadeLives--;
        document.getElementById('arcadeLives').textContent = '❤️'.repeat(Math.max(0, arcadeLives)) + '🖤'.repeat(3 - Math.max(0, arcadeLives));
        if (arcadeLives <= 0) { arcadeGameOver(); return; }
      } else {
        arcadeScoreVal += 10;
        arcadeSpeed = 1.6 + arcadeScoreVal / 130;
        document.getElementById('arcadeScore').textContent = 'Очки: ' + arcadeScoreVal;
      }
      continue;
    }
    if (it.y > arcadeFieldH + 20) { it.el.remove(); arcadeItems.splice(i, 1); }
  }
}

function arcadeGameOver() {
  arcadeRunning = false;
  cancelAnimationFrame(arcadeRAF);
  document.getElementById('arcadeOverlay').style.display = 'flex';
  document.getElementById('arcadeOverlayTitle').textContent = 'Игра окончена';
  document.getElementById('arcadeOverlayText').textContent = 'Твой счёт: ' + arcadeScoreVal + ' очков. Попробуй побить рекорд!';
  const btn = document.querySelector('#arcadeOverlay .btn');
  btn.textContent = 'Играть снова';
  btn.onclick = () => { arcadeInit(); arcadeStart(); };
  const best = parseInt(storage.getItem('arcadeHighScore') || '0');
  if (arcadeScoreVal > best) storage.setItem('arcadeHighScore', arcadeScoreVal);
  if (arcadeScoreVal > 0) ecoScore.add(Math.min(arcadeScoreVal, 200));
}

// ============================================================
//  МЕМОРИ
// ============================================================
const memoryPairsData = [
{ photo: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20800%20500%22%3E%3Crect%20width%3D%22800%22%20height%3D%22500%22%20fill%3D%22%23dff6ff%22%2F%3E%3Ccircle%20cx%3D%22640%22%20cy%3D%22100%22%20r%3D%2255%22%20fill%3D%22%23fff%22%2F%3E%3Cpath%20d%3D%22M0%20360L170%20220l90%2080%20110-150%20100%20110%20100-80%20230%20180v140H0Z%22%20fill%3D%22%2378b7d8%22%2F%3E%3Cpath%20d%3D%22M170%20220l90%2080%20110-150%20100%20110-70%2055-100-80-90%20130-80-55Z%22%20fill%3D%22%23f7fdff%22%2F%3E%3C%2Fsvg%3E', name: 'Ледники', fact: 'Гренландия и Антарктида вместе теряют массу льда; спутниковые измерения NASA позволяют отслеживать эти изменения.' },
{ photo: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20800%20500%22%3E%3Crect%20width%3D%22800%22%20height%3D%22500%22%20fill%3D%22%230c6070%22%2F%3E%3Ccircle%20cx%3D%22140%22%20cy%3D%22100%22%20r%3D%2260%22%20fill%3D%22%23f8dc83%22%2F%3E%3Cpath%20d%3D%22M0%20250Q100%20200%20200%20250T400%20250T600%20250T800%20250V500H0Z%22%20fill%3D%22%230b7890%22%2F%3E%3Cpath%20d%3D%22M120%20390q40-80%2080%200m260%2030q40-100%2080%200m150-20q40-80%2080%200%22%20fill%3D%22none%22%20stroke%3D%22%238ee1c5%22%20stroke-width%3D%2222%22%20stroke-linecap%3D%22round%22%2F%3E%3C%2Fsvg%3E', name: 'Океан', fact: 'Океан поглощает значительную часть избыточного тепла, связанного с потеплением планеты.' },
{ photo: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20800%20500%22%3E%3Crect%20width%3D%22800%22%20height%3D%22500%22%20fill%3D%22%23073b4c%22%2F%3E%3Cpath%20d%3D%22M0%20430q100-90%20180%200t180%200%20180%200%20160%200v70H0Z%22%20fill%3D%22%230e5b65%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23ff8fab%22%20stroke-width%3D%2224%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D%22M130%20420v-130m0%2065l-55-55m55%2020l55-75%22%2F%3E%3Cpath%20d%3D%22M400%20440v-170m0%2080l-65-70m65%2020l65-95%22%2F%3E%3Cpath%20d%3D%22M650%20430v-125m0%2065l-50-55m50%2010l55-75%22%2F%3E%3C%2Fg%3E%3Ccircle%20cx%3D%22650%22%20cy%3D%2290%22%20r%3D%2234%22%20fill%3D%22%23ffd166%22%2F%3E%3C%2Fsvg%3E', name: 'Коралловые рифы', fact: 'Тепловой стресс может приводить к обесцвечиванию кораллов и ослаблять целые рифовые экосистемы.' },
{ photo: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20800%20500%22%3E%3Crect%20width%3D%22800%22%20height%3D%22500%22%20fill%3D%22%23dff3d8%22%2F%3E%3Ccircle%20cx%3D%22640%22%20cy%3D%2290%22%20r%3D%2265%22%20fill%3D%22%23ffd166%22%2F%3E%3Cpath%20d%3D%22M0%20390Q160%20290%20320%20390t320%200%20160%200v110H0Z%22%20fill%3D%22%236c9f63%22%2F%3E%3Cg%20fill%3D%22%231f6b45%22%3E%3Cpath%20d%3D%22M130%20390V170l-80%20120h55l-70%20100h190l-70-100h55Z%22%2F%3E%3Cpath%20d%3D%22M360%20390V130l-90%20140h65l-80%20110h210l-80-110h65Z%22%2F%3E%3Cpath%20d%3D%22M620%20390V180l-75%20110h50l-65%20100h180l-65-100h50Z%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E', name: 'Тропический лес', fact: 'Леса одновременно хранят углерод, поддерживают биоразнообразие и влияют на круговорот воды.' },
{ photo: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20800%20500%22%3E%3Crect%20width%3D%22800%22%20height%3D%22500%22%20fill%3D%22%23a8d8c2%22%2F%3E%3Cpath%20d%3D%22M0%20330q120-70%20240%200t240%200%20320%200v170H0Z%22%20fill%3D%22%234b9b78%22%2F%3E%3Cg%20stroke%3D%22%23174f3a%22%20stroke-width%3D%2218%22%20fill%3D%22none%22%20stroke-linecap%3D%22round%22%3E%3Cpath%20d%3D%22M170%20340V150m0%20120l-70-90m70%20130l80-105%22%2F%3E%3Cpath%20d%3D%22M420%20350V120m0%20150l-80-100m80%20130l90-120%22%2F%3E%3Cpath%20d%3D%22M650%20350V165m0%20105l-65-80m65%20115l75-95%22%2F%3E%3C%2Fg%3E%3Ccircle%20cx%3D%22600%22%20cy%3D%2280%22%20r%3D%2242%22%20fill%3D%22%23f6d365%22%2F%3E%3C%2Fsvg%3E', name: 'Мангровые леса', fact: 'Мангровые экосистемы защищают побережья от штормов и служат местом обитания множества видов.' },
{ photo: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20800%20500%22%3E%3Crect%20width%3D%22800%22%20height%3D%22500%22%20fill%3D%22%23e9f5ff%22%2F%3E%3Ccircle%20cx%3D%22650%22%20cy%3D%2290%22%20r%3D%2255%22%20fill%3D%22%23ffd166%22%2F%3E%3Cpath%20d%3D%22M0%20400q200-100%20400%200t400%200v100H0Z%22%20fill%3D%22%238ac6a3%22%2F%3E%3Cg%20stroke%3D%22%23254e70%22%20stroke-width%3D%2210%22%20fill%3D%22none%22%3E%3Cpath%20d%3D%22M240%20390V180%22%2F%3E%3Cpath%20d%3D%22M240%20190L180%20250M240%20190l70%2050M240%20190l-10-85%22%2F%3E%3Ccircle%20cx%3D%22240%22%20cy%3D%22190%22%20r%3D%2212%22%20fill%3D%22%23254e70%22%2F%3E%3C%2Fg%3E%3Cg%20stroke%3D%22%23254e70%22%20stroke-width%3D%2210%22%20fill%3D%22none%22%3E%3Cpath%20d%3D%22M520%20390V180%22%2F%3E%3Cpath%20d%3D%22M520%20190l-60%2060m60-60%2070%2050m-70-50-10-85%22%2F%3E%3Ccircle%20cx%3D%22520%22%20cy%3D%22190%22%20r%3D%2212%22%20fill%3D%22%23254e70%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E', name: 'Ветер', fact: 'Ветровая энергетика превращает движение воздуха в электричество без сжигания топлива на месте.' },
{ photo: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20800%20500%22%3E%3Crect%20width%3D%22800%22%20height%3D%22500%22%20fill%3D%22%23eef7df%22%2F%3E%3Ccircle%20cx%3D%22610%22%20cy%3D%22100%22%20r%3D%2258%22%20fill%3D%22%23ffd166%22%2F%3E%3Cpath%20d%3D%22M0%20410q200-100%20400%200t400%200v90H0Z%22%20fill%3D%22%237ab77d%22%2F%3E%3Cg%20transform%3D%22translate%28120%20220%29%20skewX%28-12%29%22%3E%3Crect%20width%3D%22260%22%20height%3D%22130%22%20rx%3D%228%22%20fill%3D%22%23265f72%22%2F%3E%3Cpath%20d%3D%22M65%200v130M130%200v130M195%200v130M0%2043h260M0%2086h260%22%20stroke%3D%22%23a8e1e8%22%20stroke-width%3D%225%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E', name: 'Солнце', fact: 'Солнечные панели преобразуют свет в электричество; их эффективность зависит от условий и технологии.' },
{ photo: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20800%20500%22%3E%3Crect%20width%3D%22800%22%20height%3D%22500%22%20fill%3D%22%23f7efe1%22%2F%3E%3Ccircle%20cx%3D%22650%22%20cy%3D%2290%22%20r%3D%2250%22%20fill%3D%22%23f2b84b%22%2F%3E%3Cpath%20d%3D%22M0%20390h800%22%20stroke%3D%22%234a6255%22%20stroke-width%3D%2214%22%2F%3E%3Cg%20fill%3D%22none%22%20stroke%3D%22%23233b32%22%20stroke-width%3D%2210%22%3E%3Ccircle%20cx%3D%22260%22%20cy%3D%22350%22%20r%3D%2270%22%2F%3E%3Ccircle%20cx%3D%22510%22%20cy%3D%22350%22%20r%3D%2270%22%2F%3E%3Cpath%20d%3D%22M260%20350l100-105%2080%20105H260Zm100-105h65m-65%200-35-65m115%20170%2045-110%2090%200%22%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E', name: 'Город', fact: 'Велосипедная инфраструктура может одновременно сокращать поездки на автомобиле и делать улицы удобнее.' }
];
let memoryCards = [], memoryFlipped = [], memoryMatched = 0, memoryMoves = 0, memoryLock = false;

function memoryInit() {
  memoryCards = []; memoryFlipped = []; memoryMatched = 0; memoryMoves = 0; memoryLock = false;
  document.getElementById('memoryMoves').textContent = 'Ходы: 0';
  document.getElementById('memoryPairs').textContent = 'Пары: 0 / ' + memoryPairsData.length;
  document.getElementById('memoryFact').style.display = 'none';
  let deck = [];
  memoryPairsData.forEach((p, idx) => { deck.push({ ...p, pairId: idx }); deck.push({ ...p, pairId: idx }); });
  deck.sort(() => Math.random() - 0.5);
  const grid = document.getElementById('memoryGrid');
  grid.innerHTML = '';
  deck.forEach((card, i) => {
    const el = document.createElement('div');
    el.className = 'mem-card';
    el.dataset.pairId = card.pairId;
    el.dataset.idx = i;
    el.textContent = '❓';
    el.onclick = () => memoryFlip(el, card);
    grid.appendChild(el);
    memoryCards.push(el);
  });
}

function memoryFlip(el, card) {
  if (memoryLock || el.classList.contains('flipped') || el.classList.contains('matched') || memoryFlipped.length >= 2) return;
  el.classList.add('flipped');
  el.innerHTML = "<img src='" + card.photo + "' alt='" + card.name.replace(/'/g, '&#39;') + "' style='width:100%;height:100%;object-fit:cover;border-radius:14px;'>";
  el.style.background = 'var(--surface)';
  el.style.border = '1.5px solid var(--border)';
  el.style.boxShadow = 'none';
  el.style.padding = '0';
  memoryFlipped.push({ el, card });
  if (memoryFlipped.length === 2) {
    memoryMoves++;
    document.getElementById('memoryMoves').textContent = 'Ходы: ' + memoryMoves;
    memoryLock = true;
    const [a, b] = memoryFlipped;
    if (a.card.pairId === b.card.pairId) {
      setTimeout(() => {
        a.el.classList.add('matched'); a.el.style.background = '#f0fdf4'; a.el.style.border = '1.5px solid #22c55e';
        b.el.classList.add('matched'); b.el.style.background = '#f0fdf4'; b.el.style.border = '1.5px solid #22c55e';
        memoryMatched++;
        document.getElementById('memoryPairs').textContent = 'Пары: ' + memoryMatched + ' / ' + memoryPairsData.length;
        const fact = document.getElementById('memoryFact');
        fact.textContent = a.card.name + ': ' + a.card.fact;
        fact.style.display = 'block';
        memoryFlipped = []; memoryLock = false;
        if (memoryMatched === memoryPairsData.length) {
          setTimeout(() => {
            fact.textContent = 'Готово! Все пары собраны за ' + memoryMoves + ' ходов. +50 очков';
            ecoScore.add(50);
            celebrate();
          }, 300);
        }
      }, 500);
    } else {
      setTimeout(() => {
        a.el.classList.remove('flipped'); a.el.innerHTML = '❓'; a.el.style.padding = ''; a.el.style.background = 'linear-gradient(135deg,var(--purple),var(--indigo))'; a.el.style.border = 'none';
        b.el.classList.remove('flipped'); b.el.innerHTML = '❓'; b.el.style.padding = ''; b.el.style.background = 'linear-gradient(135deg,var(--purple),var(--indigo))'; b.el.style.border = 'none';
        memoryFlipped = []; memoryLock = false;
      }, 850);
    }
  }
}

// ============================================================
//  СОРТИРОВКА
// ============================================================
const SORT_ITEMS = [
  { id: 1, name: 'Бутылка', photo: 'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E', type: 'plastic' },
  { id: 2, name: 'Банка', photo: 'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E', type: 'plastic' },
  { id: 3, name: 'Бутылка', photo: 'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E', type: 'glass' },
  { id: 4, name: 'Стакан', photo: 'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E', type: 'glass' },
  { id: 5, name: 'Газета', photo: 'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E', type: 'paper' },
  { id: 6, name: 'Коробка', photo: 'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E', type: 'paper' },
  { id: 7, name: 'Яблоко', photo: 'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E', type: 'organic' },
  { id: 8, name: 'Банан', photo: 'data:image/svg+xml;charset=UTF-8,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 700"%3E%3Crect width="1200" height="700" fill="%2311261b"/%3E%3Ccircle cx="900" cy="160" r="120" fill="%23b7ef63" opacity=".75"/%3E%3Cpath d="M0 560 Q220 390 430 550 T820 510 T1200 470 V700 H0Z" fill="%230a2117" opacity=".85"/%3E%3Cpath d="M180 520 C240 420 300 420 360 520 C300 480 240 480 180 520Z" fill="%2343b879"/%3E%3C/svg%3E', type: 'organic' },
];
let sortItemsArr = [], sortScoreVal = 0, sortSelected = null;

function sortInit() {
  sortItemsArr = SORT_ITEMS.map(item => ({ ...item, placed: false }));
  sortScoreVal = 0; sortSelected = null;
  renderSort();
}

function renderSort() {
  const container = document.getElementById('sortItems');
  const available = sortItemsArr.filter(item => !item.placed);
  container.innerHTML = available.map(item =>
    `<div class="sort-item${sortSelected === item.id ? ' selected' : ''}" data-id="${item.id}" data-action="sort-select" data-item-id="${item.id}">
       <img src='${item.photo}' alt="${item.name}">
       <span>${item.name}</span>
     </div>`
  ).join('');
  document.querySelectorAll('.sort-bin').forEach(bin => {
    const type = bin.dataset.type;
    const count = sortItemsArr.filter(item => item.placed && item.type === type).length;
    bin.querySelector('.sort-count').textContent = count;
  });
  const placed = sortItemsArr.filter(i => i.placed).length;
  document.getElementById('sortScore').textContent = placed === SORT_ITEMS.length ? 'Полная сортировка! +30 очков' : 'Сортировка: ' + placed + ' / ' + SORT_ITEMS.length;
  if (placed === SORT_ITEMS.length && sortScoreVal === 0) {
    sortScoreVal = 1;
    ecoScore.add(30);
    celebrate();
  }
}

function sortSelect(id) {
  const item = sortItemsArr.find(i => i.id === id);
  if (!item || item.placed) return;
  sortSelected = id;
  renderSort();
}

function sortBinClick(type) {
  if (sortSelected === null) return;
  const item = sortItemsArr.find(i => i.id === sortSelected);
  if (!item || item.placed) return;
  if (item.type === type) {
    item.placed = true;
    sortSelected = null;
    renderSort();
  } else {
    const bin = document.querySelector('.sort-bin[data-type="' + type + '"]');
    if (bin) {
      bin.style.transform = 'scale(0.95)';
      bin.style.border = '2px solid var(--red)';
      setTimeout(() => { bin.style.transform = 'scale(1)'; bin.style.border = '2px solid transparent'; }, 300);
    }
    sortSelected = null;
    renderSort();
  }
}

// ============================================================
//  ТВОРЧЕСКИЙ КВИЗ + ПОСТЕР
// ============================================================
let creativeStep = 0;
const creativeTotalSteps = 5;
let cAnswers = { format:'', formatLabel:'', formatIcon:'', problem:'', problemLabel:'', problemIcon:'',
  heroName:'', heroFeel:'', heroPower:'', mainIdea:'', quote:'', tone:'' };

const creativePalettes = {
  deforestation: ['#0f2818','#1a472a','#4ade80','#dcfce7'],
  ocean:         ['#082f49','#0c4a6e','#38bdf8','#e0f2fe'],
  urban:         ['#18181b','#27272a','#a1a1aa','#f4f4f5'],
  arctic:        ['#0c2a3f','#0e3a5c','#7dd3fc','#f0f9ff'],
  climate:       ['#2d1506','#7c2d12','#fb923c','#fff7ed'],
  animals:       ['#1a2e05','#3f6212','#a3e635','#f7fee7'],
  default:       ['#0f172a','#1e293b','#818cf8','#eef2ff']
};

function creativeShowStep(n) {
  document.querySelectorAll('.creative-step').forEach(el => el.classList.remove('active'));
  document.querySelector('.creative-step[data-step="' + n + '"]').classList.add('active');
  creativeStep = n;
  const pct = Math.round((n / creativeTotalSteps) * 100);
  document.getElementById('creativeProgressFill').style.width = pct + '%';
  document.getElementById('creativeStepLabel').textContent = n === 0 ? 'Начало' : 'Шаг ' + n + ' из ' + creativeTotalSteps;
  document.getElementById('livePosterShell').style.display = n === 0 ? 'none' : 'block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function creativeNext() {
  if (creativeStep === 4) liveUpdateFromInputs();
  if (creativeStep < creativeTotalSteps) creativeShowStep(creativeStep + 1);
  if (creativeStep === creativeTotalSteps) buildCreativeResult();
}
function creativePrev() { if (creativeStep > 0) creativeShowStep(creativeStep - 1); }
function selectCreative(field, el, val, label, icon) {
  document.querySelectorAll('.creative-step[data-step="' + creativeStep + '"] .option-card').forEach(c => c.classList.remove('selected'));
  el.classList.add('selected');
  cAnswers[field] = val; cAnswers[field + 'Label'] = label; cAnswers[field + 'Icon'] = icon;
  const btn = document.getElementById('creativeBtn' + creativeStep);
  if (btn) btn.disabled = false;
  renderLivePoster();
}
function setCreativeTone(btn, val) {
  document.querySelectorAll('.tone-chip').forEach(b => b.classList.remove('active'));
  btn.classList.add('active'); cAnswers.tone = val;
  renderLivePoster();
}
function liveUpdateFromInputs() {
  const map = { cHeroName: 'heroName', cHeroFeel: 'heroFeel', cHeroPower: 'heroPower', cMainIdea: 'mainIdea', cQuote: 'quote' };
  Object.keys(map).forEach(id => { const el = document.getElementById(id); if (el) cAnswers[map[id]] = el.value; });
  renderLivePoster();
}
function creativeShort(str, len) { if (!str) return ''; return str.length > len ? str.slice(0, len) + '…' : str; }
function buildCreativeResult() {
  const icon = cAnswers.problemIcon || '🌿';
  document.getElementById('cHeroEmoji').textContent = icon;
  document.getElementById('cHeroCardName').textContent = cAnswers.heroName || 'Герой без имени';
  document.getElementById('cHeroCardFeel').textContent = 'Чувства: ' + (cAnswers.heroFeel || '-');
  document.getElementById('cHeroCardPower').textContent = 'Особенность: ' + (cAnswers.heroPower || '-');
  document.getElementById('cMapHero').textContent = creativeShort(cAnswers.heroName, 14) || 'Герой';
  document.getElementById('cMapProblem').textContent = creativeShort(cAnswers.problemLabel, 14) || 'Проблема';
  document.getElementById('cMapIdea').textContent = creativeShort(cAnswers.mainIdea, 14) || 'Посыл';
  const syn = generateCreativeSynopsis();
  document.getElementById('cSynopsisText').textContent = syn;
  renderLivePoster();
  const brief = [
    '═══════════════════════════════════════', '  ЭКОЛОГИЯ ВНУТРИ - ТВОРЧЕСКИЙ БРИФ', '═══════════════════════════════════════', '',
    '📌 ФОРМАТ: ' + (cAnswers.formatLabel || cAnswers.format), '📌 ПРОБЛЕМА: ' + (cAnswers.problemLabel || cAnswers.problem), '',
    '👤 ГЕРОЙ:', '   • Кто: ' + (cAnswers.heroName || '-'), '   • Чувства: ' + (cAnswers.heroFeel || '-'), '   • Суперсила: ' + (cAnswers.heroPower || '-'), '',
    '💡 ПОСЫЛ:', '   • Главная мысль: ' + (cAnswers.mainIdea || '-'), '   • Лозунг: ' + (cAnswers.quote || '-'), '   • Тон: ' + (cAnswers.tone || '-'), '',
    '🎬 СИНОПСИС:', '   ' + syn, '', '═══════════════════════════════════════', '  Создано в квизе «Экология внутри»', '═══════════════════════════════════════'
  ].join('\n');
  document.getElementById('cBriefText').textContent = brief;
  if (storage.getItem('creativeDone') !== 'true') {
    storage.setItem('creativeDone', 'true');
    ecoScore.add(40);
    celebrate();
  }
}
function generateCreativeSynopsis() {
  const h = cAnswers.heroName || 'герой без имени';
  const p = (cAnswers.problemLabel || 'экологическая проблема').toLowerCase();
  const feel = (cAnswers.heroFeel || '').toLowerCase();
  const power = cAnswers.heroPower || '';
  const mi = cAnswers.mainIdea || 'от каждого решения зависит, каким будет завтра';
  const fmt = (cAnswers.formatLabel || 'История').toLowerCase();
  const tone = cAnswers.tone || '';
  const openers = [
    'Всё меняется в тот день, когда ' + h + ' сталкивается лицом к лицу с тем, что натворила ' + p + '.',
    h.charAt(0).toUpperCase() + h.slice(1) + ' живёт обычной жизнью, пока ' + p + ' не переворачивает всё с ног на голову.',
    'В центре событий - ' + h + ', чей дом медленно разрушает ' + p + '.'
  ];
  let text = openers[(h.length + p.length) % openers.length];
  if (feel) text += ' Внутри - ' + feel + ', и именно это чувство толкает историю вперёд.';
  if (power) text += ' Помогает одно: ' + power.charAt(0).toLowerCase() + power.slice(1) + '.';
  text += ' ' + mi.charAt(0).toUpperCase() + mi.slice(1) + (mi.endsWith('.') ? '' : '.');
  if (tone) text += ' Рассказано в ' + tone + ' тоне - как ' + fmt + '.';
  return text;
}
function copyCreativeBrief() {
  const text = document.getElementById('cBriefText').innerText;
  navigator.clipboard.writeText(text).then(() => {
    const msg = document.getElementById('cCopyMsg'); msg.style.display = 'block';
    setTimeout(() => msg.style.display = 'none', 2200);
  });
}
function restartCreative() {
  cAnswers = { format:'', formatLabel:'', formatIcon:'', problem:'', problemLabel:'', problemIcon:'',
    heroName:'', heroFeel:'', heroPower:'', mainIdea:'', quote:'', tone:'' };
  document.querySelectorAll('#view-creative .option-card').forEach(c => c.classList.remove('selected'));
  document.querySelectorAll('#view-creative input').forEach(i => i.value = '');
  document.querySelectorAll('.tone-chip').forEach(b => b.classList.remove('active'));
  document.getElementById('creativeBtn1').disabled = true;
  document.getElementById('creativeBtn2').disabled = true;
  renderLivePoster();
  creativeShowStep(0);
}

function renderLivePoster() {
  const poster = document.getElementById('livePoster');
  if (!poster) return;
  const pal = creativePalettes[cAnswers.problem] || creativePalettes.default;
  poster.style.background = 'linear-gradient(160deg, ' + pal[0] + ' 0%, ' + pal[1] + ' 100%)';
  const badge = document.getElementById('lpBadge');
  badge.textContent = cAnswers.formatLabel ? cAnswers.formatLabel.toUpperCase() : 'ТВОЯ ИСТОРИЯ';
  document.getElementById('lpIcon').textContent = cAnswers.problemIcon || '🌿';
  document.getElementById('lpIcon').style.background = pal[2] + '26';
  const nameEl = document.getElementById('lpHeroName');
  if (cAnswers.heroName) { nameEl.textContent = cAnswers.heroName; nameEl.classList.remove('placeholder'); }
  else { nameEl.textContent = 'Имя героя появится здесь'; nameEl.classList.add('placeholder'); }
  const probEl = document.getElementById('lpProblemLabel'), divEl = document.getElementById('lpDivider');
  if (cAnswers.problemLabel) { probEl.textContent = cAnswers.problemLabel; probEl.style.display = 'block'; divEl.style.display = 'block'; divEl.style.background = pal[2]; }
  else { probEl.style.display = 'none'; divEl.style.display = 'none'; }
  const quoteEl = document.getElementById('lpQuote');
  const quoteText = cAnswers.quote || cAnswers.mainIdea;
  if (quoteText) { quoteEl.textContent = '«' + quoteText.replace(/^«|»$/g, '') + '»'; quoteEl.classList.remove('placeholder'); }
  else { quoteEl.textContent = 'Цитата-лозунг появится на этом месте'; quoteEl.classList.add('placeholder'); }
  const powerEl = document.getElementById('lpPower');
  if (cAnswers.heroPower) { powerEl.textContent = '✦ ' + cAnswers.heroPower; powerEl.style.display = 'block'; }
  else { powerEl.style.display = 'none'; }
  document.getElementById('lpMetaFormat').textContent = 'Формат: ' + (cAnswers.formatLabel || '-') + (cAnswers.tone ? ' · ' + cAnswers.tone : '');
  document.getElementById('lpMetaDate').textContent = new Date().toLocaleDateString('ru-RU');
}
function downloadPoster() {
  const poster = document.getElementById('livePoster');
  if (!poster) return;
  const escXml = value => String(value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const palette = creativePalettes[cAnswers.problem] || creativePalettes.default;
  const title = cAnswers.heroName || 'Твоя история';
  const quote = cAnswers.quote || cAnswers.mainIdea || 'История о мире, который можно изменить';
  const problem = cAnswers.problemLabel || 'Экология';
  const format = cAnswers.formatLabel || 'Постер';
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
  <svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1600" viewBox="0 0 1200 1600">
    <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${escXml(palette[0])}"/><stop offset="1" stop-color="${escXml(palette[1])}"/></linearGradient></defs>
    <rect width="1200" height="1600" fill="url(#bg)"/>
    <circle cx="930" cy="250" r="210" fill="${escXml(palette[2])}" opacity=".22"/>
    <path d="M0 1180 C260 980 420 1240 650 1100 S980 1050 1200 900 V1600 H0Z" fill="#081b13" opacity=".72"/>
    <text x="90" y="130" fill="#fff" font-family="Arial,sans-serif" font-size="28" font-weight="700" letter-spacing="5">${escXml(format.toUpperCase())}</text>
    <text x="90" y="260" fill="#fff" font-family="Arial,sans-serif" font-size="74" font-weight="800">${escXml(title)}</text>
    <text x="90" y="340" fill="#fff" opacity=".86" font-family="Arial,sans-serif" font-size="32">${escXml(problem)}</text>
    <line x1="90" y1="430" x2="1110" y2="430" stroke="${escXml(palette[2])}" stroke-width="8"/>
    <text x="90" y="560" fill="#fff" font-family="Arial,sans-serif" font-size="42" font-weight="600">${escXml(quote)}</text>
    <text x="90" y="1460" fill="#fff" opacity=".65" font-family="Arial,sans-serif" font-size="24">Экология Внутри · ${new Date().toLocaleDateString('ru-RU')}</text>
  </svg>`;
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.download = 'eco-poster-' + Date.now() + '.svg';
  link.href = url;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ============================================================
//  ГРАФИК НА ГЛАВНОЙ
// ============================================================


function updateHubChart() {
  const box = document.getElementById('hubChart');
  if (!box) return;
  const log = safeJSON(storage.getItem('scoreLog'), []);
  const labels = [], values = [];
  let carry = 0;
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setHours(0,0,0,0);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0,10);
    const row = Array.isArray(log) ? log.find(x => x && x.date === key) : null;
    if (row && Number.isFinite(Number(row.score))) carry = Number(row.score);
    labels.push(d.toLocaleDateString('ru-RU', { weekday: 'short' }).replace('.', ''));
    values.push(carry);
  }
  const max = Math.max(1, ...values);
  box.innerHTML = '<div class="mini-chart-bars">' + values.map((v,i) => {
    const h = Math.max(6, Math.round(v / max * 100));
    return '<div class="mini-bar-col"><div class="mini-bar-value">' + v + '</div><div class="mini-bar" style="height:' + h + '%"></div><div class="mini-bar-label">' + labels[i] + '</div></div>';
  }).join('') + '</div>';
}

// ============================================================
//  ЖИВАЯ СТАТИСТИКА
// ============================================================
const liveStatsStart = Date.now();
const LIVE_RATES = { co2PerSec: 1173, plasticPerSec: 12.7, forestPerSec: 1190 };
function tickLiveStats() {
  const elapsed = (Date.now() - liveStatsStart) / 1000;
  const co2El = document.getElementById('liveCO2');
  if (!co2El) return;
  co2El.textContent = Math.floor(elapsed * LIVE_RATES.co2PerSec).toLocaleString('ru-RU');
  document.getElementById('livePlastic').textContent = Math.floor(elapsed * LIVE_RATES.plasticPerSec).toLocaleString('ru-RU');
  document.getElementById('liveForest').textContent = Math.floor(elapsed * LIVE_RATES.forestPerSec).toLocaleString('ru-RU');
  const mins = Math.floor(elapsed / 60), secs = Math.floor(elapsed % 60);
  document.getElementById('liveTime').textContent = mins + ':' + String(secs).padStart(2, '0');
}
let liveStatsTimer = null;
function stopLiveStats() {
  if (liveStatsTimer) { clearInterval(liveStatsTimer); liveStatsTimer = null; }
}
function startLiveStats() {
  if (liveStatsTimer) return;
  tickLiveStats();
  liveStatsTimer = window.setInterval(() => {
    try { tickLiveStats(); } catch (error) { console.error('[EcoPop live stats]', error); }
  }, 1000);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopLiveStats();
  else startLiveStats();
});
startLiveStats();

// ============================================================
//  ФАКТ ДНЯ
// ============================================================
const FACTS_OF_DAY = [
  { tag: 'Наука', text: 'Осьминоги и каракатицы меняют цвет кожи за доли секунды благодаря клеткам-хроматофорам, но сами видят мир черно-белым (Current Biology, 2020).' },
  { tag: 'Числа', text: 'Один взрослый бук выделяет за сутки столько кислорода, что его хватает на дыхание десяти человек - около 2.5 кг O2 в летний день (немецкая лесная служба).' },
  { tag: 'Поп-культура', text: 'Древо Хометри из «Аватара» Джеймса Кэмерона не выдумано на пустом месте: у настоящих деревьев есть подземная грибная сеть для обмена сигналами и питательными веществами - учёные называют её Wood Wide Web.' },
  { tag: 'Океан', text: 'Кит связывает в теле около 33 тонн CO2 за жизнь, а после смерти его тело опускается на дно и продолжает удерживать углерод столетиями (МВФ, 2019).' },
  { tag: 'Поп-культура', text: 'Робот WALL-E внешне срисован с советских луноходов и промышленных биноклей: художники Pixar хотели, чтобы одинокая машина выглядела трогательно, а не футуристично.' },
  { tag: 'Наука', text: 'Тихоходки способны пережить открытый космос, полное обезвоживание и температуру до -272°C, впадая в состояние криптобиоза (Royal Society, 2008).' },
  { tag: 'Энергия', text: 'Одна ветряная турбина мощностью 3 МВт способна обеспечить электричеством около 1500 европейских домохозяйств в год (WindEurope).' },
  { tag: 'Числа', text: 'Пчела опыляет около 2000 цветков за день, а от опыления насекомыми зависит примерно 75% мировых продовольственных культур (FAO).' },
  { tag: 'Поп-культура', text: 'Minecraft официально используется ООН в проекте Block by Block для совместного проектирования городских парков с реальными жителями, включая озеленение.' },
  { tag: 'Климат', text: 'Вечная мерзлота хранит около 1500 млрд тонн углерода - вдвое больше, чем сейчас находится в атмосфере Земли (Nature Climate Change, 2020).' },
  { tag: 'Наука', text: 'Грибница одного гриба-опёнка в лесу штата Орегон занимает около 9 кв. км - это один из крупнейших живых организмов на Земле (USDA Forest Service).' },
  { tag: 'Поп-культура', text: 'В «Принцессе Мононоке» Хаяо Миядзаки лесные духи кодама срисованы с реальной японской мифологии о духах деревьев - режиссёр специально изучал синтоистские верования.' }
];
function renderFactOfDay() {
  const dayIndex = Math.floor(Date.now() / 86400000) % FACTS_OF_DAY.length;
  const fact = FACTS_OF_DAY[dayIndex];
  document.getElementById('fodTag').textContent = fact.tag;
  document.getElementById('fodText').textContent = fact.text;
  document.getElementById('fodDate').textContent = new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
}


// ============================================================
// ПОП-КУЛЬТУРА: короткие разборы вместо пустых переходов
// ============================================================
const POP_FACTS = {
  film: {tag:'КИНО', title:'От WALL·E до «Аватара»', lead:'Фильм может не давать готового решения, но способен сделать проблему узнаваемой за пару часов.', fact:'В WALL·E история строится вокруг мира, который стал непригодным для жизни из-за отходов и потребления. В «Аватаре» конфликт связан с добычей ресурсов и разрушением среды обитания. Оба фильма используют вымышленный мир, чтобы показать вполне реальные темы.', question:'Что сильнее запоминается: цифра из доклада или образ мира, в котором хочется побывать? Почему?'},
  games: {tag:'ИГРЫ', title:'Решение видно по последствиям', lead:'В игре экологическая тема становится не текстом, а правилом: сделал выбор - увидел результат.', fact:'В Terra Nil игрок не строит город, а восстанавливает экосистему. В Minecraft проект Block by Block использовал игровую среду для обсуждения реальных общественных пространств. Такой формат хорош тем, что последствия выбора можно увидеть сразу.', question:'Какую экологическую проблему было бы интересно превратить в игру, где решение нельзя просто отменить кнопкой?'},
  music: {tag:'МУЗЫКА', title:'Песня как способ привлечь внимание', lead:'Музыка работает не только как фон кампании. Артист может дать теме аудиторию, которой неинтересен обычный экологический плакат.', fact:'Экологические кампании используют концерты, клипы и коллаборации, чтобы говорить о климате через привычную человеку культуру. Здесь важен не сам факт участия знаменитости, а то, меняет ли кампания поведение и понимание проблемы.', question:'Когда участие известного артиста помогает делу, а когда это просто красивый фон для рекламы?'},
  books: {tag:'КНИГИ', title:'История, которая остаётся после финала', lead:'Литература умеет показать природу не декорацией, а частью сюжета и характера героя.', fact:'В экологической литературе лес, река, животное или город часто становятся частью конфликта. Читатель наблюдает не только за проблемой, но и за отношениями человека с местом, в котором он живёт.', question:'Какой природный объект в твоём городе мог бы стать героем отдельной истории?'}
};
function openPopFact(key){
  const fact=POP_FACTS[key]; if(!fact) return;
  document.getElementById('popFactTag').textContent=fact.tag;
  document.getElementById('popFactTitle').textContent=fact.title;
  document.getElementById('popFactLead').textContent=fact.lead;
  document.getElementById('popFactBody').textContent=fact.fact;
  document.getElementById('popFactQuestion').textContent=fact.question;
  const modal=document.getElementById('popFactModal');
  if (!modal) return;
  modal.hidden=false;
  modal.setAttribute('aria-hidden','false');
  document.body.classList.add('modal-open');
  setTimeout(()=>modal.querySelector('.pop-fact-close')?.focus(),0);
}
function closePopFact(){ const modal=document.getElementById('popFactModal'); if(!modal)return; modal.hidden=true; modal.setAttribute('aria-hidden','true'); document.body.classList.remove('modal-open'); }
document.addEventListener('click', e => {
  const card = e.target.closest('[data-pop-fact]');
  if (card) openPopFact(card.dataset.popFact);
  if (e.target.closest('[data-close-pop-fact]')) closePopFact();
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePopFact();});

// ============================================================
//  ИНИЦИАЛИЗАЦИЯ
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  // Критические элементы запускаются независимо: ошибка одного виджета
  // не должна оставлять главную страницу наполовину пустой.
  const boot = [
    ['score', updateScoreDisplay],
    ['stats', updateHubStats],
    ['fact', renderFactOfDay],
    ['live', tickLiveStats],
    ['chart', updateHubChart],
    ['library', renderLibrary],
    ['challenge', renderChallenge],
    ['greeting', applyGreeting],
    ['reveal', initScrollReveal],
    ['nav', () => updateBottomNav('view-hub')]
  ];
  for (const [name, fn] of boot) {
    try { fn(); } catch (error) {
      console.error('[EcoPop boot:' + name + ']', error);
    }
  }
  try {
    if (storage.getItem('welcomeSeen') !== 'true') setTimeout(openWelcomeModal, 600);
  } catch (error) { console.error('[EcoPop welcome]', error); }
  const correct = safeInt(storage.getItem('triviaCorrect'), 0);
  const pill = document.getElementById('triviaScorePill');
  if (pill) pill.textContent = '⭐ ' + correct + ' / 50';
});



'use strict';

/* ============================================================
   SECURITY / UX LAYER
   ============================================================ */
'use strict';

const ACTIONS = Object.freeze({
  'skip-welcome': el => skipWelcomeName(),
  'save-welcome': el => saveWelcomeName(),
  'open-welcome': el => openWelcomeModal(),
  'toggle-theme': el => toggleTheme(),
  'nav-home': el => showView('view-hub'),
  'nav-library': el => { showView('view-library'); renderLibrary(); },
  'nav-trivia': el => { showView('view-trivia'); triviaInit(); },
  'nav-calculator': el => { showView('view-calculator'); renderCalculator(); },
  'nav-challenge': el => { showView('view-challenge'); renderChallenge(); },
  'nav-games': el => showView('view-games'),
  'nav-creative': el => showView('view-creative'),
  'nav-stats': el => { showView('view-stats'); renderStats(); },
  'nav-badges': el => { showView('view-badges'); renderBadges(); },
  'nav-privacy': el => showView('view-privacy'),
  'nav-diary': el => { showView('view-diary'); diaryInit(); },
  'nav-media': el => { showView('view-media'); renderMedia('all'); },
  'close-lecture': el => closeLecture(),
  'trivia-next': el => triviaNext(),
  'trivia-init': el => triviaInit(),
  'arcade-start': el => arcadeStart(),
  'memory-init': el => memoryInit(),
  'nav-arcade': el => { showView('view-arcade'); arcadeInit(); },
  'nav-memory': el => { showView('view-memory'); memoryInit(); },
  'nav-sort': el => { showView('view-sort'); sortInit(); },
  'sort-bin': el => sortBinClick(el.dataset.bin),
  'creative-next': el => creativeNext(),
  'creative-prev': el => creativePrev(),
  'download-poster': el => downloadPoster(),
  'scroll-top': el => window.scrollTo({top:0,behavior:'smooth'}),
  'copy-creative-brief': el => copyCreativeBrief(),
  'restart-creative': el => restartCreative(),
  'share-stats': el => shareStats(),
  'set-meat': el => setMeat(el, Number(el.dataset.value)),
  'set-recycle': el => setRecycle(el, Number(el.dataset.value)),
  'select-creative': el => selectCreative(el.dataset.kind, el, el.dataset.value, el.dataset.label, el.dataset.icon),
  'creative-tone': el => setCreativeTone(el, el.dataset.tone),
  'open-lecture': el => openLecture(el.dataset.topicId, el.dataset.artId),
  'complete-challenge': el => completeChallenge(el.dataset.challengeId),
  'sort-select': el => sortSelect(Number(el.dataset.itemId)),
  'diary-save': el => diarySave(),
  'diary-clear': el => diaryClear(),
  'cookie-close': el => cookieClose(),
  'media-filter': el => renderMedia(el.dataset.filter || 'all')
});

function runAction(el) {
  const action = el && el.dataset ? el.dataset.action : '';
  const fn = ACTIONS[action];
  if (!fn) return false;
  try { fn(el); } catch (error) {
    console.error('[EcoPortal action]', action, error);
    showToast('Не удалось выполнить действие. Попробуй ещё раз.');
  }
  return true;
}

document.addEventListener('click', event => {
  const target = event.target.closest('[data-action]');
  if (target) runAction(target);
});
document.addEventListener('keydown', event => {
  if ((event.key === 'Enter' || event.key === ' ') && event.target.closest('[data-action][role="button"]')) {
    event.preventDefault();
    runAction(event.target.closest('[data-action]'));
  }
});

/* ============================================================
   ЭКО-ДНЕВНИК — local-only, валидируемый и безопасный
   ============================================================ */
const DIARY_KEY = 'ecoDiary.v1';
const DIARY_SCHEMA = Object.freeze({
  checks: ['noPlastic','reusableDishes','reusableBottle','sortedWaste','reused','food','lowCarbonTransport','refusedPurchase'],
  numbers: ['plasticFreeHours','singleUseAvoided','avoidedPurchases','activeMinutes'],
  noteMax: 600
});

function diaryTodayKey(date = new Date()) {
  const d = new Date(date);
  d.setHours(0,0,0,0);
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,'0');
  const day = String(d.getDate()).padStart(2,'0');
  return `${y}-${m}-${day}`;
}
function diaryReadAll() {
  const raw = storage.getItem(DIARY_KEY);
  const data = safeJSON(raw, {});
  return data && !Array.isArray(data) && typeof data === 'object' ? data : {};
}
function diaryNormalizeDay(input) {
  const out = {checks:{}, numbers:{}, note:''};
  for (const key of DIARY_SCHEMA.checks) out.checks[key] = Boolean(input?.checks?.[key]);
  for (const key of DIARY_SCHEMA.numbers) {
    const n = Number(input?.numbers?.[key]);
    out.numbers[key] = Number.isFinite(n) ? Math.max(0, Math.min(key === 'plasticFreeHours' ? 24 : key === 'activeMinutes' ? 1440 : key === 'singleUseAvoided' ? 100 : 20, Math.round(n))) : 0;
  }
  out.note = typeof input?.note === 'string' ? input.note.slice(0, DIARY_SCHEMA.noteMax) : '';
  return out;
}
function diaryScore(day) {
  const d = diaryNormalizeDay(day);
  let score = 0;
  score += DIARY_SCHEMA.checks.filter(k => d.checks[k]).length * 5;
  score += Math.min(12, d.numbers.plasticFreeHours);
  score += Math.min(15, d.numbers.singleUseAvoided);
  score += Math.min(10, d.numbers.avoidedPurchases * 2);
  score += Math.min(12, Math.floor(d.numbers.activeMinutes / 15));
  if (d.note.trim()) score += 2;
  return score;
}
function diaryGetDay(key) {
  return diaryNormalizeDay(diaryReadAll()[key] || {});
}
function diarySetDay(key, day) {
  const all = diaryReadAll();
  all[key] = diaryNormalizeDay(day);
  // Hard cap to keep localStorage bounded.
  const keys = Object.keys(all).sort();
  while (keys.length > 180) delete all[keys.shift()];
  storage.setItem(DIARY_KEY, JSON.stringify(all));
}
function diaryCollectFromUI() {
  const day = {checks:{}, numbers:{}, note:''};
  document.querySelectorAll('[data-diary-key]').forEach(input => { day.checks[input.dataset.diaryKey] = Boolean(input.checked); });
  document.querySelectorAll('[data-diary-number]').forEach(input => { day.numbers[input.dataset.diaryNumber] = Number(input.value || 0); });
  const note = document.getElementById('diaryNote');
  day.note = note ? note.value : '';
  return diaryNormalizeDay(day);
}
function diaryApplyToUI(day) {
  const d = diaryNormalizeDay(day);
  document.querySelectorAll('[data-diary-key]').forEach(input => { input.checked = Boolean(d.checks[input.dataset.diaryKey]); });
  document.querySelectorAll('[data-diary-number]').forEach(input => { input.value = d.numbers[input.dataset.diaryNumber] || ''; });
  const note = document.getElementById('diaryNote');
  if (note) note.value = d.note;
  const score = document.getElementById('diaryScore');
  if (score) score.textContent = diaryScore(d);
}
function diarySave(silent=false) {
  const date = document.getElementById('diaryDate')?.value || diaryTodayKey();
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : diaryTodayKey();
  diarySetDay(safeDate, diaryCollectFromUI());
  diaryApplyToUI(diaryGetDay(safeDate));
  renderDiaryCalendar();
  const state = document.getElementById('diarySavedState');
  if (state) state.textContent = `Сохранено локально · ${new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}`;
  if (!silent) showToast('День сохранён на этом устройстве');
  updateScoreDisplay(); updateHubStats();
}
function diaryClear() {
  const date = document.getElementById('diaryDate')?.value || diaryTodayKey();
  const all = diaryReadAll();
  delete all[date];
  storage.setItem(DIARY_KEY, JSON.stringify(all));
  diaryApplyToUI({});
  renderDiaryCalendar();
  showToast('Запись за этот день очищена');
}
function diaryInit() {
  const input = document.getElementById('diaryDate');
  if (!input) return;
  if (!input.value) input.value = diaryTodayKey();
  const day = diaryGetDay(input.value);
  diaryApplyToUI(day);
  renderDiaryCalendar();
  const streak = document.getElementById('diaryStreak');
  if (streak) streak.textContent = diaryCalculateStreak();
}
function diaryCalculateStreak() {
  const all = diaryReadAll();
  let streak = 0;
  const d = new Date();
  d.setHours(0,0,0,0);
  while (streak < 365) {
    const key = diaryTodayKey(d);
    if (diaryScore(all[key] || {}) <= 0) break;
    streak++;
    d.setDate(d.getDate()-1);
  }
  return streak;
}
function renderDiaryCalendar() {
  const box = document.getElementById('diaryCalendar');
  if (!box) return;
  const all = diaryReadAll();
  box.textContent = '';
  for (let i=13;i>=0;i--) {
    const d = new Date();
    d.setHours(0,0,0,0); d.setDate(d.getDate()-i);
    const key = diaryTodayKey(d);
    const score = diaryScore(all[key] || {});
    const cell = document.createElement('div');
    cell.className = 'challenge-day' + (score > 0 ? ' done' : '') + (i===0 ? ' today' : '');
    cell.title = `${d.toLocaleDateString('ru-RU')}: ${score} баллов`;
    cell.textContent = d.toLocaleDateString('ru-RU',{day:'numeric'});
    box.appendChild(cell);
  }
  const streak = document.getElementById('diaryStreak');
  if (streak) streak.textContent = diaryCalculateStreak();
}
document.addEventListener('change', event => {
  if (event.target.id === 'diaryDate') {
    diaryInit();
  }
});

/* ============================================================
   ЭКО-МЕДИА — рекомендации с разграничением фактов и тематики
   ============================================================ */
const ECO_MEDIA = Object.freeze([
  {type:'music', icon:'🎵', title:'Coldplay — Music Of The Spheres Tour', note:'Музыка + измеримые sustainability-практики тура', proof:'Официально заявлены: снижение потребления, переработка, возобновляемая энергия, многоразовые материалы, батареи из перерабатываемых BMW i3 и природные проекты. Это именно заявленные практики тура, а не обещание «нулевого следа».', source:'https://sustainability.coldplay.com/', sourceLabel:'Отчёт устойчивости тура'},
  {type:'film', icon:'🤖', title:'WALL·E', note:'Потребление, отходы и судьба среды обитания', proof:'Тематическая рекомендация. Фильм показывает мир, перегруженный отходами и потреблением. Это не утверждение о низком углеродном следе производства.', source:'https://www.pixar.com/films/walle', sourceLabel:'Pixar'},
  {type:'film', icon:'🌲', title:'Принцесса Мононоке', note:'Лес, ресурсы, конфликт человека и природы', proof:'Тематическая рекомендация. Официальная страница Studio Ghibli подтверждает фильм и его авторов; экологическая интерпретация относится к содержанию произведения.', source:'https://www.ghibli.jp/works/mononoke/', sourceLabel:'Studio Ghibli'},
  {type:'anime', icon:'🌬️', title:'Навсикая из Долины ветров', note:'Загрязнение, энергия и восстановление мира', proof:'Studio Ghibli описывает экологическую тему напрямую в производственных материалах: история работает с проблемами загрязнения, разрушения природы и потребления энергии.', source:'https://www.ghibli.jp/works/nausicaa/', sourceLabel:'Studio Ghibli'},
  {type:'book', icon:'🌳', title:'The Overstory — Richard Powers', note:'Деревья как часть человеческой истории', proof:'Тематическая рекомендация о взаимосвязи людей и лесных экосистем. Производственный углеродный след книги не заявляется как проверенный показатель.', source:'https://www.richardpowers.net/the-overstory', sourceLabel:'Richard Powers'},
  {type:'book', icon:'🌿', title:'Braiding Sweetgrass — Robin Wall Kimmerer', note:'Растения, взаимность и отношения человека с природой', proof:'Тематическая рекомендация. Хороша для разговора не только о «спасении природы», но и о взаимности, благодарности и ответственности.', source:'https://milkweed.org/book/braiding-sweetgrass', sourceLabel:'Milkweed Editions'},
  {type:'anime', icon:'🐗', title:'Принцесса Мононоке — пересмотр', note:'Аниме для дискуссии, а не «простого вывода»', proof:'Можно смотреть повторно и обсуждать обе стороны конфликта: людям нужны ресурсы, но экосистемы имеют собственную ценность. Это тематическая рекомендация.', source:'https://www.ghibli.jp/works/mononoke/', sourceLabel:'Studio Ghibli'},
  {type:'media', icon:'📰', title:'Mongabay', note:'Независимая экологическая журналистика', proof:'Mongabay позиционирует себя как независимая некоммерческая организация о природе и планетарных проблемах; редакция делает акцент на научных источниках, локальных журналистах и реальном влиянии материалов.', source:'https://news.mongabay.com/about/', sourceLabel:'Mongabay — About'},
  {type:'media', icon:'🔎', title:'Mongabay — evidence first', note:'СМИ, где важно проверять происхождение фактов', proof:'Полезно не только читать новости, но и смотреть, откуда взят факт: Mongabay пишет о научных источниках и прозрачности доказательств.', source:'https://news.mongabay.com/short-article/2026/05/why-evidence-matters-in-environmental-journalism/', sourceLabel:'Mongabay — Why evidence matters'},
  {type:'film', icon:'🌍', title:'Документальное кино о природе', note:'Ищи не только красивую картинку, но и метод производства', proof:'Для документалок лучше отдельно проверять production sustainability: повторное использование декораций, транспорт, питание команды, энергия и компенсации. Без источника мы не называем конкретный проект «низкоуглеродным».', source:'https://www.albert-audience.org/', sourceLabel:'BAFTA albert — sustainability in screen industries'}
]);

function renderMedia(filter='all') {
  const box = document.getElementById('mediaGrid');
  if (!box) return;
  document.querySelectorAll('[data-action="media-filter"]').forEach(b => b.classList.toggle('active', b.dataset.filter === filter));
  box.textContent = '';
  const items = filter === 'all' ? ECO_MEDIA : ECO_MEDIA.filter(x => x.type === filter);
  items.forEach(item => {
    const card = document.createElement('article');
    card.className = 'media-card';
    const head = document.createElement('div');
    head.className = 'media-card-head';
    head.innerHTML = `<span class="media-icon" aria-hidden="true">${item.icon}</span><span class="media-type">${({music:'Музыка',film:'Кино',book:'Книга',anime:'Аниме',media:'СМИ'})[item.type]}</span>`;
    const title = document.createElement('h3');
    title.textContent = item.title;
    const note = document.createElement('p');
    note.className='media-note'; note.textContent=item.note;
    const proof = document.createElement('p');
    proof.className='media-proof'; proof.textContent=item.proof;
    const link = document.createElement('a');
    link.className='btn btn-sm'; link.href=item.source; link.target='_blank'; link.rel='noopener noreferrer'; link.textContent=item.sourceLabel+' ↗';
    card.append(head,title,note,proof,link);
    box.appendChild(card);
  });
}

/* ============================================================
   COOKIE / PRIVACY NOTICE
   ============================================================ */
function cookieClose() {
  storage.setItem('cookieNoticeSeen','1');
  const box=document.getElementById('cookieNotice');
  if(box) box.hidden=true;
}
function initCookieNotice() {
  const box=document.getElementById('cookieNotice');
  if(box && storage.getItem('cookieNoticeSeen')!=='1') box.hidden=false;
}
document.addEventListener('DOMContentLoaded', () => {
  initCookieNotice();
  const date=document.getElementById('diaryDate');
  if(date) date.addEventListener('change', diaryInit);
  const privacyCard=document.querySelector('#view-privacy');
  if(privacyCard) privacyCard.addEventListener('click', e => {
    const link=e.target.closest('a');
    if(link) link.rel='noopener noreferrer';
  });
});

document.addEventListener('DOMContentLoaded', () => {
  try { renderMedia('all'); } catch (e) { console.error('[EcoPortal media]', e); }
  try { diaryInit(); } catch (e) { console.error('[EcoPortal diary]', e); }
});
