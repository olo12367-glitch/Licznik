import type { Goal } from '../domain/types';
export const PRESETS: (Partial<Goal> & { name: string; icon: string; sub: string })[] = [
  { name: 'Bez papierosów', sub: 'Seria dni i zaoszczędzone pieniądze', icon: 'smoking-off', color: '#f0523d', kind: 'avoid', track: 'streak', view: 'streak' },
  { name: 'Bez słodyczy', sub: '30 kropek, nic się nie zeruje', icon: 'candy-off', color: '#f472b6', kind: 'avoid', track: 'streak', view: 'dots' },
  { name: 'Maks. 2 kawy dziennie', sub: 'Codziennie wpisujesz, ile było', icon: 'coffee', color: '#ff9f1c', kind: 'limit', track: 'limit', view: 'streak', target: 2, unit: 'szt.' },
  { name: 'Media społecznościowe', sub: 'Najwyżej godzina dziennie', icon: 'cellphone', color: '#3b9cff', kind: 'limit', track: 'phone', view: 'streak', target: 60, unit: 'min' },
  { name: 'Spacer', sub: '30 minut dziennie', icon: 'walk', color: '#22c55e', kind: 'do', track: 'target', view: 'streak', target: 30, unit: 'min' },
];
export const ICONS = 'smoking-off candy-off glass-mug-off coffee cellphone television-play gamepad-variant dumbbell walk run bike swim yoga meditation sleep water food-apple scale-bathroom pill book-open-variant school music brush broom heart account-heart dog piggy-bank briefcase leaf'.split(' ');
export const COLORS: [string, string][] = [['zielony', '#22c55e'], ['niebieski', '#3b9cff'], ['fioletowy', '#a36bff'], ['pomarańczowy', '#ff9f1c'], ['czerwony', '#f0523d'], ['różowy', '#f472b6']];
