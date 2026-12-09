App({
  globalData: {
    playlist: [],
    settings: {
      rate: 1,
      fit: 'contain',
      autoNext: true,
      loop: false,
      lock: false
    }
  },

  onLaunch() {
    this.loadStorage()
  },

  loadStorage() {
    try {
      const playlist = wx.getStorageSync('playlist')
      const settings = wx.getStorageSync('settings')
      if (Array.isArray(playlist)) this.globalData.playlist = playlist
      if (settings) {
        this.globalData.settings = Object.assign({}, this.globalData.settings, settings)
      }
    } catch (e) {
      console.error('load storage failed', e)
    }
  },

  savePlaylist(list) {
    this.globalData.playlist = list
    try {
      wx.setStorageSync('playlist', list)
    } catch (e) {
      console.error('save playlist failed', e)
    }
  },

  saveSettings(settings) {
    this.globalData.settings = Object.assign({}, this.globalData.settings, settings)
    try {
      wx.setStorageSync('settings', this.globalData.settings)
    } catch (e) {
      console.error('save settings failed', e)
    }
  }
})
