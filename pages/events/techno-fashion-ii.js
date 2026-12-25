import Head from 'next/head'
import axios from 'axios'
import { baseURL } from '../../api/api'
import TechnoFashionII from '../../components/Pages/Events/TechnoFashionII/TechnoFashionII'

export default function TechnoFashionIIPage({ event, serverNow, locale }) {
 const description = locale === 'en' ? 'Techno Fashion II — April 17, 2027, Kyiv. Music meets fashion. Tickets and event details.' : 'Techno Fashion II — 17 квітня 2027, Київ. На перетині музики та моди. Квитки та інформація про подію.'
 const url = `https://electroperedachi.com${locale === 'en' ? '/en' : ''}/events/techno-fashion-ii`
 return <><Head><title>{event.title} | electroperedachi</title><meta name="description" content={description} /><link rel="canonical" href={url} key="canonical" /><meta property="og:title" content={`${event.title} | electroperedachi`} /><meta property="og:description" content={description} /><meta property="og:url" content={url} /><meta property="og:image" content="https://electroperedachi.com/images/techno-fashion-ii/hero.jpg" key="og:image" /><meta name="twitter:card" content="summary_large_image" /><meta name="theme-color" content="#0b0b0b" /></Head><TechnoFashionII event={event} serverNow={serverNow} /></>
}
export async function getServerSideProps({ locale, res }) {
 const { data } = await axios.get(`${baseURL}/events/techno-fashion-ii`, { timeout: 12000 })
 if (!data.event) return { notFound: true }
 const source = data.event
 const event = Object.fromEntries(['_id', 'title', 'title_code', 'dates', 'city', 'city_en', 'venue', 'price', 'is_multi_buy', 'google_table_id'].filter(key => source[key] !== undefined).map(key => [key, source[key]]))
 res.setHeader('Cache-Control', 'private, no-store')
 return { props: { event, serverNow: Date.now(), locale: locale || 'ua' } }
}
