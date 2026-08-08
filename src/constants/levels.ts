import { Level } from '../types';
import { Colors } from './theme';

export const LEVELS: Level[] = [
  {
    level: 1,
    title: 'Money Starter',
    minPoints: 0,
    maxPoints: 199,
    color: Colors.textMuted,
    emoji: '🌱',
  },
  {
    level: 2,
    title: 'Money Planner',
    minPoints: 200,
    maxPoints: 599,
    color: Colors.accent,
    emoji: '📋',
  },
  {
    level: 3,
    title: 'Budget Builder',
    minPoints: 600,
    maxPoints: 1299,
    color: Colors.primary,
    emoji: '🏗️',
  },
  {
    level: 4,
    title: 'Money Manager',
    minPoints: 1300,
    maxPoints: 2499,
    color: Colors.secondary,
    emoji: '💼',
  },
  {
    level: 5,
    title: 'Financial Strategist',
    minPoints: 2500,
    maxPoints: 4999,
    color: Colors.warning,
    emoji: '🧠',
  },
  {
    level: 6,
    title: 'Wealth Builder',
    minPoints: 5000,
    maxPoints: Infinity,
    color: Colors.gold,
    emoji: '👑',
  },
];

export function getLevelForPoints(points: number): Level {
  return LEVELS.find(l => points >= l.minPoints && points <= l.maxPoints) ?? LEVELS[LEVELS.length - 1];
}

export function getProgressToNextLevel(points: number): number {
  const current = getLevelForPoints(points);
  if (current.level === LEVELS.length) return 1;
  const range = current.maxPoints - current.minPoints;
  const progress = points - current.minPoints;
  return Math.min(progress / range, 1);
}
