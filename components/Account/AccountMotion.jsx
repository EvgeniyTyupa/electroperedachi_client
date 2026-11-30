import { useEffect, useRef, useState } from 'react'
import s from '../../styles/Passport.module.css'

// Per-tab memory only: returning to a screen does not replay its entrance.
const visited = new Set()
const counted = new Set()
const reduceQuery = '(prefers-reduced-motion: reduce)'

export function useAccountEntrance(scope, enabled = true) {
    const ref = useRef(null)
    const [motion, setMotion] = useState('settled')
    useEffect(() => {
        if (!enabled || !ref.current) return
        const preference = window.matchMedia(reduceQuery)
        if (visited.has(scope) || preference.matches) {
            visited.add(scope); setMotion('settled'); return
        }
        let observer, timer
        const finish = () => {
            observer?.disconnect()
            visited.add(scope)
            setMotion(preference.matches ? 'settled' : 'play')
            timer = setTimeout(() => setMotion('settled'), 1800)
        }
        const change = () => { if (preference.matches) { clearTimeout(timer); observer?.disconnect(); visited.add(scope); setMotion('settled') } }
        setMotion('pending')
        if ('IntersectionObserver' in window) {
            observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) finish() }, { threshold: .15 })
            observer.observe(ref.current)
        } else finish()
        preference.addEventListener('change', change)
        return () => { observer?.disconnect(); clearTimeout(timer); preference.removeEventListener('change', change) }
    }, [scope, enabled])
    return { ref, 'data-motion': motion }
}

export function AnimatedNumber({ value, format, scope, duration = 1200 }) {
    const [display, setDisplay] = useState(value)
    const current = useRef(value)
    const previousScope = useRef(null)
    const initialAnimation = useRef(false)
    useEffect(() => {
        if (value === null) return
        const preference = window.matchMedia(reduceQuery)
        const firstMount = previousScope.current !== scope
        if (firstMount) initialAnimation.current = !counted.has(scope)
        const firstVisit = initialAnimation.current
        previousScope.current = scope
        counted.add(scope)
        let frame
        const finish = () => { cancelAnimationFrame(frame); initialAnimation.current = false; current.current = value; setDisplay(value) }
        if (preference.matches || (firstMount && !firstVisit)) { finish(); return }
        const from = firstMount && firstVisit ? 0 : current.current
        const length = firstVisit ? duration : 300
        const started = performance.now()
        current.current = from; setDisplay(from)
        const tick = now => {
            const progress = Math.min(1, (now - started) / length)
            const next = Math.round(from + (value - from) * (1 - Math.pow(1 - progress, 3)))
            current.current = next; setDisplay(next)
            if (progress < 1) frame = requestAnimationFrame(tick)
            else initialAnimation.current = false
        }
        if (from !== value) frame = requestAnimationFrame(tick)
        const change = () => { if (preference.matches) finish() }
        preference.addEventListener('change', change)
        return () => { cancelAnimationFrame(frame); preference.removeEventListener('change', change) }
    }, [value, scope, duration])
    if (value === null) return <>—</>
    return <span className={s.ticker} data-motion-value={value}><span aria-hidden="true">{format(display)}</span><span className={s.srOnly}>{format(value)}</span></span>
}

export function EnergyBars({ events, format, scope, label }) {
    const entrance = useAccountEntrance(scope, !!events?.length)
    if (!events?.length) return null
    const max = Math.max(1, ...events.map(event => event.energy))
    return <div {...entrance} className={s.bars} role="img" aria-label={label}>{events.map((event, index) => <div key={event.id}><small>{format(event.energy)}</small><span style={{ height: `${Math.max(3, event.energy / max * 120)}px`, '--i': index }} /><p>{event.title}</p></div>)}</div>
}
