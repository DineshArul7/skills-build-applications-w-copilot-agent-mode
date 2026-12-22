import { useApiResource } from '../hooks/useApiResource.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = { _id?: string; name: string; mascot?: string; members: string[] };
type TeamsResponse = { teams: Team[] };

export default function Teams() {
  const teams = useApiResource<TeamsResponse>('/api/teams');

  return (
    <CapabilityCard title="Teams" description="Manage teams and members.">
      {teams.status === 'loading' && <p role="status">Loading teams...</p>}
      {teams.status === 'error' && <p role="alert">Unable to load teams: {teams.message}</p>}
      {teams.status === 'success' && (teams.data.teams.length === 0
        ? <p>No teams yet.</p>
        : <ul>{teams.data.teams.map((team, index) => (
          <li key={team._id ?? `${team.name}-${index}`}>
            {team.name}{team.mascot ? ` (${team.mascot})` : ''} - {team.members.length} members
          </li>
        ))}</ul>)}
    </CapabilityCard>
  );
}
