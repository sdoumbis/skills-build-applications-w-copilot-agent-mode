import type { FormEvent } from 'react';
import { useState } from 'react';
import { getJson, postJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';

type Activity = {
  _id?: string;
  type: string;
  minutes: number;
  points: number;
  occurredAt: string;
};

type ActivityResponse = { activities: Activity[] };
type ActivityInput = { userId: string; teamId: string; type: string; minutes: number };

function loadActivities() {
  return getJson<ActivityResponse>('/api/activities');
}

export default function Activities() {
  const { data, loading, error, reload } = useApiResource(loadActivities);
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const activity: ActivityInput = {
      userId: String(values.get('userId')),
      teamId: String(values.get('teamId')),
      type: String(values.get('type')),
      minutes: Number(values.get('minutes')),
    };
    setSubmitError(null);
    try {
      await postJson<{ activity: Activity }>('/api/activities', activity);
      form.reset();
      await reload();
    } catch (requestError) {
      setSubmitError(requestError instanceof Error ? requestError.message : 'Unable to create activity');
    }
  }

  return (
    <section>
      <h2>Activities</h2>
      <p>Track student activity minutes and points.</p>
      {loading && <p role="status">Loading activities...</p>}
      {error && <p role="alert">Unable to load activities: {error}</p>}
      {!loading && !error && data?.activities.length === 0 && <p role="status">No activities yet.</p>}
      {!loading && !error && data && data.activities.length > 0 && (
        <ul className="list-group mb-4">
          {data.activities.map((activity, index) => (
            <li className="list-group-item" key={activity._id ?? `${activity.type}-${index}`}>
              {activity.type} — {activity.minutes} minutes, {activity.points} points
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={handleSubmit} className="card card-body">
        <h3 className="h5">Log an activity</h3>
        <label className="form-label" htmlFor="activity-user-id">User ID</label>
        <input className="form-control mb-2" id="activity-user-id" name="userId" required />
        <label className="form-label" htmlFor="activity-team-id">Team ID</label>
        <input className="form-control mb-2" id="activity-team-id" name="teamId" required />
        <label className="form-label" htmlFor="activity-type">Activity type</label>
        <select className="form-select mb-2" id="activity-type" name="type" required defaultValue="run">
          <option value="run">Run</option>
          <option value="walk">Walk</option>
          <option value="cycle">Cycle</option>
          <option value="strength">Strength</option>
        </select>
        <label className="form-label" htmlFor="activity-minutes">Minutes</label>
        <input className="form-control mb-3" id="activity-minutes" name="minutes" type="number" min="1" required />
        <button className="btn btn-primary align-self-start" type="submit">Log activity</button>
        {submitError && <p role="alert" className="mt-2">Unable to log activity: {submitError}</p>}
      </form>
    </section>
  );
}
