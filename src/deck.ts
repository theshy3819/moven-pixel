/* MOVEN PIXEL AI 상품소개서 덱 — ai-portfolio 덱과 같은 규칙
   → · 스페이스 · 클릭 = 다음 단계(없으면 다음 장), ← · 화면 왼쪽 1/4 클릭 = 이전
   #n = n장부터, ?static = 연출 없이 끝 상태(인쇄·PDF), F = 전체 화면 */
import './deck.css'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { CustomEase } from 'gsap/CustomEase'

gsap.registerPlugin(SplitText, CustomEase)
CustomEase.create('snap', 'M0,0 C0.12,0.9 0.25,1 1,1')

const Q = new URLSearchParams(location.search)
const STATIC = Q.has('static')
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches
if (STATIC) document.documentElement.classList.add('static')
if (REDUCE) document.documentElement.classList.add('reduce')
const BASE = import.meta.env.BASE_URL

/* ---------- 0. 무대 맞추기 ---------- */
const stage = document.getElementById('stage')!
let SCALE = 1
function fit() {
  SCALE = Math.min(innerWidth / 1920, innerHeight / 1080)
  stage.style.transform = `translate(${(innerWidth - 1920 * SCALE) / 2}px,${(innerHeight - 1080 * SCALE) / 2}px) scale(${SCALE})`
}
addEventListener('resize', fit)
fit()

/* ---------- 1. 머리 크롬(로고 + 장 이름 + 쪽 번호) ---------- */
const slides = [...document.querySelectorAll<HTMLElement>('.slide')]
const N = slides.length
slides.forEach((s) => {
  if (!s.dataset.pg) return
  const dark = s.classList.contains('dark') || s.classList.contains('pic-l')
  s.insertAdjacentHTML(
    'afterbegin',
    `<header class="chrome"><div class="mark"><svg><use href="#${dark ? 'symw' : 'sym'}"/></svg><span class="en">MOVEN PIXEL AI</span><em>${s.dataset.chrome ?? ''}</em></div><div class="pg en">${s.dataset.pg} <i>/ ${String(N).padStart(2, '0')}</i></div></header>`,
  )
})

/* ---------- 2. FX 사전 (모두 '들어올 때'만) ---------- */
type Anim = gsap.core.Animation
const SLANT_IN = 'polygon(130% 0%, 160% 0%, 130% 100%, 100% 100%)'
const SLANT_FULL = 'polygon(-60% 0%, 100% 0%, 100% 100%, -120% 100%)'
const FX: Record<string, (el: HTMLElement) => Anim> = {
  none: (el) => gsap.set(el, { autoAlpha: 1 }),
  fade: (el) => gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8, ease: 'power2.out' }),
  rise: (el) => gsap.fromTo(el, { autoAlpha: 0, y: 50 }, { autoAlpha: 1, y: 0, duration: 1, ease: 'snap' }),
  slidein: (el) => gsap.fromTo(el, { autoAlpha: 0, x: 80 }, { autoAlpha: 1, x: 0, duration: 0.95, ease: 'snap' }),
  rows: (el) => {
    gsap.set(el, { autoAlpha: 1 })
    return gsap.fromTo(el.children, { autoAlpha: 0, x: -40 }, { autoAlpha: 1, x: 0, duration: 0.8, ease: 'snap', stagger: 0.07 })
  },
  // 단어마다 아래에서 올라온다 (줄 마스크 안에서)
  words: (el) => {
    gsap.set(el, { autoAlpha: 1 })
    const sp = SplitText.create(el, { type: 'words,lines', mask: 'lines', linesClass: 'ln-m' })
    return gsap.fromTo(sp.words, { yPercent: 105 }, { yPercent: 0, duration: 1, ease: 'snap', stagger: 0.045 })
  },
  // 글자마다 마스크 안에서 올라온다
  mask: (el) => {
    gsap.set(el, { autoAlpha: 1 })
    const sp = SplitText.create(el, { type: 'chars,lines', mask: 'lines', linesClass: 'ln-m' })
    return gsap.fromTo(sp.chars, { yPercent: 110 }, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.03 })
  },
  // 로고의 사선 모양으로 사진이 열린다
  wipe: (el) => {
    const img = el.querySelector('img')
    const t = gsap.timeline()
    t.set(el, { autoAlpha: 1 })
      .fromTo(el, { clipPath: SLANT_IN }, { clipPath: SLANT_FULL, duration: 1.2, ease: 'expo.inOut' }, 0)
      .fromTo(img, { scale: 1.25 }, { scale: 1, duration: 1.8, ease: 'expo.out' }, 0.2)
    return t
  },
  // 전체 화면 사진이 줌아웃
  zoom: (el) => gsap.fromTo(el.querySelector('img'), { scale: 1.18 }, { scale: 1, duration: 2.2, ease: 'expo.out', onStart: () => void gsap.set(el, { autoAlpha: 1 }) }),
  // 고객 흐름 단계: 사진이 사선으로 열리고 글이 따라 올라온다
  stage: (el) => {
    const t = gsap.timeline()
    t.set(el, { autoAlpha: 1 })
      .fromTo(el.querySelector('figure'), { clipPath: 'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)' }, { clipPath: 'polygon(26% 0%, 100% 0%, 74% 100%, 0% 100%)', duration: 0.9, ease: 'expo.inOut' }, 0)
      .fromTo(el.querySelector('img'), { scale: 1.3 }, { scale: 1, duration: 1.4, ease: 'expo.out' }, 0.1)
      .fromTo(el.querySelectorAll('b, .en, p'), { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: 'snap', stagger: 0.06 }, 0.35)
    return t
  },
  // 진행 절차: 선이 이 단계까지 그려지고 점이 켜진다
  node: (el) => {
    const s = el.closest('.slide')!
    const items = [...s.querySelectorAll('.pr li')]
    const k = items.indexOf(el)
    const t = gsap.timeline()
    t.set(el, { autoAlpha: 1 })
      .to(s.querySelector('.pr-line i'), { scaleX: k / (items.length - 1), duration: k === 0 ? 0.01 : 0.7, ease: 'power2.inOut' }, 0)
      .call(() => el.classList.add('on'), [], k === 0 ? 0 : 0.55)
      .fromTo(el.children, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'snap', stagger: 0.06 }, k === 0 ? 0 : 0.5)
    return t
  },
}

