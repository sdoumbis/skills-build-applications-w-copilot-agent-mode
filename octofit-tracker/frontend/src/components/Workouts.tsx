import { getJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';

type Suggestion = { _id?: string; title: string; focus: string; minutes: number; difficulty: string; reason: string };
type SuggestionsResponse = { suggestions: Suggestion[] };
const userEmail = 'mona@example.com';

function loadSuggestions() {
  return getJson<SuggestionsResponse>(`/api/workouts/suggestions/${encodeURIComponent(userEmail)}`);
}

export default function Workouts() {
  const { data, loading, error } = useApiResource(loadSuggestions);

  return (
    <section>
      <h2>Workout suggestions</h2>
      <p>Recommendations for {userEmail}, based on fitness goals and recent activity.</p>
      {loading && <p role="status">Loading workout suggestions...</p>}
      {error && <p role="alert">Unable to load workout suggestions: {error}</p>}
      {!loading && !error && data?.suggestions.length === 0 && <p role="status">No workout suggestions yet.</p>}
      {!loading && !error && data && data.suggestions.length > 0 && (
        <ul className="list-group">
          {data.suggestions.map((suggestion, index) => (
            <li className="list-group-item" key={suggestion._id ?? `${suggestion.title}-${index}`}>
              <h3 className="h5">{suggestion.title}</h3>
              <p>{suggestion.focus} · {suggestion.minutes} minutes · {suggestion.difficulty}</p>
              <p className="mb-0">{suggestion.reason}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
