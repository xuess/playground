import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { GameFrame } from '../components/Shell'
import { GAME_BY_ID, GameProps } from '../lib/games'
import { audio } from '../lib/audio'
import { say, useNarration } from '../lib/narration'
import { readStorage, writeStorage } from '../lib/storage'
import { useMediaQuery } from '../lib/utils'
import { SparkleIcon, StarIcon } from '../components/Icons'

/* ------------------------------------------------------------------ */
/* Little dream flora                                                  */
/* ------------------------------------------------------------------ */

type Care = 'water' | 'sun' | 'whisper'
type FlowerShape = 0 | 1 | 2

type GardenFlower = {
  id: number
  name: string
  hue: number
  petals: number
  shape: FlowerShape
  accent: Care
}

type Pot = {
  id: number
  kind: number
  stage: number
  needs: Care[]
  careIndex: number
  lastCare: Care | null
  bump: number
  flower: GardenFlower | null
}

const CARE_ORDER: Care[] = ['water', 'sun', 'whisper']

const CARE_META: Record<
  Care,
  { icon: string; label: string; need: string; verb: string; color: string }
> = {
  water: {
    icon: '💧',
    label: '浇水',
    need: '我想喝一点点水～',
    verb: '洒下亮晶晶的水珠',
    color: '#5fc6ec',
  },
  sun: {
    icon: '☀️',
    label: '晒太阳',
    need: '我想要一小片阳光～',
    verb: '把阳光轻轻抱过来',
    color: '#ffc85a',
  },
  whisper: {
    icon: '💬',
    label: '说悄悄话',
    need: '我想听一句悄悄话～',
    verb: '凑近说了一句悄悄话',
    color: '#c99bff',
  },
}

const FLOWER_KINDS = [
  { name: '晚霞铃', hue: 338, petals: 5, shape: 0 as FlowerShape, stem: '#69b98a', leaf: '#96dfb0' },
  { name: '太阳团', hue: 44, petals: 8, shape: 1 as FlowerShape, stem: '#6dbd7e', leaf: '#a5e6a6' },
  { name: '月光星', hue: 258, petals: 6, shape: 2 as FlowerShape, stem: '#6eaa86', leaf: '#9ddfc0' },
]

const ACCENT: Record<Care, { prefix: string; shift: number }> = {
  water: { prefix: '露水', shift: -16 },
  sun: { prefix: '阳光', shift: 12 },
  whisper: { prefix: '悄悄', shift: 24 },
}

function hue(value: number) {
  return ((value % 360) + 360) % 360
}

