import { Activity, Team, User, Workout } from '../models/index.js';

type HttpError = Error & { status: number };

function httpError(status: number, message: string): HttpError {
  return Object.assign(new Error(message), { status });
}

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

function isObjectId(input: unknown): input is string {
  return typeof input === 'string' && /^[a-f\d]{24}$/i.test(input);
}

function requireObjectId(input: unknown, field: string): string {
  if (!isObjectId(input)) throw httpError(400, `${field} must be a valid ID`);
  return input;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw httpError(400, 'Activity details are required');
  const userId = requireObjectId(input.userId, 'userId');
  const teamId = requireObjectId(input.teamId, 'teamId');
  if (typeof input.type !== 'string' || input.type.trim().length === 0) {
    throw httpError(400, 'type is required');
  }
  if (typeof input.minutes !== 'number' || !Number.isFinite(input.minutes) || input.minutes < 1) {
    throw httpError(400, 'minutes must be a positive number');
  }

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) throw httpError(404, 'User or team was not found');

  return Activity.create({
    user: user._id,
    team: team._id,
    type: input.type.trim(),
    minutes: input.minutes,
    points: input.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw httpError(400, 'Team details are required');
  if (typeof input.name !== 'string' || input.name.trim().length === 0) {
    throw httpError(400, 'name is required');
  }
  if (typeof input.mascot !== 'string' || input.mascot.trim().length === 0) {
    throw httpError(400, 'mascot is required');
  }
  const rawMembers = input.members ?? [];
  if (!Array.isArray(rawMembers)) throw httpError(400, 'members must be an array of user IDs');
  const members = rawMembers.map((member) => requireObjectId(member, 'member ID'));
  if (members.length > 0) {
    const existingMembers = await User.countDocuments({ _id: { $in: members } });
    if (existingMembers !== members.length) throw httpError(404, 'One or more team members were not found');
  }

  return Team.create({ name: input.name.trim(), mascot: input.mascot.trim(), members });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().lean(),
    Activity.aggregate<{ _id: unknown; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [String(_id), totalPoints]));
  return teams
    .map((team) => ({ teamName: team.name, totalPoints: pointsByTeam.get(String(team._id)) ?? 0 }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

function focusFromActivity(type: string): string {
  switch (type.toLowerCase()) {
    case 'run':
    case 'walk':
    case 'cycle':
      return 'endurance';
    default:
      return type.toLowerCase();
  }
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).lean();
  if (!user) throw httpError(404, 'User was not found');

  const [recentActivity, workouts] = await Promise.all([
    Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).lean(),
    Workout.find().sort({ title: 1 }).lean(),
  ]);
  const goalFocus = user.fitnessGoal.trim().toLowerCase();
  const activityFocus = recentActivity ? focusFromActivity(recentActivity.type) : undefined;
  const availableFocus = new Set(workouts.map((workout) => workout.focus.toLowerCase()));
  const preferredFocus = availableFocus.has(goalFocus)
    ? goalFocus
    : activityFocus && availableFocus.has(activityFocus)
      ? activityFocus
      : undefined;
  const orderedWorkouts = preferredFocus
    ? [
        ...workouts.filter((workout) => workout.focus.toLowerCase() === preferredFocus),
        ...workouts.filter((workout) => workout.focus.toLowerCase() !== preferredFocus),
      ]
    : workouts;

  return orderedWorkouts.map((workout, index) => ({
    ...workout,
    reason: index === 0 && preferredFocus === goalFocus
      ? `Recommended because your fitness goal is ${user.fitnessGoal}.`
      : index === 0 && preferredFocus === activityFocus
        ? `Recommended based on your recent ${recentActivity?.type} activity.`
        : 'Suggested as a general fitness option.',
  }));
}

export { User };
