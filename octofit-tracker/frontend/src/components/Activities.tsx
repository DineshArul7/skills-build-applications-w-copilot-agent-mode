import { useApiResource } from '../hooks/useApiResource.js';
import { CapabilityCard } from './CapabilityCard.js';

type Activity = { _id?: string; type: string; minutes: number; points: number };
type ActivitiesResponse = { activities: Activity[] };

export default function Activities() {
  const activities = useApiResource<ActivitiesResponse>('/api/activities');

  return (
    <CapabilityCard title="Activities" description="Track student activity minutes and points.">
      {activities.status === 'loading' && <p role="status">Loading activities...</p>}
      {activities.status === 'error' && <p role="alert">Unable to load activities: {activities.message}</p>}
      {activities.status === 'success' && (activities.data.activities.length === 0
        ? <p>No activities yet.</p>
        : <ul>{activities.data.activities.map((activity, index) => (
          <li key={activity._id ?? `${activity.type}-${index}`}>
            {activity.type}: {activity.minutes} minutes, {activity.points} points
          </li>
        ))}</ul>)}
    </CapabilityCard>
  );
}
