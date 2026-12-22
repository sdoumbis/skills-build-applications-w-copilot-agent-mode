import type { FormEvent } from 'react';
import { useState } from 'react';
import { getJson, postJson } from '../api/client.js';
import { useApiResource } from '../api/useApiResource.js';

type Team = { _id?: string; name: string; mascot: string; members: string[] };
type TeamResponse = { teams: Team[] };

function loadTeams() {
  return getJson<TeamResponse>('/api/teams');
}

export default function Teams() {
  const { data, loading, error, reload } = useApiResource(loadTeams);
  const [submitError, setSubmitError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const members = String(values.get('members'))
      .split(',')
      .map((member) => member.trim())
      .filter(Boolean);
    setSubmitError(null);
    try {
      await postJson<{ team: Team }>('/api/teams', {
        name: String(values.get('name')),
        mascot: String(values.get('mascot')),
        members,
      });
      form.reset();
      await reload();
    } catch (requestError) {
      setSubmitError(requestError instanceof Error ? requestError.message : 'Unable to create team');
    }
  }

  return (
    <section>
      <h2>Teams</h2>
      <p>Manage teams and members.</p>
      {loading && <p role="status">Loading teams...</p>}
      {error && <p role="alert">Unable to load teams: {error}</p>}
      {!loading && !error && data?.teams.length === 0 && <p role="status">No teams yet.</p>}
      {!loading && !error && data && data.teams.length > 0 && (
        <ul className="list-group mb-4">
          {data.teams.map((team, index) => (
            <li className="list-group-item" key={team._id ?? `${team.name}-${index}`}>
              <strong>{team.name}</strong> — {team.mascot}; {team.members.length} members
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={handleSubmit} className="card card-body">
        <h3 className="h5">Create a team</h3>
        <label className="form-label" htmlFor="team-name">Team name</label>
        <input className="form-control mb-2" id="team-name" name="name" required />
        <label className="form-label" htmlFor="team-mascot">Mascot</label>
        <input className="form-control mb-2" id="team-mascot" name="mascot" required />
        <label className="form-label" htmlFor="team-members">Member IDs (comma-separated, optional)</label>
        <input className="form-control mb-3" id="team-members" name="members" />
        <button className="btn btn-primary align-self-start" type="submit">Create team</button>
        {submitError && <p role="alert" className="mt-2">Unable to create team: {submitError}</p>}
      </form>
    </section>
  );
}
