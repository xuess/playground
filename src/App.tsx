import { useEffect, useRef, useState } from 'react'
import { AlbumModal, BuddyId, HubChrome, RewardModal, Welcome } from './components/Shell'
import { audio } from './lib/audio'
import { GameId, loadBadges, saveBadges } from './lib/games'
import { HubScene } from './scenes/HubScene'
import { CrittersGame } from './games/CrittersGame'
import { BubblesGame } from './games/BubblesGame'
import { PuzzleGame } from './games/PuzzleGame'
import { AtelierGame } from './games/AtelierGame'
import { TreasureGame } from './games/TreasureGame'

type RewardState = { id: GameId; isNew: boolean } | null

function readBuddy(): BuddyId {
  try {
    const value = window.localStorage.getItem('dreamland-buddy')
    if (value === 'bunny' || value === 'cat' || value === 'bear') return value
  } catch {
    // No worries if storage is shy.
  }
  return 'bunny'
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
  const rewardTimeout = useRef<number | null>(null)

  useEffect(() => {
    saveBadges(badges)
  }, [badges])

  useEffect(() => {
    window.localStorage.setItem('dreamland-buddy', buddy)
  }, [buddy])

  useEffect(() => {
    return () => {
      if (rewardTimeout.current) window.clearTimeout(rewardTimeout.current)
    }
  }, [])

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
    setAlbumOpen(false)
    setReward(null)
    setGameRound((round) => round + 1)
    setActiveGame(id)
  }

  const exitGame = () => {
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
    setReward(null)
    setActiveGame(null)
    if (!muted) audio.uiBack()
  }

  const replay = () => {
    setReward(null)
    setGameRound((round) => round + 1)
    if (!muted) audio.uiClick()
  }

  const showAlbum = () => {
    if (!muted) audio.uiClick()
    setAlbumOpen(true)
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
          {activeGame === 'critters' && <CrittersGame {...gameProps} />}
          {activeGame === 'bubbles' && <BubblesGame {...gameProps} />}
          {activeGame === 'puzzle' && <PuzzleGame {...gameProps} />}
          {activeGame === 'atelier' && <AtelierGame {...gameProps} />}
          {activeGame === 'treasure' && <TreasureGame {...gameProps} />}
        </div>
      ) : (
        <div className="hub">
          <HubScene badges={badges} onSelect={playGame} />
          {entered && (
            <>
              <HubChrome
                buddy={buddy}
                badges={badges}
                onAlbum={showAlbum}
                muted={muted}
                onToggleSound={toggleSound}
              />
              {badges.length === 5 && <div className="hub-crown" aria-hidden="true">👑</div>}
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
        <AlbumModal badges={badges} onClose={() => setAlbumOpen(false)} onPlay={playGame} />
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
