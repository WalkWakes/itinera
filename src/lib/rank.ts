export const RANKS = [
  { name: 'Trainee', xp: 0 },
  { name: 'Junior Agent', xp: 500 },
  { name: 'Agent', xp: 1500 },
  { name: 'Senior Agent', xp: 3500 },
  { name: 'Expert Agent', xp: 7000 },
  { name: 'Master Agent', xp: 12000 },
  { name: 'Legendary Agent', xp: 20000 },
];

export function rankOf(xp: number) {
  let i = 0;
  while (i < RANKS.length - 1 && xp >= RANKS[i + 1].xp) i++;
  const next = RANKS[i + 1];
  return { level: i + 1, name: RANKS[i].name, xp, next: next?.xp ?? RANKS[i].xp, pct: next ? (xp - RANKS[i].xp) / (next.xp - RANKS[i].xp) : 1 };
}
