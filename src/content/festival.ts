export interface Performance {
  id: string;
  title: string;
  emoji: string;
  description: string;
  species: 'ghost' | 'pumpkin' | 'cat' | 'cloud' | 'bat' | 'dragon';
  move: 'float' | 'wave' | 'dance' | 'bounce';
  message: string;
}

export const PERFORMANCES: Performance[] = [
  { id: 'p-ghost-waltz', title: 'The Ghost Waltz', emoji: '👻', description: 'A trio of friendly ghosts glide in a gentle circle.', species: 'ghost', move: 'dance', message: 'Waltzing is easier when you have no feet. Everyone clap along!' },
  { id: 'p-pumpkin-band', title: 'Pumpkin Bounce Band', emoji: '🎃', description: 'Pumpkins bounce in time to a happy beat.', species: 'pumpkin', move: 'bounce', message: 'Boing, boing, boing! The beat goes on and on.' },
  { id: 'p-cloud-choir', title: 'Cloud Choir', emoji: '☁️', description: 'Fluffy clouds sing a rainy-day lullaby.', species: 'cloud', move: 'float', message: 'Hum along softly. Clouds love a quiet harmony.' },
  { id: 'p-cat-cape', title: 'Moon Cat Cape Show', emoji: '🐱', description: 'Moon cats show off their swishy capes.', species: 'cat', move: 'wave', message: 'Meow-velous! Capes make every day a little more brave.' },
  { id: 'p-dragon-glitter', title: 'Dragon Glitter Dance', emoji: '🐲', description: 'Baby dragons twirl and sneeze glitter.', species: 'dragon', move: 'dance', message: 'Glitter is just sunshine that fell on the floor.' },
];

export const FESTIVAL_MESSAGES = [
  'Tonight the whole world is glowing, and you are part of it!',
  'Lanterns up, hearts open. Welcome to WonderFest!',
  'Every costume here is a good one, and so is every smile.',
  'Different places, different celebrations, one big happy world.',
  'May your pumpkins be bright and your friends be near.',
  'Dance as slowly or as wildly as you like. All dances are welcome!',
  'Thank you for being kind today. The lanterns noticed.',
];

export const SEASONAL_ACTIVITIES = [
  { id: 'sa-lanterns', emoji: '🏮', title: 'Hang the festival lanterns', description: 'Tap the strings of lights to hang lanterns across the festival square.' },
  { id: 'sa-pumpkin', emoji: '🎃', title: 'Grow the festival pumpkin', description: 'Tap the pumpkin patch and watch the giant festival pumpkin grow.' },
  { id: 'sa-parade', emoji: '🎺', title: 'Join the parade', description: 'Send your characters and costumes down the parade route.' },
  { id: 'sa-wish', emoji: '🌠', title: 'Make a gentle wish', description: 'Choose a wish star and send it to the sky for everyone to enjoy.' },
];

export const WISH_STARS = ['A world full of friends', 'A garden full of flowers', 'Warm hugs for everyone', 'Kind words every day', 'Adventures that end with cocoa'];

export const FESTIVAL_DECORATIONS = [
  { id: 'd-bunting', emoji: '🎏', label: 'Bunting' },
  { id: 'd-lights', emoji: '💡', label: 'String lights' },
  { id: 'd-stars', emoji: '🌟', label: 'Hanging stars' },
  { id: 'd-balloons', emoji: '🎈', label: 'Balloons' },
  { id: 'd-flowers', emoji: '🌼', label: 'Flower arch' },
  { id: 'd-pumpkins', emoji: '🎃', label: 'Pumpkin stack' },
];