/* ---------- 3. 장별 특수 연출 ---------- */
type Built = { tl: gsap.core.Timeline; steps: (() => Anim)[]; introEnd: number; last?: Anim }
const SPECIAL: Record<string, (s: HTMLElement, tl: gsap.core.Timeline, steps: (() => Anim)[]) => void> = {
  cover(s, tl) {
    const sp = SplitText.create(s.querySelectorAll('.cv-title .ln'), { type: 'chars', charsClass: 'ch' })
    tl.fromTo(s.querySelector('.cv-win'), { clipPath: 'polygon(1663px 0px, 1663px 0px, 1040px 1080px, 1040px 1080px)' }, { clipPath: 'polygon(1040px 0px, 1920px 0px, 1920px 1080px, 417px 1080px)', duration: 1.3, ease: 'expo.inOut' }, 0)
      .fromTo(s.querySelector('.cv-video'), { scale: 1.25 }, { scale: 1, duration: 2.2, ease: 'expo.out' }, 0.2)
      .fromTo(s.querySelector('.cv-band'), { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'expo.out' }, 0.35)
      .fromTo(sp.chars, { yPercent: 108 }, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.035 }, 0.25)
      .fromTo(s.querySelectorAll('.cv-copy > *, .cv-top'), { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, duration: 0.9, ease: 'snap', stagger: 0.08 }, 0.7)
  },
  place(s, tl) {
    tl.fromTo(s.querySelector('.pl-a'), { xPercent: -16, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: 1.2, ease: 'expo.out' }, 0.05)
      .fromTo(s.querySelector('.pl-b'), { xPercent: 22, autoAlpha: 0 }, { xPercent: 0, autoAlpha: 1, duration: 1.2, ease: 'expo.out' }, 0.15)
    // 검색어 입력 → 결과 등장 → 우리 매장 강조, 세 키워드를 반복
    const box = s.querySelector('.search')!
    const typed = s.querySelector<HTMLElement>('.search-typed')!
    const rows = s.querySelectorAll('.sr')
    // 반복 연출은 장 등장 타임라인과 따로 돈다 (무한 반복이 끝 상태 계산을 막지 않도록)
    const loop = gsap.timeline({ repeat: -1, delay: 1.1 })
    ;['을왕리 맛집', '을왕리 카페', '광주 피부관리'].forEach((kw) => {
      const o = { n: 0 }
      loop
        .call(() => box.classList.remove('found'))
        .set(rows, { autoAlpha: 0, y: 16 })
        .set(typed, { textContent: '' })
        .to(o, { n: kw.length, duration: kw.length * 0.12, ease: 'none', onUpdate: () => void (typed.textContent = kw.slice(0, Math.round(o.n))) }, '+=0.2')
        .to(rows, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power3.out', stagger: 0.08 }, '+=0.3')
        .call(() => box.classList.add('found'), [], '+=0.15')
        .to({}, { duration: 2.2 })
    })
  },
  reels(s, tl, steps) {
    const reels = [...s.querySelectorAll<HTMLElement>('.reel')]
    const travel = gsap.timeline({ paused: true })
    reels.forEach((r) => travel.fromTo(r, { x: 0 }, { x: -1250 * +(r.dataset.v ?? 1), ease: 'none', duration: 1 }, 0))
    travel.fromTo(s.querySelector('.rl-out'), { x: 0 }, { x: -420, ease: 'none', duration: 1 }, 0)
    tl.fromTo(reels, { autoAlpha: 0, x: (i) => 420 * +(reels[i].dataset.v ?? 1) }, { autoAlpha: 1, x: 0, duration: 1.4, ease: 'expo.out', stagger: 0.06 }, 0.3)
    tl.fromTo(s.querySelector('.rl-out'), { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 0.2)
    // 휠·단계로 같은 흐름을 앞뒤로 움직인다. 릴스마다 속도가 다르다.
    let p = 0
    const to = (v: number) => {
      p = gsap.utils.clamp(0, 1, v)
      gsap.to(travel, { progress: p, duration: 0.9, ease: 'power3.out', overwrite: true, onUpdate: syncVideos })
    }
    reelsWheel = (dy) => to(p + dy / 2400)
    steps.push(() => gsap.to(travel, { progress: (p = 0.5), duration: 1.1, ease: 'power3.inOut', onUpdate: syncVideos }))
    steps.push(() => gsap.to(travel, { progress: (p = 1), duration: 1.1, ease: 'power3.inOut', onUpdate: syncVideos }))
  },
}

/* 무대 안에 보이는 영상만 재생하고 나머지는 멈춘다 */
function syncVideos() {
  const sr = stage.getBoundingClientRect()
  document.querySelectorAll<HTMLVideoElement>('video').forEach((v) => {
    const active = v.closest('.slide')?.classList.contains('active')
    const r = v.getBoundingClientRect()
    const inside = r.right > sr.left + 4 && r.left < sr.right - 4 && r.bottom > sr.top && r.top < sr.bottom
    if (active && inside && !STATIC) {
      if (v.preload === 'none') v.preload = 'auto'
      if (v.paused) v.play().catch(() => {})
    } else if (!v.paused) v.pause()
  })
}
let reelsWheel: ((dy: number) => void) | null = null

/* 장 하나를 만든다: 바로 나오는 요소(tl) + 클릭마다 나오는 단계(steps) */
function build(s: HTMLElement): Built {
  const tl = gsap.timeline()
  const steps: (() => Anim)[] = []
  const instant = [...s.querySelectorAll<HTMLElement>('[data-fx]:not([data-step])')]
  const groups = new Map<number, HTMLElement[]>()
  s.querySelectorAll<HTMLElement>('[data-step]').forEach((e) => {
    const k = +e.dataset.step!
    groups.set(k, [...(groups.get(k) ?? []), e])
    gsap.set(e, { autoAlpha: 0 })
  })
  instant.forEach((e) => gsap.set(e, { autoAlpha: 0 }))
  if (s.dataset.id && SPECIAL[s.dataset.id]) SPECIAL[s.dataset.id](s, tl, steps)
  instant.forEach((e, i) => tl.add((FX[e.dataset.fx!] ?? FX.rise)(e), e.dataset.at != null ? +e.dataset.at : 0.1 + i * 0.1))
  const introEnd = tl.duration()
  ;[...groups.keys()]
    .sort((a, b) => a - b)
    .forEach((k) =>
      steps.splice(k - 1, 0, () => {
        const t = gsap.timeline()
        groups.get(k)!.forEach((e, i) => t.add((FX[e.dataset.fx!] ?? FX.rise)(e), e.dataset.at != null ? +e.dataset.at : i * 0.1))
        return t
      }),
    )
  return { tl, steps, introEnd }
}

/* ---------- 4. 장 전환: 로고 사선 띠가 화면을 가로지른다 ---------- */
const blade = document.querySelector<HTMLElement>('.blade')!
// 위치는 GSAP만 잡는다 (CSS transform과 섞이면 값이 겹친다)
gsap.set(blade, { xPercent: -112, visibility: 'visible' })
let busy = false
function bladeTo(mid: () => void) {
  busy = true
  gsap
    .timeline({ onComplete: () => void (busy = false) })
    .fromTo(blade, { xPercent: -112 }, { xPercent: 0, duration: 0.5, ease: 'expo.in' })
    .add(mid)
    .to(blade, { xPercent: 112, duration: 0.6, ease: 'expo.out' })
}
function xfade(prev: HTMLElement, mid: () => void) {
  busy = true
  gsap
    .timeline({ onComplete: () => void (busy = false) })
    .to(prev, { opacity: 0, duration: 0.25, ease: 'power1.out' })
    .add(mid)
    .set(prev, { clearProps: 'opacity' })
}

/* ---------- 5. 덱 컨트롤러 ---------- */
const PROG = document.getElementById('prog')!
const PN = document.getElementById('pn')!
let cur = -1
let step = 0
let live: (Built & { ctx: gsap.Context }) | null = null

function enter(i: number, atEnd?: boolean | number) {
  const s = slides[i]
  slides.forEach((x) => x.classList.toggle('active', x === s))
  cur = i
  step = 0
  reelsWheel = null
  if (live) live.ctx.revert()
  live = null
  if (!STATIC) {
    let api!: Built
    const ctx = gsap.context(() => {
      api = build(s)
    }, s)
    live = { ...api, ctx }
    const upto = atEnd === true ? live.steps.length : typeof atEnd === 'number' ? Math.min(atEnd, live.steps.length) : 0
    if (upto > 0 || atEnd === true) {
      live.tl.progress(1)
      ctx.add(() => live!.steps.slice(0, upto).forEach((f) => f().progress(1)))
      step = upto
    }
    if (REDUCE) live.tl.progress(1)
  }
  post()
  requestAnimationFrame(syncVideos)
}
function go(i: number, atEnd?: boolean | number) {
  if (i < 0 || i >= N || busy) return
  const next = slides[i]
  if (cur < 0 || STATIC || REDUCE) enter(i, atEnd)
  else if (next.hasAttribute('data-blade') || i === 1 || cur === 0) bladeTo(() => enter(i, atEnd))
  else xfade(slides[cur], () => enter(i, atEnd))
}
// 연출이 아직 남았으면 넘기지 않고 빠르게 끝낸다
function settle() {
  if (!live) return false
  let jumped = false
  if (live.tl.time() < live.introEnd - 0.4) {
    live.tl.timeScale(4)
    gsap.delayedCall(0.5, () => live?.tl.timeScale(1))
    jumped = true
  }
  if (live.last && live.last.duration() - live.last.time() > 0.4) {
    live.last.progress(1)
    jumped = true
  }
  return jumped
}
function fwd() {
  if (busy || settle()) return
  if (live && step < live.steps.length) {
    const f = live.steps[step++]
    live.ctx.add(() => {
      live!.last = f()
      if (REDUCE) live!.last.progress(1)
    })
    post()
  } else go(cur + 1)
}
function back() {
  if (busy) return
  if (live && step > 0) {
    enter(cur, step - 1)
    return
  }
  go(cur - 1, true)
}
function post() {
  PN.textContent = `${String(cur + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')}`
  PROG.style.width = `${((cur + 1) / N) * 100}%`
  try {
    history.replaceState(null, '', `#${cur + 1}`)
  } catch {
    /* 무시 */
  }
}
const byId = (id: string) => slides.findIndex((s) => s.dataset.id === id)

addEventListener('keydown', (e) => {
  const k = e.key
  if ((e.target as HTMLElement).closest?.('button, a') && (k === ' ' || k === 'Enter')) return
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) {
    e.preventDefault()
    fwd()
  } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) {
    e.preventDefault()
    back()
  } else if (k === 'Home') go(0)
  else if (k === 'End') go(N - 1, true)
  else if (k === 'f' || k === 'F') toggleFs()
})
addEventListener('click', (e) => {
  const t = e.target as HTMLElement
  const goBtn = t.closest<HTMLElement>('[data-go]')
  if (goBtn) {
    const i = byId(goBtn.dataset.go!)
    if (i >= 0) go(i)
    return
  }
  if (t.closest('.ctl, a, button')) return
  if (e.clientX < innerWidth * 0.25) back()
  else fwd()
})
// 휠: 릴스 장에서는 영상을 옆으로 흘리고, 다른 장에서는 한 번에 한 단계씩
let wheelLock = 0
addEventListener(
  'wheel',
  (e) => {
    e.preventDefault()
    if (reelsWheel && live && live.tl.time() >= live.introEnd - 0.2) {
      reelsWheel(e.deltaY + e.deltaX)
      return
    }
    const now = Date.now()
    if (Math.abs(e.deltaY) < 24 || now < wheelLock) return
    wheelLock = now + 850
    e.deltaY > 0 ? fwd() : back()
  },
  { passive: false },
)
// 터치: 좌우로 밀어 넘기기
let tx = 0
let ty = 0
addEventListener('touchstart', (e) => ((tx = e.touches[0].clientX), (ty = e.touches[0].clientY)), { passive: true })
addEventListener(
  'touchend',
  (e) => {
    const dx = e.changedTouches[0].clientX - tx
    const dy = e.changedTouches[0].clientY - ty
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) dx < 0 ? fwd() : back()
  },
  { passive: true },
)
document.getElementById('pv')!.onclick = back
document.getElementById('nx')!.onclick = fwd
function toggleFs() {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen?.()
}
document.getElementById('fs')!.onclick = toggleFs
const CTL = document.querySelector('.ctl')!
let idleT = 0
function wake() {
  CTL.classList.remove('idle')
  clearTimeout(idleT)
  idleT = window.setTimeout(() => CTL.classList.add('idle'), 2600)
}
addEventListener('mousemove', wake)
addEventListener('touchstart', wake, { passive: true })
wake()

