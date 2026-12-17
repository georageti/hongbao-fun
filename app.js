/**
 * 微信红包整蛊主程序：
 * - 防剧透 Base64URL 专属链接编解码
 * - 沉浸式 3D 金币旋转拆红包弹窗 & 调皮躲闪模式 & 合成音效
 * - 聊天假红包长图 / 延迟变身 GIF 表情包 / 开奖回执图实时生成
 */
(function () {
  'use strict';

  const PRESETS = [
    {
      id: 'kfc',
      badge: '🍗 疯狂星期四',
      from: '神秘富豪',
      avatar: '🍗',
      wish: '恭喜发财，大吉大利',
      result: 'V我 50',
      sub: '今天疯狂星期四，谁请客谁今年暴富！',
      note: '肯德基老爷爷：蛋挞都已经给你烤好了'
    },
    {
      id: 'owe50',
      badge: '💸 倒欠我 50',
      from: '财务总管',
      avatar: '🧧',
      wish: '一点心意，拿去花吧',
      result: '¥ -50.00',
      sub: '反向红包已生效！你倒欠我50元，请自觉转账',
      note: '系统回执：欠款已计入本群友谊账单'
    },
    {
      id: 'air0',
      badge: '🌬️ ¥0.00 空气包',
      from: '财神爷分神',
      avatar: '🧧',
      wish: '发个大包庆祝一下',
      result: '¥ 0.00',
      sub: '纯天然无公害空气红包，已存入你的梦里',
      note: '空气管理处：零卡路里，请放心享用'
    },
    {
      id: 'caught',
      badge: '🤡 抓获白嫖党',
      from: '群聊巡逻员',
      avatar: '🕵️',
      wish: '群主发福利啦，手慢无',
      result: '想得美！',
      sub: '抓获一只平时潜水、一见红包秒点的贪财鬼 😂',
      note: '手速击败了全国 99.9% 的潜水员'
    },
    {
      id: '100m',
      badge: '💎 精神暴富 1 亿',
      from: '圆梦大师',
      avatar: '💰',
      wish: '祝你今年一夜暴富',
      result: '100,000,000 豆',
      sub: '津巴布韦欢乐豆到账 · 仅限今晚做梦消费',
      note: '梦境银行：今晚23:00准时开放提现'
    },
    {
      id: 'sendback',
      badge: '🔄 反向催发红包',
      from: '最佳损友',
      avatar: '😏',
      wish: '专属惊喜大红包',
      result: '请回发 ¥88.88',
      sub: '点都点开了，不给我发个真红包说不过去吧？',
      note: '友谊小船检测仪：正在等待对方真红包'
    },
    {
      id: 'worker',
      badge: '💼 打工人安慰金',
      from: '未来老板',
      avatar: '💼',
      wish: '年终特别激励奖金',
      result: '¥ 0.01 (税前)',
      sub: '扣除摸鱼税后实发 0.00 元，明天继续加油搬砖！',
      note: '人事部：精神鼓励比金钱更重要'
    },
    {
      id: 'warmwater',
      badge: '🍵 节日无价祝福',
      from: '贴心好友',
      avatar: '🥳',
      wish: '节日快乐，大吉大利',
      result: '多喝热水 ×99',
      sub: '谈钱多伤感情，送你一句价值千金的关怀 ❤️',
      note: '养生协会：保温杯里泡枸杞，福气在后头'
    }
  ];

  const GAG_TOASTS = [
    '系统提示：经财神爷复核，你确实只配拿这么多 😂',
    '重抽成功！恭喜你倒欠金额翻倍至 ¥-100.00 💸',
    '申诉驳回：检测到你抢红包手速过快，涉嫌白嫖 🤡',
    '温馨提示：把此链接转发给下一个人即可转移暴击 🎭'
  ];

  // 状态管理
  const state = {
    presetId: 'kfc',
    from: PRESETS[0].from,
    avatar: PRESETS[0].avatar,
    wish: PRESETS[0].wish,
    result: PRESETS[0].result,
    sub: PRESETS[0].sub,
    note: PRESETS[0].note,
    dodge: false,

    activeTab: 'meme',      // 'meme' | 'link'
    memeStyle: 'long',      // 'long' | 'gif' | 'receipt'
    chatTheme: 'light',     // 'light' | 'dark'
    gifDelayCs: 180,        // 180 | 300
    currentDataUrl: '',

    isSharedVisitor: false,
    dodgeRemaining: 0,
    isOpening: false,
    gagClickIndex: 0
  };

  // DOM 引用
  const el = {
    prankStage: document.getElementById('prankStage'),
    studioApp: document.getElementById('studioApp'),
    backdropAvatar: document.getElementById('backdropAvatar'),
    backdropWish: document.getElementById('backdropWish'),
    rpEnvelope: document.getElementById('rpEnvelope'),
    closePreviewBtn: document.getElementById('closePreviewBtn'),
    envAvatar: document.getElementById('envAvatar'),
    envSender: document.getElementById('envSender'),
    envWish: document.getElementById('envWish'),
    dodgeHint: document.getElementById('dodgeHint'),
    openBtnWrap: document.getElementById('openBtnWrap'),
    openRpBtn: document.getElementById('openRpBtn'),

    rpResultView: document.getElementById('rpResultView'),
    resBackBtn: document.getElementById('resBackBtn'),
    resMakeBtnTop: document.getElementById('resMakeBtnTop'),
    resAvatar: document.getElementById('resAvatar'),
    resSenderTitle: document.getElementById('resSenderTitle'),
    resWishSub: document.getElementById('resWishSub'),
    resMainValue: document.getElementById('resMainValue'),
    resSubRoast: document.getElementById('resSubRoast'),
    resGagTrigger: document.getElementById('resGagTrigger'),
    resRecordList: document.getElementById('resRecordList'),
    goCreateFromResultBtn: document.getElementById('goCreateFromResultBtn'),
    replayPrankBtn: document.getElementById('replayPrankBtn'),
    goMemeFromResultBtn: document.getElementById('goMemeFromResultBtn'),
    confettiLayer: document.getElementById('confettiLayer'),

    presetGrid: document.getElementById('presetGrid'),
    inputSender: document.getElementById('inputSender'),
    inputAvatar: document.getElementById('inputAvatar'),
    inputWish: document.getElementById('inputWish'),
    inputResult: document.getElementById('inputResult'),
    inputSub: document.getElementById('inputSub'),
    inputNote: document.getElementById('inputNote'),

    tabMemeMode: document.getElementById('tabMemeMode'),
    tabLinkMode: document.getElementById('tabLinkMode'),
    panelMemeMode: document.getElementById('panelMemeMode'),
    panelLinkMode: document.getElementById('panelLinkMode'),

    themeToggleGroup: document.getElementById('themeToggleGroup'),
    gifDelayGroup: document.getElementById('gifDelayGroup'),
    longCropSimulator: document.getElementById('longCropSimulator'),
    simChatWindow: document.getElementById('simChatWindow'),
    simThumbImg: document.getElementById('simThumbImg'),
    simMyAvatar: document.getElementById('simMyAvatar'),
    outputDimBadge: document.getElementById('outputDimBadge'),
    generatedMemeImg: document.getElementById('generatedMemeImg'),
    downloadMemeBtn: document.getElementById('downloadMemeBtn'),
    refreshMemeBtn: document.getElementById('refreshMemeBtn'),

    toggleDodge: document.getElementById('toggleDodge'),
    previewInteractiveBtn: document.getElementById('previewInteractiveBtn'),
    shareUrlOutput: document.getElementById('shareUrlOutput'),
    shareWechatCopy: document.getElementById('shareWechatCopy'),
    copyUrlOnlyBtn: document.getElementById('copyUrlOnlyBtn'),
    copyFullMsgBtn: document.getElementById('copyFullMsgBtn'),
    nativeShareBtn: document.getElementById('nativeShareBtn'),

    toastBox: document.getElementById('toastBox')
  };

  let toastTimer = null;
  function showToast(msg) {
    el.toastBox.textContent = msg;
    el.toastBox.classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toastBox.classList.remove('visible');
    }, 2400);
  }

  // ================= Base64URL UTF-8 防剧透编解码 =================
  function encodePayload(cfg) {
    const compact = {
      f: cfg.from,
      a: cfg.avatar,
      w: cfg.wish,
      r: cfg.result,
      s: cfg.sub,
      n: cfg.note,
      d: cfg.dodge ? 1 : 0
    };
    const bytes = new TextEncoder().encode(JSON.stringify(compact));
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function decodePayload(token) {
    try {
      let b64 = token.replace(/-/g, '+').replace(/_/g, '/');
      while (b64.length % 4) b64 += '=';
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const c = JSON.parse(new TextDecoder().decode(bytes));
      return {
        from: String(c.f || '神秘好友').slice(0, 20),
        avatar: String(c.a || '🧧').slice(0, 4),
        wish: String(c.w || '恭喜发财，大吉大利').slice(0, 30),
        result: String(c.r || 'V我 50').slice(0, 24),
        sub: String(c.s || '今天疯狂星期四，谁请客谁今年暴富！').slice(0, 50),
        note: String(c.n || '财神爷撤回了你的暴富机会').slice(0, 40),
        dodge: Boolean(c.d)
      };
    } catch (_) {
      return null;
    }
  }

  // ================= Web Audio 零外部依赖趣味音效 =================
  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playCoinSpinSound() {
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const notes = [880, 1174.66, 1396.91, 1760, 2093];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const t = ctx.currentTime + i * 0.08;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.09, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.15);
      });
    } catch (_) {}
  }

  function playPrankRevealSound() {
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      // 搞笑反转滑音音效
      const notes = [587.33, 554.37, 523.25, 392.0];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const t = ctx.currentTime + i * 0.11;
        osc.frequency.setValueAtTime(freq, t);
        if (i === 3) {
          osc.frequency.exponentialRampToValueAtTime(277.18, t + 0.32);
        }
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + (i === 3 ? 0.35 : 0.12));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + (i === 3 ? 0.36 : 0.13));
      });
    } catch (_) {}
  }

  function playDodgeBoingSound() {
    try {
      const ctx = getAudioCtx();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = ctx.currentTime;
      osc.frequency.setValueAtTime(320, t);
      osc.frequency.exponentialRampToValueAtTime(760, t + 0.12);
      gain.gain.setValueAtTime(0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    } catch (_) {}
  }

  // ================= 飘落搞笑表情雨 =================
  function launchFunnyConfetti() {
    el.confettiLayer.innerHTML = '';
    const emojis = ['😂', '🧧', '🍗', '💸', '🤡', '✨', '🎉'];
    for (let i = 0; i < 22; i++) {
      const span = document.createElement('span');
      span.className = 'confetti-piece';
      span.textContent = emojis[i % emojis.length];
      span.style.left = `${Math.random() * 94 + 2}%`;
      const dur = (1.8 + Math.random() * 1.5).toFixed(2);
      const delay = (Math.random() * 0.5).toFixed(2);
      span.style.animationDuration = `${dur}s`;
      span.style.animationDelay = `${delay}s`;
      el.confettiLayer.appendChild(span);
    }
    setTimeout(() => {
      el.confettiLayer.innerHTML = '';
    }, 3900);
  }

  // ================= 拆红包互动层逻辑 =================
  function openPrankStage(cfg, isVisitor) {
    state.isSharedVisitor = Boolean(isVisitor);
    state.isOpening = false;
    state.dodgeRemaining = cfg.dodge ? 3 : 0;

    // 填充红包封面文案
    el.backdropAvatar.textContent = cfg.avatar || '🧧';
    el.backdropWish.textContent = cfg.wish || '恭喜发财，大吉大利';
    el.envAvatar.textContent = cfg.avatar || '🧧';
    el.envSender.textContent = `${cfg.from || '神秘好友'} 发出的红包`;
    el.envWish.textContent = cfg.wish || '恭喜发财，大吉大利';
    el.dodgeHint.textContent = '';

    // 访客直达模式下隐藏右上角关闭按钮，必须点“開”才揭晓！
    el.closePreviewBtn.classList.toggle('hidden', state.isSharedVisitor);

    // 复位“開”按钮位置与动画状态
    el.openBtnWrap.style.left = '50%';
    el.openBtnWrap.style.top = '314px';
    el.openRpBtn.classList.remove('spinning');
    el.rpEnvelope.classList.remove('splitting', 'hidden');
    el.rpResultView.classList.add('hidden');

    // 预填充结果页数据
    el.resAvatar.textContent = cfg.avatar || '🧧';
    el.resSenderTitle.textContent = `${cfg.from || '神秘好友'} 的红包`;
    el.resWishSub.textContent = cfg.wish || '恭喜发财，大吉大利';
    el.resMainValue.textContent = cfg.result || 'V我 50';
    el.resSubRoast.textContent = cfg.sub || '今天疯狂星期四，谁请客谁今年暴富！';

    renderFakeClaimRecords(cfg);

    el.prankStage.classList.remove('hidden');
    document.title = cfg.wish || '祝福红包 · 恭喜发财';
  }

  function renderFakeClaimRecords(cfg) {
    const items = [
      { av: '🧔', name: '财神爷', time: '刚刚', val: '撤回了暴富机会', badge: '👑 手气最佳损友' },
      { av: '⚡', name: '抢包特种兵', time: '0.01秒前', val: cfg.result || 'V我 50', badge: '😂 当场破防' },
      { av: '📢', name: '群聊播报员', time: '1分钟前', val: (cfg.note || '纯属娱乐整蛊').slice(0, 16), badge: '' },
      { av: '🌬️', name: '空气管理处', time: '2分钟前', val: '0.00 元', badge: '纯天然无添加' }
    ];

    el.resRecordList.innerHTML = '';
    items.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'res-record-item';

      const left = document.createElement('div');
      left.className = 'rec-left';

      const av = document.createElement('div');
      av.className = 'rec-avatar';
      av.textContent = item.av;

      const meta = document.createElement('div');
      const nameEl = document.createElement('div');
      nameEl.className = 'rec-name';
      nameEl.textContent = item.name;
      const timeEl = document.createElement('div');
      timeEl.className = 'rec-time';
      timeEl.textContent = item.time;
      meta.append(nameEl, timeEl);
      left.append(av, meta);

      const right = document.createElement('div');
      right.className = 'rec-right';
      const valEl = document.createElement('div');
      valEl.className = 'rec-val';
      valEl.textContent = item.val;
      right.appendChild(valEl);
      if (item.badge) {
        const badgeEl = document.createElement('div');
        badgeEl.className = 'rec-badge';
        badgeEl.textContent = item.badge;
        right.appendChild(badgeEl);
      }

      li.append(left, right);
      el.resRecordList.appendChild(li);
    });
  }

  function handleOpenButtonTap(e) {
    if (e) e.preventDefault();
    if (state.isOpening) return;

    // 如果开启了调皮躲闪且剩余躲闪次数 > 0
    if (state.dodgeRemaining > 0) {
      playDodgeBoingSound();
      const hints = [
        '😜 诶？手滑没点着，再试一次！',
        '🏃‍♂️ 红包长腿跑啦，瞄准点！',
        '🎯 最后一次，这次肯定让你拆！'
      ];
      const idx = 3 - state.dodgeRemaining;
      el.dodgeHint.textContent = hints[idx] || hints[0];
      state.dodgeRemaining--;

      const spots = [
        { left: '24%', top: '215px' },
        { left: '76%', top: '375px' },
        { left: '28%', top: '382px' },
        { left: '72%', top: '205px' }
      ];
      const pick = spots[(idx + Math.floor(Math.random() * 2)) % spots.length];
      el.openBtnWrap.style.left = pick.left;
      el.openBtnWrap.style.top = pick.top;
      return;
    }

    // 正常 3D 旋转拆红包动画
    state.isOpening = true;
    el.openBtnWrap.style.left = '50%';
    el.openBtnWrap.style.top = '314px';
    el.dodgeHint.textContent = '';

    playCoinSpinSound();
    el.openRpBtn.classList.add('spinning');

    setTimeout(() => {
      el.rpEnvelope.classList.add('splitting');
    }, 760);

    setTimeout(() => {
      el.rpEnvelope.classList.add('hidden');
      el.rpResultView.classList.remove('hidden');
      playPrankRevealSound();
      launchFunnyConfetti();
    }, 1120);
  }

  function exitStageToStudio(targetTab) {
    el.prankStage.classList.add('hidden');
    el.studioApp.classList.remove('hidden');
    document.title = '微信红包整蛊生成器 · 假红包图片与互动链接';

    // 清除地址栏 ?p= 参数，方便用户在工坊继续定制自己的整蛊
    if (window.location.search.includes('p=')) {
      const cleanUrl = window.location.origin + window.location.pathname;
      window.history.replaceState({}, '', cleanUrl);
    }

    if (targetTab) {
      switchModeTab(targetTab);
    }
    refreshShareLinkOutputs();
    scheduleMemeRender(0);
  }

  // ================= 生成器工坊逻辑 =================
  function getCurrentConfig() {
    return {
      from: el.inputSender.value.trim() || '神秘好友',
      avatar: el.inputAvatar.value.trim() || '🧧',
      wish: el.inputWish.value.trim() || '恭喜发财，大吉大利',
      result: el.inputResult.value.trim() || 'V我 50',
      sub: el.inputSub.value.trim() || '今天疯狂星期四，谁请客谁今年暴富！',
      note: el.inputNote.value.trim() || '财神爷撤回了你的暴富机会',
      dodge: el.toggleDodge.checked
    };
  }

  function applyPreset(preset) {
    state.presetId = preset.id;
    el.inputSender.value = preset.from;
    el.inputAvatar.value = preset.avatar;
    el.inputWish.value = preset.wish;
    el.inputResult.value = preset.result;
    el.inputSub.value = preset.sub;
    el.inputNote.value = preset.note;

    document.querySelectorAll('.preset-chip').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.id === preset.id);
    });

    refreshShareLinkOutputs();
    scheduleMemeRender(0);
  }

  function buildPresetButtons() {
    el.presetGrid.innerHTML = '';
    PRESETS.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset-chip' + (p.id === state.presetId ? ' active' : '');
      btn.dataset.id = p.id;

      const t = document.createElement('span');
      t.className = 'preset-chip-title';
      t.textContent = p.badge;

      const d = document.createElement('span');
      d.className = 'preset-chip-desc';
      d.textContent = `结局：${p.result}`;

      btn.append(t, d);
      btn.addEventListener('click', () => applyPreset(p));
      el.presetGrid.appendChild(btn);
    });
  }

  function switchModeTab(tab) {
    state.activeTab = tab;
    const isMeme = tab === 'meme';
    el.tabMemeMode.classList.toggle('active', isMeme);
    el.tabMemeMode.setAttribute('aria-selected', String(isMeme));
    el.tabLinkMode.classList.toggle('active', !isMeme);
    el.tabLinkMode.setAttribute('aria-selected', String(!isMeme));
    el.panelMemeMode.classList.toggle('hidden', !isMeme);
    el.panelLinkMode.classList.toggle('hidden', isMeme);
  }

  function refreshShareLinkOutputs() {
    const cfg = getCurrentConfig();
    const token = encodePayload(cfg);
    const baseUrl = window.location.origin + window.location.pathname;
    const shareUrl = `${baseUrl}?p=${token}`;
    el.shareUrlOutput.value = shareUrl;

    el.shareWechatCopy.value = `[祝福红包] ${cfg.wish}\n${cfg.from}给你发了一个专属红包，点击拆开领取 👇\n${shareUrl}`;
  }

  let renderTimer = null;
  function scheduleMemeRender(delayMs = 150) {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(() => {
      renderActiveMemeNow();
    }, delayMs);
  }

  function renderActiveMemeNow() {
    const cfg = getCurrentConfig();
    el.simMyAvatar.textContent = cfg.avatar || '🧧';
    el.simChatWindow.className = `sim-chat-window ${state.chatTheme}`;

    let dataUrl = '';
    if (state.memeStyle === 'long') {
      dataUrl = window.MemeRenderer.renderLongPrankImage(cfg, state.chatTheme);
      el.outputDimBadge.textContent = '高清长图 750×3000 (1:4 微信居中缩略图伪装)';
      el.longCropSimulator.classList.remove('hidden');
      el.themeToggleGroup.classList.remove('hidden');
      el.gifDelayGroup.classList.add('hidden');
    } else if (state.memeStyle === 'gif') {
      dataUrl = window.MemeRenderer.renderAnimatedPrankGif(cfg, state.chatTheme, state.gifDelayCs);
      const sec = (state.gifDelayCs / 100).toFixed(1);
      el.outputDimBadge.textContent = `动态 GIF 表情包 460×216 (${sec}秒静止后自动变脸)`;
      el.longCropSimulator.classList.add('hidden');
      el.themeToggleGroup.classList.remove('hidden');
      el.gifDelayGroup.classList.remove('hidden');
    } else {
      dataUrl = window.MemeRenderer.renderReceiptPrankImage(cfg);
      el.outputDimBadge.textContent = '高清开奖恶搞图 750×1120 (适合群聊直接斗图)';
      el.longCropSimulator.classList.add('hidden');
      el.themeToggleGroup.classList.add('hidden');
      el.gifDelayGroup.classList.add('hidden');
    }

    state.currentDataUrl = dataUrl;
    el.generatedMemeImg.src = dataUrl;
    if (state.memeStyle === 'long') {
      el.simThumbImg.src = dataUrl;
    }
  }

  function downloadCurrentMeme() {
    if (!state.currentDataUrl) renderActiveMemeNow();
    const cfg = getCurrentConfig();
    const safeTag = (cfg.result || '整蛊').replace(/[\\/:*?"<>|\s]+/g, '').slice(0, 10) || '红包整蛊';
    const ext = state.memeStyle === 'gif' ? 'gif' : 'png';
    const prefix = state.memeStyle === 'long'
      ? '微信假红包反转长图'
      : state.memeStyle === 'gif'
        ? '微信假红包变身表情'
        : '微信红包整蛊回执';

    const a = document.createElement('a');
    a.href = state.currentDataUrl;
    a.download = `${prefix}-${safeTag}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    showToast('✅ 已触发下载！手机微信内可直接长按上方图片保存或转发');
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return;
      }
    } catch (_) {}
    // 兼容微信内置 WebView 复制降级
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(successMsg);
  }

  // ================= 事件绑定与初始化 =================
  function bindEvents() {
    // 表单输入实时联动
    [el.inputSender, el.inputAvatar, el.inputWish, el.inputResult, el.inputSub, el.inputNote].forEach((inp) => {
      inp.addEventListener('input', () => {
        refreshShareLinkOutputs();
        scheduleMemeRender(160);
      });
    });

    el.toggleDodge.addEventListener('change', refreshShareLinkOutputs);

    // 主模式切换
    el.tabMemeMode.addEventListener('click', () => switchModeTab('meme'));
    el.tabLinkMode.addEventListener('click', () => switchModeTab('link'));

    // 图片子样式切换
    document.querySelectorAll('.meme-style-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.memeStyle = btn.dataset.style;
        document.querySelectorAll('.meme-style-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderActiveMemeNow();
      });
    });

    // 微信浅色/深色聊天底切换
    el.themeToggleGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.chatTheme = btn.dataset.theme;
        el.themeToggleGroup.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderActiveMemeNow();
      });
    });

    // GIF 变身延迟切换
    el.gifDelayGroup.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.gifDelayCs = Number(btn.dataset.delay) || 180;
        el.gifDelayGroup.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
        renderActiveMemeNow();
      });
    });

    el.downloadMemeBtn.addEventListener('click', downloadCurrentMeme);
    el.refreshMemeBtn.addEventListener('click', () => {
      renderActiveMemeNow();
      showToast('🎨 已重新渲染最新整蛊图片');
    });

    // 网页互动预览与分享
    el.previewInteractiveBtn.addEventListener('click', () => {
      openPrankStage(getCurrentConfig(), false);
    });

    el.copyUrlOnlyBtn.addEventListener('click', () => {
      refreshShareLinkOutputs();
      copyText(el.shareUrlOutput.value, '🔗 专属防剧透整蛊链接已复制！');
    });

    el.copyFullMsgBtn.addEventListener('click', () => {
      refreshShareLinkOutputs();
      copyText(el.shareWechatCopy.value, '📋 整蛊话术与链接已复制，快去粘贴到微信吧！');
    });

    el.nativeShareBtn.addEventListener('click', async () => {
      refreshShareLinkOutputs();
      const cfg = getCurrentConfig();
      if (navigator.share) {
        try {
          await navigator.share({
            title: `[祝福红包] ${cfg.wish}`,
            text: `${cfg.from}给你发了一个祝福红包，点击拆开查看`,
            url: el.shareUrlOutput.value
          });
          return;
        } catch (_) {}
      }
      copyText(el.shareWechatCopy.value, '📋 已为你复制分享话术与链接，直接粘贴发送即可！');
    });

    // 拆红包互动事件
    el.openRpBtn.addEventListener('click', handleOpenButtonTap);
    el.closePreviewBtn.addEventListener('click', () => exitStageToStudio());

    el.resBackBtn.addEventListener('click', () => {
      const cfg = state.isSharedVisitor ? currentVisitorConfig : getCurrentConfig();
      openPrankStage(cfg, state.isSharedVisitor);
    });

    el.replayPrankBtn.addEventListener('click', () => {
      const cfg = state.isSharedVisitor ? currentVisitorConfig : getCurrentConfig();
      openPrankStage(cfg, state.isSharedVisitor);
    });

    el.resMakeBtnTop.addEventListener('click', () => exitStageToStudio('link'));
    el.goCreateFromResultBtn.addEventListener('click', () => exitStageToStudio('link'));
    el.goMemeFromResultBtn.addEventListener('click', () => exitStageToStudio('meme'));

    el.resGagTrigger.addEventListener('click', () => {
      const msg = GAG_TOASTS[state.gagClickIndex % GAG_TOASTS.length];
      state.gagClickIndex++;
      showToast(msg);
    });
  }

  let currentVisitorConfig = null;

  function init() {
    buildPresetButtons();
    bindEvents();

    const params = new URLSearchParams(window.location.search);
    const token = params.get('p');

    if (token) {
      const decoded = decodePayload(token);
      if (decoded) {
        currentVisitorConfig = decoded;
        // 同步填回表单，方便被整蛊好友点击“我也要整蛊”后在此基础上改字
        el.inputSender.value = decoded.from;
        el.inputAvatar.value = decoded.avatar;
        el.inputWish.value = decoded.wish;
        el.inputResult.value = decoded.result;
        el.inputSub.value = decoded.sub;
        el.inputNote.value = decoded.note;
        el.toggleDodge.checked = decoded.dodge;

        el.studioApp.classList.add('hidden');
        openPrankStage(decoded, true);
        return;
      }
    }

    refreshShareLinkOutputs();
    renderActiveMemeNow();
  }

  init();
})();
