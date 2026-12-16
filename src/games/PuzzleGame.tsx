import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { GameFrame } from '../components/Shell'
import { GAME_BY_ID, GameProps } from '../lib/games'
import { audio } from '../lib/audio'
import { say, useNarration } from '../lib/narration'
import { puzzleArtUrl } from '../assets/puzzleArt'
import { SparkleIcon, StarIcon } from '../components/Icons'

type Difficulty = 'easy' | 'hard'

const DIFFICULTIES: Record<Difficulty, { cols: number; rows: number; label: string; tiny: string }> = {
  easy: { cols: 2, rows: 2, label: '小宝宝模式', tiny: '4 片' },
  hard: { cols: 3, rows: 3, label: '小探险家模式', tiny: '9 片' },
}

function scramble(count: number): number[] {
  const arr = Array.from({ length: count }, (_, i) => i)
  for (let attempt = 0; attempt < 80; attempt++) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    if (arr.every((piece, index) => piece !== index)) return [...arr]
  }
  return arr.map((_, i) => (i + 1) % count)
}

export function PuzzleGame({ onExit, onComplete, muted, onToggleSound }: GameProps) {
  useNarration('puzzle_', 'puzzle_intro')
  const [difficulty, setDifficulty] = useState<Difficulty>('hard')
  const [pieces, setPieces] = useState<number[]>(() => scramble(9))
  const [locked, setLocked] = useState<boolean[]>(() => Array(9).fill(false))
  const [selected, setSelected] = useState<number | null>(null)
  const [drag, setDrag] = useState<{ from: number; dx: number; dy: number; moved: boolean } | null>(null)
  const [notice, setNotice] = useState('点一块画片，再点另一块，它们就会交换位置。')
  const [preview, setPreview] = useState(false)
  const [hintedPair, setHintedPair] = useState<[number, number] | null>(null)
  const [solved, setSolved] = useState(false)
  const [scoreFlash, setScoreFlash] = useState(0)
  const dragRef = useRef<{ from: number; startX: number; startY: number; moved: boolean; pointerId: number } | null>(null)
  const gridRef = useRef<HTMLDivElement>(null)
  const previewTimer = useRef<number | null>(null)
  const solvedRef = useRef(false)
  const onCompleteRef = useRef(onComplete)
  const { cols, rows } = DIFFICULTIES[difficulty]
  const count = cols * rows
  const correct = locked.filter(Boolean).length
  const progress = Math.round((correct / count) * 100)

  const reset = (nextDifficulty: Difficulty = difficulty) => {
    const next = DIFFICULTIES[nextDifficulty]
    setSolved(false)
    solvedRef.current = false
    setDifficulty(nextDifficulty)
    setPieces(scramble(next.cols * next.rows))
    setLocked(Array(next.cols * next.rows).fill(false))
    setSelected(null)
    setDrag(null)
    dragRef.current = null
    setPreview(false)
    setHintedPair(null)
    if (previewTimer.current) {
      window.clearTimeout(previewTimer.current)
      previewTimer.current = null
    }
    setNotice(nextDifficulty === 'easy' ? '四片小画片，拼起来刚刚好。' : '九片小画片飞散了，一块一块找回来吧。')
    audio.uiClick()
  }

  const swap = (a: number, b: number) => {
    if (solvedRef.current || a === b) return
    if (locked[a] || locked[b]) {
      audio.boop()
      const message = '这块画片已经亮晶晶地安家啦，换一块试试吧。'
      setNotice(message)
      say(message, 'narrator')
      return
    }
    const next = [...pieces]
    ;[next[a], next[b]] = [next[b], next[a]]
    const nextLocked = [...locked]
    let newLocks = 0
    for (const index of [a, b]) {
      if (next[index] === index) {
        nextLocked[index] = true
        newLocks++
      }
    }
    setPieces(next)
    setLocked(nextLocked)
    setSelected(null)
    setDrag(null)
    setHintedPair(null)
    if (newLocks > 0) {
      setScoreFlash((n) => n + 1)
      audio.sparkleTap(newLocks)
      if (newLocks > 1) audio.levelUp()
      const message = newLocks > 1 ? '哇！两块画片同时找到了家！' : '一块画片亮起来啦，梦之画更完整了。'
      setNotice(message)
      say(message, 'narrator')
    } else {
      audio.uiClick()
      setNotice('画片交换好了，再听听它们在说什么吧。')
    }
    if (nextLocked.every(Boolean) && !solvedRef.current) {
      solvedRef.current = true
      window.setTimeout(() => {
        setSolved(true)
        audio.levelUp()
      }, 440)
    }
  }

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    if (!solved) return
    setNotice('梦之画完整了！小兔正坐在月亮上，对我们笑呢。')
    const timer = window.setTimeout(() => onCompleteRef.current('puzzle'), 1900)
    return () => window.clearTimeout(timer)
  }, [solved])

  useEffect(() => {
    return () => {
      if (previewTimer.current) window.clearTimeout(previewTimer.current)
    }
  }, [])

  const showHint = () => {
    if (solved) return
    audio.hint()
    const candidates: Array<[number, number]> = []
    for (let index = 0; index < count; index++) {
      if (locked[index] || pieces[index] === index) continue
      const home = pieces[index]
      if (home >= 0 && home < count && !locked[home]) candidates.push([index, home])
    }
    const pair = candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : null
    setHintedPair(pair)
    setPreview(!pair)
    if (previewTimer.current) window.clearTimeout(previewTimer.current)
    previewTimer.current = window.setTimeout(() => {
      setPreview(false)
      setHintedPair(null)
      previewTimer.current = null
    }, 3200)
    const message = pair ? '这两片画片在偷偷使眼色，试着把它们换一换吧。' : '偷偷看一眼原图，再继续拼吧。'
    setNotice(message)
    say(message, 'rabbit')
  }

  const handleTap = (index: number) => {
    if (locked[index] || solved) return
    audio.uiClick()
    if (selected === null) {
      setSelected(index)
      setNotice('选好啦，再点另一块画片，和它换个位置。')
      return
    }
    if (selected === index) {
      setSelected(null)
      setNotice('先不换啦，可以重新选一块。')
      return
    }
    swap(selected, index)
  }

  const cellAt = (clientX: number, clientY: number) => {
    const node = gridRef.current
    if (!node) return null
    const rect = node.getBoundingClientRect()
    if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null
    const col = Math.min(cols - 1, Math.max(0, Math.floor(((clientX - rect.left) / rect.width) * cols)))
    const row = Math.min(rows - 1, Math.max(0, Math.floor(((clientY - rect.top) / rect.height) * rows)))
    return row * cols + col
  }

  const onPointerDown = (index: number) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (locked[index] || solved) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Dragging still works when capture is unavailable.
    }
    dragRef.current = {
      from: index,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
      pointerId: event.pointerId,
    }
    setDrag({ from: index, dx: 0, dy: 0, moved: false })
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = dragRef.current
    if (!current || current.pointerId !== event.pointerId) return
    const dx = event.clientX - current.startX
    const dy = event.clientY - current.startY
    const moved = current.moved || Math.hypot(dx, dy) > 7
    current.moved = moved
    if (moved) {
      event.preventDefault()
      setDrag({ from: current.from, dx, dy, moved: true })
    }
  }

  const onPointerUp = (index: number) => (event: ReactPointerEvent<HTMLButtonElement>) => {
    const current = dragRef.current
    if (!current || current.pointerId !== event.pointerId) return
    if (current.moved) {
      const target = cellAt(event.clientX, event.clientY)
      setDrag(null)
      dragRef.current = null
      if (target !== null && target !== index) {
        if (locked[target]) {
          setSelected(null)
          audio.boop()
          const message = '那里已经有一块安家的画片啦，换个空位试试。'
          setNotice(message)
          say(message, 'narrator')
        } else {
          swap(index, target)
        }
      } else {
        setSelected(index)
        setNotice('再点另一块画片，和它换个位置。')
      }
    } else {
      setDrag(null)
      dragRef.current = null
      handleTap(index)
    }
  }

  const onPointerCancel = () => {
    setDrag(null)
    dragRef.current = null
  }

  return (
    <GameFrame
      game={GAME_BY_ID.puzzle}
      onExit={onExit}
      muted={muted}
      onToggleSound={onToggleSound}
      className="puzzle-game"
    >
      <div className="puzzle-world">
        <div className="puzzle-sky" aria-hidden="true">
          <div className="puzzle-aurora puzzle-aurora-one" />
          <div className="puzzle-aurora puzzle-aurora-two" />
          <div className="puzzle-moon-disc" />
          <div className="puzzle-stars">
            {Array.from({ length: 34 }, (_, i) => (
              <i
                key={i}
                style={
                  {
                    left: `${(i * 31 + 5) % 98}%`,
                    top: `${(i * 23 + 7) % 90}%`,
                    animationDelay: `${(i % 9) * 0.45}s`,
                    opacity: 0.25 + (i % 5) * 0.13,
                  } as CSSProperties
                }
              />
            ))}
          </div>
          <div className="puzzle-comet" />
          <div className="puzzle-cloud puzzle-cloud-one" />
          <div className="puzzle-cloud puzzle-cloud-two" />
          <div className="puzzle-cloud puzzle-cloud-three" />
          <div className="puzzle-dust">
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} style={{ '--i': i } as CSSProperties}>
                ✦
              </span>
            ))}
          </div>
        </div>

        <div className="puzzle-stage">
          <aside className="puzzle-aside puzzle-aside-left">
            <div className="puzzle-eyebrow">
              <SparkleIcon size={15} /> A DREAM, IN PIECES
            </div>
            <h1>把梦之画<br />拼回来</h1>
            <p className="puzzle-aside-lead">九片星光画片被夜风吹散啦。帮小兔把它们放回月亮身边吧。</p>
            <div className="puzzle-bunny-card">
              <div className="puzzle-bunny-face" aria-hidden="true">
                <span className="bunny-ear bunny-ear-left" />
                <span className="bunny-ear bunny-ear-right" />
                <span className="bunny-face-inner">
                  <i />
                  <i />
                  <b />
                </span>
              </div>
              <div className="puzzle-bunny-bubble">
                <strong>小兔的悄悄话</strong>
                <span>拼对的画片会发光，还会自己锁住，不会跑掉哦。</span>
              </div>
            </div>
            <div className="puzzle-tip-note">
              <span aria-hidden="true">✦</span>
              先看颜色，再找边边，角落的星星是路标。
            </div>
          </aside>

          <div className="puzzle-center">
            <div className="puzzle-caption">
              <span className="puzzle-caption-line" />
              <span>梦之画 · 星月小兔</span>
              <span className="puzzle-caption-line" />
            </div>

            <div className={`puzzle-frame ${solved ? 'is-solved' : ''}`}>
              <div className="puzzle-frame-top" aria-hidden="true">
                <span>✦</span>
                <i />
                <span>✧</span>
              </div>
              <div
                ref={gridRef}
                className={`puzzle-grid ${drag?.moved ? 'is-dragging' : ''} ${solved ? 'is-solved' : ''} ${preview ? 'is-previewing' : ''}`}
                style={
                  {
                    '--cols': cols,
                    '--rows': rows,
                    '--gap': cols === 2 ? '10px' : '7px',
                  } as CSSProperties
                }
              >
                {pieces.map((piece, index) => {
                  const pieceRow = Math.floor(piece / cols)
                  const pieceCol = piece % cols
                  const isLocked = locked[index]
                  const isSelected = selected === index
                  const isDragging = drag?.moved && drag.from === index
                  const isHinted = hintedPair?.includes(index) ?? false
                  const bgPos = `${cols === 1 ? 0 : (pieceCol / (cols - 1)) * 100}% ${rows === 1 ? 0 : (pieceRow / (rows - 1)) * 100}%`
                  return (
                    <button
                      key={`${difficulty}-${index}`}
                      type="button"
                      className={`puzzle-tile ${isSelected ? 'is-selected' : ''} ${isLocked ? 'is-locked' : ''} ${isDragging ? 'is-dragging' : ''} ${isHinted ? 'is-hinted' : ''}`}
                      style={
                        {
                          backgroundImage: puzzleArtUrl,
                          backgroundSize: `${cols * 100}% ${rows * 100}%`,
                          backgroundPosition: bgPos,
                          '--tile-index': index,
                          transform: isDragging
                            ? `translate3d(${drag.dx}px, ${drag.dy}px, 0) scale(1.055) rotate(${Math.max(-5, Math.min(5, drag.dx * 0.035))}deg)`
                            : isSelected
                              ? 'scale(.94) rotate(-.8deg)'
                              : undefined,
                        } as CSSProperties
                      }
                      onPointerDown={onPointerDown(index)}
                      onPointerMove={onPointerMove}
                      onPointerUp={onPointerUp(index)}
                      onPointerCancel={onPointerCancel}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          handleTap(index)
                        }
                      }}
                      disabled={isLocked || solved}
                      aria-label={isLocked ? `第 ${index + 1} 格，画片已经拼好` : `第 ${index + 1} 格画片，选择或拖动来交换`}
                      aria-pressed={isSelected}
                    >
                      <span className="puzzle-tile-shine" aria-hidden="true" />
                      {isLocked && (
                        <span className="puzzle-tile-lock" aria-hidden="true">
                          <StarIcon size={18} />
                        </span>
                      )}
                      <span className="puzzle-tile-number" aria-hidden="true">
                        {piece + 1}
                      </span>
                    </button>
                  )
                })}
                <div className={`puzzle-preview ${preview ? 'is-visible' : ''}`} aria-hidden="true" style={{ backgroundImage: puzzleArtUrl }} />
                <div className={`puzzle-solved-layer ${solved ? 'is-visible' : ''}`} aria-hidden="true">
                  <div className="puzzle-solved-art" style={{ backgroundImage: puzzleArtUrl }} />
                  <div className="puzzle-solved-rays" />
                  <div className="puzzle-solved-sparkles">
                    {Array.from({ length: 14 }, (_, i) => (
                      <span
                        key={i}
                        style={{
                          left: `${8 + ((i * 43) % 85)}%`,
                          top: `${9 + ((i * 31) % 80)}%`,
                          fontSize: `${8 + (i % 4) * 4}px`,
                          animationDelay: `${i * -0.25}s`,
                        }}
                      >✦</span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="puzzle-frame-bottom">
                <span className="puzzle-frame-stars" aria-hidden="true">✦ ✧ ✦</span>
                <span className={`puzzle-frame-note ${solved ? 'is-shining' : ''}`}>
                  {solved ? '梦之画完整了！' : '每一块，都是一小片梦'}
                </span>
              </div>
            </div>

            <div className="puzzle-notice" aria-live="polite">
              <span className="puzzle-notice-spark" aria-hidden="true">
                ✦
              </span>
              {notice}
            </div>

            <div className="puzzle-toolbar">
              <div className="puzzle-difficulty" role="group" aria-label="选择拼图难度">
                {(Object.keys(DIFFICULTIES) as Difficulty[]).map((key) => {
                  const item = DIFFICULTIES[key]
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`puzzle-segment ${difficulty === key ? 'is-active' : ''}`}
                      onClick={() => {
                        if (difficulty !== key) {
                          reset(key)
                          say(
                            key === 'easy' ? '四片小画片，拼起来刚刚好。' : '九片小画片飞散了，一块一块找回来吧。',
                            'narrator',
                          )
                        }
                      }}
                      aria-pressed={difficulty === key}
                    >
                      <strong>{item.label}</strong>
                      <small>{item.tiny}</small>
                    </button>
                  )
                })}
              </div>
              <div className="puzzle-actions">
                <button type="button" className="puzzle-action-button" onClick={showHint} disabled={solved}>
                  <span aria-hidden="true">👀</span> 看提示
                </button>
                <button
                  type="button"
                  className="puzzle-action-button puzzle-action-quiet"
                  onClick={() => {
                    reset()
                    const message = '画片重新飞散啦，再拼一次吧。'
                    setNotice(message)
                    say(message, 'narrator')
                  }}
                  disabled={solved}
                  aria-label="重新打乱拼图"
                >
                  <span aria-hidden="true">↻</span> 重来
                </button>
              </div>
            </div>
          </div>

          <aside className="puzzle-aside puzzle-aside-right">
            <div
              className="puzzle-progress-card"
              style={{ '--progress': `${progress}%` } as CSSProperties}
            >
              <div className="puzzle-progress-top">
                <span className="eyebrow">DREAM PROGRESS</span>
                <span className="puzzle-progress-star">
                  <StarIcon size={22} />
                </span>
              </div>
              <div className="puzzle-progress-ring">
                <div>
                  <strong>{correct}</strong>
                  <span> / {count}</span>
                </div>
                <small>片画片</small>
              </div>
              <p>{progress === 100 ? '整幅梦之画都被你点亮啦！' : progress >= 55 ? '已经能看见小兔的耳朵啦，继续加油。' : '每拼对一块，月亮就亮一点。'}</p>
              <div className="puzzle-mini-stars">
                {Array.from({ length: count }, (_, i) => (
                  <span key={i} className={i < correct ? 'is-lit' : ''} />
                ))}
              </div>
            </div>
            <div className="puzzle-preview-card">
              <span className="puzzle-preview-label">原图在这里</span>
              <div className="puzzle-preview-thumb" style={{ backgroundImage: puzzleArtUrl }} />
              <p>拼图完成后，会有一份月光小礼物。</p>
            </div>
            <div className="puzzle-cosy-note">
              <span aria-hidden="true">🌙</span>
              如果拼累了，可以把画片放下，去云上吹一会儿风。
            </div>
          </aside>
        </div>

        <div className={`puzzle-victory ${solved ? 'is-visible' : ''}`} role="status" aria-live="polite" aria-hidden={!solved}>
          <span className="puzzle-victory-star" aria-hidden="true">
            ✦
          </span>
          <span className="eyebrow">A COMPLETE LITTLE DREAM</span>
          <h2>梦之画，完整啦！</h2>
          <p>小兔坐在月亮上数星星，而你是把这幅画找回来的小小魔法师。</p>
        </div>
      </div>
    </GameFrame>
  )
}
