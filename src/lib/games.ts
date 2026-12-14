import { readStorage, writeStorage } from './storage'

export type GameId = 'critters' | 'bubbles' | 'puzzle' | 'atelier' | 'treasure' | 'garden' | 'post'

export type GameMeta = {
  id: GameId
  title: string
  shortTitle: string
  subtitle: string
  prompt: string
  emoji: string
  color: string
  deep: string
  glow: string
  reward: {
    name: string
    emoji: string
    line: string
  }
}

export const GAMES: GameMeta[] = [
  {
    id: 'critters',
    title: '云兽谷',
    shortTitle: '云兽谷',
    subtitle: '和毛茸茸做朋友',
    prompt: '拍拍云兽，再喂一颗星星果！',
    emoji: '🐾',
    color: '#ffb8d3',
    deep: '#c95a8d',
    glow: '#ffe1ee',
    reward: {
      name: '云兽好朋友',
      emoji: '🐰',
      line: '棉棉、布布、点点都把你当成最好的朋友啦！',
    },
  },
  {
    id: 'bubbles',
    title: '泡泡音乐会',
    shortTitle: '泡泡音乐会',
    subtitle: '每颗泡泡都会唱歌',
    prompt: '点破泡泡，和大鲸鱼开一场月光音乐会！',
    emoji: '🫧',
    color: '#9ee8f4',
    deep: '#287d9c',
    glow: '#dbfbff',
    reward: {
      name: '歌鲸合唱团',
      emoji: '🐋',
      line: '月光下的泡泡歌声，连星星都听入迷了。',
    },
  },
  {
    id: 'puzzle',
    title: '星月拼图',
    shortTitle: '星月拼图',
    subtitle: '拼回一幅梦之画',
    prompt: '把飘散的小画片拼回月亮上吧！',
    emoji: '🧩',
    color: '#c9b6ff',
    deep: '#6752ba',
    glow: '#eee7ff',
    reward: {
      name: '星月使者',
      emoji: '🌙',
      line: '完整的梦之画出现了：小兔正坐在月亮上数星星。',
    },
  },
  {
    id: 'atelier',
    title: '彩虹画室',
    shortTitle: '彩虹画室',
    subtitle: '把想象画出来',
    prompt: '选一支魔法画笔，让白纸长出彩虹吧！',
    emoji: '🎨',
    color: '#ffd48e',
    deep: '#b56c20',
    glow: '#fff1d5',
    reward: {
      name: '彩虹小画家',
      emoji: '🖌️',
      line: '你的画里藏着一整个会发光的梦。',
    },
  },
  {
    id: 'treasure',
    title: '星宝探险',
    shortTitle: '星宝探险',
    subtitle: '夜光岛上的小寻宝',
    prompt: '转一转小岛，把躲起来的五颗星宝找出来！',
    emoji: '🔭',
    color: '#a8e7b8',
    deep: '#327b61',
    glow: '#e1ffdf',
    reward: {
      name: '寻星小勇士',
      emoji: '🔭',
      line: '五颗失去光芒的小星星，又回到夜空里跳舞了。',
    },
  },
  {
    id: 'garden',
    title: '云芽花园',
    shortTitle: '云芽花园',
    subtitle: '种下一颗梦，等它开花',
    prompt: '浇水、晒太阳、说悄悄话，把三朵梦之花养大吧！',
    emoji: '🌷',
    color: '#b8e8ad',
    deep: '#3f8b5c',
    glow: '#e9ffe4',
    reward: {
      name: '云芽园丁',
      emoji: '🌷',
      line: '三朵梦之花一起打开花瓣，连风都带着甜甜的香气。',
    },
  },
  {
    id: 'post',
    title: '星星小邮局',
    shortTitle: '星星小邮局',
    subtitle: '把星光信件送回家',
    prompt: '看看信上的颜色、形状和星星数量，把它送进正确的信箱吧！',
    emoji: '📮',
    color: '#ffd8a2',
    deep: '#a0632b',
    glow: '#fff0d6',
    reward: {
      name: '星光邮递员',
      emoji: '📮',
      line: '最后一封信也找到了家，星星们开始读你送来的光。',
    },
  },
]

export const GAME_BY_ID = Object.fromEntries(GAMES.map((g) => [g.id, g])) as Record<GameId, GameMeta>

export type GameProps = {
  onExit: () => void
  onComplete: (id: GameId) => void
  muted: boolean
  onToggleSound: () => void
}

export type BadgeId = GameId

export function loadBadges(): BadgeId[] {
  try {
    const raw = readStorage('dreamland-badges')
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    const valid = parsed.filter((id): id is BadgeId => GAMES.some((g) => g.id === id))
    return Array.from(new Set(valid)).slice(0, GAMES.length)
  } catch {
    return []
  }
}

export function saveBadges(badges: BadgeId[]) {
  writeStorage('dreamland-badges', JSON.stringify(badges))
}
