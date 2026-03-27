const { getUserProfile, getUserRepos, getUserEvents } = require('../services/githubService');
const { calculateScores } = require('../services/scoringService');
const Report = require('../models/Report');

const getProfile = async (req, res, next) => {
  try {
    const { username } = req.params;

    // Fetch data from GitHub
    const profile = await getUserProfile(username);
    const repos = await getUserRepos(username);
    const events = await getUserEvents(username);

    // Calculate scores
    const scores = calculateScores(profile, repos, events);

    // Get top 6 repos
    const topRepos = repos
      .sort((a, b) => b.stargazers_count - a.stargazers_count)
      .slice(0, 6)
      .map(repo => ({
        name: repo.name,
        stars: repo.stargazers_count,
        forks: repo.forks_count,
        language: repo.language,
        description: repo.description,
        url: repo.html_url
      }));

    // Get language distribution
    const langCount = {};
    repos.forEach(repo => {
      if (repo.language) {
        langCount[repo.language] = (langCount[repo.language] || 0) + 1;
      }
    });
    const total = Object.values(langCount).reduce((a, b) => a + b, 0);
    const languages = Object.entries(langCount).map(([name, count]) => ({
      name,
      percent: Math.round((count / total) * 100)
    }));

    // Save to MongoDB
    const report = await Report.findOneAndUpdate(
      { username },
      {
        username,
        avatarUrl: profile.avatar_url,
        name: profile.name,
        bio: profile.bio,
        followers: profile.followers,
        publicRepos: profile.public_repos,
        scores,
        topRepos,
        languages,
        shareUrl: `/report/${username}`,
        cachedAt: new Date(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
      },
      { upsert: true, new: true }
    );

    res.json({ success: true, data: report });
  } catch (error) {
    if (error.status === 404) {
      return res.status(404).json(