/* 광고 상품 목록: 마우스를 따라오는 사선 미리보기 */
const lu = document.querySelector<HTMLElement>('.s-lineup')!
const pv = lu.querySelector<HTMLElement>('.lu-pv')!
lu.querySelectorAll<HTMLElement>('[data-pv]').forEach((b) => {
  pv.insertAdjacentHTML('beforeend', `<img data-k="${b.dataset.pv}" src="${BASE}media/img/${b.dataset.pv}.webp" alt="">`)
})
const xTo = gsap.quickTo(pv, 'x', { duration: 0.55, ease: 'power3' })
const yTo = gsap.quickTo(pv, 'y', { duration: 0.55, ease: 'power3' })
lu.addEventListener('pointermove', (e) => {
  const r = stage.getBoundingClientRect()
  xTo((e.clientX - r.left) / SCALE)
  yTo((e.clientY - r.top) / SCALE)
})
lu.querySelectorAll<HTMLElement>('.lu button').forEach((b) => {
  b.addEventListener('pointerenter', () => {
    lu.classList.add('hovering')
    b.parentElement!.classList.add('hot')
    pv.classList.add('on')
    pv.querySelectorAll('img').forEach((im) => im.classList.toggle('on', im.dataset.k === b.dataset.pv))
  })
  b.addEventListener('pointerleave', () => {
    lu.classList.remove('hovering')
    b.parentElement!.classList.remove('hot')
    pv.classList.remove('on')
  })
})

