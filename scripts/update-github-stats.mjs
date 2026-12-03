import { readFile, writeFile } from 'node:fs/promises';

const USER = 'mahadihasan9';
const API = 'https://api.github.com';
const OUTPUT = 'github-stats.json';

const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'portfolio-stats-updater'
};

if (process.env.GH_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GH_TOKEN}`;
}

async function request(url) {
    const res = await fetch(url, { headers });
    if (!res.ok) {
        throw new Error(`${res.status} ${res.statusText} for ${url}`);
    }
    return res.json();
}

async function readExisting() {
    try {
        return JSON.parse(await readFile(OUTPUT, 'utf8'));
    } catch (e) {
        return null;
    }
}

function topLanguages(repos) {
    const counts = {};
    for (const repo of repos) {
        if (repo.language && !repo.fork) {
            counts[repo.language] = (counts[repo.language] || 0) + 1;
        }
    }

    return Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([name, count]) => ({ name, count }));
}

async function fromGitHubApi() {
    const [user, repos] = await Promise.all([
        request(`${API}/users/${USER}`),
        request(`${API}/users/${USER}/repos?per_page=100&sort=updated`)
    ]);

    if (!Array.isArray(repos)) {
        throw new Error('Unexpected GitHub response: repos is not an array');
    }

    return {
        user: {
            login: user.login,
            publicRepos: user.public_repos ?? 0,
            followers: user.followers ?? 0,
            following: user.following ?? 0,
            totalStars: repos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0)
        },
        languages: topLanguages(repos)
    };
}

async function badgeValue(url) {
    const res = await fetch(url, { headers: { 'User-Agent': headers['User-Agent'] } });
    if (!res.ok) return null;
    const payload = await res.json();
    const value = Number(payload.value);
    return Number.isNaN(value) ? null : value;
}

async function fromFallbackApis(existing) {
    const reposRes = await fetch(`https://ungh.cc/users/${USER}/repos`, {
        headers: { 'User-Agent': headers['User-Agent'] }
    });

    if (!reposRes.ok) {
        throw new Error(`Fallback repository API failed: ${reposRes.status}`);
    }

    const reposData = await reposRes.json();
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
            following: existing?.user?.following ?? 0,
            totalStars: totalStars ?? repos.reduce((sum, repo) => sum + (repo.stars || 0), 0)
        },
        // ungh does not expose languages, so keep the last known breakdown.
        languages: existing?.languages || []
    };
}

const existing = await readExisting();

let stats;
try {
    stats = await fromGitHubApi();
} catch (error) {
    console.warn(`GitHub API failed (${error.message}); using fallback sources.`);
    stats = await fromFallbackApis(existing);
}

const unchanged = existing
    && JSON.stringify(existing.user) === JSON.stringify(stats.user)
    && JSON.stringify(existing.languages) === JSON.stringify(stats.languages);

if (unchanged) {
    console.log('GitHub stats are unchanged; nothing to write.');
} else {
    const output = {
        generatedAt: new Date().toISOString(),
        ...stats
    };
    await writeFile(OUTPUT, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
    console.log(`Updated GitHub stats for ${USER}:`, output.user);
}
