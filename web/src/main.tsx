import React from 'react'
import ReactDOM from 'react-dom/client'
import { ConfigProvider, setDefaultConfig } from 'antd-mobile'
import enUS from 'antd-mobile/es/locales/en-US'
import 'antd-mobile/es/global'
import './styles.css'
import { App } from './App'
import { api, initBridge } from './bridge'
import { startScaling, setSystemScale } from './scale'
import { applyFont } from './fonts'
import { applyTheme } from './theme'

// Size the interface to the window before anything is drawn, and keep it in step as the window changes.
startScaling()
applyFont()

// Ant Design Mobile ships Chinese labels by default (Picker "确定/取消", Dialog, and so on).
// Pop-ups such as Picker.prompt are rendered outside the React tree, so the English locale is
// set as the library default as well as on the provider.
setDefaultConfig({ locale: enUS })

initBridge().then(async () => {
  // Follow Android's font-size setting (the activity restarts when it changes, so reading it once is enough).
  try { setSystemScale(api.fontScale()) } catch { /* keep the default size */ }
  // Browser preview only: ?gallery=splash shows every badge splash instead of the app.
  let page = <App />
  if (!('Native' in window) && new URLSearchParams(location.search).get('gallery') === 'splash') {
    const [{ SplashGallery }, { allUnlocks }] = await Promise.all([import('./SplashGallery'), import('./mock')])
    page = <SplashGallery unlocks={allUnlocks()} />
    applyTheme('violet', true)    // dark, where colour decisions are made
  }
  // Browser preview only: ?gallery=rings shows the six timer-ring designs at about two thirds.
  if (!('Native' in window) && new URLSearchParams(location.search).get('gallery') === 'rings') {
    const { Ring } = await import('./components/Ring')
    page = (
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 28, padding: 28, background: 'var(--bg)', minHeight: '100vh' }}>
        {[1, 2, 3, 4, 5, 6].map(n => (
          <div key={n} style={{ textAlign: 'center', color: 'var(--dim)' }}>
            <div className="ring-box" style={{ height: 260, margin: '0 auto 8px' }}>
              <Ring progress={0.68} variant={n} minutes={60} />
              <div className="ring-center"><div className="timer">18:26</div><div className="subtitle">5 more breaks to keep your streak</div></div>
            </div>
            <div>Version {n}</div>
          </div>
        ))}
      </div>
    )
    applyTheme('violet', true)
  }
  // Browser preview only: ?gallery=meters shows the six breaks-meter designs at 3 of 8.
  if (!('Native' in window) && new URLSearchParams(location.search).get('gallery') === 'meters') {
    const { BreakMeter } = await import('./components/BreakMeter')
    page = (
      <div className="meter-gallery" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 24, padding: 24, background: 'var(--bg)', minHeight: '100vh' }}>
        {[1, 2, 3, 4, 5, 6].map(n => (
          <div key={n} style={{ textAlign: 'center', color: 'var(--dim)' }}>
            <BreakMeter value={3} goal={8} variant={n} />
            <div>Version {n}</div>
          </div>
        ))}
      </div>
    )
    applyTheme('violet', true)
  }  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <ConfigProvider locale={enUS}>
        {page}
      </ConfigProvider>
    </React.StrictMode>,
  )
})