/* 인트로: 심볼 조각이 맞춰지고 사선 띠가 첫 장을 연다 (1.5초 이내) */
const intro = document.querySelector<HTMLElement>('.intro')!
const fromHash = () => Math.min(Math.max((parseInt(location.hash.slice(1), 10) || 1) - 1, 0), N - 1)
function start() {
  const first = fromHash()
  if (STATIC || REDUCE || first !== 0) {
    intro.remove()
    enter(first)
    return
  }
  busy = true
  gsap
    .timeline({ defaults: { ease: 'power3.out' }, onComplete: () => void (busy = false) })
    .from('.intro .sym-l', { yPercent: 60, autoAlpha: 0, duration: 0.42 }, 0)
    .from('.intro .sym-r', { yPercent: -60, autoAlpha: 0, duration: 0.42 }, 0.06)
    .from('.intro .sym-m', { autoAlpha: 0, duration: 0.3 }, 0.16)
    .from('.intro .sym-d', { x: 60, y: -40, autoAlpha: 0, duration: 0.36, ease: 'back.out(2)' }, 0.22)
    .fromTo(blade, { xPercent: -112 }, { xPercent: 0, duration: 0.36, ease: 'expo.in' }, 0.52)
    .call(() => {
      intro.remove()
      enter(0)
    }, [], 0.88)
    .to(blade, { xPercent: 112, duration: 0.55, ease: 'expo.out' }, 0.88)
}
addEventListener('hashchange', () => {
  const i = fromHash()
  if (i !== cur) go(i)
})
document.fonts.ready.then(start)

// PDF 내보내기·점검용
;(window as unknown as { deck: unknown }).deck = { count: N, goto: (i: number, end?: boolean) => enter(i, end), state: () => ({ cur, step, steps: live?.steps.length ?? 0, busy }), fwd, go }
