(() => {
    'use strict';

    const root = document.documentElement;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Theme toggle ---------- */
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    const themeToggle = document.getElementById('themeToggle');

    const applyThemeMeta = () => {
        if (!themeMeta) return;
        themeMeta.content = root.getAttribute('data-theme') === 'dark' ? '#050507' : '#fafafa';
    };

    const updateThemeButton = () => {
        if (!themeToggle) return;
        const isDark = root.getAttribute('data-theme') === 'dark';
        themeToggle.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
        themeToggle.title = isDark ? 'Switch to light theme' : 'Switch to dark theme';
    };

    applyThemeMeta();
    updateThemeButton();

    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            root.setAttribute('data-theme', next);
            try {
                localStorage.setItem('theme', next);
            } catch (e) {
                /* storage may be unavailable */
            }
            applyThemeMeta();
            updateThemeButton();
        });
    }

    /* ---------- Mobile navigation ---------- */
    const navToggle = document.getElementById('navToggle');
    const navLinks = document.getElementById('navLinks');

    const closeMenu = () => {
        if (!navToggle || !navLinks) return;
        navLinks.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
        navToggle.setAttribute('aria-label', 'Open menu');
    };

    if (navToggle && navLinks) {
        navToggle.addEventListener('click', () => {
            const isOpen = navLinks.classList.toggle('open');
            navToggle.setAttribute('aria-expanded', String(isOpen));
            navToggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
        });

        navLinks.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', closeMenu);
        });

        document.addEventListener('click', (event) => {
            if (!navLinks.classList.contains('open')) return;
            if (navLinks.contains(event.target) || navToggle.contains(event.target)) return;
            closeMenu();
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') closeMenu();
        });
    }

    /* ---------- Scroll: progress bar, active nav, back-to-top ---------- */
    const progress = document.getElementById('progress');
    const backToTop = document.getElementById('backToTop');
    const navAnchors = Array.from(document.querySelectorAll('.nav-link'));
    let sectionOffsets = [];
    let scrollTicking = false;

    const measureSections = () => {
        sectionOffsets = navAnchors
            .map((link) => {
                const id = link.getAttribute('href');
                const section = id ? document.querySelector(id) : null;
                return section ? { link, top: section.offsetTop } : null;
            })
            .filter(Boolean);
    };

    const getScrollY = () => window.scrollY || document.documentElement.scrollTop || 0;

    const updateOnScroll = () => {
        scrollTicking = false;
        const scrollY = getScrollY();
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;

        if (progress) {
            const ratio = docHeight > 0 ? Math.min(Math.max(scrollY / docHeight, 0), 1) : 0;
            progress.style.transform = `scaleX(${ratio})`;
        }

        if (backToTop) {
            backToTop.classList.toggle('show', scrollY > 480);
        }

        let activeLink = null;
        const marker = scrollY + 150;
        for (const item of sectionOffsets) {
            if (item.top <= marker) activeLink = item.link;
        }

        navAnchors.forEach((link) => {
            link.classList.toggle('active', link === activeLink);
        });
    };

    const requestScrollUpdate = () => {
        if (scrollTicking) return;
        scrollTicking = true;
        window.requestAnimationFrame(updateOnScroll);
    };

    measureSections();
    updateOnScroll();

    window.addEventListener('scroll', requestScrollUpdate, { passive: true });
    window.addEventListener('load', () => {
        measureSections();
        requestScrollUpdate();
    });
    window.addEventListener('resize', () => {
        measureSections();
        requestScrollUpdate();
        if (window.innerWidth > 900) closeMenu();
    }, { passive: true });

    if (backToTop) {
        backToTop.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        });
    }

    /* ---------- Reveal on scroll ---------- */
    const revealElements = document.querySelectorAll('.reveal');

    if (!('IntersectionObserver' in window) || prefersReducedMotion) {
        revealElements.forEach((el) => el.classList.add('visible'));
    } else {
        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            });
        }, {
            threshold: 0.08,
            rootMargin: '0px 0px -40px 0px'
        });

        revealElements.forEach((el) => revealObserver.observe(el));
    }

    /* ---------- Project filters ---------- */
    const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
    const projectCards = Array.from(document.querySelectorAll('.project-card'));

    if (filterButtons.length && projectCards.length) {
        const getCategories = (card) => (card.getAttribute('data-category') || '').split(/\s+/).filter(Boolean);
        const projectsGrid = document.getElementById('projectsGrid');

        const getRepoSlug = (card) => {
            const githubLink = Array.from(card.querySelectorAll('a[href]'))
                .map((link) => link.getAttribute('href'))
                .find((href) => /^https?:\/\/github\.com\/[^/]+\/[^/?#]+/i.test(href || ''));

            if (!githubLink) return '';
            const match = githubLink.match(/github\.com\/[^/]+\/([^/?#]+)/i);
            return match ? decodeURIComponent(match[1]).toLowerCase() : '';
        };

        const shuffle = (items) => {
            const copy = [...items];
            for (let i = copy.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [copy[i], copy[j]] = [copy[j], copy[i]];
            }
            return copy;
        };

        const applyPinnedProjectOrder = (pinnedRepos) => {
            if (!projectsGrid || !Array.isArray(pinnedRepos)) return;

            const pinned = pinnedRepos
                .map((name) => String(name || '').trim().toLowerCase())
                .filter(Boolean);
            const pinnedCards = [];
            const remainingCards = [];

            projectCards.forEach((card) => {
                const index = pinned.indexOf(getRepoSlug(card));
                if (index >= 0) pinnedCards[index] = card;
                else remainingCards.push(card);
            });

            const orderedCards = [
                ...pinnedCards.filter(Boolean),
                ...shuffle(remainingCards)
            ];
            orderedCards.forEach((card) => projectsGrid.appendChild(card));
        };

        window.applyPinnedProjectOrder = applyPinnedProjectOrder;

        filterButtons.forEach((btn) => {
            const filter = btn.getAttribute('data-filter');
            const countEl = btn.querySelector('.filter-count');
            if (!countEl) return;

            const count = filter === 'all'
                ? projectCards.length
                : projectCards.filter((card) => getCategories(card).includes(filter)).length;

            countEl.textContent = String(count);
        });

        filterButtons.forEach((btn) => {
            btn.addEventListener('click', () => {
                const filter = btn.getAttribute('data-filter') || 'all';

                filterButtons.forEach((other) => {
                    const active = other === btn;
                    other.classList.toggle('active', active);
                    other.setAttribute('aria-pressed', String(active));
                });

                projectCards.forEach((card) => {
                    const show = filter === 'all' || getCategories(card).includes(filter);
                    card.hidden = !show;

                    if (show) {
                        card.classList.add('visible');
                        if (!prefersReducedMotion) {
                            card.classList.remove('is-filtering');
                            void card.offsetWidth;
                            card.classList.add('is-filtering');
                        }
                    } else {
                        card.classList.remove('is-filtering');
                    }
                });
            });
        });
    }

    /* ---------- Copy install commands ---------- */
    const copyText = async (text) => {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return;
        }

        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(textarea);
        if (!ok) throw new Error('Copy failed');
    };

    document.querySelectorAll('.copy-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
            const command = btn.getAttribute('data-copy');
            if (!command) return;

            try {
                await copyText(command);
                const iconUse = btn.querySelector('use');
                const originalHref = iconUse ? iconUse.getAttribute('href') : '';
                btn.classList.add('copied');
                btn.setAttribute('aria-label', 'Copied!');
                if (iconUse) iconUse.setAttribute('href', '#icon-check');

                window.setTimeout(() => {
                    btn.classList.remove('copied');
                    btn.setAttribute('aria-label', `Copy ${command}`);
                    if (iconUse && originalHref) iconUse.setAttribute('href', originalHref);
                }, 1800);
            } catch (e) {
                btn.setAttribute('aria-label', 'Copy failed — select the command manually');
            }
        });
    });

    /* ---------- Contact form (opens the visitor's email app) ---------- */
    const contactForm = document.getElementById('contactForm');
    const formStatus = document.getElementById('formStatus');

    if (contactForm && formStatus) {
        contactForm.addEventListener('submit', (event) => {
            event.preventDefault();

            if (!contactForm.reportValidity()) return;

            const data = new FormData(contactForm);
            const name = String(data.get('name') || '').trim();
            const email = String(data.get('email') || '').trim();
            const subject = String(data.get('subject') || '').trim();
            const message = String(data.get('message') || '').trim();

            const mailto = `mailto:islammdmahadi942@gmail.com?subject=${encodeURIComponent(`${subject} — ${name}`)}&body=${encodeURIComponent(`${message}\n\n— ${name}\n${email}`)}`;

            formStatus.textContent = 'Opening your email app… If nothing happens, email islammdmahadi942@gmail.com directly.';
            formStatus.className = 'form-status ok';
            window.location.href = mailto;
        });
    }

    /* ---------- Footer year ---------- */
    const yearEl = document.getElementById('year');
    if (yearEl) {
        yearEl.textContent = String(new Date().getFullYear());
    }

    /* ---------- GitHub stats ---------- */
    const githubStats = document.getElementById('githubStats');

    if (githubStats) {
        const GH_USER = 'mahadihasan9';
        const CACHE_KEY = 'gh-stats-cache-v2';
        const numberFormat = new Intl.NumberFormat('en-US');

        const setStat = (id, value) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.textContent = typeof value === 'number' ? numberFormat.format(value) : String(value);
        };

        const setUpdated = (iso) => {
            const el = document.getElementById('ghUpdated');
            if (!el) return;

            if (!iso) {
                el.textContent = '';
                return;
            }

            const date = new Date(iso);
            if (Number.isNaN(date.getTime())) {
                el.textContent = '';
                return;
            }

            el.textContent = `Updated ${date.toLocaleDateString('en-GB', {
                day: 'numeric',
                month: 'short',
                year: 'numeric'
            })}`;
        };

        const normalizeLanguages = (languages) => {
            if (!Array.isArray(languages)) return [];

            return languages
                .map((item) => {
                    if (Array.isArray(item)) {
                        return { name: String(item[0] || ''), count: Number(item[1]) || 0 };
                    }
                    return {
                        name: String((item && item.name) || ''),
                        count: Number((item && item.count) || 0)
                    };
                })
                .filter((item) => item.name && item.count > 0)
                .sort((a, b) => b.count - a.count)
                .slice(0, 6);
        };

        const renderLanguages = (languages) => {
            const container = document.getElementById('ghLangs');
            if (!container) return;

            const list = normalizeLanguages(languages);
            container.replaceChildren();

            if (!list.length) {
                const empty = document.createElement('div');
                empty.className = 'gh-loading';
                empty.textContent = 'No language data available.';
                container.appendChild(empty);
                return;
            }

            const total = list.reduce((sum, item) => sum + item.count, 0) || 1;

            list.forEach((item) => {
                const pct = Math.round((item.count / total) * 100);

                const row = document.createElement('div');
                row.className = 'gh-lang-row';

                const meta = document.createElement('div');
                meta.className = 'gh-lang-meta';

                const name = document.createElement('span');
                name.textContent = item.name;

                const percent = document.createElement('span');
                percent.textContent = `${pct}%`;

                meta.append(name, percent);

                const bar = document.createElement('div');
                bar.className = 'gh-lang-bar';

                const fill = document.createElement('span');
                fill.style.width = `${pct}%`;
                bar.appendChild(fill);

                row.append(meta, bar);
                container.appendChild(row);
            });
        };

        const renderStats = (data) => {
            if (!data) return;

            const user = data.user || data;

            setStat('ghRepos', user.publicRepos ?? user.public_repos ?? 0);
            setStat('ghFollowers', user.followers ?? 0);
            setStat('ghFollowing', user.following ?? 0);
            setStat('ghStars', user.totalStars ?? user.stars ?? 0);

            renderLanguages(data.languages || []);
            setUpdated(data.generatedAt || data.cachedAt);
            if (Array.isArray(data.pinnedRepos) && typeof window.applyPinnedProjectOrder === 'function') {
                window.applyPinnedProjectOrder(data.pinnedRepos);
            }
        };

        const cacheStats = (data) => {
            try {
                localStorage.setItem(CACHE_KEY, JSON.stringify({
                    ...data,
                    cachedAt: new Date().toISOString()
                }));
            } catch (e) {
                /* storage may be unavailable */
            }
        };

        const readCachedStats = () => {
            try {
                const raw = localStorage.getItem(CACHE_KEY);
                return raw ? JSON.parse(raw) : null;
            } catch (e) {
                return null;
            }
        };

        const fetchWithTimeout = (url, options = {}, ms = 8000) => {
            const controller = new AbortController();
            const timer = window.setTimeout(() => controller.abort(), ms);
            return fetch(url, { ...options, signal: controller.signal })
                .finally(() => window.clearTimeout(timer));
        };

        const languageCounts = (repos) => {
            const counts = {};
            repos.forEach((repo) => {
                if (repo && repo.language && !repo.fork) {
                    counts[repo.language] = (counts[repo.language] || 0) + 1;
                }
            });
            return Object.entries(counts)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 6)
                .map(([name, count]) => ({ name, count }));
        };

        const fromGitHubApi = async () => {
            const headers = { Accept: 'application/vnd.github+json' };
            const [userRes, reposRes] = await Promise.all([
                fetchWithTimeout(`https://api.github.com/users/${GH_USER}`, { headers }),
                fetchWithTimeout(`https://api.github.com/users/${GH_USER}/repos?per_page=100&sort=updated`, { headers })
            ]);

            if (!userRes.ok || !reposRes.ok) {
                throw new Error('GitHub API unavailable');
            }

            const user = await userRes.json();
            const repos = await reposRes.json();

            if (!Array.isArray(repos)) {
                throw new Error('Unexpected GitHub response');
            }

            return {
                generatedAt: new Date().toISOString(),
                user: {
                    publicRepos: user.public_repos ?? 0,
                    followers: user.followers ?? 0,
                    following: user.following ?? 0,
                    totalStars: repos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0)
                },
                languages: languageCounts(repos)
            };
        };

        const readBadgeValue = async (url) => {
            const res = await fetchWithTimeout(url);
            if (!res.ok) return null;
            const payload = await res.json();
            const value = Number(payload.value);
            return Number.isNaN(value) ? null : value;
        };

        const fromFallbackApis = async () => {
            const reposRes = await fetchWithTimeout(`https://ungh.cc/users/${GH_USER}/repos`);
            if (!reposRes.ok) {
                throw new Error('Fallback repository API unavailable');
            }

            const reposData = await reposRes.json();
            const repos = Array.isArray(reposData.repos) ? reposData.repos : [];

            const [followers, totalStars] = await Promise.all([
                readBadgeValue(`https://img.shields.io/github/followers/${GH_USER}.json`),
                readBadgeValue(`https://img.shields.io/github/stars/${GH_USER}.json`)
            ]);

            const cached = readCachedStats();

            return {
                generatedAt: new Date().toISOString(),
                user: {
                    publicRepos: repos.length,
                    followers: followers ?? cached?.user?.followers ?? 0,
                    following: cached?.user?.following ?? 0,
                    totalStars: totalStars ?? repos.reduce((sum, repo) => sum + (repo.stars || 0), 0)
                },
                languages: cached?.languages || []
            };
        };

        const showUnavailable = () => {
            setStat('ghRepos', '—');
            setStat('ghFollowers', '—');
            setStat('ghFollowing', '—');
            setStat('ghStars', '—');
            renderLanguages([]);
        };

        const loadStats = async () => {
            // 1) Same-origin snapshot kept fresh by the scheduled GitHub Action.
            try {
                const res = await fetchWithTimeout(`github-stats.json?ts=${Date.now()}`, { cache: 'no-store' });
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.user) {
                        renderStats(data);
                        cacheStats(data);
                        return;
                    }
                }
            } catch (e) {
                /* try live sources next */
            }

            // 2) Live GitHub API (rate-limited per IP).
            try {
                const data = await fromGitHubApi();
                renderStats(data);
                cacheStats(data);
                return;
            } catch (e) {
                /* try no-auth fallbacks next */
            }

            // 3) No-auth fallbacks.
            try {
                const data = await fromFallbackApis();
                renderStats(data);
                cacheStats(data);
                return;
            } catch (e) {
                /* fall back to last known good values */
            }

            // 4) Last known good values.
            const cached = readCachedStats();
            if (cached) {
                renderStats(cached);
                return;
            }

            showUnavailable();
        };

        loadStats();
    }
})();
