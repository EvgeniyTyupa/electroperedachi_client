// Match the passport API: modern multi-day dates take precedence over legacy date.
export function passportEventDates(event) {
    const valid = value => {
        if (value === null || value === undefined || value === '') return null
        const date = new Date(value)
        return Number.isFinite(+date) ? date : null
    }
    const dates = (Array.isArray(event?.dates) ? event.dates : []).map(day => valid(day?.date)).filter(Boolean)
    if (!dates.length) { const legacy = valid(event?.date); if (legacy) dates.push(legacy) }
    return dates.sort((a, b) => a - b)
}
export function passportEventPast(event, now = Date.now()) {
    const dates = passportEventDates(event)
    return dates.length > 0 && dates.every(date => +date + 86400000 < +now)
}
