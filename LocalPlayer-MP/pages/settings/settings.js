const app = getApp()

const FIT_LABELS = ['适应（完整显示）', '拉伸（铺满）', '裁剪（填满）']
const FIT_VALUES = ['contain', 'fill', 'cover']

Page({
  data: {
    settings: {},
    rates: ['0.5', '0.8', '1.0', '1.25', '1.5', '2.0', '3.0'],
    rateIndex: 2,
    rateValues: [0.5, 0.8, 1.0, 1.25, 1.5, 2.0, 3.0],
    fitLabels: FIT_LABELS,
    fitIndex: 0,
    fitLabel: FIT_LABELS[0]
  },

  onLoad() {
    const s = Object.assign({}, app.globalData.settings)
    const rateIndex = Math.max(0, this.data.rateValues.indexOf(s.rate))
    const fitIndex = Math.max(0, FIT_VALUES.indexOf(s.fit))
    this.setData({
      settings: s,
      rateIndex,
      fitIndex,
      fitLabel: FIT_LABELS[fitIndex]
    })
  },

  onRate(e) {
    const idx = Number(e.detail.value)
    const rate = this.data.rateValues[idx]
    const s = Object.assign({}, this.data.settings, { rate })
    app.saveSettings({ rate })
    this.setData({ settings: s, rateIndex: idx })
  },

  onFit(e) {
    const idx = Number(e.detail.value)
    const fit = FIT_VALUES[idx]
    app.saveSettings({ fit })
    this.setData({
      settings: Object.assign({}, this.data.settings, { fit }),
      fitIndex: idx,
      fitLabel: FIT_LABELS[idx]
    })
  },

  onAutoNext(e) {
    const autoNext = e.detail.value
    app.saveSettings({ autoNext })
    this.setData({ settings: Object.assign({}, this.data.settings, { autoNext }) })
  },

  onLoop(e) {
    const loop = e.detail.value
    app.saveSettings({ loop })
    this.setData({ settings: Object.assign({}, this.data.settings, { loop }) })
  }
})
