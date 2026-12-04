import { useEffect, useRef, useState } from 'react'
import { useStore, AREAS, ORDER } from '../store.js'
import { audio } from '../audio/engine.js'
import { LYRICS } from '../audio/songs.js'

function Lyrics() {
  const box = useRef(), [line, setLine] = useState(0)
  useEffect(() => {
    let id
    const loop = () => {
      const b = audio.beat() % 64, li = Math.floor(b / 8)
      setLine(li)
      box.current?.querySelectorAll('[data-at]').forEach(el => el.classList.toggle('on', b >= +el.dataset.at))
      id = requestAnimationFrame(loop)
    }
    loop(); return () => cancelAnimationFrame(id)
  }, [])
  return <div className="lyrics" ref={box} aria-label="Song lyrics">
    <p key={line}>{LYRICS[line].map((n, i) => <span key={i} data-at={line * 8 + n.at} className={n.s.endsWith('-') ? 'join' : ''}>{n.s.replace(/-$/, '')}</span>)}</p>
    <p className="next">{LYRICS[(line + 1) % 8].map(n => n.s.endsWith('-') ? n.s.slice(0, -1) : n.s + ' ').join('')}</p>
  </div>
}

const Sound = ({ off }) => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" />{off ? <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /> : <path d="M15.5 8.5a5 5 0 010 7M18 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}</svg>

export default function HUD() {
  const { started, area, tour, muted, ended, run, enter, go, startTour, stopTour, toggleMute } = useStore()
  useEffect(() => {
    const k = e => { if (!useStore.getState().started || e.ctrlKey || e.metaKey) return; const n = +e.key; if (n >= 1 && n <= 5) go(ORDER[n - 1]); if (e.key.toLowerCase() === 'm') toggleMute() }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [])
  const a = AREAS[area]
  if (!started) return <div className="intro">
    <div className="intro-inner">
      <h1 aria-label="HappyHaunts">{'HappyHaunts'.split('').map((c, i) => <span key={i} style={{ animationDelay: `${i * -0.17}s` }}>{c}</span>)}</h1>
      <p>Where every little monster comes to dance, sing and celebrate!</p>
      <div className="cta">
        <button className="primary" onClick={() => enter(false)}>Enter the festival</button>
        <button onClick={() => enter(true)}>Watch the whole night</button>
      </div>
      <small>Best with sound on</small>
    </div>
  </div>
  return <div className="hud" style={{ '--hue': a.color }}>
    <header>
      <b>HappyHaunts</b>
      <div>
        <button className="pill" onClick={tour ? stopTour : startTour}>{tour ? 'Stop tour' : 'Play the whole night'}</button>
        <button className="pill icon" onClick={toggleMute} aria-label={muted ? 'Turn sound on' : 'Turn sound off'}><Sound off={muted} /></button>
      </div>
    </header>
    {!(ended && area === 'finale') && <div className="title" key={run}><h2>{a.name}</h2>{a.hint && <p>{a.hint}</p>}</div>}
    {(area === 'singing' || (area === 'finale' && !ended)) && <Lyrics />}
    {ended && area === 'finale' && <div className="ending">
      <h2>HappyHaunts</h2>
      <p>Where every little monster comes to dance, sing and celebrate!</p>
      <p className="sub">Halloween is brighter with friends.</p>
      <button className="primary" onClick={startTour}>Celebrate again</button>
    </div>}
    <nav aria-label="Festival areas">
      {ORDER.map(id => <button key={id} style={{ '--c': AREAS[id].color }} aria-current={area === id} onClick={() => go(id)}><i /><span>{AREAS[id].short}</span></button>)}
    </nav>
  </div>
}
