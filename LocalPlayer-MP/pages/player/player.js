const app = getApp()

const FITS = ['contain', 'fill', 'cover']
const FIT_LABELS = ['适应', '拉伸', '裁剪']
const RATES = [0.5, 0.8, 1.0, 1.25, 1.5, 2.0, 3.0]

function fmt(sec) {
  if (!sec || sec < 0) sec = 0
  const s = Math.floor(sec)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = s % 60
  const pad = n => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(ss)}` : `${m}:${pad(ss)}`
}

Page({
  data: {
    current: {},
    index: 0,
    total: 0,
    duration: 0,
    position: 0,
    posText: '0:00',
    durText: '0:00',
    playing: false,
    showUI: true,
    pipActive: false,
    rate: 1,
    fit: 'contain',
    fitLabel: '适应',
    autoNext: true,
    loop: false
  },

  onLoad(options) {
    const index = Number(options.index || 0)
    const playlist = app.globalData.playlist
    const s = app.globalData.settings
    const current = playlist[index] || {}

    this.setData({
      index,
      total: playlist.length,
      current,
      rate: s.rate || 1,
      fit: s.fit || 'contain',
      fitLabel: FIT_LABELS[Math.max(0, FITS.indexOf(s.fit))],
      autoNext: s.autoNext !== false,
      loop: !!s.loop
    })

    this.videoCtx = wx.createVideoContext('mainVideo', this)
    this.hideTimer = null
    this.resetHideTimer()
  },

  onReady() {
    // 设置倍速：部分 iOS 需要在拿到 videoContext 后设置
    this.applyRate()
  },

  onShow() {
    if (this.videoCtx && this.data.pipActive) {
      this.setData({ pipActive: false })
    }
  },

  applyRate() {
    if (!this.videoCtx) return
    try {
      this.videoCtx.playbackRate(this.data.rate)
    } catch (e) {
      console.warn('playbackRate not supported', e)
    }
  },

  onPlay() {
    this.setData({ playing: true })
    this.applyRate()
    this.resetHideTimer()
  },

  onPause() {
    this.setData({ playing: false })
  },

  onTimeUpdate(e) {
    const detail = e.detail || {}
    const position = detail.currentTime || 0
    const duration = detail.duration || this.data.duration
    this.setData({
      position,
      duration,
      posText: fmt(position),
      durText: fmt(duration)
    })
  },

  onLoaded(e) {
    const d = (e.detail && e.detail.duration) || 0
    if (d > 0) this.setData({ duration: d, durText: fmt(d) })
  },

  onSeeking(e) {
    const pos = Number(e.detail.value)
    this.setData({ position: pos, posText: fmt(pos) })
  },

  onSeek(e) {
    const pos = Number(e.detail.value)
    if (this.videoCtx) this.videoCtx.seek(pos)
    this.setData({ position: pos, posText: fmt(pos) })
  },

  togglePlay() {
    if (!this.videoCtx) return
    if (this.data.playing) this.videoCtx.pause()
    else this.videoCtx.play()
    this.resetHideTimer()
  },

  onTapScreen() {
    this.setData({ showUI: !this.data.showUI })
    if (this.data.showUI) this.resetHideTimer()
  },

  resetHideTimer() {
    if (this.hideTimer) clearTimeout(this.hideTimer)
    this.hideTimer = setTimeout(() => {
      if (this.data.playing) this.setData({ showUI: false })
    }, 5000)
  },

  cycleRate() {
    const idx = RATES.indexOf(this.data.rate)
    const next = RATES[(idx + 1) % RATES.length]
    this.setData({ rate: next }, () => {
      this.applyRate()
      this.resetHideTimer()
    })
  },

  cycleFit() {
    const idx = FITS.indexOf(this.data.fit)
    const next = (idx + 1) % FITS.length
    this.setData({ fit: FITS[next], fitLabel: FIT_LABELS[next] }, () => {
      this.resetHideTimer()
    })
  },

  onFullscreen() {
    if (!this.videoCtx) return
    this.videoCtx.requestFullScreen({ direction: 90 })
  },

  onPip() {
    // picture-in-picture-mode="both" 下，返回上一页会触发小窗
    wx.navigateBack({
      fail: () => {}
    })
  },

  onPrev() {
    this.switchVideo(-1)
  },

  onNext() {
    this.switchVideo(1)
  },

  switchVideo(step) {
    const playlist = app.globalData.playlist
    if (!playlist.length) return
    let next = this.data.index + step
    if (next < 0) next = playlist.length - 1
    if (next >= playlist.length) {
      if (this.data.loop) next = 0
      else {
        wx.showToast({ title: '已是最后一个', icon: 'none' })
        return
      }
    }
    this.setData({
      index: next,
      current: playlist[next],
      position: 0,
      posText: '0:00',
      duration: 0,
      durText: '0:00'
    }, () => {
      this.applyRate()
      this.resetHideTimer()
    })
  },

  onEnded() {
    if (!this.data.autoNext) return
    this.switchVideo(1)
  },

  onError(e) {
    console.error('video error', e && e.detail)
    wx.showToast({ title: '无法播放，格式可能不支持', icon: 'none', duration: 2500 })
  },

  onBack() {
    wx.navigateBack({
      delta: 1,
      fail: () => wx.switchTab({ url: '/pages/index/index', fail: () => {} })
    })
  },

  onUnload() {
    if (this.hideTimer) clearTimeout(this.hideTimer)
  }
})
