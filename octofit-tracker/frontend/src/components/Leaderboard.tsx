import { useApiResource } from '../hooks/useApiResource.js';
import { CapabilityCard } from './CapabilityCard.js';

type LeaderboardEntry = { teamName: string; totalPoints: number; rank: number };
type LeaderboardResponse = { leaderboard: LeaderboardEntry[] };

export default function Leaderboard() {
  const leaderboard = useApiResource<LeaderboardResponse>('/api/leaderboard');

  return (
    <CapabilityCard title="Leaderboard" description="Compare team point totals.">
      {leaderboard.status === 'loading' && <p role="status">Loading leaderboard...</p>}
      {leaderboard.status === 'error' && <p role="alert">Unable to load leaderboard: {leaderboard.message}</p>}
      {leaderboard.status === 'success' && (leaderboard.data.leaderboard.length === 0
        ? <p>No leaderboard rankings yet.</p>
        : <ol>{leaderboard.data.leaderboard.map((entry) => (
          <li key={entry.rank}>{entry.teamName}: {entry.totalPoints} points</li>
        ))}</ol>)}
    </CapabilityCard>
  );
}
