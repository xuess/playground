import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { AlbumModal, BuddyId, GameFrame, HubChrome, RewardModal, Welcome } from './components/Shell'
import { DreamErrorBoundary } from './components/ErrorBoundary'
import { audio } from './lib/audio'
import { preloadNarration, sayGroup } from './lib/narration'
import { GAME_BY_ID, GAMES, GameId, loadBadges, saveBadges } from './lib/games'
import { readStorage, writeStorage } from './lib/storage'

// The hub and the five games live in their own chunks. The welcome UI can
// paint before the 3D scene streams in, and each little island is cached
// separately instead of blocking the whole park behind one giant bundle.
const HubScene = lazy(() => import('./scenes/HubScene'))
const CrittersGame = lazy(() => import('./games/CrittersGame').then((m) => ({ default: m.CrittersGame })))
const BubblesGame = lazy(() => import('./games/BubblesGame').then((m) => ({ default: m.BubblesGame })))
const PuzzleGame = lazy(() => import('./games/PuzzleGame').then((m) => ({ default: m.PuzzleGame })))
const AtelierGame = lazy(() => import('./games/AtelierGame').then((m) => ({ default: m.AtelierGame })))
const TreasureGame = lazy(() => import('./games/TreasureGame').then((m) => ({ default: m.TreasureGame })))
const GardenGame = lazy(() => import('./games/GardenGame').then((m) => ({ default: m.GardenGame })))
const PostGame = lazy(() => import('./games/PostGame').then((m) => ({ default: m.PostGame })))

type RewardState = { id: GameId; isNew: boolean } | null

function readBuddy(): BuddyId {
  const value = readStorage('dreamland-buddy')
  if (value === 'bunny' || value === 'cat' || value === 'bear') return value
  return 'bunny'
}

function HubLoading() {
  return (
    <div className="scene-loading hub-loading" role="status">
      <span className="scene-loading-cloud" aria-hidden="true">☁️</span>
      <strong>云端小岛正在醒来…</strong>
      <span>数三颗星星就好</span>
    </div>
  )
}

function GameLoading({
  id,
  onExit,
  muted,
  onToggleSound,
}: {
  id: GameId
  onExit: () => void
  muted: boolean
  onToggleSound: () => void
}) {
  const game = GAME_BY_ID[id]
  return (
    <GameFrame
      game={game}
      onExit={onExit}
      muted={muted}
      onToggleSound={onToggleSound}
      className="game-loading-frame"
    >
      <div className="scene-loading game-loading-body" role="status">
        <span className="scene-loading-cloud" aria-hidden="true">☁️</span>
        <strong>{game.title}正在铺云朵路…</strong>
        <span>马上就可以玩啦</span>
      </div>
    </GameFrame>
  )
}

