const calculateScores = (profile, repos, events) => {
  // Activity Score (25%)
  const now = new Date();
  const ninetyDaysAgo = new Date(now - 90 * 24 * 60 * 60 * 1000);
  const recentPushes = events.filter(e => 
    e.type === 'PushEvent' && new Date(e.created_at) > ninetyDaysAgo
  );
  const activityScore = Math.min(100, (recentPushes.length / 20) * 100);

  // Code Quality Score (20%)
  let qualityPoints = 0;
  repos.forEach(repo => {
    if (repo.description) qualityPoints += 2;
    if (repo.license) qualityPoints += 1;
    if (repo.topics && repo.topics.length > 0) qualityPoints += 1;
  });
  const codeQualityScore = Math.min(100, (qualityPoints / (repos.length * 4)) * 100);

  // Diversity Score (20%)
  const languages = [...new Set(repos.map(r => r.language).filter(Boolean))];
  const diversityScore = Math.min(100, languages.length * 10);

  // Community Score (20%)
  const totalStars = repos.reduce((sum, r) => sum + r.stargazers_count, 0);
  const totalForks = repos.reduce((sum, r) => sum + r.forks_count, 0);
  const communityScore = Math.min(100, Math.log1p(totalStars + totalForks) * 20);

  // Hiring Ready Score (15%)
  let hiringPoints = 0;
  if (profile.bio) hiringPoints += 25;
  if (profile.blog) hiringPoints += 25;
  if (profile.email) hiringPoints += 25;
  if (profile.public_repos > 5) hiringPoints += 25;
  const hiringReadyScore = hiringPoints;

  // Overall Score
  const overall = Math.round(
    activityScore * 0.25 +
    codeQualityScore * 0.20 +
    diversityScore * 0.20 +
    communityScore * 0.20 +
    hiringReadyScore * 0.15
  );

  return {
    activity: Math.round(activityScore),
    codeQuality: Math.round(codeQualityScore),
    diversity: Math.round(diversityScore),
    community: Math.round(communityScore),
    hiringReady: Math.round(hiringReadyScore),
    overall
  };
};

module.exports = { calculateScores };