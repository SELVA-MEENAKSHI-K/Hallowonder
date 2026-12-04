import { create } from 'zustand'
import { audio } from './audio/engine.js'

export const AREAS = {
  arrival:  { name: 'HappyHaunts', song: 'arrival', color: '#ffb347', hint: '' },
  festival: { name: 'Magical Music Festival', short: 'Festival', song: 'festival', color: '#ff7a2f', hint: 'Tap any creature to make it twirl. Drag to look around.' },
  dance:    { name: 'Monster Dance Party', short: 'Dance Party', song: 'dance', color: '#ff4fa3', hint: 'Tap the floor to send a colour wave. Tap a dancer for a twirl.' },
  singing:  { name: 'Halloween Singing Show', short: 'Singing Show', song: 'singing', color: '#58d6ff', hint: 'Sing along. Tap a singer for a bow and a twirl.' },
  garden:   { name: 'Magical Music Garden', short: 'Music Garden', song: 'garden', color: '#7dffb0', hint: 'Tap the bells, mushrooms and crystals to play them. Keys A to L work too.' },
  finale:   { name: 'Grand Halloween Celebration', short: 'Grand Finale', song: 'finale', color: '#ffd84f', hint: '' }
}
export const ORDER = ['festival', 'dance', 'singing', 'garden', 'finale']
const TOUR_BARS = { festival: 16, dance: 16, singing: 16, garden: 10 }

export const useStore = create((set, get) => ({
  started: false, area: 'arrival', tour: false, muted: false, ended: false, run: 0,
  enter(tour = false) {
    audio.init(); set({ started: true, tour }); get().go('festival', true)
  },
  go(area, keepTour = false) {
    audio.play(AREAS[area].song)
    set(s => ({ area, ended: false, run: s.run + 1, tour: keepTour ? s.tour : false }))
  },
  startTour() { set({ tour: true }); get().go('festival', true) },
  stopTour() { set({ tour: false }) },
  toggleMute() { const m = !get().muted; audio.setMuted(m); set({ muted: m }) },
  setEnded(v) { set({ ended: v }) },
  tickTour() {
    const { tour, area } = get()
    if (!tour || !TOUR_BARS[area]) return
    if (audio.beat() >= TOUR_BARS[area] * 4) get().go(ORDER[ORDER.indexOf(area) + 1], true)
  }
}))
