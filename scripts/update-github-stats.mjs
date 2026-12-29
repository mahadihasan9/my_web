import { readFile, writeFile } from 'node:fs/promises';

const USER = process.env.GH_USER || 'mahadihasan9';
const API = 'https://api.github.com';
const OUTPUT = new URL('../github-stats.json', import.meta.url);
const PROJECT_CONFIG = new URL('../project-overrides.json', import.meta.url);
const DRY_RUN = process.argv.includes('--dry-run');

const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
const userAgent = `${USER}-portfolio-stats`;
const publicHeaders = { 'User-Agent': userAgent };
const githubHeaders = {
    Accept: 'application/vnd.github+json',
    'User-Agent': userAgent,
    'X-GitHub-Api-Version': '2022-11-28'
};

if (token) {
    githubHeaders.Authorization = `Bearer ${token}`;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function request(url, { headers = githubHeaders, retries = 2, timeout = 15000 } = {}) {
    let lastError;

    for (let attempt = 0; attempt <= retries; attempt++) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeout);

        try {
            const res = await fetch(url, { headers, signal: controller.signal });

            if (!res.ok) {
                const error = new Error(`${res.status} ${res.statusText} for ${url}`);
                error.status = res.status;
                throw error;
            }

            return await res.json();
        } catch (error) {
            lastError = error;
            const retryable = !error.status || error.status >= 500 || error.status === 429;
            if (attempt < retries && retryable) {
                await sleep(600 * (attempt + 1));
                continue;
            }
            break;
        } finally {
            clearTimeout(timer);
        }
    }

    throw lastError;
}

async function readExisting() {
    try {
        return JSON.parse(await readFile(OUTPUT, 'utf8'));
    } catch (e) {
        return null;
    }
}

async function readProjectConfig() {
    return JSON.parse(await readFile(PROJECT_CONFIG, 'utf8'));
}

function topLanguages(repos) {
    const counts = {};

    for (const repo of repos) {
        if (repo && repo.language && !repo.fork) {
            counts[repo.language] = (counts[repo.language] || 0) + 1;
        }
    }

    return Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([name, count]) => ({ name, count }));
}

async function fetchRepos() {
    const repos = [];

    for (let page = 1; page <= 5; page++) {
        const batch = await request(`${API}/users/${USER}/repos?per_page=100&page=${page}&sort=updated`);

        if (!Array.isArray(batch)) {
            throw new Error('Unexpected GitHub response: repos is not an array');
        }

        repos.push(...batch);
        if (batch.length < 100) break;
    }

    return repos;
}

async function fetchPinnedRepos(repos) {
    if (token) {
        try {
            const res = await fetch(`${API}/graphql`, {
                method: 'POST',
                headers: githubHeaders,
                body: JSON.stringify({
                    query: 'query($login:String!) { user(login:$login) { pinnedItems(first:6, types:[REPOSITORY]) { nodes { ... on Repository { name } } } } }',
                    variables: { login: USER }
                })
            });

            if (res.ok) {
                const payload = await res.json();
                const nodes = payload?.data?.user?.pinnedItems?.nodes;
                if (Array.isArray(nodes)) {
                    const names = nodes.map((node) => node?.name).filter(Boolean).slice(0, 6);
                    if (names.length) return names;
                }
            }
        } catch (error) {
            console.warn(`Pinned repository query failed (${error.message}); trying profile page.`);
        }
    }

    try {
        const res = await fetch(`https://github.com/${USER}`, { headers: publicHeaders });
        if (res.ok) {
            const html = await res.text();
            const names = [];
            const pattern = new RegExp(`href="/${USER}/([^/"?#]+)"`, 'gi');
            let match;
            while ((match = pattern.exec(html)) && names.length < 6) {
                const name = match[1];
                if (name && name !== `${USER}` && !names.includes(name)) names.push(name);
            }
            if (names.length) return names;
        }
    } catch (error) {
        console.warn(`Pinned repository profile scrape failed (${error.message}).`);
    }

    return existingPinnedFallback(repos);
}

