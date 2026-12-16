import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { audio } from '../lib/audio'
import { sayGroup } from '../lib/narration'
import { GAME_BY_ID, GAMES, GameId, GameMeta } from '../lib/games'
import { ConfettiBurst } from './ConfettiBurst'
import { BackIcon, HomeIcon, SoundIcon, SparkleIcon, StarIcon } from './Icons'

export type BuddyId = 'bunny' | 'cat' | 'bear'

export const BUDDIES: Array<{ id: BuddyId; name: string; emoji: string; color: string }> = [
  { id: 'bunny', name: '梦梦兔', emoji: '🐰', color: '#ffc3db' },
  { id: 'cat', name: '咪咪猫', emoji: '🐱', color: '#ffd79a' },
  { id: 'bear', name: '抱抱熊', emoji: '🐻', color: '#d4b79d' },
]

export function SoundButton({
  muted,
  onToggle,
  tone = 'light',
}: {
  muted: boolean
  onToggle: () => void
  tone?: 'light' | 'dark'
}) {
  return (
    <button
      type="button"
      className={`round-button sound-button tone-${tone}`}
      onClick={onToggle}
      aria-label={muted ? '打开声音' : '关闭声音'}
      aria-pressed={!muted}
    >
      <SoundIcon muted={muted} size={22} />
    </button>
  )
}

