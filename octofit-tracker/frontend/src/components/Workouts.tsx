import { useApiResource } from '../hooks/useApiResource.js';
import { CapabilityCard } from './CapabilityCard.js';

type WorkoutSuggestion = { _id?: string; title: string; focus: string; minutes: number; reason: string };
type SuggestionsResponse = { suggestions: WorkoutSuggestion[] };
const userEmail = 'mona@example.com';

export default function Workouts() {
  const suggestions = useApiResource<SuggestionsResponse>(
    `/api/workouts/suggestions/${encodeURIComponent(userEmail)}`,
  );

  return (
    <CapabilityCard title="Workout suggestions" description="Recommend workouts from activity patterns.">
      {suggestions.status === 'loading' && <p role="status">Loading workout suggestions...</p>}
      {suggestions.status === 'error' && <p role="alert">Unable to load workout suggestions: {suggestions.message}</p>}
      {suggestions.status === 'success' && (suggestions.data.suggestions.length === 0
        ? <p>No workout suggestions available.</p>
        : <ul>{suggestions.data.suggestions.map((suggestion, index) => (
          <li key={suggestion._id ?? `${suggestion.title}-${index}`}>
            <strong>{suggestion.title}</strong> - {suggestion.focus}, {suggestion.minutes} minutes.
            <p>{suggestion.reason}</p>
          </li>
        ))}</ul>)}
    </CapabilityCard>
  );
}
