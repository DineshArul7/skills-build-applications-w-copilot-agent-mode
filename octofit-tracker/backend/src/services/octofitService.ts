import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

class HttpError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'HttpError';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new HttpError(`${field} is required`, 400);
  }
  return value.trim();
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && /^[\da-f]{24}$/i.test(value);
}

function activityFocus(type: string): string {
  const normalizedType = type.trim().toLowerCase();
  if (['run', 'walk', 'cycle', 'cardio'].includes(normalizedType)) return 'endurance';
  if (['strength', 'weightlifting'].includes(normalizedType)) return 'strength';
  if (['yoga', 'stretch', 'mobility'].includes(normalizedType)) return 'mobility';
  return normalizedType;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw new HttpError('Activity details are required', 400);

  const { userId, teamId } = input;
  if (!isObjectId(userId) || !isObjectId(teamId)) {
    throw new HttpError('Valid userId and teamId are required', 400);
  }

  const type = requiredString(input.type, 'type');
  if (typeof input.minutes !== 'number' || !Number.isFinite(input.minutes) || input.minutes <= 0) {
    throw new HttpError('minutes must be a positive number', 400);
  }

  const [user, team] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!user || !team) throw new HttpError('The specified user or team does not exist', 404);

  return Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes: input.minutes,
    points: input.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw new HttpError('Team details are required', 400);

  const name = requiredString(input.name, 'name');
  const mascot = requiredString(input.mascot, 'mascot');
  const submittedMembers = input.members ?? [];
  if (!Array.isArray(submittedMembers) || !submittedMembers.every(isObjectId)) {
    throw new HttpError('members must be an array of valid user IDs', 400);
  }
  const members = [...new Set(submittedMembers)];
  const existingMembers = await User.find({ _id: { $in: members } }).select('_id').lean();
  if (existingMembers.length !== members.length) {
    throw new HttpError('One or more team members do not exist', 404);
  }

  return Team.create({ name, mascot, members });
}

export async function getLeaderboard() {
  const [teams, pointTotals] = await Promise.all([
    Team.find().lean(),
    Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const totalsByTeam = new Map(pointTotals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  return teams
    .map((team) => ({ teamName: team.name, totalPoints: totalsByTeam.get(team._id.toString()) ?? 0 }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw new HttpError('No user was found for that email address', 404);

  const [recentActivity, workouts] = await Promise.all([
    Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).select('type').lean(),
    Workout.find().lean(),
  ]);
  const goal = user.fitnessGoal.trim();
  const recentFocus = recentActivity ? activityFocus(recentActivity.type) : '';
  const targetFocus = workouts.some((workout) => workout.focus.toLowerCase() === goal.toLowerCase())
    ? goal
    : recentFocus;

  return workouts
    .map((workout) => {
      const matchesGoal = workout.focus.toLowerCase() === goal.toLowerCase();
      const matchesRecentActivity = recentFocus.length > 0 && workout.focus.toLowerCase() === recentFocus.toLowerCase();
      const reason = matchesGoal
        ? `Recommended for your ${goal} fitness goal.`
        : matchesRecentActivity
          ? `Recommended based on your recent ${recentActivity?.type} activity.`
          : `A ${workout.focus} option to broaden your routine.`;
      return { ...workout, reason };
    })
    .sort((left, right) => {
      const leftMatches = left.focus.toLowerCase() === targetFocus.toLowerCase();
      const rightMatches = right.focus.toLowerCase() === targetFocus.toLowerCase();
      return Number(rightMatches) - Number(leftMatches) || left.title.localeCompare(right.title);
    });
}

export { User };