function shuffledNeeds(): Care[] {
  const arr = [...CARE_ORDER]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function makePots(): Pot[] {
  return FLOWER_KINDS.map((_, index) => ({
    id: index,
    kind: index,
    stage: 0,
    needs: shuffledNeeds(),
    careIndex: 0,
    lastCare: null,
    bump: 0,
    flower: null,
  }))
}

function makeFlower(pot: Pot, accent: Care): GardenFlower {
  const kind = FLOWER_KINDS[pot.kind]
  return {
    id: Date.now() + pot.id,
    name: `${ACCENT[accent].prefix}${kind.name}`,
    hue: hue(kind.hue + ACCENT[accent].shift),
    petals: kind.petals,
    shape: kind.shape,
    accent,
  }
}

function loadShelf(): GardenFlower[] {
  try {
    const raw = readStorage('dreamland-garden')
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const valid = parsed.filter((item): item is GardenFlower => {
      if (!item || typeof item !== 'object') return false
      const flower = item as Partial<GardenFlower>
      return (
        typeof flower.name === 'string' &&
        typeof flower.hue === 'number' &&
        typeof flower.petals === 'number' &&
        (flower.shape === 0 || flower.shape === 1 || flower.shape === 2) &&
        (flower.accent === 'water' || flower.accent === 'sun' || flower.accent === 'whisper')
      )
    })
    return valid.slice(-12)
  } catch {
    return []
  }
}

function saveShelf(flowers: GardenFlower[]) {
  try {
    writeStorage('dreamland-garden', JSON.stringify(flowers.slice(-12)))
  } catch {
    // The garden still grows even when storage is sleepy.
  }
}

function FlowerArt({
  flower,
  mini = false,
  animate = false,
}: {
  flower: Pick<GardenFlower, 'hue' | 'petals' | 'shape'>
  mini?: boolean
  animate?: boolean
}) {
  const style = {
    '--petal': `hsl(${flower.hue} 82% 79%)`,
    '--petal-deep': `hsl(${flower.hue} 62% 62%)`,
    '--petal-light': `hsl(${hue(flower.hue + 18)} 92% 91%)`,
    '--center': flower.shape === 1 ? '#ffce5e' : '#ffe18c',
    '--n': flower.petals,
  } as CSSProperties
  return (
    <span
      className={`garden-flower shape-${flower.shape} ${mini ? 'is-mini' : ''} ${animate ? 'is-blooming' : ''}`}
      style={style}
      aria-hidden="true"
    >
      {Array.from({ length: flower.petals }, (_, index) => (
        <i key={index} style={{ '--i': index } as CSSProperties} />
      ))}
      <b />
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Game                                                                */
/* ------------------------------------------------------------------ */

export function GardenGame({ onExit, onComplete, muted, onToggleSound }: GameProps) {
  useNarration('garden_', 'garden_intro')
  const [pots, setPots] = useState<Pot[]>(makePots)
  const [tool, setTool] = useState<Care | null>(null)
  const [hintTool, setHintTool] = useState<Care | null>(null)
  const [message, setMessage] = useState('先选一个照顾方式，再轻轻点一点花盆吧。')
  const [shelf, setShelf] = useState<GardenFlower[]>(() => loadShelf())
  const [complete, setComplete] = useState(false)
  // The shelf card is narrower than the game's 760px layout breakpoint on
  // small tablets, so show four mini flowers there too.
  const compactShelf = useMediaQuery('(max-width: 1100px)')
  const hintTimer = useRef<number | null>(null)
  const completeSent = useRef(false)
  const onCompleteRef = useRef(onComplete)

  const bloomed = pots.filter((pot) => pot.stage >= 3).length

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    return () => {
      if (hintTimer.current) window.clearTimeout(hintTimer.current)
    }
  }, [])

  useEffect(() => {
    if (bloomed < pots.length || completeSent.current) return
    completeSent.current = true
    setComplete(true)
    setMessage('三朵梦之花都开啦！云芽花园里全是甜甜的香气。')
    audio.levelUp()
    const timer = window.setTimeout(() => onCompleteRef.current('garden'), 1900)
    return () => window.clearTimeout(timer)
  }, [bloomed, pots.length])

  const pulseTool = (care: Care) => {
    setHintTool(care)
    if (hintTimer.current) window.clearTimeout(hintTimer.current)
    hintTimer.current = window.setTimeout(() => {
      setHintTool(null)
      hintTimer.current = null
    }, 1800)
  }

  const chooseTool = (care: Care) => {
    setTool(care)
    setHintTool(null)
    const message = `拿着${CARE_META[care].label}的小工具，去点一点需要它的花盆吧。`
    setMessage(message)
    say(message, 'narrator')
    audio.uiClick()
  }

  const touchPot = (pot: Pot) => {
    if (complete) return
    const kind = FLOWER_KINDS[pot.kind]
    if (pot.stage >= 3) {
      const message = `${pot.flower?.name ?? kind.name}已经开好啦，正在风里轻轻摇。`
      setMessage(message)
      say(message, 'narrator')
      audio.sparkleTap(pot.id)
      return
    }
    const need = pot.needs[pot.careIndex]
    if (!tool) {
      const message = `${kind.name}：${CARE_META[need].need} 先选一个照顾方式吧。`
      setMessage(message)
      say(message, 'narrator')
      pulseTool(need)
      audio.boop()
      return
    }
    if (tool !== need) {
      setPots((current) =>
        current.map((item) => (item.id === pot.id ? { ...item, bump: item.bump + 1 } : item)),
      )
      const message = `${kind.name}：${CARE_META[need].need}`
      setMessage(message)
      say(message, 'narrator')
      pulseTool(need)
      audio.boop()
      return
    }

    const nextStage = pot.stage + 1
    let flower = pot.flower
    if (nextStage >= 3) {
      flower = makeFlower(pot, need)
      setShelf((current) => {
        const next = [...current, flower!].slice(-12)
        saveShelf(next)
        return next
      })
      const message = `开出了「${flower.name}」！花瓣里藏着一小片梦。`
      setMessage(message)
      say(message, 'narrator')
      audio.bloom()
    } else {
      const message = `${kind.name}：${CARE_META[need].verb}，又长大了一点点。`
      setMessage(message)
      say(message, 'narrator')
      if (need === 'water') audio.water()
      else if (need === 'sun') audio.sun()
      else audio.whisper()
    }

    setPots((current) =>
      current.map((item) =>
        item.id === pot.id
          ? {
              ...item,
              stage: nextStage,
              careIndex: Math.min(item.careIndex + 1, item.needs.length - 1),
              lastCare: need,
              flower,
            }
          : item,
      ),
    )
  }

  const currentTool = tool ? CARE_META[tool] : null

  return (
    <GameFrame
      game={GAME_BY_ID.garden}
      onExit={onExit}
      muted={muted}
      onToggleSound={onToggleSound}
      className="garden-game"
    >
      <div className="garden-world">
        <div className="garden-sky" aria-hidden="true">
          <div className="garden-sun" />
          <div className="garden-cloud cloud-a" />
          <div className="garden-cloud cloud-b" />
          <div className="garden-cloud cloud-c" />
          <div className="garden-hill hill-a" />
          <div className="garden-hill hill-b" />
          <div className="garden-rainbow" />
          <div className="garden-motes">
            {Array.from({ length: 14 }, (_, index) => (
              <span
                key={index}
                style={
                  {
                    left: `${(index * 47 + 6) % 94}%`,
                    top: `${(index * 29 + 8) % 76}%`,
                    animationDelay: `${(index % 7) * 0.6}s`,
                    fontSize: `${7 + (index % 4) * 3}px`,
                  } as CSSProperties
                }
              >
                ✦
              </span>
            ))}
          </div>
          <div className="garden-decor">
            {[
              ['🌼', 4, 12, 26],
              ['🌱', 11, 7, 22],
              ['🌷', 18, 10, 23],
              ['🌼', 78, 8, 22],
              ['🌱', 86, 13, 24],
              ['🌷', 93, 7, 21],
            ].map(([emoji, left, bottom, size], index) => (
              <span
                key={index}
                style={{
                  left: `${left}%`,
                  bottom: `${bottom}%`,
                  fontSize: `${size}px`,
                  animationDelay: `${index * -0.7}s`,
                }}
              >
                {emoji}
              </span>
            ))}
          </div>
          <div className="garden-butterflies" aria-hidden="true">
            <span>🦋</span>
            <span>🦋</span>
          </div>
        </div>

        <div className="garden-hud">
          <div className="garden-quest-card">
            <div className="garden-quest-head">
              <span className="garden-quest-icon" aria-hidden="true">
                🌱
              </span>
              <div>
                <span className="eyebrow">CLOUD BUD GARDEN</span>
                <strong>把梦之花养大</strong>
              </div>
              <span className="garden-quest-count">
                {bloomed}<small>/3</small>
              </span>
            </div>
            <div className="garden-progress">
              <i style={{ width: `${(bloomed / 3) * 100}%` }} />
              {[1, 2].map((mark) => (
                <b key={mark} className={bloomed >= mark ? 'is-lit' : ''} style={{ left: `${(mark / 3) * 100}%` }}>
                  <StarIcon size={13} />
                </b>
              ))}
            </div>
            <p>浇水、晒太阳、说悄悄话。每朵花都有自己的小脾气，但不会生你的气。</p>
          </div>

          <div className="garden-shelf-card">
            <div className="garden-shelf-head">
              <span>我的花圃</span>
              <strong>{shelf.length}</strong>
            </div>
            <div className="garden-shelf-row">
              {shelf.length === 0 ? (
                <span className="garden-shelf-empty">第一朵花正在等你</span>
              ) : (
                shelf.slice(compactShelf ? -4 : -7).map((flower, index) => (
                  <FlowerArt key={flower.id ?? `saved-${index}`} flower={flower} mini />
                ))
              )}
            </div>
            <small>开过的花会一直留在这里</small>
          </div>
        </div>

        <div className="garden-stage">
          {pots.map((pot) => {
            const kind = FLOWER_KINDS[pot.kind]
            const need = pot.stage < 3 ? pot.needs[pot.careIndex] : null
            const flower = pot.flower
            return (
              <button
                key={pot.id}
                type="button"
                className={`garden-pot stage-${pot.stage} ${pot.stage >= 3 ? 'is-bloomed' : ''}`}
                onClick={() => touchPot(pot)}
                aria-label={
                  pot.stage >= 3
                    ? `${flower?.name ?? kind.name}，已经开花`
                    : `${kind.name}花盆，${need ? CARE_META[need].need : '正在长大'}`
                }
              >
                {need ? (
                  <span className="garden-need" aria-hidden="true">
                    <b>{CARE_META[need].icon}</b>
                    <span>{CARE_META[need].label}</span>
                  </span>
                ) : (
                  <span className="garden-bloom-name" aria-hidden="true">
                    <SparkleIcon size={13} /> {flower?.name}
                  </span>
                )}

                <span className="garden-plant" aria-hidden="true">
                  <span className="garden-seed" />
                  <span className="garden-stem" style={{ background: kind.stem }} />
                  <span className="garden-leaf leaf-left" style={{ background: kind.leaf }} />
                  <span className="garden-leaf leaf-right" style={{ background: kind.leaf }} />
                  <span
                    className="garden-bud"
                    style={
                      {
                        '--bud': `hsl(${kind.hue} 78% 76%)`,
                        '--bud-deep': `hsl(${kind.hue} 62% 58%)`,
                      } as CSSProperties
                    }
                  />
                  {pot.stage >= 3 && flower && <FlowerArt flower={flower} animate />}
                </span>

                <span className="garden-pot-body" aria-hidden="true">
                  <span className="garden-pot-rim" />
                  <span className="garden-pot-soil" />
                </span>

                {pot.lastCare && (
                  <span
                    key={`${pot.id}-${pot.careIndex}-${pot.lastCare}`}
                    className={`garden-care-fx is-${pot.lastCare}`}
                    aria-hidden="true"
                  >
                    {pot.lastCare === 'water' && (
                      <>
                        <i>💧</i><i>💧</i><i>💧</i>
                      </>
                    )}
                    {pot.lastCare === 'sun' && <i className="garden-sunbeam" />}
                    {pot.lastCare === 'whisper' && (
                      <>
                        <i>✦</i><i>♡</i><i>✦</i>
                      </>
                    )}
                  </span>
                )}

                {pot.bump > 0 && <span key={`bump-${pot.bump}`} className="garden-bump" aria-hidden="true" />}
              </button>
            )
          })}
        </div>

        <div className="garden-message" role="status" aria-live="polite">
          <span aria-hidden="true">{currentTool ? currentTool.icon : '🌼'}</span>
          <span>{message}</span>
        </div>

        <div className="garden-tool-dock">
          <div className="garden-dock-copy">
            <span className="eyebrow">MAGIC GARDEN KIT</span>
            <strong>{currentTool ? `拿着${currentTool.label}` : '选一个照顾方式'}</strong>
          </div>
          <div className="garden-tools" role="group" aria-label="选择照顾方式">
            {CARE_ORDER.map((care) => {
              const meta = CARE_META[care]
              return (
                <button
                  key={care}
                  type="button"
                  className={`garden-tool ${tool === care ? 'is-active' : ''} ${hintTool === care ? 'is-hinting' : ''}`}
                  style={{ '--care-color': meta.color } as CSSProperties}
                  onClick={() => chooseTool(care)}
                  aria-pressed={tool === care}
                >
                  <span className="garden-tool-icon" aria-hidden="true">{meta.icon}</span>
                  <span>{meta.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {complete && (
          <div className="garden-finale" role="status" aria-live="polite">
            <div className="garden-finale-glow" aria-hidden="true" />
            <span className="eyebrow">THREE LITTLE DREAMS IN BLOOM</span>
            <h2>云芽花园，开花啦！</h2>
            <p>三朵梦之花一起打开花瓣，风里都是甜甜的香气。</p>
            <div className="garden-finale-flowers" aria-hidden="true">
              {pots.map((pot) =>
                pot.flower ? <FlowerArt key={pot.id} flower={pot.flower} animate /> : null,
              )}
            </div>
          </div>
        )}
      </div>
    </GameFrame>
  )
}
