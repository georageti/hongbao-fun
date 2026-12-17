/**
 * 微信红包整蛊图片与动态表情包 Canvas 渲染引擎
 * 支持：
 * 1. 750×3000 (1:4) 微信聊天居中缩略图伪装长图（点开大图上下反转）
 * 2. 460×216 延迟变身动态 GIF 表情包（静止伪装 -> 炸裂变脸）
 * 3. 750×1120 假拆红包开奖结果恶搞截图
 */
(function (global) {
  'use strict';

  const FONT_SANS = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function fillRoundRect(ctx, x, y, w, h, r, fillStyle) {
    roundRectPath(ctx, x, y, w, h, r);
    ctx.fillStyle = fillStyle;
    ctx.fill();
  }

  function strokeRoundRect(ctx, x, y, w, h, r, strokeStyle, lineWidth) {
    roundRectPath(ctx, x, y, w, h, r);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }

  // 自动换行绘制文字，返回最后一行底部 y
  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const chars = Array.from(String(text || ''));
    const lines = [];
    let current = '';

    for (let i = 0; i < chars.length; i++) {
      const test = current + chars[i];
      if (ctx.measureText(test).width > maxWidth && current.length > 0) {
        lines.push(current);
        current = chars[i];
        if (maxLines && lines.length >= maxLines) break;
      } else {
        current = test;
      }
    }
    if (current && (!maxLines || lines.length < maxLines)) {
      lines.push(current);
    } else if (maxLines && lines.length === maxLines && current) {
      const last = lines[maxLines - 1];
      lines[maxLines - 1] = last.slice(0, Math.max(1, last.length - 1)) + '…';
    }

    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x, y + i * lineHeight);
    }
    return y + lines.length * lineHeight;
  }

  // 自适应字号单行居中绘制
  function drawAutoFitText(ctx, text, centerX, y, maxWidth, maxFontSize, minFontSize, weight, color) {
    let size = maxFontSize;
    while (size > minFontSize) {
      ctx.font = `${weight} ${size}px ${FONT_SANS}`;
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 2;
    }
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, centerX, y);
  }

  // 绘制逼真的橙色红包气泡卡片（用于长图正中安全区 & GIF 第一帧）
  function drawFakeRpBubble(ctx, opts) {
    const { x, y, w, h, wish, theme, scale = 1, showPointer = true } = opts;
    const radius = 18 * scale;
    const footH = Math.round(h * 0.25);
    const bodyH = h - footH;

    ctx.save();
    // 柔和阴影
    ctx.shadowColor = theme === 'dark' ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.09)';
    ctx.shadowBlur = 14 * scale;
    ctx.shadowOffsetY = 4 * scale;
    fillRoundRect(ctx, x, y, w, h, radius, '#FA9D3B');
    ctx.restore();

    // 右侧聊天气泡小三角尖角
    if (showPointer) {
      ctx.beginPath();
      const py = y + 42 * scale;
      ctx.moveTo(x + w, py - 10 * scale);
      ctx.lineTo(x + w + 12 * scale, py);
      ctx.lineTo(x + w, py + 10 * scale);
      ctx.closePath();
      ctx.fillStyle = '#FA9D3B';
      ctx.fill();
    }

    // 卡片裁剪内部区域
    ctx.save();
    roundRectPath(ctx, x, y, w, h, radius);
    ctx.clip();

    // 顶部纯正微信红包橙色区（纯色无色带，GIF与PNG均锐利无噪点）
    ctx.fillStyle = '#FA9D3B';
    ctx.fillRect(x, y, w, bodyH);

    // 左侧迷你朱红烫金红包图标
    const iconW = 68 * scale;
    const iconH = 82 * scale;
    const iconX = x + 28 * scale;
    const iconY = y + (bodyH - iconH) / 2;

    fillRoundRect(ctx, iconX, iconY, iconW, iconH, 9 * scale, '#DF4735');
    strokeRoundRect(ctx, iconX, iconY, iconW, iconH, 9 * scale, '#F8D489', 1.8 * scale);

    // 迷你红包弧形上盖
    ctx.beginPath();
    ctx.moveTo(iconX, iconY + iconH * 0.36);
    ctx.quadraticCurveTo(iconX + iconW / 2, iconY + iconH * 0.58, iconX + iconW, iconY + iconH * 0.36);
    ctx.strokeStyle = '#F8D489';
    ctx.lineWidth = 2 * scale;
    ctx.stroke();

    // 迷你金币圆点
    ctx.beginPath();
    ctx.arc(iconX + iconW / 2, iconY + iconH * 0.45, 13 * scale, 0, Math.PI * 2);
    ctx.fillStyle = '#F6D388';
    ctx.fill();

    ctx.fillStyle = '#7A430B';
    ctx.font = `800 ${Math.round(15 * scale)}px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('¥', iconX + iconW / 2, iconY + iconH * 0.46);

    // 祝福语与副标题
    const textX = iconX + iconW + 22 * scale;
    const maxTextW = w - (textX - x) - 24 * scale;

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${Math.round(29 * scale)}px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    let displayWish = String(wish || '恭喜发财，大吉大利');
    while (displayWish.length > 2 && ctx.measureText(displayWish).width > maxTextW) {
      displayWish = displayWish.slice(0, -1);
    }
    if (displayWish !== wish) displayWish = displayWish.slice(0, -1) + '…';

    ctx.fillText(displayWish, textX, iconY + 9 * scale);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.font = `500 ${Math.round(21 * scale)}px ${FONT_SANS}`;
    ctx.fillText('领取红包', textX, iconY + 49 * scale);

    // 底部白条/深灰条
    ctx.fillStyle = theme === 'dark' ? '#242424' : '#FFFFFF';
    ctx.fillRect(x, y + bodyH, w, footH);

    ctx.fillStyle = theme === 'dark' ? '#8E8E8E' : '#969696';
    ctx.font = `500 ${Math.round(19 * scale)}px ${FONT_SANS}`;
    ctx.textBaseline = 'middle';
    ctx.fillText('祝福红包', x + 28 * scale, y + bodyH + footH / 2 + 1 * scale);

    ctx.restore();
  }

  // 绘制斜盖红色趣味印章
  function drawPrankStamp(ctx, cx, cy, text, angleRad) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angleRad || -0.18);

    const w = 216;
    const h = 66;
    strokeRoundRect(ctx, -w / 2, -h / 2, w, h, 10, 'rgba(210, 56, 42, 0.78)', 3.5);
    strokeRoundRect(ctx, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 6, 'rgba(210, 56, 42, 0.48)', 1.5);

    ctx.fillStyle = 'rgba(210, 56, 42, 0.82)';
    ctx.font = `800 22px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text || '好友整蛊专用', 0, 1);
    ctx.restore();
  }

  /**
   * 1. 生成 750×3000 (1:4) 微信缩略图居中伪装反转长图
   * 中间 y ∈ [930, 2070] 为绝对纯净聊天背景 + 假红包气泡，上下隐藏整蛊暴击
   */
  function renderLongPrankImage(config, theme = 'light') {
    const W = 750;
    const H = 3000;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const isDark = theme === 'dark';
    const bgColor = isDark ? '#111111' : '#EDEDED';
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, W, H);

    // ========== A. 顶部隐藏整蛊抓包区 (y: 55 ~ 880) ==========
    fillRoundRect(ctx, 48, 64, W - 96, 730, 32, isDark ? '#1F1A1A' : '#FFFFFF');
    strokeRoundRect(ctx, 48, 64, W - 96, 730, 32, '#E25341', 4);

    // 顶部红底警示横幅
    ctx.save();
    roundRectPath(ctx, 48, 64, W - 96, 730, 32);
    ctx.clip();
    ctx.fillStyle = '#E25341';
    ctx.fillRect(48, 64, W - 96, 110);
    ctx.restore();

    ctx.fillStyle = '#FFE9BE';
    ctx.font = `800 32px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🚨 贪财雷达警报 · 抓包现场 🚨', W / 2, 119);

    // 大号表情徽章
    ctx.beginPath();
    ctx.arc(W / 2, 295, 84, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF3DF';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#F2C675';
    ctx.stroke();

    ctx.font = `92px ${FONT_SANS}`;
    ctx.fillText('🤡', W / 2, 302);

    ctx.fillStyle = isDark ? '#FFE7DF' : '#261816';
    ctx.font = `800 44px ${FONT_SANS}`;
    ctx.fillText('抓获一只抢红包积极分子！', W / 2, 445);

    ctx.fillStyle = '#D64534';
    ctx.font = `700 30px ${FONT_SANS}`;
    ctx.fillText('平时群里潜水，一见红包手比谁都快 😂', W / 2, 515);

    fillRoundRect(ctx, 96, 575, W - 192, 155, 20, isDark ? '#2B2220' : '#FFF7EE');
    strokeRoundRect(ctx, 96, 575, W - 192, 155, 20, '#E9C585', 2);

    ctx.fillStyle = '#9C6218';
    ctx.font = `700 27px ${FONT_SANS}`;
    ctx.fillText(`来自「${config.from || '神秘好友'}」的温馨提示：`, W / 2, 625);
    ctx.fillStyle = isDark ? '#F5D28B' : '#4A342E';
    ctx.font = `600 26px ${FONT_SANS}`;
    ctx.fillText('既然都点开大图了，快滑到最底下领奖吧 👇', W / 2, 680);

    // 顶部向下引导（仍在 y < 900 安全区外）
    ctx.fillStyle = isDark ? '#888888' : '#7A7A7A';
    ctx.font = `700 26px ${FONT_SANS}`;
    ctx.fillText('⬇️  往下看拆开后的真实金额  ⬇️', W / 2, 852);

    // ========== B. 正中微信缩略图安全伪装区 (y: 930 ~ 2070，中心 y = 1500) ==========
    // 居中摆放逼真橙色红包卡片，连头像一起模拟真实聊天行，也可纯气泡超清晰展示
    const cardW = 556;
    const cardH = 224;
    const avatarSize = 86;
    const gap = 22;
    const groupW = cardW + gap + avatarSize;
    const startX = Math.round((W - groupW) / 2);
    const cardY = Math.round(1500 - cardH / 2);

    drawFakeRpBubble(ctx, {
      x: startX,
      y: cardY,
      w: cardW,
      h: cardH,
      wish: config.wish || '恭喜发财，大吉大利',
      theme,
      scale: 1.06,
      showPointer: true
    });

    // 右侧发送者头像框
    const avX = startX + cardW + gap;
    const avY = cardY + 6;
    fillRoundRect(ctx, avX, avY, avatarSize, avatarSize, 12, isDark ? '#2B2B2B' : '#FFFFFF');
    ctx.font = `48px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(config.avatar || '🧧', avX + avatarSize / 2, avY + avatarSize / 2 + 3);

    // ========== C. 底部隐藏惊天反转开奖区 (y: 2120 ~ 2940) ==========
    ctx.fillStyle = isDark ? '#888888' : '#7A7A7A';
    ctx.font = `700 26px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('⬇️  红包已拆开 · 暴击结果揭晓  ⬇️', W / 2, 2145);

    const boxX = 48;
    const boxY = 2190;
    const boxW = W - 96;
    const boxH = 740;

    fillRoundRect(ctx, boxX, boxY, boxW, boxH, 32, isDark ? '#1E1B1A' : '#FFFFFF');
    strokeRoundRect(ctx, boxX, boxY, boxW, boxH, 32, '#E6C27A', 3);

    // 红包详情顶部朱红圆弧顶盖
    ctx.save();
    roundRectPath(ctx, boxX, boxY, boxW, boxH, 32);
    ctx.clip();

    ctx.beginPath();
    ctx.moveTo(boxX, boxY);
    ctx.lineTo(boxX + boxW, boxY);
    ctx.lineTo(boxX + boxW, boxY + 150);
    ctx.quadraticCurveTo(W / 2, boxY + 215, boxX, boxY + 150);
    ctx.closePath();
    ctx.fillStyle = '#E25341';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(boxX, boxY + 150);
    ctx.quadraticCurveTo(W / 2, boxY + 215, boxX + boxW, boxY + 150);
    ctx.strokeStyle = '#F5D28B';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#FFE9BE';
    ctx.font = `700 31px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${config.avatar || '🧧'} ${config.from || '神秘好友'} 的红包详情`, W / 2, boxY + 86);

    // 核心反转金额 / 大字
    fillRoundRect(ctx, boxX + 44, boxY + 225, boxW - 88, 250, 24, isDark ? '#2B231C' : '#FFF8EC');
    strokeRoundRect(ctx, boxX + 44, boxY + 225, boxW - 88, 250, 24, '#E8C582', 2.5);

    drawAutoFitText(
      ctx,
      config.result || 'V我 50',
      W / 2,
      boxY + 312,
      boxW - 130,
      74,
      36,
      '800',
      '#C88422'
    );

    ctx.fillStyle = '#D64534';
    ctx.font = `700 28px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    drawWrappedText(
      ctx,
      config.sub || '今天疯狂星期四，谁请客谁今年暴富！',
      W / 2,
      boxY + 378,
      boxW - 140,
      38,
      2
    );

    // 底部弹幕与印章（分层排布，互不遮挡）
    ctx.fillStyle = isDark ? '#B8ABA6' : '#6F635F';
    ctx.font = `600 24px ${FONT_SANS}`;
    ctx.textBaseline = 'middle';
    ctx.fillText(`💬 ${config.note || '财神爷刚刚撤回了你的暴富机会'}`, W / 2, boxY + 530);

    drawPrankStamp(ctx, W / 2, boxY + 615, '纯属整蛊 · 想得美', -0.08);

    ctx.fillStyle = '#9E9490';
    ctx.font = `500 20px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('好友娱乐整蛊专用图 · 不涉及任何真实资金', W / 2, boxY + 694);

    return canvas.toDataURL('image/png');
  }

  /**
   * 2. 生成 460×216 延迟变身动态 GIF 假红包表情包
   * Frame 1: 静止伪装成微信橙色红包气泡
   * Frame 2: 抖动金光炸裂过渡
   * Frame 3 & 4: 反转暴击结果卡
   */
  function renderAnimatedPrankGif(config, theme = 'light', delayCs = 180) {
    const W = 460;
    const H = 216;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    const encoder = new global.SimpleGifEncoder(W, H);
    const bgColor = theme === 'dark' ? '#111111' : '#EDEDED';

    // --- 第 1 帧：逼真静态假红包卡片（持续 1.8s 或 3.0s 钓鱼） ---
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, W, H);
    drawFakeRpBubble(ctx, {
      x: 16,
      y: 18,
      w: 416,
      h: 180,
      wish: config.wish || '恭喜发财，大吉大利',
      theme,
      scale: 0.8,
      showPointer: true
    });
    encoder.addCanvasFrame(ctx, delayCs);

    // --- 第 2 帧：拆开闪光过渡帧 (0.12s) ---
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, W, H);
    fillRoundRect(ctx, 12, 14, W - 24, H - 28, 18, '#F5D28B');
    fillRoundRect(ctx, 20, 22, W - 40, H - 44, 14, '#E25341');
    ctx.fillStyle = '#FFE8BD';
    ctx.font = `800 32px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💥 正在拆开巨款... 💥', W / 2, H / 2);
    encoder.addCanvasFrame(ctx, 14);

    // --- 第 3 & 4 帧：反转暴击结局卡 ---
    function drawRevealFrame(highlight) {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, W, H);

      fillRoundRect(ctx, 12, 12, W - 24, H - 24, 18, '#E25341');
      fillRoundRect(ctx, 20, 48, W - 40, H - 68, 13, highlight ? '#FFFDF7' : '#FFF5E4');

      // 顶部标题栏
      ctx.fillStyle = '#FFE8BD';
      ctx.font = `700 17px ${FONT_SANS}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const senderTitle = `${config.avatar || '🧧'} ${config.from || '神秘好友'} 的整蛊红包`;
      ctx.fillText(senderTitle.slice(0, 18), 24, 30);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#F5D28B';
      ctx.font = `800 15px ${FONT_SANS}`;
      ctx.fillText(highlight ? '✨ 想得美 ✨' : '🎭 整蛊暴击', W - 24, 30);

      // 核心反转大字
      drawAutoFitText(
        ctx,
        config.result || 'V我 50',
        W / 2,
        94,
        W - 72,
        44,
        24,
        '800',
        highlight ? '#C93B2A' : '#C88422'
      );

      // 副标题吐槽
      ctx.fillStyle = '#3B231E';
      ctx.font = `700 17px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      drawWrappedText(
        ctx,
        config.sub || '今天疯狂星期四，谁请客谁今年暴富！',
        W / 2,
        128,
        W - 76,
        22,
        2
      );
    }

    drawRevealFrame(false);
    encoder.addCanvasFrame(ctx, 210);

    drawRevealFrame(true);
    encoder.addCanvasFrame(ctx, 75);

    return encoder.finishToDataURL();
  }

  /**
   * 3. 生成 750×1120 假拆红包结果回执截图（群聊斗图直发）
   */
  function renderReceiptPrankImage(config) {
    const W = 750;
    const H = 1120;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    // 顶部朱红弧形头
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, 195);
    ctx.quadraticCurveTo(W / 2, 275, 0, 195);
    ctx.closePath();
    const headGrad = ctx.createLinearGradient(0, 0, 0, 250);
    headGrad.addColorStop(0, '#E55644');
    headGrad.addColorStop(1, '#D34332');
    ctx.fillStyle = headGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, 195);
    ctx.quadraticCurveTo(W / 2, 275, W, 195);
    ctx.strokeStyle = '#F3CE84';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#FFE9BF';
    ctx.font = `600 28px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('红包详情（好友整蛊版）', W / 2, 74);

    // 发送人行
    ctx.fillStyle = '#1F1F1F';
    ctx.font = `700 34px ${FONT_SANS}`;
    ctx.fillText(`${config.avatar || '🧧'} ${config.from || '神秘好友'} 的红包`, W / 2, 305);

    ctx.fillStyle = '#969696';
    ctx.font = `500 25px ${FONT_SANS}`;
    ctx.fillText(config.wish || '恭喜发财，大吉大利', W / 2, 355);

    // 核心反转金额框
    fillRoundRect(ctx, 56, 396, W - 112, 224, 24, '#FFF9EF');
    strokeRoundRect(ctx, 56, 396, W - 112, 224, 24, '#EBD09B', 2.5);

    drawAutoFitText(
      ctx,
      config.result || 'V我 50',
      W / 2,
      478,
      W - 160,
      78,
      38,
      '800',
      '#C88728'
    );

    ctx.fillStyle = '#D44736';
    ctx.font = `700 26px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    drawWrappedText(
      ctx,
      config.sub || '今天疯狂星期四，谁请客谁今年暴富！',
      W / 2,
      540,
      W - 160,
      34,
      2
    );

    // 灰色分隔条
    ctx.fillStyle = '#F5F5F5';
    ctx.fillRect(0, 655, W, 16);

    // 搞笑领取列表
    ctx.fillStyle = '#999999';
    ctx.font = `500 22px ${FONT_SANS}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('已领取 3/3 个，共 0.00 元，0.01 秒被抢光', 44, 712);

    ctx.strokeStyle = '#EFEFEF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(44, 742);
    ctx.lineTo(W - 44, 742);
    ctx.stroke();

    const rows = [
      { av: '🧔', name: '财神爷', time: '刚刚', val: '撤回了暴富机会', tag: '👑 最佳损友' },
      { av: '🍗', name: '气氛组代表', time: '0.01秒前', val: config.result || 'V我 50', tag: '😂 当场破防' },
      { av: '📢', name: '系统播报', time: '1分钟前', val: (config.note || '纯属娱乐整蛊').slice(0, 14), tag: '' }
    ];

    rows.forEach((r, idx) => {
      const ry = 795 + idx * 96;
      fillRoundRect(ctx, 44, ry - 32, 64, 64, 10, '#F7F1EA');
      ctx.font = `34px ${FONT_SANS}`;
      ctx.textAlign = 'center';
      ctx.fillText(r.av, 76, ry + 2);

      ctx.textAlign = 'left';
      ctx.fillStyle = '#222222';
      ctx.font = `700 26px ${FONT_SANS}`;
      ctx.fillText(r.name, 126, ry - 11);

      ctx.fillStyle = '#9E9E9E';
      ctx.font = `500 21px ${FONT_SANS}`;
      ctx.fillText(r.time, 126, ry + 20);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#222222';
      ctx.font = `700 25px ${FONT_SANS}`;
      ctx.fillText(r.val, W - 44, ry - 10);

      if (r.tag) {
        ctx.fillStyle = '#DF9022';
        ctx.font = `600 20px ${FONT_SANS}`;
        ctx.fillText(r.tag, W - 44, ry + 20);
      }

      ctx.strokeStyle = '#F3F3F3';
      ctx.beginPath();
      ctx.moveTo(126, ry + 48);
      ctx.lineTo(W - 44, ry + 48);
      ctx.stroke();
    });

    drawPrankStamp(ctx, W - 135, 252, '好友整蛊专用', -0.14);

    ctx.fillStyle = '#ADADAD';
    ctx.font = `500 20px ${FONT_SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText('纯属好友趣味整蛊娱乐 · 非真实红包且不涉及任何资金交易', W / 2, 1084);

    return canvas.toDataURL('image/png');
  }

  global.MemeRenderer = {
    renderLongPrankImage,
    renderAnimatedPrankGif,
    renderReceiptPrankImage
  };
})(window);
