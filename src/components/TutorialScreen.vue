<script setup>
import { computed } from 'vue'
import CampusBanner from './CampusBanner.vue'

const props = defineProps({ scene: String, phase: Number, ms: Number })
const isKey = ['settings', 'key'].includes(props.scene)
const isForm = ['entry', 'proxy'].includes(props.scene)
const isServer = ['trial', 'ip', 'password', 'success'].includes(props.scene)
const isMessage = ['quota', 'bill'].includes(props.scene)
const product = isKey ? '阿里云百炼' : isServer && props.scene !== 'trial' ? '轻量应用服务器' : '阿里云'
const domain = isKey ? 'bailian.console.aliyun.com' : isForm ? 'Key 管理' : isMessage ? '短信示例'
  : props.scene === 'trial' ? 'free.aliyun.com' : isServer ? 'swasnext.console.aliyun.com'
    : props.scene === 'coupon' ? 'billing-cost.console.aliyun.com' : 'university.aliyun.com'
const keyFields = ['API Key', 'API Host']
const keyValues = ['sk-ws-••••••••••••', 'ws-demo.maas.aliyuncs.com']
const proxyFields = ['服务器公网 IP', 'SSH 账号', 'SSH 密码']
const proxyValues = ['192.0.2.16', 'root', '••••••••••']
const reveal = computed(() => props.phase === 1 ? Math.min(1, props.ms / 220) : 1)
const planOpen = computed(() => props.scene === 'buy' || props.phase > 0)
const formOpen = computed(() => props.scene === 'proxy' || props.phase > 0)
function fieldHit(column, index) {
  if (props.scene === 'entry' && column === 0) return index + 2
  if (props.scene === 'proxy' && column === 1) return index + 1
  return null
}
function typed(value, index) {
  if (props.phase < index) return ''
  if (props.phase > index) return value
  return value.slice(0, Math.ceil(value.length * props.ms / 630))
}
</script>

