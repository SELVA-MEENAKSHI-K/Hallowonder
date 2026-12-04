// every area faces the central plaza: local +z points toward (0,0,0)
export const LAYOUT = {
  festival: { pos: [0, 0, -30], rot: 0, r: 15, color: '#ff8a2a' },
  dance:    { pos: [-36, 0, -2], rot: Math.PI / 2, r: 13, color: '#ff4fa8' },
  singing:  { pos: [36, 0, -2], rot: -Math.PI / 2, r: 13, color: '#58d6ff' },
  garden:   { pos: [0, 0, 34], rot: Math.PI, r: 14, color: '#6dffac' }
}
