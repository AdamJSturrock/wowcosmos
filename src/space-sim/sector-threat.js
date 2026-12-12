const SECTOR_THREATS = [
  {
    level: 1, name: 'Patrolled',
    briefing: 'Scout wings stay near their patrol routes.',
    detectionRange: 850, pursuitRange: 1400, fireRange: 480,
    fireInterval: 1.2, aimLead: 0, missileInterval: 1.25, attackRun: 0,
  },
  {
    level: 2, name: 'Contested',
    briefing: 'Skiffs patrol the debris fields. Watch for corvette missile locks.',
    detectionRange: 1150, pursuitRange: 2000, fireRange: 560,
    fireInterval: 1, aimLead: 0.25, missileInterval: 1, attackRun: 0,
  },
  {
    level: 3, name: 'Frontier',
    briefing: 'Patrols pursue farther and lead their shots. Change direction under fire.',
    detectionRange: 1450, pursuitRange: 2600, fireRange: 620,
    fireInterval: 0.9, aimLead: 0.5, missileInterval: 0.88, attackRun: 0,
  },
  {
    level: 4, name: 'Warfront',
    briefing: 'Interceptors attack in pairs. Break away before the second ship closes in.',
    detectionRange: 1900, pursuitRange: 3400, fireRange: 700,
    fireInterval: 0.7, aimLead: 0.8, missileInterval: 0.76, attackRun: 4.5,
    turnBoost: 1.25, breakRange: 90,
  },
  {
    level: 5, name: 'Lethal',
    briefing: 'Expect wide patrols, quick attack runs, and more frequent missile locks.',
    detectionRange: 2250, pursuitRange: 4100, fireRange: 760,
    fireInterval: 0.6, aimLead: 0.95, missileInterval: 0.62, attackRun: 3.5,
    turnBoost: 1.45, breakRange: 80,
  },
];

export function getSectorThreat(level) {
  return SECTOR_THREATS[level - 1] ?? SECTOR_THREATS[0];
}
