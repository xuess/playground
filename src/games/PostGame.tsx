import { useEffect, useRef, useState, type CSSProperties, type DragEvent } from 'react'
import { GameFrame } from '../components/Shell'
import { GAME_BY_ID, GameProps } from '../lib/games'
import { audio } from '../lib/audio'
import { say, useNarration } from '../lib/narration'
import { SparkleIcon, StarIcon } from '../components/Icons'

/* ------------------------------------------------------------------ */
/* Starlight post office                                               */
/* ------------------------------------------------------------------ */

type Rule = 'color' | 'shape' | 'count'
type LetterShape = 'star' | 'heart' | 'moon'

type Mailbox = {
  id: string
  label: string
  color: string
  ink: string
  shape?: LetterShape
  count?: number
}

type Letter = {
  id: string
  boxId: string
  rule: Rule
  color: string
  ink: string
  shape: LetterShape
  count: number
}

type Round = {
  rule: Rule
  mailboxes: Mailbox[]
  letters: Letter[]
}

const COLOR_BOXES: Mailbox[] = [
  { id: 'pink', label: '粉霞信箱', color: '#ffa5c4', ink: '#a83d67' },
  { id: 'blue', label: '星蓝信箱', color: '#86d5f4', ink: '#257e9e' },
  { id: 'yellow', label: '金铃信箱', color: '#ffd163', ink: '#9a6510' },
]

const SHAPE_BOXES: Array<Mailbox & { shape: LetterShape }> = [
  { id: 'star', label: '星星信箱', color: '#ffd47c', ink: '#9a6510', shape: 'star' },
  { id: 'heart', label: '爱心信箱', color: '#ffaecd', ink: '#a83d67', shape: 'heart' },
  { id: 'moon', label: '月亮信箱', color: '#b8a6ff', ink: '#5a44a8', shape: 'moon' },
]

const COUNT_BOXES: Array<Mailbox & { count: number }> = [
  { id: 'one', label: '一颗星', color: '#ffd98f', ink: '#9a6510', count: 1 },
  { id: 'two', label: '两颗星', color: '#ffc4dc', ink: '#a83d67', count: 2 },
  { id: 'three', label: '三颗星', color: '#b7d9ff', ink: '#376c9b', count: 3 },
]

const SHAPE_ICON: Record<LetterShape, string> = { star: '✦', heart: '♥', moon: '☾' }
const SHAPE_NAME: Record<LetterShape, string> = { star: '星星', heart: '爱心', moon: '月亮' }

const RULE_META: Record<
  Rule,
  { title: string; short: string; guide: string; next: string }
> = {
  color: {
    title: '第一站 · 按颜色送信',
    short: '颜色',
    guide: '看看信封上的星光印章，把它送进同颜色的信箱吧。',
    next: '下一站：按形状送信',
  },
  shape: {
    title: '第二站 · 按形状送信',
    short: '形状',
    guide: '星星、爱心、月亮，每一封信都有自己形状的家。',
    next: '下一站：按星星数量送信',
  },
  count: {
    title: '第三站 · 按数量送信',
    short: '数量',
    guide: '数一数信封上有几颗小星星，再送进写着同样数字的信箱。',
    next: '最后一站，送完就收工啦',
  },
}