function existingPinnedFallback(repos) {
    return (repos || []).slice(0, 6).map((repo) => repo.name).filter(Boolean);
}

async function fromGitHubApi(config) {
    const [user, repos] = await Promise.all([
        request(`${API}/users/${USER}`),
        fetchRepos()
    ]);
    const pinnedRepos = await fetchPinnedRepos(repos);
    const excluded = new Set((Array.isArray(config.exclude) ? config.exclude : []).map((name) => String(name).toLowerCase()));
    const portfolioRepos = repos
        .filter((repo) => !repo.private
            && !excluded.has(String(repo.name).toLowerCase())
            && (!repo.fork || repo.full_name?.toLowerCase() === `${USER}/hex-to-any`.toLowerCase()))
        .map((repo) => ({
            name: repo.name,
            description: repo.description,
            htmlUrl: repo.html_url,
            language: repo.language,
            stars: repo.stargazers_count || 0,
            topics: Array.isArray(repo.topics) ? repo.topics : [],
            homepage: repo.homepage || ''
        }));

    return {
        user: {
            login: user.login || USER,
            publicRepos: user.public_repos ?? repos.length,
            followers: user.followers ?? 0,
            totalStars: repos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0)
        },
        languages: topLanguages(repos),
        pinnedRepos,
        repositories: portfolioRepos
    };
}

async function badgeValue(url) {
    try {
        const payload = await request(url, { headers: publicHeaders, retries: 1, timeout: 10000 });
        const value = Number(payload && payload.value);
        return Number.isNaN(value) ? null : value;
    } catch (e) {
        return null;
    }
}

async function fromFallbackApis(existing) {
    const reposData = await request(`https://ungh.cc/users/${USER}/repos`, {
        headers: publicHeaders,
        timeout: 12000
    });
    const repos = Array.isArray(reposData.repos) ? reposData.repos : [];

    const [followers, totalStars] = await Promise.all([
        badgeValue(`https://img.shields.io/github/followers/${USER}.json`),
        badgeValue(`https://img.shields.io/github/stars/${USER}.json`)
    ]);

    return {
        user: {
            login: USER,
            publicRepos: repos.length,
            followers: followers ?? existing?.user?.followers ?? 0,
            totalStars: totalStars ?? repos.reduce((sum, repo) => sum + (repo.stars || 0), 0)
        },
        // ungh does not expose languages, so keep the last known breakdown.
        languages: existing?.languages || [],
        pinnedRepos: existing?.pinnedRepos || [],
        repositories: existing?.repositories || []
    };
}

async function main() {
    const existing = await readExisting();
    const projectConfig = await readProjectConfig();

    let stats;
    try {
        stats = await fromGitHubApi(projectConfig);
    } catch (error) {
        console.warn(`GitHub API failed (${error.message}); using fallback sources.`);
        try {
            stats = await fromFallbackApis(existing);
        } catch (fallbackError) {
            if (existing && existing.user) {
                console.warn(`Fallback sources failed (${fallbackError.message}); keeping existing stats.`);
                return;
            }
            throw fallbackError;
        }
    }

    const unchanged = existing
        && JSON.stringify(existing.user) === JSON.stringify(stats.user)
        && JSON.stringify(existing.languages) === JSON.stringify(stats.languages)
        && JSON.stringify(existing.pinnedRepos || []) === JSON.stringify(stats.pinnedRepos || [])
        && JSON.stringify(existing.repositories || []) === JSON.stringify(stats.repositories || []);

    if (unchanged) {
        console.log('GitHub stats are unchanged; nothing to write.');
        return;
    }

    const output = {
        generatedAt: new Date().toISOString(),
        ...stats
    };

    if (DRY_RUN) {
        console.log('[dry-run] Would write GitHub stats:', output);
        return;
    }

    await writeFile(OUTPUT, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
    console.log(`Updated GitHub stats for ${USER}:`, output.user);
}

main().catch((error) => {
    console.error('Failed to update GitHub stats:', error);
    process.exitCode = 1;
});