<template>
  <div class="screen" :style="{ '--reveal': reveal }">
    <div class="chrome">
      <i></i><i></i><i></i>
      <svg viewBox="0 0 36 14"><path d="m9 1-6 6 6 6m16-12 6 6-6 6"/></svg>
      <span>{{ domain }}</span>
      <svg class="push" viewBox="0 0 36 14"><path d="M1 2h13M1 7h13M1 12h13M22 2h12v10H22Z"/></svg>
    </div>
    <div v-if="!isForm && !isMessage" class="bar">
      <b :class="{ purple: isKey }">
        <svg v-if="isKey" viewBox="0 0 32 32"><path fill="#6261ed" d="M1 10 16 2 31 10 16 18 1 26Z"/><path fill="#32cdbd" d="m1 26 15-8 15-8v12L16 30Z"/></svg>
        <svg v-else viewBox="0 0 32 22" fill="none" stroke="currentColor" stroke-width="3.5"><path d="M11 2H5Q2 2 2 5v12q0 3 3 3h6M21 2h6q3 0 3 3v12q0 3-3 3h-6M10 11h12"/></svg>
        {{ product }}
      </b>
      <template v-if="isKey"><strong>模型</strong><span>应用</span><span>订阅</span><span>文档</span></template>
      <template v-else-if="!isServer"><span>大模型</span><span>产品</span><span>解决方案</span><span>权益</span><span>定价</span></template>
      <template v-else><span>工作台</span><span>华北 2（北京）⌄</span></template>
      <span class="push">{{ isKey ? '默认业务空间' : '控制台' }}</span>
      <svg v-if="isKey" class="gear" :data-hit="scene === 'settings' ? 1 : null" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8">
        <circle cx="12" cy="12" r="4"/><path d="m9 2 6 0 1 3 3 1 3 5-2 3v3l-5 4-3-1-3 1-5-4v-3l-2-3 3-5 3-1Z"/>
      </svg>
      <span v-if="scene === 'claim' && !phase" class="blue">登录</span>
      <span v-else class="avatar" :data-hit="scene === 'menu' ? 1 : null"></span>
    </div>

    <template v-if="scene === 'claim' || scene === 'menu'">
      <CampusBanner />
      <div class="resources">
        <h4>实验资源领取</h4>
        <div class="ticket">
          <b :data-hit="scene === 'claim' ? 1 : null">我是学生</b>
          <div class="money">¥<strong>300</strong><small> / 年 抵扣金</small></div>
          <svg class="cap" viewBox="0 0 100 60">
            <path fill="#22232c" d="M23 21v22q26 7 54 0V21Z"/><path fill="#080912" d="m0 18 50-17 50 17-50 16Z"/>
            <path stroke="#fa9410" fill="none" d="m50 17 39 6v23"/><path fill="#fa9410" d="m86 56 2-15h2l3 15Z"/>
          </svg>
          <p>完成学生身份认证后即可领取<br/>适用于阿里云公共云产品</p>
          <span class="plain">分享有礼</span>
          <span class="orange" :data-hit="scene === 'claim' ? 2 : null">{{ scene === 'menu' || phase >= 2 ? '已领取 ✓' : phase ? '立即领取' : '立即登录' }}</span>
        </div>
      </div>
      <div v-if="scene === 'menu'" class="pop profile" :class="{ concealed: !phase }">
        <div class="line"><b>账号</b><small class="push">退出登录</small></div>
        <div class="line"><i class="avatar"></i>学生账号 <small>个人认证</small></div>
        <hr/><b>权限与安全</b>
        <p>安全管理　访问控制　AccessKey</p>
        <hr/><b>费用与成本　›</b>
        <div>可用额度　 <strong>¥ 0.00</strong></div>
        <p>本月账单　成本管理</p>
        <div class="line"><span>发票</span><span>合同</span><span data-hit="2" :class="{ chosen:phase >= 2 }">卡券</span><span>续费管理</span></div>
      </div>
    </template>

    <div v-else-if="scene === 'coupon'" class="console">
      <aside><b>费用与成本</b>首页<span>账户</span>资金账户<span>保证金</span><strong>卡券</strong>节省计划<span>账单</span></aside>
      <div class="workspace">
        <small>费用与成本　/　卡券</small>
        <h4>卡券</h4>
        <div class="tabs"><b data-hit="1">优惠券</b><span>储值卡</span><span>提货券</span></div>
        <div class="line filters">生效时间 ⌄　<span>开始　 -　 截止</span><span>优惠券编号</span><span class="blue">搜索</span>重置</div>
        <div class="sheet">
          <div><span>所属账号</span><span>优惠券编号</span><span>面值</span><span>状态</span><span>操作</span></div>
          <div><b>学生账号</b><span>•••• 0628</span><strong data-hit="2" :class="{ chosen: phase >= 2 }">¥300</strong><span>有效期内</span><em>查看详情</em></div>
        </div>
        <p class="pages">‹　上一页　 <em>1</em>　 下一页　›</p>
      </div>
    </div>

    <template v-else-if="isKey">
      <div v-if="scene === 'settings'" class="console models">
        <aside><strong>模型广场</strong>文本模型<span>语音模型</span>视觉模型<span>全模态模型</span>模型评测<span>模型部署</span>API Key</aside>
        <div class="workspace">
          <h4>模型广场</h4>
          <div class="search">⌕　搜索模型</div>
          <b>首推模型</b>
          <div class="cards"><div v-for="model in ['Qwen3.7-Max', 'Qwen3.7-Plus', 'HappyHorse-1.0']" :key="model">{{ model }}</div></div>
          <b>深度思考</b>
          <div class="line models-list"><span>qwen3.7-plus</span><span>qwen3-max</span><span>deepseek-v4-pro</span></div>
        </div>
        <div class="pop settings" :class="{ concealed: !phase }">
          <span>业务空间管理</span><span>账号管理</span><span>网络管理</span><span>安全管理</span>
          <strong data-hit="2" :class="{ chosen:phase >= 2 }">API KEY</strong>
        </div>
      </div>
      <div v-else class="stage">
        <div class="panel key-panel" :class="{ concealed: phase }">
          <h4>创建 API Key</h4>
          <p>业务空间</p><div class="field">默认业务空间 <span class="push">⌄</span></div>
          <p>描述</p><div class="field">学生账号</div>
          <div class="actions"><span>取消</span><span class="violet" data-hit="1">创建 API Key</span></div>
        </div>
        <div class="panel key-panel result" :class="{ concealed: !phase }">
          <h4>保存你的 API Key</h4>
          <div class="warning">⚠　离开此对话框后，您将无法取回密钥。</div>
          <div v-for="(field,i) in keyFields" :key="field">
            <p>{{ field }}</p>
            <div class="field">{{ keyValues[i] }}
              <b class="copy push" :data-hit="i+2">{{ phase >= i+2 ? '已复制 ✓' : '复制' }}</b>
            </div>
          </div>
          <div class="actions"><span>↓　下载</span><span>关闭</span></div>
        </div>
      </div>
    </template>

    <div v-else-if="isServer" class="stage">
      <template v-if="scene === 'trial'">
        <div class="catalog" :class="{ concealed:phase }">
          <h4>免费试用</h4>
          <div class="line">
            <div v-for="(name,i) in ['云服务器 ECS','轻量应用服务器']" :key="name" class="offer">
              <small>云服务器</small><hr/>
              <h4>{{ name }}</h4>
              <p>{{ i ? '2 vCPU 1 GiB' : '个人版' }}</p>
              <strong>{{ i ? '适用于建站、Web 应用' : '适用于开发及测试环境' }}</strong>
              <hr/>可试用人群　认证用户
              <div class="actions">试用教程 <span class="plain" :data-hit="i ? 1 : null">立即试用</span></div>
            </div>
          </div>
        </div>
        <div class="panel trial result" :class="{ concealed: !phase }">
          <h4>轻量应用服务器</h4>
          <p>系统镜像</p>
          <div class="line">
            <span>Alibaba Cloud Linux</span>
            <span class="line" data-hit="2" :class="{ chosen:phase >= 2 }"><img src="/ubuntu.png" alt=""/>Ubuntu</span>
            <span>Debian</span>
          </div>
          <p>套餐规格　 通用型　2 vCPU　1 GiB</p>
          <hr/>
          <div class="actions">应付金额 <strong class="price">¥0.00</strong><span class="orange">立即试用</span></div>
        </div>
      </template>
      <div v-if="scene === 'ip'" class="panel instance">
        <h4>Ubuntu-demo <small>● 运行中</small></h4>
        <p>实例 ID　 ••••••••••••</p>
        <p>IP 地址</p>
        <div class="line"><b data-hit="1">192.0.2.16（公）</b><em v-if="phase">已复制 ✓</em></div>
        <p>10.0.0.16（私有）</p>
        <div class="line">镜像　 <img src="/ubuntu.png" alt=""/>Ubuntu 24.04</div>
        <p>规格　 通用型　2 vCPU　1 GiB</p>
        <div class="actions"><span class="blue">远程连接</span><span class="plain" data-hit="2">设置密码</span><span class="plain">续费</span><span class="plain">更多操作 ⌄</span></div>
      </div>
      <div v-if="scene === 'password'" class="panel reset">
        <h4>重置密码</h4>
        <p>登录名　　 <b>root</b></p>
        <div v-for="(label,i) in ['新密码','确认密码']" :key="label" class="line">{{ label }}
          <div :data-hit="i+1" class="field push" :class="{ active:phase === i+1 }">
            {{ typed('••••••••••',i+1) }}<span class="push">◉</span>
          </div>
        </div>
        <p>修改密码的方式</p>
        <div class="line methods">
          <div data-hit="3" :class="{ active:phase >= 3 }">{{ phase >= 3 ? '◉' : '○' }} 在线修改密码<small>无需重启即可生效</small></div>
          <div>○ 离线修改密码<small>需要重启实例</small></div>
        </div>
        <div class="actions"><span data-hit="4" class="blue">确定重置</span><span>取消</span></div>
      </div>
      <div v-if="scene === 'success'" class="panel success">
        <h4>重置密码</h4>
        <p>已提交 1 个实例的密码修改任务</p>
        <hr/>
        <div><b>✓</b> 检查命令助手状态</div>
        <div><b>{{ phase ? '✓' : '…' }}</b> {{ phase ? '重置密码成功' : '正在重置密码' }}</div>
        <div class="actions"><span class="plain">关闭</span></div>
      </div>
    </div>

    <div v-else-if="isForm" class="stage form-demo">
      <div v-if="scene === 'entry'" class="key-list" :class="{ concealed:formOpen }">
        <div class="line totals">
          <div>百炼 Key 总数<b>0</b></div><div>可用 Key<b>0</b></div><div>累计收益<b>¥0.00</b></div>
        </div>
        <div class="line">
          <em>百炼官网　云工开物计划　阿里云免费试用</em>
          <span class="plain push">刷新</span><span class="blue" data-hit="1">添加</span>
        </div>
        <div class="line table-head"><span>备注</span><span>状态</span><span>倍率</span><span>总收益</span><span>Key 预览</span><span>创建时间</span><span>操作</span></div>
        <p>暂无数据</p>
      </div>
      <div class="panel" :class="{ concealed: !formOpen, result: scene === 'entry' }">
        <div class="line"><span>×</span><span class="push blue" :data-hit="scene === 'proxy' ? 4 : null">{{ phase === 4 ? (ms < 1050 ? '验证中…' : '已创建 ✓') : '创建' }}</span></div>
        <div class="columns">
          <div v-for="(fields,col) in [keyFields,proxyFields]" :key="col">
            <h4 class="line">
              <svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none">
                <path v-if="col" d="M2 3h20v7H2ZM2 14h20v7H2ZM5 6h3M5 17h3"/>
                <path v-else d="M10 12a7 7 0 1 1 3 3l-2 2H8v3H5v2H2v-4ZM15 7h2"/>
              </svg>
              {{ col ? '专用代理' : 'Key 信息' }} <small v-if="col">必填</small>
            </h4>
            <div v-for="(label,i) in fields" :key="label">
              <p>{{ label === 'API Key' ? '阿里云百炼 API Key' : label }}</p>
              <div class="field" :data-hit="fieldHit(col, i)">
                <template v-if="col">{{ scene === 'proxy' ? typed(proxyValues[i],i+1) : '' }}</template>
                <template v-else>{{ scene === 'entry' ? typed(keyValues[i],i+2) : keyValues[i] }}</template>
              </div>
            </div>
            <template v-if="!col">
              <div class="line setting">备注<span class="push">百炼-DEMO　<em>✎</em></span></div>
              <div class="line setting">收益倍率<span class="push">84%　<em>✎</em></span></div>
            </template>
          </div>
        </div>
      </div>
    </div>

    <div v-else-if="isMessage" class="messages">
      <div class="line">‹　 <b>阿里云</b><span class="push">⋮</span></div>
      <small>短信　14:08</small>
      <div v-if="phase" class="bubble result">
        <strong>{{ scene === 'quota' ? '免费额度即将耗尽' : '欠费停服提醒' }}</strong>
        <p v-if="scene === 'quota'">【阿里云】您的百炼大模型推理免费额度即将用完。若未开启「免费额度用完即停」，用尽后将会按量出账。</p>
        <p v-else>【阿里云】您的百炼大模型推理服务因欠费已停止。请登录费用与成本查看账户余额和账单。</p>
        <em>阿里云</em>
      </div>
      <p v-else>正在接收消息…</p>
    </div>

    <div v-else class="plans">
      <div class="line">首页　　<b>学生权益</b>　　AI 课程</div>
      <h4>包年包月不焦虑</h4>
      <div class="tabs"><span>AI Coding</span><span :class="{ current: !planOpen }">云服务器</span><span :class="{ current: planOpen }" :data-hit="scene === 'plans' ? 1 : null">大模型服务</span><span>AI 应用</span></div>
      <div v-if="!planOpen" class="offer">
        <b>云服务器 ECS</b>
        <p>计算资源　　存储空间　　公网带宽</p>
        <div class="actions"><span class="plain">查看详情</span></div>
      </div>
      <div v-else class="offer" :class="{ result:scene === 'plans' }">
        <b>【高校】入门型 AI 通用节省计划</b>
        <p>每月承诺消费金额　50 元　　购买时长　1 个月</p>
        <strong class="price">¥25.00</strong> / 1 个月起
        <div class="actions">加入购物车 <span class="plain" :data-hit="scene === 'buy' ? 1 : null" :class="{ chosen:scene === 'buy' && phase }">立即购买</span></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.screen {
  position: relative;
  height: 100%;
  pointer-events: none;
  overflow: hidden;
  background: #f3f7ff;
  color: #202939;
  font-size: 2.15cqw;
  line-height: 1.45;
}
.screen * { box-sizing: border-box; }
p, h4 { margin: 0; }
h4 { font-size: 2.85cqw; line-height: 1.4; }
em { color: #1769eb; font-style: normal; }
hr { border: 0; height: .14cqw; background: #e1e5eb; margin: 1.55cqw 0; }
.chrome, .bar, .bar b, .line, .field, .tabs, .actions { display: flex; align-items: center; gap: 1.4cqw; }
.chrome {
  height: 5.5cqw;
  gap: 1cqw;
  padding-inline: 2.5cqw;
  background: #edf0f5;
  color: #6b7486;
  font-size: 1.8cqw;
}
.chrome i { width: 1.38cqw; height: 1.38cqw; border-radius: 50%; background: #ff766c; }
.chrome i:nth-child(2) { background: #ffca56; }
.chrome i:nth-child(3) { background: #55ce88; }
.chrome svg { width: 4.5cqw; stroke: #778396; stroke-width: 1.6; fill: none; }
.chrome svg:first-of-type { margin-left: 2cqw; }
.chrome span { position: absolute; left: 23%; width: 54%; text-align: center; background: #ffffffc9; border-radius: 1cqw; padding: .35cqw; }
.bar { background: white; height: 7.4cqw; gap: 2.6cqw; padding: 0 3cqw; font-size: 1.96cqw; }
.bar b { gap: .8cqw; color: #ff6600; font-size: 2.52cqw; }
.bar .purple { color: #242846; }
.bar b svg, .gear { width: 3.4cqw; }
.push { margin-left: auto; }
.blue, .orange, .violet, .plain {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: white;
  background: #1463ea;
  padding: 1cqw 2.3cqw;
  border-radius: .55cqw;
  line-height: 1.4;
  font-weight: 500;
}
.plain { background: white; color: #314167; box-shadow: inset 0 0 0 .16cqw #c3cee2; }
.orange { background: linear-gradient(110deg, #ff5a12, #ff8b29); }
.violet { background: #6855eb; }
.avatar {
  width: 4.2cqw;
  height: 4.2cqw;
  border-radius: 50%;
  background: radial-gradient(circle at 50% 37%, white 21%, transparent 23%), radial-gradient(circle at 50% 109%,white 39%,transparent 41%), #5090ff;
}
.resources { padding: 2.5cqw 4.4cqw; }
.resources h4::after, .plans h4::after { content: ''; display: inline-block; width: 3cqw; height: .45cqw; margin-left: 2cqw; background: #2262fa; }
.ticket {
  position: relative;
  margin-top: 2cqw;
  background: linear-gradient(#fff8ec, white 65%);
  border-top: .25cqw solid #ff8318;
  padding: 4.6cqw 3cqw 2.5cqw;
  box-shadow: 0 .6cqw 2cqw #19376f0d;
  color: #ff6600;
}
.ticket b {
  position: absolute;
  top: 0; left: 0;
  background: #ff6810;
  padding: .58cqw 4cqw;
  color: white;
  font-weight: 500;
  clip-path: polygon(0 0,100% 0,94% 100%,0 100%);
}
.cap { position: absolute; width: 13cqw; right: 5cqw; top: 2.3cqw; }
.money { font-size: 3cqw; }
.money strong { font-size: 5.9cqw; font-weight: 500; }
.money small { font-size: 2.2cqw; }
.ticket p { color: #677489; font-size: 1.76cqw; }
.ticket .orange, .ticket .plain { position: absolute; bottom: 2.7cqw; right: 3cqw; width: 22cqw; border-radius: 0; }
.ticket .plain { right: 27cqw; color: #5378c8; }
.pop {
  position: absolute;
  top: 12.6cqw;
  right: 2.3cqw;
  padding: 2cqw;
  background: white;
  border-radius: .7cqw;
  box-shadow: 0 1cqw 4cqw #16273d33;
  font-size: 1.96cqw;
}
.result, .pop { opacity: var(--reveal); }
.concealed { visibility: hidden; }
.profile { width: 37cqw; display: grid; gap: 1.6cqw; }
.profile hr { margin: 0; }
.profile p, .profile span, .profile small { color: #115bdf; }
.profile strong { color: #ff6800; }
.profile span { padding: .7cqw .55cqw; }
.chosen { outline: .3cqw solid #2073ff; outline-offset: .36cqw; border-radius: .5cqw; background-color: #e8f2ff; }
.console { display: flex; font-size: 1.92cqw; height: 57.1cqw; background: white; position: relative; border-top: .13cqw solid #e8e9f1; }
aside { display: flex; flex-direction: column; padding: 2.6cqw 0; gap: 2.55cqw; background: #f6f8fc; width: 19cqw; text-indent: 2cqw; }
aside strong { background: #e6f0ff; padding: .85cqw 0; color: #195bd4; }
.workspace { padding: 2.7cqw 3cqw; flex: 1; }
.workspace small { color: #677392; display: block; margin-bottom: 1.6cqw; }
.tabs { margin: 1.8cqw 0; gap: 4cqw; border-bottom: .15cqw solid #dae1ec; }
.tabs > * { padding: 1cqw; }
.tabs b, .tabs .current { color: #1569fb; border-bottom: .4cqw solid; }
.filters { margin: 2.6cqw 0; color: #697893; }
.filters span { padding: .7cqw 2cqw; border: .14cqw solid #d7e1f0; }
.sheet > div { display: grid; grid-template-columns: 1.2fr 1.1fr 1fr 1fr 1fr; align-items: center; padding: 2cqw 1.4cqw; border-bottom: .15cqw solid #e6ebf3; }
.sheet > div:first-child { background: #edf2fa; color: #5b6578; }
.sheet strong { color: #00855a; font-size: 2.7cqw; padding: .4cqw; justify-self: start; }
.pages { text-align: right; color: #768299; margin-top: 2.3cqw; }
.search { margin: 2cqw 0; padding: 1.3cqw 2cqw; color: #8793ae; border: .17cqw solid #dbe1f1; border-radius: 1cqw; }
.cards { display: flex; gap: 1.7cqw; margin: 1.65cqw 0 3cqw; }
.cards > div {
  flex: 1; border-radius: 1cqw; font-weight: 600; color: white; padding: 5cqw 0; text-align: center;
  background: linear-gradient(158deg,#d8c2ff,#797aee 50%,#434bd6);
}
.cards > div:nth-child(2) { background: linear-gradient(160deg,#ecdaff,#5451f3 54%,#80bdff); }
.cards > div:last-child { background: radial-gradient(ellipse at 27% 120%,#ffd783 12%,#6f8ee2 25%,#14144d 49%,#080821); }
.models-list span { flex: 1; margin-top: 1cqw; background: #f7f8fc; padding: 2cqw; }
.settings { top: 0; right: 8cqw; width: 26cqw; display: grid; padding: 1.3cqw; }
.settings > * { padding: 1cqw; }
.stage { height: 57.1cqw; display: grid; place-items: center; background: #e7edf7; }
.stage > * { grid-area: 1 / 1; }
.panel, .offer { background: white; border-radius: 1cqw; box-shadow: 0 .6cqw 2.2cqw #19376f0c; }
.panel { width: 68cqw; padding: 3cqw; }
.panel p, .offer p { color: #586481; margin: 1.5cqw 0 .8cqw; }
.panel img { width: 3cqw; height: 3cqw; }
.field { height: 5.3cqw; border: .15cqw solid #cdd7e4; border-radius: .7cqw; padding: 0 1.4cqw; }
.copy { display: inline-block; width: 11cqw; text-align: center; background: #192946; color: white; font-weight: 500; padding: .45cqw; border-radius: .65cqw; }
.warning { color: #b04900; background: #fff8df; padding: 1.3cqw 3cqw; margin: 2cqw -3cqw; }
.actions { justify-content: flex-end; gap: 2.3cqw; margin-top: 2.3cqw; }
.catalog { width: 91cqw; }
.catalog > div { margin-top: 2cqw; }
.offer { flex: 1; padding: 2.8cqw; color: #606e85; }
.offer h4, .offer b { color: #162643; }
.offer strong { color: #125fe6; display: block; font-size: 2.6cqw; margin: 2.3cqw 0; }
.offer .plain { color: #145eee; }
.trial .line span { padding: 1.1cqw; background: #f2f6ff; }
.trial .line { margin-block: 1.3cqw; }
.price, .offer .price { color: #ff6500; font-size: 3.2cqw; }
.instance { width: 59cqw; padding: 2.6cqw; }
.instance small, .success b { color: #00875f; font-weight: 500; margin-left: 1cqw; }
.instance .actions { justify-content: start; font-size: 1.88cqw; gap: 1.2cqw; }
.instance .actions span { padding: .95cqw 1.65cqw; }
.reset .field { width: 76%; margin-bottom: 1cqw; }
.active { background: #f0f6ff; border-color: #2466df !important; }
.methods > div { flex: 1; border: .18cqw solid #ccd5e4; border-radius: .55cqw; padding: 1cqw 1.8cqw; }
.methods small { display: block; color: #586481; margin: .45cqw 0 0 2.7cqw; }
.success > div { margin-top: 2cqw; }
.success b { display: inline-block; margin-right: 1cqw; }
.form-demo { height: 64.5cqw; background: #bec3cd; }
.key-list { width: 100%; height: 100%; padding: 5cqw 4cqw; background: #f7f6f5; text-align: center; color: #687187; font-size: 1.92cqw; }
.totals { margin-bottom: 7cqw; }
.totals div { flex: 1; }
.totals div + div { border-left: .15cqw solid #dde2ea; }
.totals b { display: block; color: #111829; font-size: 4cqw; margin-top: 1cqw; }
.table-head { margin: 3.3cqw 0 6cqw; justify-content: space-between; padding: 1.9cqw; border-bottom: .15cqw solid #dfe4ee; }
.form-demo .panel { border-radius: 2.4cqw; width: 94cqw; padding: 2cqw 3cqw 3cqw; font-size: 1.86cqw; }
.form-demo .blue { border-radius: 3cqw; min-width: 12cqw; }
.columns { display: grid; grid-template-columns: 1fr 1fr; margin-top: 2cqw; }
.columns > div:first-child { border-right: .14cqw solid #dae2ef; padding-right: 3cqw; }
.columns > div:last-child { padding-left: 3cqw; }
.columns h4 { font-size: 2.3cqw; }
.columns svg { width: 2.7cqw; }
.columns small { color: #c42c20; background: #fff1ed; padding: .2cqw .6cqw; font-size: 1.55cqw; }
.columns .field { border-radius: 1.3cqw; }
.setting { padding: 1.45cqw 0; margin-top: .8cqw; border-bottom: .14cqw solid #dce2ee; }
.setting span { color: #64728c; }
.messages { width: 62cqw; height: 100%; margin: auto; padding: 2cqw 3cqw; background: #f4f4f4; text-align: center; }
.messages > .line { font-size: 2.8cqw; }
.messages small { display: block; margin: 3cqw; color: #757d8d; }
.bubble { background: white; text-align: left; padding: 3cqw; font-size: 2.45cqw; border-radius: 2cqw; }
.bubble p { margin: 1.5cqw 0; color: #333b4d; line-height: 1.65; }
.bubble em { display: block; background: #eaf5ff; border-radius: 3cqw; text-align: center; padding: .7cqw; }
.plans { padding: 0 5cqw; }
.plans > .line { background: #226dee; color: white; margin: 0 -5cqw 1.6cqw; padding: 1cqw 6cqw; }
.plans .tabs { margin: .8cqw 0 1.3cqw; gap: 8cqw; }
.plans .offer { width: 55cqw; background: linear-gradient(155deg,#e0ecff,white 60%); font-size: 1.98cqw; }
.plans .price { display: inline-block; margin: .5cqw 0; }
.plans .plain { color: #f60; }
.plans .actions { margin-top: .6cqw; }
</style>