function shuffle<T>(items: T[]): T[] {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

function makeRound(rule: Rule, index: number): Round {
  if (rule === 'color') {
    return {
      rule,
      mailboxes: COLOR_BOXES,
      letters: shuffle(
        COLOR_BOXES.map((box) => ({
          id: `${index}-${box.id}`,
          boxId: box.id,
          rule,
          color: box.color,
          ink: box.ink,
          shape: 'star' as LetterShape,
          count: 1,
        })),
      ),
    }
  }
  if (rule === 'shape') {
    return {
      rule,
      mailboxes: SHAPE_BOXES,
      letters: shuffle(
        SHAPE_BOXES.map((box) => ({
          id: `${index}-${box.id}`,
          boxId: box.id,
          rule,
          color: '#fff3d9',
          ink: box.ink,
          shape: box.shape,
          count: 1,
        })),
      ),
    }
  }
  return {
    rule,
    mailboxes: COUNT_BOXES,
    letters: shuffle(
      COUNT_BOXES.map((box) => ({
        id: `${index}-${box.id}`,
        boxId: box.id,
        rule,
        color: '#fff1cf',
        ink: '#8a5b19',
        shape: 'star' as LetterShape,
        count: box.count,
      })),
    ),
  }
}

function makeRounds(): Round[] {
  return [makeRound('color', 0), makeRound('shape', 1), makeRound('count', 2)]
}

function letterLabel(letter: Letter) {
  if (letter.rule === 'color') return `${letter.color === '#ffa5c4' ? '粉色' : letter.color === '#86d5f4' ? '蓝色' : '金色'}印章的信`
  if (letter.rule === 'shape') return `${SHAPE_NAME[letter.shape]}形状的信`
  return `有 ${letter.count} 颗星星的信`
}

function wrongLetterHint(letter: Letter) {
  if (letter.rule === 'color') return `这封信的印章是${letter.color === '#ffa5c4' ? '粉色' : letter.color === '#86d5f4' ? '蓝色' : '金色'}的，再找找同色的信箱吧。`
  if (letter.rule === 'shape') return `这封信是${SHAPE_NAME[letter.shape]}形状的，去${SHAPE_NAME[letter.shape]}信箱看看吧。`
  return `信封上有 ${letter.count} 颗小星星，数一数，找写着 ${letter.count} 的信箱。`
}

/* ------------------------------------------------------------------ */
/* Game                                                                */
/* ------------------------------------------------------------------ */

export function PostGame({ onExit, onComplete, muted, onToggleSound }: GameProps) {
  useNarration('post_', 'post_intro')
  const [rounds] = useState<Round[]>(makeRounds)
  const [roundIndex, setRoundIndex] = useState(0)
  const [delivered, setDelivered] = useState<string[]>([])
  const [selected, setSelected] = useState<string | null>(null)
  const [message, setMessage] = useState(RULE_META.color.guide)
  const [hintBox, setHintBox] = useState<string | null>(null)
  const [bump, setBump] = useState<{ id: string; n: number }>({ id: '', n: 0 })
  const [roundBanner, setRoundBanner] = useState<string | null>(null)
  const [complete, setComplete] = useState(false)
  const hintTimer = useRef<number | null>(null)
  const roundTimer = useRef<number | null>(null)
  const completeSent = useRef(false)
  const onCompleteRef = useRef(onComplete)

  const currentRound = rounds[roundIndex]
  const remaining = currentRound.letters.filter((letter) => !delivered.includes(letter.id))
  const totalDelivered = rounds
    .slice(0, roundIndex)
    .reduce((sum, round) => sum + round.letters.length, 0) + delivered.length
  const selectedLetter = remaining.find((letter) => letter.id === selected) ?? null
  const progress = Math.round((totalDelivered / 9) * 100)
  const roundMeta = RULE_META[currentRound.rule]

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    return () => {
      if (hintTimer.current) window.clearTimeout(hintTimer.current)
      if (roundTimer.current) window.clearTimeout(roundTimer.current)
    }
  }, [])

  useEffect(() => {
    if (totalDelivered < 9 || completeSent.current) return
    completeSent.current = true
    setComplete(true)
    setSelected(null)
    setMessage('九封信都找到家啦，星星们开始读你送来的光。')
    audio.levelUp()
    const timer = window.setTimeout(() => onCompleteRef.current('post'), 1900)
    return () => window.clearTimeout(timer)
  }, [totalDelivered])

  useEffect(() => {
    if (delivered.length < currentRound.letters.length) return
    if (roundIndex >= rounds.length - 1) return
    setRoundBanner(RULE_META[currentRound.rule].next)
    audio.levelUp()
    if (roundTimer.current) window.clearTimeout(roundTimer.current)
    roundTimer.current = window.setTimeout(() => {
      const nextIndex = roundIndex + 1
      setRoundIndex(nextIndex)
      setDelivered([])
      setSelected(null)
      setHintBox(null)
      setRoundBanner(null)
      const nextGuide = RULE_META[rounds[nextIndex].rule].guide
      setMessage(nextGuide)
      say(nextGuide, 'owl')
      audio.whoosh()
      roundTimer.current = null
    }, 1450)
    return () => {
      if (roundTimer.current) window.clearTimeout(roundTimer.current)
    }
  }, [delivered.length, currentRound.letters.length, currentRound.rule, roundIndex, rounds])

  const highlightBox = (boxId: string) => {
    setHintBox(boxId)
    if (hintTimer.current) window.clearTimeout(hintTimer.current)
    hintTimer.current = window.setTimeout(() => {
      setHintBox(null)
      hintTimer.current = null
    }, 2600)
  }

  const pickLetter = (letter: Letter) => {
    if (complete) return
    setSelected(letter.id)
    setHintBox(null)
    const message = `拿好这封信啦：${letterLabel(letter)}。点一个信箱，或者拖过去。`
    setMessage(message)
    say(message, 'narrator')
    audio.uiClick()
  }

  const deliverTo = (box: Mailbox, letterId = selected) => {
    if (complete) return
    const letter = remaining.find((item) => item.id === letterId)
    if (!letter) {
      const message = '先在下面选一封信，再把它送进信箱吧。'
      setMessage(message)
      say(message, 'narrator')
      audio.boop()
      return
    }
    if (letter.boxId !== box.id) {
      setBump((current) => ({ id: box.id, n: current.n + 1 }))
      const message = wrongLetterHint(letter)
      setMessage(message)
      say(message, 'owl')
      highlightBox(letter.boxId)
      audio.boop()
      return
    }

    setDelivered((current) => (current.includes(letter.id) ? current : [...current, letter.id]))
    setSelected(null)
    setHintBox(null)
    const message = `${letterLabel(letter)}送对啦，邮局亮起一颗小星星。`
    setMessage(message)
    say(message, 'narrator')
    audio.stamp()
    if (letter.rule === 'count') audio.sparkleTap(letter.count)
  }

  const showHint = () => {
    if (complete) return
    const letter = selectedLetter ?? remaining[0]
    if (!letter) return
    setSelected(letter.id)
    highlightBox(letter.boxId)
    const message = `${RULE_META[letter.rule].guide} 猫头鹰把正确的信箱指给你看啦。`
    setMessage(message)
    say(message, 'owl')
    audio.hint()
  }

  const onLetterDragStart = (event: DragEvent<HTMLButtonElement>, letter: Letter) => {
    event.dataTransfer.setData('text/plain', letter.id)
    event.dataTransfer.effectAllowed = 'move'
    pickLetter(letter)
  }

  const onBoxDrop = (event: DragEvent<HTMLButtonElement>, box: Mailbox) => {
    event.preventDefault()
    const letterId = event.dataTransfer.getData('text/plain')
    if (letterId) deliverTo(box, letterId)
    else deliverTo(box)
  }

  return (
    <GameFrame
      game={GAME_BY_ID.post}
      onExit={onExit}
      muted={muted}
      onToggleSound={onToggleSound}
      className="post-game"
    >
      <div className="post-world">
        <div className="post-sky" aria-hidden="true">
          <div className="post-sun" />
          <div className="post-cloud cloud-a" />
          <div className="post-cloud cloud-b" />
          <div className="post-cloud cloud-c" />
          <div className="post-stars">
            {Array.from({ length: 30 }, (_, index) => (
              <span
                key={index}
                style={{
                  left: `${(index * 41 + 5) % 97}%`,
                  top: `${(index * 23 + 7) % 62}%`,
                  animationDelay: `${(index % 8) * 0.4}s`,
                  opacity: 0.25 + (index % 5) * 0.12,
                }}
              />
            ))}
          </div>
          <div className="post-hill hill-a" />
          <div className="post-hill hill-b" />
        </div>

        <div className="post-hud">
          <div className="post-quest-card">
            <div className="post-quest-head">
              <span className="post-quest-icon" aria-hidden="true">📮</span>
              <div>
                <span className="eyebrow">STARLIGHT POST OFFICE</span>
                <strong>把星光信件送回家</strong>
              </div>
              <span className="post-count">
                {totalDelivered}<small>/9</small>
              </span>
            </div>
            <div className="post-progress">
              <i style={{ width: `${progress}%` }} />
            </div>
            <div className="post-stamp-row" role="list" aria-label="送信进度">
              {Array.from({ length: 9 }, (_, index) => (
                <span
                  key={index}
                  className={index < totalDelivered ? 'is-lit' : ''}
                  role="listitem"
                  aria-label={index < totalDelivered ? `第 ${index + 1} 封信已送达` : `第 ${index + 1} 封信还没送达`}
                >
                  <StarIcon size={12} />
                </span>
              ))}
            </div>
            <p>{roundMeta.title}</p>
          </div>

          <div className="post-rule-card">
            <div className="post-rule-head">
              <span className="post-owl" aria-hidden="true">🦉</span>
              <div>
                <span className="eyebrow">THIS WAY, PLEASE</span>
                <strong>今天的送信规则</strong>
              </div>
            </div>
            <div className="post-rule-tabs">
              {(['color', 'shape', 'count'] as Rule[]).map((rule, index) => (
                <span key={rule} className={currentRound.rule === rule ? 'is-active' : index < roundIndex ? 'is-done' : ''}>
                  {RULE_META[rule].short}
                </span>
              ))}
            </div>
            <p>{roundMeta.guide}</p>
            <button type="button" className="post-hint-button" onClick={showHint} disabled={complete}>
              <SparkleIcon size={15} />
              请猫头鹰指路
            </button>
          </div>
        </div>

        <div className="post-stage">
          <div className="post-mailboxes" role="group" aria-label="三个信箱">
            {currentRound.mailboxes.map((box) => {
              const isHinted = hintBox === box.id
              const mark =
                currentRound.rule === 'color'
                  ? '✦'
                  : currentRound.rule === 'shape'
                    ? SHAPE_ICON[box.shape ?? 'star']
                    : String(box.count ?? 1)
              return (
                <button
                  key={box.id}
                  type="button"
                  className={`post-mailbox ${isHinted ? 'is-hinted' : ''} ${selectedLetter ? 'is-ready' : ''}`}
                  style={{ '--box-color': box.color, '--box-ink': box.ink } as CSSProperties}
                  onClick={() => deliverTo(box)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => onBoxDrop(event, box)}
                  aria-label={`${box.label}${isHinted ? '，猫头鹰说这封信住在这里' : ''}`}
                >
                  <span
                    key={`${box.id}-${bump.id === box.id ? bump.n : 0}`}
                    className={`post-mailbox-art ${bump.id === box.id ? 'is-bumping' : ''}`}
                    aria-hidden="true"
                  >
                    <span className="post-mailbox-flag" />
                    <span className="post-mailbox-roof" />
                    <span className="post-mailbox-body">
                      <span className="post-mailbox-slot" />
                      <span className="post-mailbox-mark">{mark}</span>
                      <span className="post-mailbox-label">{box.label}</span>
                    </span>
                  </span>
                </button>
              )
            })}
          </div>

          <div className="post-counter">
            <div className="post-counter-top">
              <span aria-hidden="true">✉️</span>
              <strong>{selectedLetter ? '正在拿着一封信' : '待送的信'}</strong>
              <small>{remaining.length} 封</small>
            </div>
            <div className="post-tray" role="list" aria-label="待送的信件">
              {remaining.length === 0 ? (
                <div className="post-tray-empty" role="status">
                  <SparkleIcon size={20} />
                  <span>这一站的信都送出去啦</span>
                </div>
              ) : (
                remaining.map((letter, index) => (
                  <button
                    key={letter.id}
                    type="button"
                    draggable
                    className={`post-letter is-${letter.rule} ${selected === letter.id ? 'is-picked' : ''}`}
                    style={{ '--i': index } as CSSProperties}
                    onClick={() => pickLetter(letter)}
                    onDragStart={(event) => onLetterDragStart(event, letter)}
                    aria-pressed={selected === letter.id}
                    aria-label={letterLabel(letter)}
                  >
                    <span className="post-letter-envelope" aria-hidden="true">
                      <span className="post-letter-flap" />
                      <span className="post-letter-mark">
                        {letter.rule === 'color' && (
                          <b className="post-color-seal" style={{ background: letter.color, color: letter.ink }}>✦</b>
                        )}
                        {letter.rule === 'shape' && (
                          <b className="post-shape-seal" style={{ color: letter.ink }}>{SHAPE_ICON[letter.shape]}</b>
                        )}
                        {letter.rule === 'count' && (
                          <span className="post-count-stars">
                            {Array.from({ length: letter.count }, (_, i) => <i key={i}>✦</i>)}
                          </span>
                        )}
                      </span>
                    </span>
                    <small>{letterLabel(letter)}</small>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        <div className="post-message" role="status" aria-live="polite">
          <span aria-hidden="true">{selectedLetter ? '✉️' : '🦉'}</span>
          <span>{message}</span>
        </div>

        {roundBanner && (
          <div className="post-round-banner" role="status">
            <SparkleIcon size={17} />
            {roundBanner}
          </div>
        )}

        {complete && (
          <div className="post-finale" role="status" aria-live="polite">
            <div className="post-finale-glow" aria-hidden="true" />
            <span className="eyebrow">EVERY LITTLE LIGHT HAS A HOME</span>
            <h2>星光邮局，收工啦！</h2>
            <p>九封信都找到了自己的信箱。今晚的星星，会读着你送来的光入睡。</p>
            <div className="post-finale-stamps" aria-hidden="true">
              {Array.from({ length: 9 }, (_, index) => (
                <span key={index} style={{ '--i': index } as CSSProperties}>✦</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </GameFrame>
  )
}
