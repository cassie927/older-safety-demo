const db = wx.cloud.database()

Page({
  data: { elderlyList: [] },
  onShow() { this.fetchStatus(); },

  fetchStatus() {
    const now = new Date().getTime();
    db.collection('users').get().then(res => {
      let list = res.data.map(item => {
        const lastTime = item.lastCheckTime ? new Date(item.lastCheckTime).getTime() : now;
        const diffHours = (now - lastTime) / (1000 * 60 * 60);
        let status = { text: '平安', color: '#52c41a', level: 3 }; 
        if (diffHours >= 72) {
          status = { text: '异常(3天+)', color: '#ff4d4f', level: 1 };
        } else if (diffHours >= 24) {
          status = { text: '预警(1-2天)', color: '#faad14', level: 2 };
        }
        return { ...item, status };
      });
      list.sort((a, b) => a.status.level - b.status.level);
      this.setData({ elderlyList: list });
    })
  },

  callElder(e) {
    const phone = e.currentTarget.dataset.phone;
    if (phone) {
      wx.makePhoneCall({ phoneNumber: phone });
    } else {
      wx.showToast({ title: '无电话记录', icon: 'none' });
    }
  }
})