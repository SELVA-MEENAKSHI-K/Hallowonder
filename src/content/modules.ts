export interface ModuleInfo {
  id: string;
  number: string;
  path: string;
  name: string;
  emoji: string;
  blurb: string;
  from: string;
  to: string;
  ink: string; // dark text colour that passes contrast on the light card tint
  portalColor: string;
}

export const MODULES: ModuleInfo[] = [
  { id: 'happyhaunts', number: '02', path: '/happyhaunts', name: 'HappyHaunts', emoji: '👻', blurb: 'Make friendly ghosts, pumpkin pals and magical creatures. Give them names, costumes and a wave.', from: '#8fe3c0', to: '#ffb3d1', ink: '#0f4a3a', portalColor: '#8fe3c0' },
  { id: 'families', number: '03', path: '/families', name: 'PumpkinFamilies', emoji: '🏡', blurb: 'Build an imaginary family, grow a family tree and give everyone a cosy home.', from: '#ffb35c', to: '#ffe3b0', ink: '#6a3200', portalColor: '#ff8a1f' },
  { id: 'dreamland', number: '04', path: '/dreamland', name: 'Dreamland Explorer', emoji: '🌍', blurb: 'Visit five dreamy lands and spin the WonderMap globe to discover real celebrations around the world.', from: '#8ecbff', to: '#b9a4ff', ink: '#1b2f6b', portalColor: '#6cc4ff' },
  { id: 'kindness', number: '05', path: '/kindness', name: 'Kindness Carnival', emoji: '💛', blurb: 'Gentle activities for sharing, caring and friendship. Light a lantern for every kind deed.', from: '#ffb3d1', to: '#ffd24a', ink: '#7a1d4b', portalColor: '#ffb3d1' },
  { id: 'studio', number: '06', path: '/studio', name: 'Imagination Studio', emoji: '🎨', blurb: 'Design pumpkins, costumes and magical houses. Keep them in your own gallery.', from: '#b9a4ff', to: '#8fe3c0', ink: '#352080', portalColor: '#b9a4ff' },
  { id: 'memory', number: '07', path: '/memory', name: 'Memory Garden', emoji: '🌻', blurb: 'Plant happy memories and watch a magical garden grow. Only you can see it.', from: '#8fe3c0', to: '#ffe58a', ink: '#14502f', portalColor: '#8fe3c0' },
  { id: 'wonderfest', number: '08', path: '/wonderfest', name: 'WonderFest', emoji: '🎪', blurb: 'A glowing festival of costumes, pumpkins, performances and celebrations from around the world.', from: '#ff9bd8', to: '#ff8a1f', ink: '#6b1450', portalColor: '#ff7bd0' },
];

export const WONDERWORLD: ModuleInfo = {
  id: 'wonderworld', number: '01', path: '/world', name: 'WonderWorld', emoji: '🌟',
  blurb: 'The glowing gateway to every module and to celebrations around the world.',
  from: '#b9a4ff', to: '#ffd24a', ink: '#2a1b5e', portalColor: '#ffd24a',
};

export const MODULE_BY_ID: Record<string, ModuleInfo> = Object.fromEntries([WONDERWORLD, ...MODULES].map((m) => [m.id, m]));
