const app = getApp()
const fm = wx.getFileSystemManager()

function fmtDuration(sec) {
  if (!sec || sec <= 0) return ''
  const s = Math.round(sec)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const ss = s % 60
  const pad = n => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(ss)}` : `${m}:${pad(ss)}`
}

function fmtSize(bytes) {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`
}

function fmtTime(ts) {
  const d = new Date(ts)
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

Page({
  data: {
    list: []
  },

  onLoad() {
    this.setData({ list: app.globalData.playlist })
  },

  onShow() {
    this.setData({ list: app.globalData.playlist })
  },

  onImport() {
    wx.chooseMedia({
      count: 20,
      mediaType: ['video'],
      sourceType: ['album'],
      camera: 'back',
      success: (res) => {
        const files = res.tempFiles || []
        if (!files.length) return
        wx.showLoading({ title: '导入中...', mask: true })
        this.importFiles(files)
      },
      fail: (err) => {
        if (err.errMsg && err.errMsg.indexOf('cancel') === -1) {
          wx.showToast({ title: '选择失败', icon: 'none' })
        }
      }
    })
  },

  saveFileAsync(tempFilePath, filePath) {
    return new Promise((resolve) => {
      fm.saveFile({
        tempFilePath,
        filePath,
        success: () => resolve(true),
        fail: () => resolve(false)
      })
    })
  },

  async importFiles(files) {
    const dir = `${wx.env.USER_DATA_PATH}/videos`
    try { fm.accessSync(dir) } catch (e) {
      try { fm.mkdirSync(dir, true) } catch (e2) {}
    }

    const list = app.globalData.playlist.slice()

    const tasks = files.map(async (f, idx) => {
      const tempPath = f.tempFilePath
      const ext = (tempPath.match(/\.([a-zA-Z0-9]+)$/) || [])[1] || 'mp4'
      const id = `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 8)}`
      const savedPath = `${dir}/${id}.${ext}`
      const ok = await this.saveFileAsync(tempPath, savedPath)
      if (!ok) return null

      let thumb = ''
      if (f.thumbTempFilePath) {
        const thumbPath = `${dir}/${id}.jpg`
        if (await this.saveFileAsync(f.thumbTempFilePath, thumbPath)) thumb = thumbPath
      }

      return {
        id,
        name: f.fileName || `视频 ${list.length + 1}`,
        path: savedPath,
        size: f.size || 0,
        sizeText: fmtSize(f.size),
        duration: f.duration || 0,
        durationText: fmtDuration(f.duration),
        timeText: fmtTime(Date.now()),
        thumb
      }
    })

    const results = await Promise.all(tasks)
    const added = results.filter(Boolean)
    list.push(...added)
    this.finishImport(list, added.length)
  },

  finishImport(list, added) {
    wx.hideLoading()
    app.savePlaylist(list)
    this.setData({ list })
    wx.showToast({ title: `已导入 ${added} 个`, icon: 'success' })
  },

  onPlay(e) {
    const id = e.currentTarget.dataset.id
    const index = app.globalData.playlist.findIndex(i => i.id === id)
    if (index < 0) return
    wx.navigateTo({
      url: `/pages/player/player?index=${index}`
    })
  },

  onLongPress(e) {
    const id = e.currentTarget.dataset.id
    const item = app.globalData.playlist.find(i => i.id === id)
    if (!item) return
    wx.showActionSheet({
      itemList: ['删除这个视频'],
      itemColor: '#ff453a',
      success: (res) => {
        if (res.tapIndex === 0) this.deleteItem(id)
      }
    })
  },

  deleteItem(id) {
    const list = app.globalData.playlist.slice()
    const idx = list.findIndex(i => i.id === id)
    if (idx < 0) return
    const item = list[idx]
    try { fm.unlinkSync(item.path) } catch (e) {}
    list.splice(idx, 1)
    app.savePlaylist(list)
    this.setData({ list })
    wx.showToast({ title: '已删除', icon: 'success' })
  },

  onSettings() {
    wx.navigateTo({ url: '/pages/settings/settings' })
  }
})
