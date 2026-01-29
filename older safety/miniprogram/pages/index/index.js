const db = wx.cloud.database()

Page({
  data: {
    isRegistered: false,
    hasCheckedToday: false, // 标记今天是否已打卡
    name: '', phone: '', address: '',
    lastCheckTime: '尚未记录'
  },

  onLoad() {
    this.checkLogin();
  },

  checkLogin() {
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo) {
      this.setData({
        isRegistered: true,
        name: userInfo.name,
        phone: userInfo.phone,
        address: userInfo.address
      });
      this.refreshStatus();
    }
  },

  // 获取最后打卡时间并判断是否为今天
  refreshStatus() {
    db.collection('users').where({
      name: this.data.name,
      phone: this.data.phone
    }).get().then(res => {
      if (res.data.length > 0 && res.data[0].lastCheckTime) {
        const lastDate = new Date(res.data[0].lastCheckTime);
        const today = new Date();
        
        // 判断日期是否为同一天
        const isSameDay = lastDate.toDateString() === today.toDateString();
        
        this.setData({ 
          lastCheckTime: lastDate.toLocaleString(),
          hasCheckedToday: isSameDay
        });
      }
    })
  },

  onNameInput(e) { this.setData({ name: e.detail.value }) },
  onPhoneInput(e) { this.setData({ phone: e.detail.value }) },
  onAddrInput(e) { this.setData({ address: e.detail.value }) },

  registerUser() {
    if (!this.data.name || !this.data.phone || !this.data.address) {
      wx.showToast({ title: '请完善信息', icon: 'none' });
      return;
    }
    const now = new Date();
    const info = { name: this.data.name, phone: this.data.phone, address: this.data.address };

    db.collection('users').add({
      data: { ...info, lastCheckTime: now }
    }).then(() => {
      wx.setStorageSync('userInfo', info);
      this.setData({ isRegistered: true, hasCheckedToday: true, lastCheckTime: now.toLocaleString() });
      // 存流水账
      db.collection('check_logs').add({ data: { name: this.data.name, checkTime: now } });
    })
  },

  doCheckIn() {
    if (this.data.hasCheckedToday) {
      wx.showModal({ title: '温馨提示', content: '您今天已经报过平安啦！', showCancel: false });
      return;
    }

    const now = new Date();
    
    // 1. 先执行原本的打卡存盘逻辑
    db.collection('check_logs').add({ data: { name: this.data.name, checkTime: now } });
    db.collection('users').where({ name: this.data.name, phone: this.data.phone }).update({
      data: { lastCheckTime: now }
    }).then(() => {
      wx.showToast({ title: '报平安成功', icon: 'success' });
      this.setData({ hasCheckedToday: true, lastCheckTime: now.toLocaleString() });

      // --- 核心改动：在这里请求订阅消息授权 ---
      // 这个弹窗是微信系统自带的，老人点"允许"后，你的云函数就有权发消息了
      wx.requestSubscribeMessage({
        tmplIds: ['Za1ZrpZ9vAwp9Z-UEN0O0WN_UksWl1-LdNS_IqF3n5A'], // 比如：ASdfghj...
        success: (res) => {
          if (res['Za1ZrpZ9vAwp9Z-UEN0O0WN_UksWl1-LdNS_IqF3n5A'] === 'accept') {
            console.log('老人同意了，晚上8点可以提醒他');
            // 调用云函数，设置晚上8点的定时提醒
            wx.cloud.callFunction({
              name: 'sendReminder',
              data: {
                phone: this.data.phone,
                name: this.data.name,
                remindTime: '20:00' // 晚上8点
              }
            }).then((res) => {
              console.log('晚上8点提醒已设置', res);
            }).catch((err) => {
              console.error('设置提醒失败', err);
            });
          }
        },
        fail: (err) => {
          console.error('授权失败', err);
        }
      });
      // ------------------------------------
    })
  },

  onAdminTap() {
    wx.showModal({
      title: '管理员验证',
      content: '请输入暗号',
      editable: true,
      success: (res) => {
        if (res.confirm && res.content === '666') {
          wx.navigateTo({ url: '/pages/admin/admin' });
        }
      }
    })
  }
})