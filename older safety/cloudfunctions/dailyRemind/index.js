const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const todayStr = new Date().toDateString(); // 获取今天的日期字符串
  
  try {
    // 1. 获取所有登记过的老人
    const users = await db.collection('users').get();
    
    // 2. 循环检查每一位老人
    for (let user of users.data) {
      const lastCheckDay = new Date(user.lastCheckTime).toDateString();
      
      // 3. 如果最后打卡日期不是今天，说明还没打卡
      if (lastCheckDay !== todayStr) {
        // 4. 调用微信接口发送订阅消息
        await cloud.openapi.subscribeMessage.send({
          touser: user._openid, // 发给谁
          templateId: 'Za1ZrpZ9vAwp9Z-UEN0O0WN_UksWl1-LdNS_IqF3n5A', // 用哪个模板
          data: {
            thing1: { value: '平安报备提醒' },
            thing2: { value: '李大爷，记得点击报平安哦' }
          }
        });
      }
    }
    return '检查完成';
  } catch (err) {
    return err;
  }
}