export function StickerCount({ badges, onClick }: { badges: GameId[]; onClick: () => void }) {
  return (
    <button type="button" className="sticker-count" onClick={onClick} aria-label={`宝物袋，已收集 ${badges.length} 颗星星，共 ${GAMES.length} 颗`}>
      <span className="sticker-count-star">
        <StarIcon size={20} />
      </span>
      <span className="sticker-count-label">宝物袋</span>
      <strong>
        {badges.length}
        <span>/{GAMES.length}</span>
      </strong>
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Welcome                                                             */
/* ------------------------------------------------------------------ */

export function Welcome({
  buddy,
  onBuddy,
  onEnter,
  muted,
  onToggleSound,
}: {
  buddy: BuddyId
  onBuddy: (id: BuddyId) => void
  onEnter: () => void
  muted: boolean
  onToggleSound: () => void
}) {
  const [leaving, setLeaving] = useState(false)
  const selected = BUDDIES.find((b) => b.id === buddy) ?? BUDDIES[0]

  const start = () => {
    if (leaving) return
    audio.init()
    audio.cancelNarration()
    audio.magicOpen()
    setLeaving(true)
    window.setTimeout(onEnter, 760)
  }

  return (
    <div className={`welcome ${leaving ? 'is-leaving' : ''}`}>
      <div className="welcome-wash" />
      <div className="welcome-stars" aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => (
          <span
            key={i}
            style={
              {
                left: `${(i * 41 + 6) % 97}%`,
                top: `${(i * 23 + 7) % 82}%`,
                animationDelay: `${(i % 6) * 0.55}s`,
                fontSize: `${8 + (i % 4) * 4}px`,
                opacity: 0.35 + (i % 4) * 0.14,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <div className="welcome-topbar">
        <div className="brand-mark">
          <span className="brand-cloud" aria-hidden="true">
            ☁️
          </span>
          <span>梦幻儿童乐园</span>
        </div>
        <SoundButton muted={muted} onToggle={onToggleSound} />
      </div>

      <div className="welcome-copy">
        <div className="welcome-kicker">
          <SparkleIcon size={17} />
          WELCOME TO A LITTLE DREAM
          <SparkleIcon size={17} />
        </div>
        <h1 className="welcome-title">
          <span>梦幻</span>
          <span className="welcome-title-accent" aria-label="儿童乐园">
            <span aria-hidden="true">儿</span>
            <span aria-hidden="true">童</span>
            <span aria-hidden="true">乐</span>
            <span aria-hidden="true">园</span>
          </span>
        </h1>
        <p className="welcome-subtitle">
          推开彩虹门，跳进一朵会做游戏的云。
          <br />
          和小云兽做朋友，把想象力变成漫天的星星。
        </p>

        <div className="buddy-picker" aria-label="选择你的梦伙伴">
          <span className="buddy-label">选一个陪你玩的梦伙伴</span>
          <div className="buddy-row">
            {BUDDIES.map((b) => (
              <button
                key={b.id}
                type="button"
                className={`buddy-option ${buddy === b.id ? 'is-selected' : ''}`}
                style={{ '--buddy-color': b.color } as CSSProperties}
                onClick={() => {
                  audio.init()
                  audio.uiClick()
                  onBuddy(b.id)
                  sayGroup(`welcome_buddy_${b.id}`)
                }}
                aria-pressed={buddy === b.id}
              >
                <span className="buddy-emoji" aria-hidden="true">
                  {b.emoji}
                </span>
                <span>{b.name}</span>
              </button>
            ))}
          </div>
        </div>

        <button type="button" className="start-button" onClick={start}>
          <span className="start-button-shine" aria-hidden="true" />
          <span>{selected.emoji}</span>
          <span>推开彩虹门</span>
          <SparkleIcon size={22} />
        </button>

        <div className="trust-note">
          <span className="trust-dot" />
          为 2–10 岁小朋友准备 · 无广告 · 无内购 · 随时可以慢慢玩
        </div>
      </div>

      <div className="welcome-footer">
        <span>向下看是云，向上去是星星</span>
        <span className="welcome-footer-dot" />
        <span>这里的一切都等着你来点亮</span>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Hub chrome                                                          */
/* ------------------------------------------------------------------ */

export function HubChrome({
  buddy,
  badges,
  onAlbum,
  muted,
  onToggleSound,
}: {
  buddy: BuddyId
  badges: GameId[]
  onAlbum: () => void
  muted: boolean
  onToggleSound: () => void
}) {
  const selected = BUDDIES.find((b) => b.id === buddy) ?? BUDDIES[0]
  const allDone = badges.length === GAMES.length
  const [tip, setTip] = useState(0)
  const tips = [
    '点一点会发光的小岛，马上就可以玩啦！',
    '每完成一座小岛，宝物袋里就会多一颗星星。',
    '别怕玩错，在梦里，所有尝试都会被温柔接住。',
    '慢慢来，想先玩哪一个都可以。',
    '听说月亮和大鲸鱼也藏着悄悄话，点一点试试？',
  ]

  useEffect(() => {
    const timer = window.setInterval(() => setTip((t) => (t + 1) % tips.length), 8000)
    return () => window.clearInterval(timer)
  }, [tips.length])

  return (
    <>
      <header className="hub-topbar">
        <div className="hub-brand">
          <span className="hub-brand-cloud" aria-hidden="true">
            ☁️
          </span>
          <span className="hub-brand-text">
            <strong>梦幻儿童乐园</strong>
            <small>云朵上的游戏岛</small>
          </span>
        </div>
        <div className="hub-actions">
          <StickerCount badges={badges} onClick={onAlbum} />
          <SoundButton muted={muted} onToggle={onToggleSound} />
        </div>
      </header>

      <div className="hub-location" aria-hidden="true">
        <span className="hub-location-line" />
        <span>梦境坐标 · 云端 07</span>
        <span className="hub-location-line" />
      </div>

      <div className={`hub-guide ${allDone ? 'is-all-done' : ''}`}>
        <div className="guide-avatar" style={{ '--buddy-color': selected.color } as CSSProperties}>
          <span>{allDone ? '👑' : selected.emoji}</span>
          <i aria-hidden="true" />
        </div>
        <div className="guide-copy">
          <span className="guide-name">{allDone ? '梦之岛大明星' : selected.name}</span>
          <p>
            {allDone
              ? '所有星星都亮啦！小岛正在为你放一场不会结束的烟花。'
              : tips[tip]}
          </p>
        </div>
        <span className="guide-sparkle" aria-hidden="true">
          ✦
        </span>
      </div>

      <div className="hub-scroll-hint" aria-hidden="true">
        <span>小岛在呼吸</span>
        <span className="hub-scroll-dot" />
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Album                                                               */
/* ------------------------------------------------------------------ */

export function AlbumModal({
  badges,
  onClose,
  onPlay,
  onReset,
}: {
  badges: GameId[]
  onClose: () => void
  onPlay: (id: GameId) => void
  onReset: () => void
}) {
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-backdrop album-backdrop" onPointerDown={onClose}>
      <section
        className="album-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="album-title"
        onPointerDown={(event) => event.stopPropagation()}
      >
        <button type="button" className="modal-close" onClick={onClose} aria-label="关掉宝物袋">
          <span aria-hidden="true">×</span>
        </button>
        <div className="album-heading">
          <div className="album-heading-icon">
            <SparkleIcon size={30} />
          </div>
          <div>
            <span className="eyebrow">MY LITTLE TREASURE</span>
            <h2 id="album-title">星星宝物袋</h2>
            <p>{badges.length === GAMES.length ? '所有星星全部点亮，你让整座小岛闪闪发光！' : `已经点亮 ${badges.length} 颗星星，还有 ${GAMES.length - badges.length} 颗等你发现。`}</p>
          </div>
          <div className="album-star-meter" aria-hidden="true">
            {GAMES.map((game, i) => (
              <span key={game.id} className={i < badges.length ? 'is-lit' : ''}>
                <StarIcon size={18} />
              </span>
            ))}
          </div>
        </div>

        <div className="album-grid">
          {GAMES.map((game) => {
            const collected = badges.includes(game.id)
            return (
              <article
                key={game.id}
                className={`album-sticker ${collected ? 'is-collected' : ''}`}
                style={{ '--game-color': game.color, '--game-deep': game.deep } as CSSProperties}
              >
                <div className="album-sticker-art">
                  <span className={collected ? '' : 'locked-emoji'} aria-hidden="true">
                    {collected ? game.reward.emoji : '？'}
                  </span>
                  {collected && <span className="album-sticker-shine" aria-hidden="true" />}
                </div>
                <div className="album-sticker-copy">
                  <span className="album-sticker-label">{collected ? '已经收集' : game.title}</span>
                  <h3>{collected ? game.reward.name : '一颗藏起来的星星'}</h3>
                  <p>{collected ? game.reward.line : game.prompt}</p>
                </div>
                {!collected && (
                  <button
                    type="button"
                    className="album-play-button"
                    onClick={() => {
                      audio.uiClick()
                      onPlay(game.id)
                    }}
                  >
                    去玩这座岛 <span aria-hidden="true">→</span>
                  </button>
                )}
              </article>
            )
          })}
        </div>

        <div className="album-footer">
          <span>慢慢收集，不用赶时间</span>
          <span className="album-footer-star">✦</span>
          <span>每个小朋友的梦都独一无二</span>
        </div>

        {badges.length > 0 && (
          <div className="album-reset-row">
            {confirmReset ? (
              <>
                <span>要把 {badges.length} 颗星星放回夜空吗？</span>
                <button
                  type="button"
                  className="album-reset-button is-confirming"
                  onClick={() => {
                    setConfirmReset(false)
                    onReset()
                  }}
                >
                  确定清空
                </button>
                <button type="button" className="album-reset-button" onClick={() => setConfirmReset(false)}>
                  再想想
                </button>
              </>
            ) : (
              <button type="button" className="album-reset-button" onClick={() => setConfirmReset(true)}>
                想重新收集？清空星星
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Game frame                                                          */
/* ------------------------------------------------------------------ */

export function GameFrame({
  game,
  onExit,
  muted,
  onToggleSound,
  children,
  className = '',
  showTitle = true,
}: {
  game: GameMeta
  onExit: () => void
  muted: boolean
  onToggleSound: () => void
  children: ReactNode
  className?: string
  showTitle?: boolean
}) {
  return (
    <main
      className={`game-frame ${className}`}
      style={
        {
          '--game-color': game.color,
          '--game-deep': game.deep,
          '--game-glow': game.glow,
        } as CSSProperties
      }
    >
      <header className="game-topbar">
        <button
          type="button"
          className="game-back-button"
          onClick={() => {
            audio.uiBack()
            onExit()
          }}
          aria-label="回到梦幻乐园"
        >
          <BackIcon size={22} />
          <span>回乐园</span>
        </button>
        {showTitle && (
          <div className="game-title-chip">
            <span className="game-title-emoji" aria-hidden="true">
              {game.emoji}
            </span>
            <span>
              <strong>{game.title}</strong>
              <small>{game.subtitle}</small>
            </span>
          </div>
        )}
        <SoundButton muted={muted} onToggle={onToggleSound} />
      </header>
      {children}
    </main>
  )
}

/* ------------------------------------------------------------------ */
/* Reward                                                              */
/* ------------------------------------------------------------------ */

export function RewardModal({
  gameId,
  isNew,
  count,
  onHome,
  onReplay,
}: {
  gameId: GameId
  isNew: boolean
  count: number
  onHome: () => void
  onReplay: () => void
}) {
  const game = GAME_BY_ID[gameId]
  useEffect(() => {
    const timer = window.setTimeout(() => sayGroup(`reward_${gameId}`), 60)
    return () => window.clearTimeout(timer)
  }, [gameId])
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onHome()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onHome])

  return (
    <div className="modal-backdrop reward-backdrop">
      <ConfettiBurst active bursts={3} />
      <section
        className="reward-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reward-title"
        style={{ '--game-color': game.color, '--game-deep': game.deep, '--game-glow': game.glow } as CSSProperties}
      >
        <div className="reward-rays" aria-hidden="true" />
        <div className="reward-stars" aria-hidden="true">
          {Array.from({ length: 10 }, (_, i) => (
            <span
              key={i}
              style={{
                left: `${7 + ((i * 37) % 84)}%`,
                top: `${8 + ((i * 29) % 76)}%`,
                fontSize: `${9 + (i % 4) * 5}px`,
                animationDelay: `${i * -0.37}s`,
              }}
            >
              ✦
            </span>
          ))}
        </div>
        <span className="reward-ribbon">
          <SparkleIcon size={16} />
          {isNew ? '新贴纸 · 点亮星星' : '又玩了一次 · 真棒'}
          <SparkleIcon size={16} />
        </span>
        <div className="reward-badge">
          <div className="reward-badge-halo" aria-hidden="true" />
          <span className="reward-badge-emoji" aria-hidden="true">
            {game.reward.emoji}
          </span>
          <span className="reward-badge-star" aria-hidden="true">
            <StarIcon size={34} />
          </span>
        </div>
        <div className="reward-stars-counter" aria-label={`已收集 ${count} 颗星星`}>
          {GAMES.map((_, i) => (
            <span key={i} className={i < count ? 'is-lit' : ''}>
              <StarIcon size={20} />
            </span>
          ))}
        </div>
        <span className="eyebrow">{game.title.toUpperCase()} · CLEAR</span>
        <h2 id="reward-title">获得「{game.reward.name}」！</h2>
        <p className="reward-line">{game.reward.line}</p>
        <div className="reward-actions">
          <button type="button" className="candy-button candy-button-secondary" onClick={onReplay}>
            <span aria-hidden="true">↻</span> 再玩一次
          </button>
          <button type="button" className="candy-button candy-button-primary" onClick={onHome}>
            <HomeIcon size={20} /> 收好星星，回乐园
          </button>
        </div>
        <p className="reward-footnote">
          {isNew ? '这颗星星已经放进你的宝物袋啦。' : '星星一直在你的宝物袋里，再玩也还会发光。'}
        </p>
      </section>
    </div>
  )
}

export function TinyPill({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`tiny-pill ${className}`}>{children}</span>
}
