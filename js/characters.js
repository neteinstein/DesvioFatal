// As 7 personagens da Grécia Antiga. Cada uma tem uma cor própria e uma peça.

export const CHARACTERS = [
  {
    id: 'teseu',
    name: 'Teseu',
    title: 'Príncipe de Atenas',
    piece: 'Elmo hoplita',
    color: '#c0392b',
    lore: 'Veio a Creta para matar o Minotauro e libertar os jovens atenienses.',
  },
  {
    id: 'ariadne',
    name: 'Ariadne',
    title: 'Princesa de Creta',
    piece: 'Novelo de fio',
    color: '#8e44ad',
    lore: 'Conhece os segredos do labirinto e nunca perde o fio à meada.',
  },
  {
    id: 'hercules',
    name: 'Hércules',
    title: 'Herói dos Doze Trabalhos',
    piece: 'Clava de oliveira',
    color: '#e67e22',
    lore: 'Já domou o Touro de Creta — agora quer conhecer o filho.',
  },
  {
    id: 'atena',
    name: 'Atena',
    title: 'Deusa da Sabedoria',
    piece: 'Coruja',
    color: '#2e86de',
    lore: 'Os olhos da sua coruja veem através da escuridão do labirinto.',
  },
  {
    id: 'perseu',
    name: 'Perseu',
    title: 'Matador da Górgona',
    piece: 'Escudo espelhado',
    color: '#27ae60',
    lore: 'O seu escudo polido reflete tudo o que se aproxima por trás.',
  },
  {
    id: 'icaro',
    name: 'Ícaro',
    title: 'Filho de Dédalo',
    piece: 'Asas de cera',
    color: '#17c3c3',
    lore: 'O pai construiu este labirinto. Ícaro quer sair dele — pelo centro.',
  },
  {
    id: 'odisseu',
    name: 'Odisseu',
    title: 'Rei de Ítaca',
    piece: 'Arco de Ítaca',
    color: '#d4ac0d',
    lore: 'Astuto como nenhum outro, já escapou a monstros bem piores.',
  },
];

// Paleta de cores que os jogadores podem escolher (cada cor só pode ser usada uma vez)
export const PALETTE = [
  '#c0392b', '#8e44ad', '#e67e22', '#2e86de', '#27ae60', '#17c3c3', '#d4ac0d',
  '#e84393', '#7f8c8d', '#f5f0e1', '#6d4c41', '#2c3e8f',
];

export const COLOR_NAMES = {
  '#c0392b': 'Carmesim', '#8e44ad': 'Púrpura de Tiro', '#e67e22': 'Ocre',
  '#2e86de': 'Azul Egeu', '#27ae60': 'Verde Oliva', '#17c3c3': 'Turquesa',
  '#d4ac0d': 'Ouro', '#e84393': 'Rosa', '#7f8c8d': 'Mármore Cinza',
  '#f5f0e1': 'Marfim', '#6d4c41': 'Terracota', '#2c3e8f': 'Lápis-lazúli',
};

// Ícones SVG (usados no ecrã de escolha)
export const ICONS = {
  teseu: `<svg viewBox="0 0 64 64"><path d="M14 38c0-14 8-24 18-24s18 10 18 24v10h-9V36h-6v14h-6V36h-6v12h-9z" fill="currentColor"/><path d="M20 14c4-8 20-8 24 0" stroke="currentColor" stroke-width="6" fill="none" stroke-linecap="round"/></svg>`,
  ariadne: `<svg viewBox="0 0 64 64"><circle cx="30" cy="34" r="16" fill="none" stroke="currentColor" stroke-width="4"/><path d="M16 28c8 6 20 6 28 0M15 38c9 5 21 5 30 0M24 19c-2 10-2 20 2 30M36 19c3 10 3 20-1 30" stroke="currentColor" stroke-width="3" fill="none"/><path d="M46 40c6 4 8 10 4 14" stroke="currentColor" stroke-width="3" fill="none"/></svg>`,
  hercules: `<svg viewBox="0 0 64 64"><path d="M28 58l2-36c0-8 4-14 8-14s8 6 6 14l-6 36z" fill="currentColor"/><circle cx="34" cy="16" r="2.5" fill="#000" opacity=".35"/><circle cx="40" cy="24" r="2.5" fill="#000" opacity=".35"/><circle cx="33" cy="30" r="2.5" fill="#000" opacity=".35"/></svg>`,
  atena: `<svg viewBox="0 0 64 64"><ellipse cx="32" cy="38" rx="16" ry="20" fill="currentColor"/><path d="M18 22l4-10 6 8M46 22l-4-10-6 8" fill="currentColor"/><circle cx="25" cy="30" r="6" fill="#fff"/><circle cx="39" cy="30" r="6" fill="#fff"/><circle cx="25" cy="30" r="3" fill="#111"/><circle cx="39" cy="30" r="3" fill="#111"/><path d="M30 36l2 5 2-5z" fill="#f1c40f"/></svg>`,
  perseu: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="currentColor"/><circle cx="32" cy="32" r="18" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3"/><circle cx="32" cy="32" r="5" fill="#fff" fill-opacity=".7"/></svg>`,
  icaro: `<svg viewBox="0 0 64 64"><path d="M32 40C24 26 12 22 4 24c6 4 8 8 8 12 6-2 12 0 20 4zM32 40c8-14 20-18 28-16-6 4-8 8-8 12-6-2-12 0-20 4z" fill="currentColor"/><path d="M8 30h10M10 34h8M56 30H46M54 34h-8" stroke="#000" stroke-opacity=".3" stroke-width="2"/></svg>`,
  odisseu: `<svg viewBox="0 0 64 64"><path d="M20 8c22 8 22 40 0 48" stroke="currentColor" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M20 8v48" stroke="currentColor" stroke-width="1.5"/><path d="M14 32h40" stroke="currentColor" stroke-width="3"/><path d="M54 32l-8-5v10z" fill="currentColor"/></svg>`,
};

export const MINOTAUR_ICON = `<svg viewBox="0 0 64 64"><path d="M8 14c4 10 12 12 16 12M56 14c-4 10-12 12-16 12" stroke="#ddd" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M20 24h24l4 16-8 14H24l-8-14z" fill="#222" stroke="#555"/><circle cx="26" cy="34" r="3" fill="#e74c3c"/><circle cx="38" cy="34" r="3" fill="#e74c3c"/><ellipse cx="32" cy="48" rx="7" ry="4" fill="#444"/></svg>`;
