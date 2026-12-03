document.addEventListener('DOMContentLoaded', () => {
    const typedEl = document.getElementById('typed');
    if (typedEl) {
        const roles = [
            'Backend Developer',
            'Automation Developer',
            'Python Developer',
            'IoT & Automation Engineer',
            'Penetration Tester',
            'Cybersecurity Analyst'
        ];

        let roleIndex = 0;
        let charIndex = 0;
        let isDeleting = false;
        const typeSpeed = 80;
        const deleteSpeed = 45;
        const holdDelay = 1500;

        function typeLoop() {
            const currentRole = roles[roleIndex];

            if (!isDeleting) {
                typedEl.textContent = currentRole.substring(0, charIndex + 1);
                charIndex++;

                if (charIndex === currentRole.length) {
                    isDeleting = true;
                    setTimeout(typeLoop, holdDelay);
                    return;
                }
            } else {
                typedEl.textContent = currentRole.substring(0, charIndex - 1);
                charIndex--;

                if (charIndex === 0) {
                    isDeleting = false;
                    roleIndex = (roleIndex + 1) % roles.length;
                }
            }

            setTimeout(typeLoop, isDeleting ? deleteSpeed : typeSpeed);
        }

        typeLoop();
    }

    const navbar = document.getElementById('navbar');
    const sections = document.querySelectorAll('section[id]');
    const navLinks = document.querySelectorAll('.nav-links a, .mobile-menu a');
    const backToTopBtn = document.getElementById('backToTop');

    let sectionData = [];
    let scrollTicking = false;

    function measureSections() {
        sectionData = Array.from(sections).map(section => ({
            id: section.getAttribute('id'),
            top: section.offsetTop,
            bottom: section.offsetTop + section.offsetHeight
        }));
    }

    function updateNavState(scrollY) {
        if (!navbar) return;

        navbar.classList.toggle('scrolled', scrollY > 30);

        if (backToTopBtn) {
            backToTopBtn.classList.toggle('show', scrollY > 350);
        }

        const scrollPosition = scrollY + 140;
        const activeSection = sectionData.find(section => (
            scrollPosition >= section.top && scrollPosition < section.bottom
        ));

        if (activeSection) {
            navLinks.forEach(link => {
                link.classList.toggle('active', link.getAttribute('href') === `#${activeSection.id}`);
            });
        }
    }

    function handleScroll() {
        scrollTicking = false;
        const scrollY = window.pageYOffset || document.documentElement.scrollTop;
        updateNavState(scrollY);
    }

    function requestScrollUpdate() {
        if (scrollTicking) return;
        scrollTicking = true;
        window.requestAnimationFrame(handleScroll);
    }

    measureSections();
    updateNavState(window.pageYOffset || document.documentElement.scrollTop);

    window.addEventListener('scroll', requestScrollUpdate, { passive: true });
    window.addEventListener('resize', () => {
        measureSections();
        requestScrollUpdate();
    }, { passive: true });
    window.addEventListener('load', measureSections);

    const hamburger = document.getElementById('hamburger');
    const mobileMenu = document.getElementById('mobileMenu');

    if (hamburger && mobileMenu) {
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('open');
            mobileMenu.classList.toggle('open');
        });

        mobileMenu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('open');
                mobileMenu.classList.remove('open');
            });
        });
    }

    const revealElements = document.querySelectorAll('.reveal');
    if ('IntersectionObserver' in window) {
        const revealObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                    observer.unobserve(entry.target);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '0px 0px -30px 0px'
        });

        revealElements.forEach(el => revealObserver.observe(el));
    } else {
        revealElements.forEach(el => el.classList.add('visible'));
    }

    const skillBars = document.querySelectorAll('.skill-progress-bar span');
    if ('IntersectionObserver' in window && skillBars.length > 0) {
        const skillsObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const bar = entry.target;
                    const pct = bar.getAttribute('data-pct');
                    if (pct) {
                        bar.style.width = pct + '%';
                    }
                    observer.unobserve(bar);
                }
            });
        }, { threshold: 0.2 });

        skillBars.forEach(bar => skillsObserver.observe(bar));
    } else {
        skillBars.forEach(bar => {
            const pct = bar.getAttribute('data-pct');
            if (pct) bar.style.width = pct + '%';
        });
    }

    const filterButtons = document.querySelectorAll('.filter-btn');
    const projectCards = document.querySelectorAll('.project-card');

    if (filterButtons.length && projectCards.length) {
        filterButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                filterButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');

                const filterValue = btn.getAttribute('data-filter');

                projectCards.forEach(card => {
                    const category = card.getAttribute('data-category');
                    if (filterValue === 'all' || category === filterValue || category.includes(filterValue)) {
                        card.style.display = 'flex';
                        setTimeout(() => {
                            card.style.opacity = '1';
                            card.style.transform = 'translateY(0)';
                        }, 50);
                    } else {
                        card.style.opacity = '0';
                        card.style.transform = 'translateY(15px)';
                        setTimeout(() => {
                            card.style.display = 'none';
                        }, 250);
                    }
                });
            });
        });
    }

    const pipCopyButtons = document.querySelectorAll('.pip-copy-btn');
    pipCopyButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const cmd = btn.getAttribute('data-copy');
            if (cmd && navigator.clipboard) {
                navigator.clipboard.writeText(cmd).then(() => {
                    const icon = btn.querySelector('i');
                    if (icon) {
                        icon.className = 'fas fa-check';
                        setTimeout(() => {
                            icon.className = 'far fa-copy';
                        }, 2000);
                    }
                }).catch(() => {});
            }
        });
    });

    const yearEl = document.getElementById('year');
    if (yearEl) {
        yearEl.textContent = new Date().getFullYear();
    }

    if (backToTopBtn) {
        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }

    const contactForm = document.getElementById('contactForm');
    const formStatus = document.getElementById('formStatus');

    if (contactForm && formStatus) {
        contactForm.addEventListener('submit', () => {
            formStatus.textContent = 'Opening your email client... Thank you for reaching out!';
            formStatus.className = 'form-status success';

            setTimeout(() => {
                formStatus.style.display = 'none';
                formStatus.className = 'form-status';
            }, 5000);
        });
    }

    const githubStats = document.getElementById('githubStats');

    if (githubStats) {
        const GH_USER = 'mahadihasan9';
        const CACHE_KEY = 'gh-stats-cache-v1';
        const numberFormat = new Intl.NumberFormat('en-US');

        const setStatText = (id, value) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.textContent = typeof value === 'number' ? numberFormat.format(value) : value;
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
                .map(item => {
                    if (Array.isArray(item)) {
                        return { name: item[0], count: Number(item[1]) || 0 };
                    }
                    return { name: item && item.name, count: Number(item && item.count) || 0 };
                })
                .filter(item => item.name && item.count > 0);
        };

        const renderLanguages = (languages) => {
            const container = document.getElementById('ghLangs');
            if (!container) return;

            const list = normalizeLanguages(languages);

            if (!list.length) {
                container.innerHTML = '<div class="gh-loading">No language data available.</div>';
                return;
            }

            const total = list.reduce((sum, item) => sum + item.count, 0) || 1;

            container.innerHTML = list.map(item => {
                const pct = Math.round((item.count / total) * 100);
                return `<div class="gh-lang-row">
                    <div class="gh-lang-meta"><span>${item.name}</span><span>${pct}%</span></div>
                    <div class="gh-lang-bar"><span style="width:${pct}%"></span></div>
                </div>`;
            }).join('');
        };

        const renderStats = (data) => {
            if (!data) return;

            const user = data.user || data;

            setStatText('ghRepos', user.publicRepos ?? user.public_repos ?? 0);
            setStatText('ghFollowers', user.followers ?? 0);
            setStatText('ghFollowing', user.following ?? 0);
            setStatText('ghStars', user.totalStars ?? user.stars ?? 0);

            renderLanguages(data.languages || []);
            setUpdated(data.generatedAt || data.cachedAt);
        };

        const cacheStats = (data) => {
            try {
                localStorage.setItem(CACHE_KEY, JSON.stringify({
                    ...data,
                    cachedAt: new Date().toISOString()
                }));
            } catch (e) {
                /* localStorage may be unavailable */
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

        const fromGitHubApi = async () => {
            const [userRes, reposRes] = await Promise.all([
                fetch(`https://api.github.com/users/${GH_USER}`, {
                    headers: { Accept: 'application/vnd.github+json' }
                }),
                fetch(`https://api.github.com/users/${GH_USER}/repos?per_page=100&sort=updated`, {
                    headers: { Accept: 'application/vnd.github+json' }
                })
            ]);

            if (!userRes.ok || !reposRes.ok) {
                throw new Error('GitHub API unavailable');
            }

            const user = await userRes.json();
            const repos = await reposRes.json();

            if (!Array.isArray(repos)) {
                throw new Error('Unexpected GitHub response');
            }

            const counts = {};
            repos.forEach(repo => {
                if (repo.language && !repo.fork) {
                    counts[repo.language] = (counts[repo.language] || 0) + 1;
                }
            });

            return {
                generatedAt: new Date().toISOString(),
                user: {
                    publicRepos: user.public_repos ?? 0,
                    followers: user.followers ?? 0,
                    following: user.following ?? 0,
                    totalStars: repos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0)
                },
                languages: Object.entries(counts)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 6)
                    .map(([name, count]) => ({ name, count }))
            };
        };

        const fromFallbackApis = async () => {
            const [reposRes, followersRes, starsRes] = await Promise.all([
                fetch(`https://ungh.cc/users/${GH_USER}/repos`),
                fetch(`https://img.shields.io/github/followers/${GH_USER}.json`),
                fetch(`https://img.shields.io/github/stars/${GH_USER}.json`)
            ]);

            if (!reposRes.ok) {
                throw new Error('Fallback repository API unavailable');
            }

            const reposData = await reposRes.json();
            const repos = Array.isArray(reposData.repos) ? reposData.repos : [];

            let followers = null;
            if (followersRes.ok) {
                const payload = await followersRes.json();
                const parsed = Number(payload.value);
                if (!Number.isNaN(parsed)) followers = parsed;
            }

            let totalStars = null;
            if (starsRes.ok) {
                const payload = await starsRes.json();
                const parsed = Number(payload.value);
                if (!Number.isNaN(parsed)) totalStars = parsed;
            }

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

        const loadStats = async () => {
            // 1) Same-origin snapshot kept fresh by the scheduled GitHub Action.
            try {
                const res = await fetch(`github-stats.json?ts=${Date.now()}`, { cache: 'no-store' });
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

            // 2) Live GitHub API (best data, but rate-limited per IP).
            try {
                const data = await fromGitHubApi();
                renderStats(data);
                cacheStats(data);
                return;
            } catch (e) {
                /* try no-auth fallbacks next */
            }

            // 3) No-auth fallbacks so the section is never empty.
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

            setStatText('ghRepos', '—');
            setStatText('ghFollowers', '—');
            setStatText('ghFollowing', '—');
            setStatText('ghStars', '—');
            renderLanguages([]);
        };

        loadStats();
    }
});