export default function App() {
  const [entered, setEntered] = useState(false)
  const [activeGame, setActiveGame] = useState<GameId | null>(null)
  const [gameRound, setGameRound] = useState(0)
  const [badges, setBadges] = useState<GameId[]>(() => loadBadges())
  const [albumOpen, setAlbumOpen] = useState(false)
  const [muted, setMuted] = useState(() => audio.muted)
  const [buddy, setBuddy] = useState<BuddyId>(readBuddy)
  const [reward, setReward] = useState<RewardState>(null)
  const [secret, setSecret] = useState<{ kind: 'moon' | 'whale'; text: string } | null>(null)
  const rewardTimeout = useRef<number | null>(null)
  const secretTimeout = useRef<number | null>(null)

  useEffect(() => {
    saveBadges(badges)
  }, [badges])

  useEffect(() => {
    writeStorage('dreamland-buddy', buddy)
  }, [buddy])

  useEffect(() => {
    return () => {
      if (rewardTimeout.current) window.clearTimeout(rewardTimeout.current)
      if (secretTimeout.current) window.clearTimeout(secretTimeout.current)
    }
  }, [])

  // Warm the hub chunk while the child is still choosing a buddy.
  useEffect(() => {
    void preloadNarration('welcome_')
    const timer = window.setTimeout(() => {
      void import('./scenes/HubScene').catch(() => {})
    }, 600)
    return () => window.clearTimeout(timer)
  }, [])

  // Speak a warm welcome once the child steps onto the island. Clips for the
  // hub, secrets, album and reward modal are warmed in the background.
  useEffect(() => {
    if (!entered) return
    void preloadNarration('hub_')
    void preloadNarration('secret_')
    void preloadNarration('album_')
    void preloadNarration('reward_')
    const timer = window.setTimeout(() => {
      if (badges.length === GAMES.length) sayGroup('hub_all_done')
      else sayGroup(`welcome_enter_${buddy}`)
    }, 420)
    return () => window.clearTimeout(timer)
    // Only once per entry; badge/buddy updates should not replay the welcome.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entered])

  // Once inside the park, quietly warm the five game chunks so every island
  // opens instantly. This happens while the hub is already interactive.
  useEffect(() => {
    if (!entered) return
    const timer = window.setTimeout(() => {
      void import('./games/CrittersGame').catch(() => {})
      void import('./games/BubblesGame').catch(() => {})
      void import('./games/PuzzleGame').catch(() => {})
      void import('./games/AtelierGame').catch(() => {})
      void import('./games/TreasureGame').catch(() => {})
      void import('./games/GardenGame').catch(() => {})
      void import('./games/PostGame').catch(() => {})
    }, 1200)
    return () => window.clearTimeout(timer)
  }, [entered])

  const toggleSound = () => {
    const next = !muted
    audio.init()
    audio.setMuted(next)
    setMuted(next)
    if (!next) {
      window.setTimeout(() => audio.uiClick(), 60)
    }
  }

  const enterDream = () => {
    audio.init()
    audio.startAmbient()
    audio.setMuted(muted)
    if (!muted) audio.magicOpen()
    setEntered(true)
  }

  const playGame = (id: GameId) => {
    audio.init()
    audio.magicOpen()
    audio.cancelNarration()
    setAlbumOpen(false)
    setReward(null)
    setSecret(null)
    if (secretTimeout.current) {
      window.clearTimeout(secretTimeout.current)
      secretTimeout.current = null
    }
    setGameRound((round) => round + 1)
    setActiveGame(id)
  }

  const exitGame = () => {
    audio.cancelNarration()
    if (rewardTimeout.current) {
      window.clearTimeout(rewardTimeout.current)
      rewardTimeout.current = null
    }
    setReward(null)
    setActiveGame(null)
  }

  const completeGame = (id: GameId) => {
    const isNew = !badges.includes(id)
    if (isNew) {
      const next = [...badges, id]
      setBadges(next)
      saveBadges(next)
    }
    if (rewardTimeout.current) window.clearTimeout(rewardTimeout.current)
    rewardTimeout.current = window.setTimeout(() => {
      audio.success()
      setReward({ id, isNew })
      rewardTimeout.current = null
    }, 500)
  }

  const closeReward = () => {
    const allDone = badges.length === GAMES.length && !!reward?.isNew
    audio.cancelNarration()
    setReward(null)
    setActiveGame(null)
    if (!muted) audio.uiBack()
    if (allDone) {
      window.setTimeout(() => sayGroup('hub_all_done'), 480)
    }
  }

  const replay = () => {
    audio.cancelNarration()
    setReward(null)
    setGameRound((round) => round + 1)
    if (!muted) audio.uiClick()
  }

  const showAlbum = () => {
    if (!muted) audio.uiClick()
    setAlbumOpen(true)
    sayGroup('album_open')
  }

  const resetProgress = () => {
    audio.cancelNarration()
    setBadges([])
    saveBadges([])
    setAlbumOpen(false)
    if (!muted) audio.uiBack()
  }

  const showSecret = (kind: 'moon' | 'whale') => {
    const text =
      kind === 'moon'
        ? '月亮打了个哈欠，把一小片月光放进了你的口袋。'
        : '大鲸鱼轻轻唱了一句，云朵都停下来听。'
    setSecret({ kind, text })
    if (!muted) {
      if (kind === 'moon') audio.hint()
      else audio.treasure()
    }
    sayGroup(kind === 'moon' ? 'secret_moon' : 'secret_whale')
    if (secretTimeout.current) window.clearTimeout(secretTimeout.current)
    secretTimeout.current = window.setTimeout(() => {
      setSecret(null)
      secretTimeout.current = null
    }, 5200)
  }

  const gameProps = {
    onExit: exitGame,
    onComplete: completeGame,
    muted,
    onToggleSound: toggleSound,
  }

  return (
    <div className={`app ${entered ? 'is-entered' : 'is-welcoming'} ${activeGame ? 'is-playing' : ''}`}>
      {activeGame ? (
        <div className="game-host" key={`${activeGame}-${gameRound}`}>
          <DreamErrorBoundary
            key={`${activeGame}-${gameRound}-boundary`}
            label={GAME_BY_ID[activeGame].title}
            onHome={exitGame}
            homeLabel="回乐园"
          >
            <Suspense
              fallback={
                <GameLoading
                  id={activeGame}
                  onExit={exitGame}
                  muted={muted}
                  onToggleSound={toggleSound}
                />
              }
            >
              {activeGame === 'critters' && <CrittersGame {...gameProps} />}
              {activeGame === 'bubbles' && <BubblesGame {...gameProps} />}
              {activeGame === 'puzzle' && <PuzzleGame {...gameProps} />}
              {activeGame === 'atelier' && <AtelierGame {...gameProps} />}
              {activeGame === 'treasure' && <TreasureGame {...gameProps} />}
              {activeGame === 'garden' && <GardenGame {...gameProps} />}
              {activeGame === 'post' && <PostGame {...gameProps} />}
            </Suspense>
          </DreamErrorBoundary>
        </div>
      ) : (
        <div className="hub">
          <DreamErrorBoundary
            label="云端小岛"
            onHome={() => window.location.reload()}
            homeLabel="刷新页面"
          >
            <Suspense fallback={<HubLoading />}>
              <HubScene badges={badges} onSelect={playGame} onSecret={showSecret} />
            </Suspense>
          </DreamErrorBoundary>
          {entered && (
            <>
              <HubChrome
                buddy={buddy}
                badges={badges}
                onAlbum={showAlbum}
                muted={muted}
                onToggleSound={toggleSound}
              />
              {badges.length === GAMES.length && <div className="hub-crown" aria-hidden="true">👑</div>}
              {secret && (
                <div className={`hub-secret-toast is-${secret.kind}`} role="status">
                  <span className="hub-secret-emoji" aria-hidden="true">
                    {secret.kind === 'moon' ? '🌙' : '🐋'}
                  </span>
                  <p>{secret.text}</p>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {!entered && (
        <Welcome
          buddy={buddy}
          onBuddy={setBuddy}
          onEnter={enterDream}
          muted={muted}
          onToggleSound={toggleSound}
        />
      )}

      {albumOpen && (
        <AlbumModal
          badges={badges}
          onClose={() => {
            audio.cancelNarration()
            setAlbumOpen(false)
          }}
          onPlay={playGame}
          onReset={resetProgress}
        />
      )}

      {reward && (
        <RewardModal
          gameId={reward.id}
          isNew={reward.isNew}
          count={badges.length}
          onHome={closeReward}
          onReplay={replay}
        />
      )}
    </div>
  )
}
