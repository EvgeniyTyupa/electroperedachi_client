import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/router'
import { useIntl } from 'react-intl'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { v4 as uuidv4 } from 'uuid'
import { eventApi, userApi } from '../../../../api/api'
import LoyaltyCheckout from '../../../Common/LoyaltyCheckout'
import { getFbCookies } from '../../../../utils/getFbCookies'
import useNavLinks from '../../../../hooks/useNavLinks'
import useSocialLinks from '../../../../hooks/useSocialLinks'
import { getTicketTypes, getCartTotals } from '../NeedForSpeed/needForSpeedPricing'
import { trackAddToCart, trackCheckout } from '../NeedForSpeed/needForSpeedTracking'
import s from './TechnoFashionII.module.css'

const media = '/images/techno-fashion-ii'
const socialNames = ['Facebook', 'Instagram', 'SoundCloud', 'YouTube', 'Telegram']
export default function TechnoFashionII({ event, serverNow }) {
 const router = useRouter(), intl = useIntl(), en = router.locale === 'en'
 const t = (ua, english) => en ? english : ua
 const nav = useNavLinks(), socials = useSocialLinks()
 const [now, setNow] = useState(serverNow), [quantities, setQuantities] = useState({}), [submitting, setSubmitting] = useState(false), [submitError, setSubmitError] = useState('')
 const [playing, setPlaying] = useState(false), [points, setPoints] = useState(0), [quote, setQuote] = useState(null)
 const lock = useRef(false), video = useRef(null), formRef = useRef(null), cartTracked = useRef(false)
 const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm()
 const types = useMemo(() => getTicketTypes(event, now), [event, now])
 const tickets = useMemo(() => types.flatMap((type, index) => { const count = quantities[type._id] ?? (index === 0 ? 1 : 0); return count ? [{ _id: type._id, price: type.unitPrice, count }] : [] }), [types, quantities])
 const totals = useMemo(() => getCartTotals(tickets, event.is_multi_buy), [tickets, event.is_multi_buy])
 const payable = quote && !quote.pending ? quote.payableKopecks / 100 : totals.total
 const email = watch('email') || ''
 const money = value => `${Number(value).toLocaleString(en ? 'en-GB' : 'uk-UA', { maximumFractionDigits: 2 })} ₴`
 const day = event.dates?.[0]?.date
 const date = day ? new Date(day) : null
 const monthDay = date ? new Intl.DateTimeFormat('uk-UA', { timeZone: 'Europe/Kyiv', day: '2-digit', month: '2-digit' }).format(date) : ''
 const dateLabel = date ? new Intl.DateTimeFormat(en ? 'en-GB' : 'uk-UA', { timeZone: 'Europe/Kyiv', day: 'numeric', month: 'long', year: 'numeric' }).format(date).replace(/\s*р\.$/, '') : ''
 useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(timer) }, [])
 useEffect(() => {
  if (!formRef.current || !window.IntersectionObserver) return
  const observer = new IntersectionObserver(([entry]) => { if (entry.isIntersecting && !cartTracked.current) { cartTracked.current = true; trackAddToCart() } }, { threshold: .15 })
  observer.observe(formRef.current); return () => observer.disconnect()
 }, [])
 const change = (type, delta) => { const current = tickets.find(item => item._id === type._id)?.count || 0; setQuantities(values => ({ ...values, [type._id]: Math.max(0, Math.min(20, current + delta)) })); setSubmitError('') }
 const scroll = e => { const anchor = e.target.closest('a[href^="#"]'); if (!anchor) return; const target = e.currentTarget.querySelector(anchor.getAttribute('href')); if (target) { e.preventDefault(); target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) } }
 const toggleVideo = async () => { if (!video.current) return; if (!video.current.paused) video.current.pause(); else { try { await video.current.play() } catch { setPlaying(false) } } }
 async function onSubmit(data) {
  if (lock.current || quote?.pending || !tickets.length || payable <= 0) return
  lock.current = true; setSubmitting(true); setSubmitError('')
  try {
   const { fbp, fbc } = getFbCookies(), eventId = uuidv4()
   const phone = data.phone.replace(/\D/g, '').replace(/^380/, '0')
   const response = await userApi.add({ phone, email: data.email.trim(), ticketCart: tickets, points, eventId: event._id, promo: typeof router.query.promo === 'string' ? router.query.promo : '', promocode: '', fbp, fbc, ua: navigator.userAgent, event_id: eventId })
   if (!response?.url) throw new Error('Payment URL missing')
   const url = new URL(response.url, window.location.origin)
   if (url.protocol !== 'https:' || (url.hostname !== 'www.liqpay.ua' && url.hostname !== 'liqpay.ua' && url.origin !== window.location.origin)) throw new Error('Invalid payment URL')
   const tasks = [trackCheckout({ eventId, total: payable, count: totals.count, email: data.email.trim(), phone, fbp, fbc })]
   if (event.google_table_id) tasks.push(Promise.resolve().then(() => eventApi.saveDataToGoogleSheet({ date: new Date().toISOString(), email: data.email.trim(), phone, totalPrice: '', userURL: router.asPath }, event.google_table_id, 'sheet1')))
   let timer
   try { await Promise.race([Promise.allSettled(tasks), new Promise(resolve => { timer = setTimeout(resolve, 1200) })]) } finally { clearTimeout(timer) }
   window.location.assign(url.href)
  } catch (error) {
   setSubmitError(error.response?.status === 400 ? t('Не вдалося оформити замовлення. Перевір дані та онови сторінку — ціна або доступність квитків могла змінитися.', 'Could not create your order. Check your details and refresh the page; ticket prices or availability may have changed.') : t('Не вдалося перейти до оплати. Спробуй ще раз.', 'Could not open payment. Please try again.'))
   lock.current = false; setSubmitting(false)
  }
 }
 return <div className={s.landing} onClick={scroll}>
  <header className={s.header}><Link className={s.brand} href="/">electroperedachi</Link><span className={s['header-note']}>TECHNO MEETS THE CATWALK</span><nav aria-label={t('Навігація', 'Navigation')}><a href="#tickets">{t('Квитки', 'Tickets')}</a><Link href={router.asPath} locale={en ? 'ua' : 'en'} aria-label={t('Switch to English', 'Перемкнути українською')}>{en ? 'UA' : 'EN'}</Link></nav></header>
  <section className={s.hero} id="tf-top" aria-labelledby="tf-title">
   <div className={s['hero-photo']}><img src={`${media}/hero.jpg`} alt={t('Глянцева маска у чорно-білому тизері Techno Fashion', 'A glossy mask in the black-and-white Techno Fashion teaser')} width="1080" height="950" fetchpriority="high" /></div>
   <div className={s.issue}><span>ELECTROPEREDACHI PRESENTS</span><span>{t('ДРУГА ГЛАВА', 'THE SECOND CHAPTER')}</span></div>
   <div className={s.masthead}><div className={s.techno}>TECHNO</div><h1 id="tf-title">FASHION <em>II</em></h1></div>
   <div className={s['hero-bottom']}><div className={s['hero-copy']}><p className={s.small}>{t('ТАНЦПОЛ СТАЄ ПОДІУМОМ.', 'THE DANCEFLOOR BECOMES A CATWALK.')}</p><p className={s['hero-description']}>{t('Подія, де твій образ\nговорить так само голосно, як музика.', 'An event where your look\nspeaks as loudly as the music.')}</p><a className={s['hero-buy']} href="#tickets">{t('Купити квиток', 'Buy a ticket')}</a></div><div className={s.date}><span className={s['date-label']}>{dateLabel.toLocaleUpperCase(en ? 'en-GB' : 'uk-UA')}</span><span>{monthDay}</span></div></div>
   <div className={s['hero-caption']}><span>TECHNO / FASHION / SELF-EXPRESSION</span><span>{en ? event.city_en || event.city : event.city}</span></div>
  </section>
  <div className={s.ribbon} aria-hidden="true"><span>COME AS YOU ARE. DRESS AS YOU FEEL.</span><span>COME AS YOU ARE. DRESS AS YOU FEEL.</span></div>
  <section className={s.manifesto} id="manifesto" aria-labelledby="tf-manifesto-title"><div className={s['manifesto-top']}><span className={s.small}>{t('НА ПЕРЕТИНІ МУЗИКИ ТА МОДИ', 'WHERE MUSIC MEETS FASHION')}</span><span className={s.small}>TECHNO FASHION II</span></div><div className={s.editorial}><div className={s['editorial-copy']}><h2 id="tf-manifesto-title">{t('Твій образ.', 'Your look.')}<br />{t('Твій ритм.', 'Your rhythm.')}<br /><i>{t('Твій вихід.', 'Your moment.')}</i></h2><p>{t('Глянець. Контраст. Силуети в русі. Техно, що стирає межу між подіумом і танцполом.', 'Gloss. Contrast. Silhouettes in motion. Techno that blurs the line between the catwalk and the dancefloor.')}</p><p className={s.freedom}>{t('Свобода бути. Сміливість виглядати.', 'The freedom to be. The courage to be seen.')}</p><div className={s['texture-label']}>BLACK. WHITE. <span>RED.</span><br />MAKE YOUR ENTRANCE.</div></div><figure className={s.runway}><video ref={video} muted loop playsInline preload="none" poster={`${media}/runway.jpg`} aria-label={t('Атмосфера подіуму Techno Fashion', 'The Techno Fashion catwalk')} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}><source src={`${media}/runway.mp4`} type="video/mp4" /></video><button className={s['video-control']} type="button" onClick={toggleVideo} aria-pressed={playing} aria-label={playing ? t('Призупинити відео', 'Pause video') : t('Запустити відео', 'Play video')}><span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span><span>{t('АТМОСФЕРА', 'THE ATMOSPHERE')}</span></button><figcaption><span>THE FLOOR IS YOURS.</span><span>{monthDay}</span></figcaption></figure></div></section>
  <section className={s['ticket-section']} id="tickets" ref={formRef} aria-labelledby="tf-ticket-heading">

   {!types.length ? <p role="status">{t('Зараз немає квитків у продажу. Онови сторінку або стеж за анонсами.', 'No tickets are currently on sale. Refresh the page or follow our announcements.')}</p> : <form className={s['purchase-form']} onSubmit={handleSubmit(onSubmit)} noValidate aria-busy={submitting}><fieldset disabled={submitting}>
    <div className={s['purchase-heading']}><span id="tf-ticket-heading">{t('КУПИТИ КВИТОК', 'BUY A TICKET')}</span><span>TECHNO FASHION II</span></div><p className={s['ticket-footnote']}>{t('Квиток надійде на вказану пошту після оплати. Вхід — для гостей від 18 років.', 'Your ticket will be emailed after payment. Admission is for guests aged 18 and over.')}</p>
    {types.map(type => <div className={s['ticket-line']} key={type._id}><div><span className={s['ticket-name']}>{en ? type.name_en || type.name : type.name}</span><span className={s['unit-price']}>{money(type.unitPrice)} {t('/ квиток', '/ ticket')}</span></div><div className={s.quantity} role="group" aria-label={`${t('Кількість', 'Quantity')}: ${type.name}`}><button type="button" onClick={() => change(type, -1)} disabled={!tickets.find(item => item._id === type._id)?.count || submitting} aria-label={`${t('Менше', 'Fewer')}: ${type.name}`}>−</button><output aria-live="polite">{tickets.find(item => item._id === type._id)?.count || 0}</output><button type="button" onClick={() => change(type, 1)} disabled={totals.count >= 20 || submitting} aria-label={`${t('Більше', 'More')}: ${type.name}`}>+</button></div></div>)}
    <p className={s['group-hint']}>{event.is_multi_buy ? t('2 квитки −10%, 3 −15%, від 4 −20%.', '2 tickets −10%, 3 −15%, 4 or more −20%.') : t('Від 5 квитків — знижка 15%.', '15% off when buying 5 or more tickets.')}</p>
    <div className={s['form-total']} aria-live="polite"><span>{t('До сплати', 'Total')}</span><strong>{money(payable)}</strong></div>
    <div className={s['form-fields']}><label htmlFor="tf-phone">{t('ТЕЛЕФОН', 'PHONE')}</label><input id="tf-phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="+380" aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'tf-phone-error' : undefined} {...register('phone', { required: t('Вкажи номер телефону.', 'Enter your phone number.'), validate: value => /^(?:380|0)\d{9}$/.test(value.replace(/\D/g, '')) || t('Формат: 0XXXXXXXXX або +380XXXXXXXXX.', 'Use 0XXXXXXXXX or +380XXXXXXXXX.') })} />{errors.phone && <p className={s['field-error']} id="tf-phone-error" role="alert">{errors.phone.message}</p>}<label htmlFor="tf-email">EMAIL</label><input id="tf-email" type="email" autoComplete="email" inputMode="email" placeholder="you@mail.com" aria-invalid={!!errors.email} aria-describedby={errors.email ? 'tf-email-error' : undefined} {...register('email', { required: t('Вкажи email.', 'Enter your email.'), pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: t('Перевір адресу email.', 'Check your email address.') } })} />{errors.email && <p className={s['field-error']} id="tf-email-error" role="alert">{errors.email.message}</p>}<p className={s['passport-hint']}>{t('На цю пошту також буде доступний твій паспорт із квитком та енергією.', 'This email also gives you access to your passport, ticket and energy.')}</p></div>
    <LoyaltyCheckout eventId={event._id} ticketCart={tickets} points={points} onChange={setPoints} email={email} onEmailChange={value => setValue('email', value, { shouldValidate: true })} onQuoteChange={setQuote} />
    <label className={s.consent}><input type="checkbox" {...register('terms', { required: true })} /><span>{t('Погоджуюсь з', 'I agree to the')} <Link href="/terms-of-use" target="_blank">{t('умовами користування', 'terms of use')}</Link> {t('та', 'and')} <Link href="/privacy-policy" target="_blank">{t('політикою конфіденційності', 'privacy policy')}</Link>.</span></label><label className={s.consent}><input type="checkbox" {...register('rules', { required: true })} /><span>{t('Погоджуюсь з', 'I agree to the')} <a href="/Terms_and_rules_at_electroperedachi_events.pdf" target="_blank" rel="noopener noreferrer">{t('правилами заходів electroperedachi', 'electroperedachi event rules')}</a>.</span></label>{(errors.terms || errors.rules) && <p className={s['field-error']} role="alert">{t('Підтверди згоду з умовами та правилами заходу.', 'Please agree to the terms and event rules.')}</p>}
    {submitError && <p className={s['field-error']} role="alert">{submitError}</p>}<button className={s['purchase-button']} type="submit" disabled={submitting || quote?.pending || !tickets.length || payable <= 0}><span>{submitting ? t('Переходимо до оплати…', 'Opening payment…') : t('До оплати', 'Proceed to payment')}</span><span>{money(payable)}</span></button>
   </fieldset></form>}
  </section>
  <footer className={s.footer}><Link className={s.brand} href="/">electroperedachi</Link><nav className={s['footer-nav']} aria-label={t('Навігація сайтом', 'Site navigation')}>{nav.map(item => <Link href={item.href} key={item.href}>{item.text}</Link>)}</nav><div className={s['footer-socials']}>{socials.map((item, index) => <a href={item.url} key={item.url} target="_blank" rel="noopener noreferrer" aria-label={socialNames[index]}>{item.icon}<span>{socialNames[index]}</span></a>)}</div><div className={s['footer-bottom']}><a href="mailto:electroperedachi@gmail.com">electroperedachi@gmail.com</a><div><Link href="/terms-of-use">{intl.formatMessage({ id: 'footer.terms' })}</Link><Link href="/privacy-policy">{intl.formatMessage({ id: 'footer.privacy' })}</Link></div><span>TECHNO FASHION II / {monthDay}</span></div></footer>
 </div>
}
