/**
 * 零依赖纯前端 GIF89a 动画编码器（专为微信红包整蛊动态表情包定制调色板）
 * 支持自定义每帧延迟（1/100秒）、无限循环、高速 LZW 压缩输出 Blob / DataURL
 */
(function (global) {
  'use strict';

  // 构建 256 色调色板：216 Web安全色 + 40 微信/红包高频精确 UI 色阶
  function buildPalette() {
    const pal = new Uint8Array(256 * 3);
    let idx = 0;
    const levels = [0, 51, 102, 153, 204, 255];
    for (let r = 0; r < 6; r++) {
      for (let g = 0; g < 6; g++) {
        for (let b = 0; b < 6; b++) {
          pal[idx * 3] = levels[r];
          pal[idx * 3 + 1] = levels[g];
          pal[idx * 3 + 2] = levels[b];
          idx++;
        }
      }
    }

    const exactColors = [
      [0xed, 0xed, 0xed], [0x11, 0x11, 0x11], [0x19, 0x19, 0x19], [0x24, 0x24, 0x24],
      [0xfa, 0x9d, 0x3b], [0xf3, 0x91, 0x2c], [0xe6, 0x82, 0x1e], [0xff, 0xb1, 0x5c],
      [0xe2, 0x53, 0x41], [0xec, 0x62, 0x50], [0xd4, 0x45, 0x34], [0xc9, 0x3b, 0x2a],
      [0xb3, 0x2e, 0x1f], [0xf5, 0xd2, 0x8b], [0xfb, 0xe4, 0xaf], [0xe6, 0xba, 0x6c],
      [0xc8, 0x87, 0x28], [0x8c, 0x4d, 0x0e], [0x54, 0x30, 0x08], [0xff, 0xf9, 0xee],
      [0xff, 0xf3, 0xe2], [0xff, 0xe8, 0xbd], [0xfd, 0xe7, 0xe3], [0x1f, 0x1f, 0x1f],
      [0x33, 0x33, 0x33], [0x55, 0x55, 0x55], [0x77, 0x77, 0x77], [0x8c, 0x8c, 0x8c],
      [0xaa, 0xaa, 0xaa], [0xcc, 0xcc, 0xcc], [0xdd, 0xdd, 0xdd], [0xf5, 0xf5, 0xf5],
      [0xfa, 0xfa, 0xfa], [0xfc, 0xc2, 0x6b], [0xf8, 0xb5, 0x51], [0xe8, 0x6f, 0x52],
      [0xdf, 0x9b, 0x43], [0x9e, 0x2a, 0x1c], [0x78, 0x1d, 0x12], [0xff, 0xd6, 0x78]
    ];

    for (let i = 0; i < exactColors.length && idx < 256; i++, idx++) {
      pal[idx * 3] = exactColors[i][0];
      pal[idx * 3 + 1] = exactColors[i][1];
      pal[idx * 3 + 2] = exactColors[i][2];
    }
    return pal;
  }

  const PALETTE = buildPalette();
  let rgb555LUT = null;

  function ensureLUT() {
    if (rgb555LUT) return rgb555LUT;
    rgb555LUT = new Uint8Array(32768);
    for (let r5 = 0; r5 < 32; r5++) {
      const r = (r5 << 3) | (r5 >> 2);
      for (let g5 = 0; g5 < 32; g5++) {
        const g = (g5 << 3) | (g5 >> 2);
        for (let b5 = 0; b5 < 32; b5++) {
          const b = (b5 << 3) | (b5 >> 2);
          let bestIdx = 0;
          let bestDist = 1e9;
          for (let i = 0; i < 256; i++) {
            const dr = r - PALETTE[i * 3];
            const dg = g - PALETTE[i * 3 + 1];
            const db = b - PALETTE[i * 3 + 2];
            const d = dr * dr * 2 + dg * dg * 4 + db * db;
            if (d < bestDist) {
              bestDist = d;
              bestIdx = i;
              if (d === 0) break;
            }
          }
          rgb555LUT[(r5 << 10) | (g5 << 5) | b5] = bestIdx;
        }
      }
    }
    return rgb555LUT;
  }

  function quantizeRGBA(rgba, pixelCount) {
    const lut = ensureLUT();
    const indexed = new Uint8Array(pixelCount);
    for (let i = 0, p = 0; i < pixelCount; i++, p += 4) {
      const r5 = rgba[p] >> 3;
      const g5 = rgba[p + 1] >> 3;
      const b5 = rgba[p + 2] >> 3;
      indexed[i] = lut[(r5 << 10) | (g5 << 5) | b5];
    }
    return indexed;
  }

  // GIF LZW 压缩（minCodeSize = 8）
  function lzwEncode(indexedPixels) {
    const minCodeSize = 8;
    const clearCode = 256;
    const eoiCode = 257;
    const out = [minCodeSize];

    const subBlock = new Uint8Array(255);
    let subLen = 0;
    let bitBuf = 0;
    let bitCount = 0;

    function flushSubBlock() {
      if (subLen > 0) {
        out.push(subLen);
        for (let i = 0; i < subLen; i++) out.push(subBlock[i]);
        subLen = 0;
      }
    }

    function writeCode(code, size) {
      bitBuf |= (code << bitCount);
      bitCount += size;
      while (bitCount >= 8) {
        subBlock[subLen++] = bitBuf & 0xff;
        if (subLen === 255) flushSubBlock();
        bitBuf >>= 8;
        bitCount -= 8;
      }
    }

    const dict = new Int32Array(4096 * 256);
    dict.fill(-1);

    let codeSize = 9;
    let nextCode = 258;

    writeCode(clearCode, codeSize);

    if (indexedPixels.length === 0) {
      writeCode(eoiCode, codeSize);
    } else {
      let prefix = indexedPixels[0];
      for (let i = 1; i < indexedPixels.length; i++) {
        const k = indexedPixels[i];
        const key = (prefix << 8) | k;
        const hit = dict[key];
        if (hit !== -1) {
          prefix = hit;
        } else {
          writeCode(prefix, codeSize);
          if (nextCode < 4096) {
            if (nextCode === (1 << codeSize) && codeSize < 12) {
              codeSize++;
            }
            dict[key] = nextCode++;
          } else {
            writeCode(clearCode, codeSize);
            dict.fill(-1);
            codeSize = 9;
            nextCode = 258;
          }
          prefix = k;
        }
      }
      writeCode(prefix, codeSize);
      writeCode(eoiCode, codeSize);
    }

    if (bitCount > 0) {
      subBlock[subLen++] = bitBuf & 0xff;
    }
    flushSubBlock();
    out.push(0x00); // Block Terminator
    return out;
  }

  class SimpleGifEncoder {
    constructor(width, height) {
      this.width = width;
      this.height = height;
      this.bytes = [];
      this._writeHeader();
    }

    _pushByte(b) {
      this.bytes.push(b & 0xff);
    }

    _pushWord(w) {
      this.bytes.push(w & 0xff, (w >> 8) & 0xff);
    }

    _pushAscii(str) {
      for (let i = 0; i < str.length; i++) {
        this.bytes.push(str.charCodeAt(i) & 0xff);
      }
    }

    _writeHeader() {
      // GIF89a
      this._pushAscii('GIF89a');
      // Logical Screen Descriptor
      this._pushWord(this.width);
      this._pushWord(this.height);
      this._pushByte(0xf7); // Global Color Table 256 colors
      this._pushByte(0x00);
      this._pushByte(0x00);
      // Global Color Table (768 bytes)
      for (let i = 0; i < PALETTE.length; i++) {
        this.bytes.push(PALETTE[i]);
      }
      // Netscape 2.0 Infinite Loop Extension
      this.bytes.push(0x21, 0xff, 0x0b);
      this._pushAscii('NETSCAPE2.0');
      this.bytes.push(0x03, 0x01, 0x00, 0x00, 0x00);
    }

    addCanvasFrame(ctx, delayCs) {
      const imgData = ctx.getImageData(0, 0, this.width, this.height);
      const indexed = quantizeRGBA(imgData.data, this.width * this.height);

      // Graphic Control Extension
      this.bytes.push(0x21, 0xf9, 0x04, 0x04);
      this._pushWord(delayCs);
      this.bytes.push(0x00, 0x00);

      // Image Descriptor
      this._pushByte(0x2c);
      this._pushWord(0);
      this._pushWord(0);
      this._pushWord(this.width);
      this._pushWord(this.height);
      this._pushByte(0x00);

      // LZW Image Data
      const compressed = lzwEncode(indexed);
      for (let i = 0; i < compressed.length; i++) {
        this.bytes.push(compressed[i]);
      }
    }

    finishToDataURL() {
      const u8 = new Uint8Array(this.bytes.length + 1);
      u8.set(this.bytes, 0);
      u8[this.bytes.length] = 0x3b; // GIF Trailer

      let bin = '';
      const chunk = 0x8000;
      for (let i = 0; i < u8.length; i += chunk) {
        bin += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
      }
      return 'data:image/gif;base64,' + btoa(bin);
    }
  }

  global.SimpleGifEncoder = SimpleGifEncoder;
})(window);
