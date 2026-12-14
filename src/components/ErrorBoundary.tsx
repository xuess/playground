import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = {
  children: ReactNode
  label?: string
  onHome?: () => void
  homeLabel?: string
}

type State = {
  hasError: boolean
}

/**
 * A soft landing when WebGL, a lazy chunk or a scene fails.
 * React error boundaries only catch render/lifecycle errors, which is exactly
 * what a broken 3D canvas tends to throw.
 */
export class DreamErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error('[dreamland] scene boundary caught an error', error, info.componentStack)
  }

  private retry = () => {
    this.setState({ hasError: false })
  }

  render() {
    const { children, label, onHome, homeLabel = '回乐园' } = this.props
    if (!this.state.hasError) return children
    return (
      <div className="dream-fallback" role="alert">
        <div className="dream-fallback-cloud" aria-hidden="true">
          ☁️
        </div>
        <span className="eyebrow">A SMALL CLOUD PAUSED</span>
        <h2>{label ? `${label}暂时躲进云里了` : '这朵云暂时打了个盹'}</h2>
        <p>别担心，小岛没有消失。可以再试一次，或者先回乐园玩别的小游戏。</p>
        <div className="dream-fallback-actions">
          <button type="button" className="candy-button candy-button-primary" onClick={this.retry}>
            再试一次
          </button>
          {onHome && (
            <button type="button" className="candy-button candy-button-secondary" onClick={onHome}>
              {homeLabel}
            </button>
          )}
        </div>
        <button type="button" className="dream-fallback-reload" onClick={() => window.location.reload()}>
          刷新页面
        </button>
      </div>
    )
  }
}
