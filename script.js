/* ==========================================================================
   B. Yasvanth Portfolio & Manga Blog — Interactive Logic
   Works smoothly across both index.html and blog.html
   ========================================================================== */

(() => {
  'use strict';

  const shortTimeFormatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  const fullTimeFormatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const hourFormatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    hour12: false,
  });
  const dateFormatter = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  /* 1. Live India (IST) Clock */
  function updateClocks() {
    const now = new Date();
    const timeShort = shortTimeFormatter.format(now).toLowerCase();
    const timeFull = fullTimeFormatter.format(now);
    const hour24 = Number(hourFormatter.format(now));
    const dateStr = dateFormatter.format(now);

    const navClock = document.getElementById('navClock');
    if (navClock) navClock.textContent = `India · ${timeShort}`;

    const footerClock = document.getElementById('footerClock');
    if (footerClock) footerClock.textContent = `India · ${timeShort}`;

    const heroClock = document.getElementById('heroClock');
    if (heroClock) heroClock.textContent = timeFull;

    const heroDate = document.getElementById('heroDate');
    if (heroDate) heroDate.textContent = `${dateStr} · India (IST)`;

    const timeMood = document.getElementById('timeMood');
    if (timeMood) {
      if (hour24 >= 6 && hour24 < 12) timeMood.textContent = '🌅';
      else if (hour24 >= 12 && hour24 < 17) timeMood.textContent = '☀️';
      else if (hour24 >= 17 && hour24 < 20) timeMood.textContent = '🌇';
      else timeMood.textContent = '🌙';
    }

    const mangaClock = document.getElementById('mangaClock');
    if (mangaClock) mangaClock.textContent = `India · ${timeShort}`;

    const mangaFooterClock = document.getElementById('mangaFooterClock');
    if (mangaFooterClock) mangaFooterClock.textContent = `India · ${timeShort} (IST)`;
  }

  updateClocks();
  if (document.getElementById('heroClock')) {
    setInterval(updateClocks, 1000);
  } else {
    const delayToNextMinute = 60000 - (Date.now() % 60000);
    setTimeout(() => {
      updateClocks();
      setInterval(updateClocks, 60000);
    }, delayToNextMinute);
  }

  const year = String(new Date().getFullYear());
  ['footerYear', 'mangaYear'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.textContent = year;
  });

  /* 2. Portfolio Theme Toggle (Dark / Light) */
  const themeToggle = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');

  if (themeToggle) {
    const root = document.documentElement;
    const saved = localStorage.getItem('yasvanth-theme');
    if (saved === 'light' || saved === 'dark') {
      root.setAttribute('data-theme', saved);
    }

    const syncIcon = () => {
      const isDark = root.getAttribute('data-theme') !== 'light';
      if (themeIcon) themeIcon.textContent = isDark ? '☀️' : '🌙';
    };

    syncIcon();
    window.__syncThemeIcon = syncIcon;
    themeToggle.addEventListener('click', () => {
      const current = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
      const next = current === 'light' ? 'dark' : 'light';
      if (typeof window.__runSwordDropTransition === 'function' && current === 'light' && next === 'dark') {
        window.__runSwordDropTransition(next, syncIcon);
        return;
      }
      if (typeof window.__runWhaleSpoutTransition === 'function' && current === 'dark' && next === 'light') {
        window.__runWhaleSpoutTransition(next, syncIcon);
        return;
      }
      root.setAttribute('data-theme', next);
      localStorage.setItem('yasvanth-theme', next);
      syncIcon();
    });
  }

  /* 3. Manga Blog Theme Toggle (Day Paper / Night Neon) */
  const mangaThemeToggle = document.getElementById('mangaThemeToggle');
  const mangaThemeIcon = document.getElementById('mangaThemeIcon');
  const mangaThemeLabel = document.getElementById('mangaThemeLabel');

  if (mangaThemeToggle) {
    const root = document.documentElement;
    const saved = localStorage.getItem('yasvanth-manga-theme');
    if (saved === 'day' || saved === 'night') {
      root.setAttribute('data-manga-theme', saved);
    }

    const syncManga = () => {
      const isNight = root.getAttribute('data-manga-theme') === 'night';
      if (mangaThemeIcon) mangaThemeIcon.textContent = isNight ? '☀️' : '🌙';
      if (mangaThemeLabel) mangaThemeLabel.textContent = isNight ? 'Paper Mode' : 'Night Mode';
    };

    syncManga();
    mangaThemeToggle.addEventListener('click', () => {
      const next = root.getAttribute('data-manga-theme') === 'night' ? 'day' : 'night';
      root.setAttribute('data-manga-theme', next);
      localStorage.setItem('yasvanth-manga-theme', next);
      syncManga();
    });
  }

  /* 4. Mobile Nav Menu */
  const menuToggle = document.getElementById('menuToggle');
  const siteNav = document.getElementById('siteNav');
  if (menuToggle && siteNav) {
    menuToggle.addEventListener('click', () => {
      siteNav.classList.toggle('menu-open');
    });
    siteNav.querySelectorAll('.nav-links a').forEach((link) => {
      link.addEventListener('click', () => siteNav.classList.remove('menu-open'));
    });
  }

  /* 5. Scroll Reveal */
  const revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('visible'));
  }

  /* 6. Fun Rotating Quote Switcher */
  const quoteEl = document.getElementById('devQuote');
  const nextQuoteBtn = document.getElementById('nextQuote');
  if (quoteEl && nextQuoteBtn) {
    const quotes = [
      '“Build things that support people, stay curious, and enjoy the arc.”',
      '“First hackathon down—infinite arcs still ahead.”',
      '“Clean code, late-night anime, and shipping one project at a time.”',
      '“AI should empower doctors and learners, not replace them.”',
      '“Football for stamina, swimming to clear the mind, coding to create.”',
    ];
    let idx = 0;
    nextQuoteBtn.addEventListener('click', () => {
      idx = (idx + 1) % quotes.length;
      quoteEl.textContent = quotes[idx];
    });
  }

  /* 7. Live GitHub Repository Sync (yasvanth-coder) */
  const reposGrid = document.getElementById('githubReposGrid');
  const githubStatus = document.getElementById('githubStatus');

  if (reposGrid && githubStatus) {
    const langColors = {
      JavaScript: '#facc15',
      TypeScript: '#38bdf8',
      Python: '#34d399',
      HTML: '#fb7185',
      CSS: '#8b5cf6',
      Java: '#f97316',
      C: '#94a3b8',
      'C++': '#60a5fa',
    };

    const escapeHtml = (str) =>
      String(str || '').replace(/[&<>"']/g, (ch) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      }[ch]));

    fetch('https://api.github.com/users/yasvanth-coder/repos?sort=updated&per_page=6')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((repos) => {
        if (!Array.isArray(repos) || repos.length === 0) {
          githubStatus.innerHTML =
            '<span>No public repositories returned yet — visit <a href="https://github.com/yasvanth-coder" target="_blank" rel="noopener noreferrer" class="section-link">github.com/yasvanth-coder ↗</a></span>';
          return;
        }

        const filtered = repos.filter((r) => !r.fork).slice(0, 3);
        const list = filtered.length ? filtered : repos.slice(0, 3);

        reposGrid.innerHTML = list
          .map((repo) => {
            const lang = repo.language || 'Code';
            const dot = langColors[lang] || '#22d3ee';
            const desc = repo.description
              ? escapeHtml(repo.description)
              : 'Public repository on GitHub — explore the source code and commits.';
            const stars = Number(repo.stargazers_count || 0);
            return `
              <article class="project-card reveal visible">
                <div class="project-top">
                  <span class="project-badge" style="color: var(--text-secondary); background: var(--bg-subtle); border-color: var(--border);">GitHub Repo</span>
                  <a href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener noreferrer" class="section-link" style="font-size: 0.84rem;">View ↗</a>
                </div>
                <h3 class="project-name">${escapeHtml(repo.name)}</h3>
                <p class="project-desc">${desc}</p>
                <div class="project-footer">
                  <span><span class="lang-dot" style="background: ${dot};"></span>${escapeHtml(lang)}</span>
                  <span>★ ${stars}</span>
                </div>
              </article>
            `;
          })
          .join('');

        githubStatus.innerHTML =
          '<span class="pulse-dot" aria-hidden="true"></span><span>Live synced from <strong>github.com/yasvanth-coder</strong></span>';
      })
      .catch(() => {
        githubStatus.innerHTML =
          '<span>View all repositories live on <a href="https://github.com/yasvanth-coder" target="_blank" rel="noopener noreferrer" class="section-link">github.com/yasvanth-coder ↗</a></span>';
      });
  }

  /* 8. Manga Blog Category Filter */
  const filterBtns = document.querySelectorAll('.filter-pill');
  const chapters = document.querySelectorAll('.chapter-wrapper');

  if (filterBtns.length && chapters.length) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.filter || 'all';
        filterBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');

        chapters.forEach((ch) => {
          const cats = (ch.dataset.category || '').split(/\s+/);
          const show = filter === 'all' || cats.includes(filter);
          ch.classList.toggle('hidden', !show);
        });
      });
    });
  }

  /* 9. Hackathon Photo Lightbox */
  const photoPanel = document.getElementById('photoPanel');
  const lightbox = document.getElementById('photoLightbox');
  const closeLightbox = document.getElementById('closeLightbox');

  if (photoPanel && lightbox && closeLightbox) {
    const open = () => lightbox.classList.add('open');
    const close = () => lightbox.classList.remove('open');

    photoPanel.addEventListener('click', open);
    photoPanel.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open();
      }
    });

    closeLightbox.addEventListener('click', close);
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });
  }
})();
