// Each shot frames [center X, center Y, zoom] on the 100 × 70 demo canvas.
export const tutorialSteps = [
  {
    label: '领取优惠券',
    title: '领取 300 元学生优惠券',
    link: 'https://university.aliyun.com',
    action: '去领券',
    intro: '在「实验资源领取」选「我是学生」，完成学生认证后领券。',
    items: [
      {
        title: '领券',
        scene: 'claim', shots: [[30, 48, 1.52], [73, 54, 1.72]],
        image: '/aliyun-student-coupon.png',
        alt: '阿里云学生优惠券领取入口',
      },
    ],
    help: {
      question: '如何确认到账？',
      text: '点击右上角头像，进入「费用与成本」→「卡券」→「优惠券」，查看面值和有效期。',
      items: [
        {
          title: '打开卡券',
          scene: 'menu', shots: [[81, 13, 1.73], [79, 43, 1.9]],
          image: '/aliyun-coupon-check-step-1.png',
          alt: '头像菜单中的卡券入口',
        },
        {
          title: '核对面值',
          scene: 'coupon', shots: [[39, 26, 1.48], [69, 47, 1.83]],
          image: '/aliyun-coupon-check-step-2.png',
          alt: '优惠券列表中的 300 元面值',
        },
      ],
    },
  },
  {
    label: '创建 Key',
    title: '创建百炼 API Key',
    link: 'https://bailian.console.aliyun.com/cn-beijing?tab=model#/model-market',
    action: '去创建 Key',
    items: [
      {
        title: '创建并保存密钥',
        scene: 'key', shots: [[50, 43, 1.33], [50, 37, 1.37], [50, 45, 1.37]],
        image: '/aliyun-key-created-result.png',
        alt: '蓝框内的 API Key 和 API Host',
      },
    ],
    intro: '在默认业务空间创建密钥，关闭窗口前保存「API Key」和「API Host」。',
    help: {
      question: '在哪里创建密钥？',
      text: '用电脑登录百炼，点击右上角齿轮，选择「API KEY」。请勿将密钥发给他人。',
      items: [
        {
          title: '打开 API KEY 设置',
          scene: 'settings', shots: [[82, 13, 1.85], [79, 30, 2]],
          image: '/aliyun-api-key-guide.png',
          alt: '百炼控制台右上角的设置菜单和 API KEY 入口',
        },
      ],
    },
  },
  {
    label: '领取服务器',
    title: '领取轻量应用服务器（可选）',
    link: 'https://free.aliyun.com/',
    action: '去免费试用',
    intro: '不使用专用代理可跳过本步。需要服务器时，点击「立即试用」，核对试用期限并确认应付金额为 0 元后再提交。',
    items: [
      {
        title: '领取轻量应用服务器',
        scene: 'trial', shots: [[71, 44, 1.52], [58, 46, 1.52]],
        image: '/tutorial/trial.png',
        alt: '轻量应用服务器试用卡片右下角的立即试用',
      },
    ],
    help: {
      question: '如何查看公网 IP 和设置密码？',
      link: 'https://swasnext.console.aliyun.com/',
      action: '打开服务器控制台',
      text: '已有独立公网 IP 的服务器可跳过领取。',
      items: [
        {
          title: '复制公网 IP',
          text: '等服务器运行后，复制标有「公」的 IPv4 地址。',
          scene: 'ip', shots: [[49, 39, 1.48], [49, 54, 1.56]],
          image: '/tutorial/instance.png',
          alt: '服务器卡片中的公网 IP 和设置密码按钮',
        },
        {
          title: '设置 SSH 密码',
          text: '点击「设置密码」，记下登录名，输入两次新密码，选「在线修改密码」并确认。已有密码可在「更多操作」里重置。',
          scene: 'password', shots: [[50, 33, 1.36], [50, 39, 1.36], [50, 46, 1.42], [67, 55, 1.62]],
          image: '/tutorial/password.png',
          alt: '重置密码窗口中的登录名和在线修改密码选项',
        },
        {
          title: '确认重置成功',
          text: '看到成功提示后返回本站。离线修改需先重启服务器。',
          scene: 'success', shots: [[50, 39, 1.34]],
          image: '/tutorial/success.png',
          alt: '服务器重置密码成功提示',
        },
      ],
    },
  },
  {
    label: '添加 Key',
    title: '添加百炼 Key',
    intro: '填入第 2 步的密钥和域名，点击「创建」。不使用专用代理时，代理信息全部留空。提交后，其他用户可通过本站调用这把 Key。',
    items: [
      {
        title: '填写 Key 信息',
        scene: 'entry', shots: [[80, 28, 1.68], [27, 32, 1.78], [27, 41, 1.78]],
        image: '/aliyun-key-created-result.png',
        alt: '百炼密钥窗口中的 API Key 和 API Host',
      },
    ],
    action: '去添加 Key',
    route: '/app/provider-keys/new',
    help: {
      question: '代理信息怎么填？',
      text: 'API Host 只填域名。代理使用第 3 步的服务器信息。',
      fields: [
        ['公网 IP', '标有「公」的 IPv4 地址，无需填写端口。'],
        ['SSH 账号', '重置密码时的登录名，例如 root。'],
        ['SSH 密码', '刚设置的服务器密码，请勿填写阿里云账号密码。'],
      ],
      note: '服务器只需向本站开放 SSH 端口 22，并允许密码登录和 TCP 转发。本站会加密保存登录信息，在服务器重启后自动重连。',
      items: [
        {
          title: '填写专用代理',
          scene: 'proxy', shots: [[73, 31, 1.78], [73, 40, 1.78], [73, 48, 1.78], [79, 15, 1.65]],
          image: '/tutorial/form.png',
          alt: '专用代理区域的公网 IP、SSH 账号和密码',
        },
      ],
    },
  },
  {
    label: '费用提醒',
    title: '避免额外扣费',
    items: [
      {
        title: '免费额度将尽',
        scene: 'quota', shots: [[50, 37, 1.35]],
        image: '/aliyun-free-quota-warning.png',
        alt: '免费额度即将耗尽的短信示例',
      },
    ],
    action: '前往 Key 管理',
    route: '/app/provider-keys',
    intro: '优惠券用完或到期后，继续调用可能扣款。请提前在「Key 管理」删除对应的 Key。',
    help: {
      question: '收到额度或欠费短信怎么办？',
      text: '免费额度将尽时，符合条件的调用仍可用学生券抵扣。收到欠费停服短信后，请登录阿里云核对账单。',
      items: [
        {
          title: '欠费停服',
          scene: 'bill', shots: [[50, 40, 1.35]],
          image: '/aliyun-arrears-notice.png',
          alt: '百炼服务因欠费停止的短信示例',
        },
      ],
    },
  },
  {
    label: '额外奖励',
    title: '如何多拿 5 元',
    link: 'https://university.aliyun.com/buycenter/?spm=5176.28623341.J_dE6iKTQZWCaqh5bpcaeTX.2.61d13180Oo9OhV',
    action: '查看学生权益',
    items: [
      {
        title: '购买入门型计划',
        scene: 'buy', shots: [[32, 52, 1.68]],
        image: '/aliyun-savings-plan-purchase.png',
        alt: '学生权益页中入门型 AI 通用节省计划的立即购买按钮',
      },
    ],
    intro: '选购【高校】入门型 AI 通用节省计划，核对金额后再付款。',
    help: {
      question: '在哪里找到这个计划？',
      text: '在「包年包月不焦虑」中选择「大模型服务」。购买后无需在本站额外操作。',
      items: [
        {
          title: '打开大模型服务',
          scene: 'plans', shots: [[36, 37, 1.4]],
          image: '/aliyun-savings-plan-purchase.png',
          alt: '学生权益页的大模型服务分类',
        },
      ],
    },
  },
]
