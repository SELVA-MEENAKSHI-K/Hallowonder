# HappyHaunts – The Magical Halloween Celebration
Where every little monster comes to dance, sing and celebrate!

Built with Three.js, React Three Fiber, Drei, postprocessing and Zustand.
Creatures and scenery are built in code. Music and singing are synthesised with the Web Audio API.

## Run
    npm install
    npm run dev       # local development
    npm run build     # single self-contained file in dist/index.html (deploy dist/ to Vercel, Netlify, etc.)

## Controls
Dock or keys 1-5: switch areas. M: mute. Drag: look around. Scroll or pinch: zoom.
Tap creatures, dance floor, garden instruments (garden keys A-L).

## Layout
    src/audio       music engine, songs and lyrics
    src/creatures   animated creature rig and dance moves
    src/world       sky, castle, forest, effects
    src/scenes      the five festival areas
    src/ui          overlay interface
