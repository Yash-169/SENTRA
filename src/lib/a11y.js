// Accessibility settings, screen-reader announcements and text-to-speech.
import { useSyncExternalStore } from 'react'

const KEY = 'saferoute.a11y'
const SIZES = { sm: '14px', md: '16px', lg: '18px' }
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} } }
const prefersReduced = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

let state = { text: 'md', contrast: false, motion: prefersReduced, stepFree: false, ...read() }
const subs = new Set()
const subscribe = (f) => { subs.add(f); return () => subs.delete(f) }

function apply() {
  const h = document.documentElement
  h.style.fontSize = SIZES[state.text] || SIZES.md
  h.classList.toggle('hc', !!state.contrast)
  h.classList.toggle('rm', !!state.motion)
}
apply()

export const useA11y = () => useSyncExternalStore(subscribe, () => state)
export const getA11y = () => state
export function setA11y(patch) {
  state = { ...state, ...patch }
  localStorage.setItem(KEY, JSON.stringify(state))
  apply()
  subs.forEach((f) => f())
}

// Polite live-region announcer. Clearing first makes repeated messages re-announce.
let message = ''
const msgSubs = new Set()
const emit = () => msgSubs.forEach((f) => f())
export function announce(text) {
  message = ''
  emit()
  setTimeout(() => { message = text; emit() }, 60)
}
export const useAnnouncement = () =>
  useSyncExternalStore((f) => { msgSubs.add(f); return () => msgSubs.delete(f) }, () => message)

// Web Speech. Hindi and Marathi need a matching system voice; otherwise the browser default is used.
const LOCALES = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN' }
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window
export function speak(text, lang, onEnd) {
  if (!canSpeak()) return false
  const s = window.speechSynthesis
  s.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = LOCALES[lang] || 'en-IN'
  const voices = s.getVoices()
  const voice = voices.find((v) => v.lang === u.lang) || voices.find((v) => v.lang?.startsWith(u.lang.slice(0, 2)))
  if (voice) u.voice = voice
  u.rate = 0.95
  u.onend = () => onEnd?.()
  u.onerror = () => onEnd?.()
  s.speak(u)
  return true
}
export const stopSpeaking = () => { if (canSpeak()) window.speechSynthesis.cancel() }
