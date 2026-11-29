// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Gareth Stretton. See LICENSE.
// A minimal zip writer for the "Download all" button: text files, stored
// without compression (the files are small), so it needs no library.

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Date and time in the MS-DOS format zip headers use. */
function dosTime(d) {
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    date: ((Math.max(d.getFullYear(), 1980) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

/**
 * @param {{name: string, text: string}[]} files  paths inside the zip, using "/"
 * @param {Date} [when]  modification time stamped on every file
 * @returns {Uint8Array} the zip file
 */
export function zip(files, when = new Date()) {
  const enc = new TextEncoder();
  const { time, date } = dosTime(when);
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = enc.encode(f.text);
    const crc = crc32(data);
    // Bit 11: names are UTF-8.
    const common = [
      [2, 20], // version needed
      [2, 0x0800], // flags
      [2, 0], // method: stored
      [2, time],
      [2, date],
      [4, crc],
      [4, data.length],
      [4, data.length],
      [2, name.length],
      [2, 0], // extra field length
    ];
    const local = header(0x04034b50, common, name);
    centrals.push(header(0x02014b50, [[2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, offset]], name));
    locals.push(local, data);
    offset += local.length + data.length;
  }
  const centralSize = centrals.reduce((s, c) => s + c.length, 0);
  const end = header(0x06054b50, [
    [2, 0],
    [2, 0],
    [2, files.length],
    [2, files.length],
    [4, centralSize],
    [4, offset],
    [2, 0],
  ]);
  return concat([...locals, ...centrals, end]);
}

function header(signature, fields, tail = new Uint8Array()) {
  const size = 4 + fields.reduce((s, [n]) => s + n, 0);
  const out = new Uint8Array(size + tail.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, signature, true);
  let p = 4;
  for (const [n, v] of fields) {
    if (n === 2) view.setUint16(p, v, true);
    else view.setUint32(p, v, true);
    p += n;
  }
  out.set(tail, size);
  return out;
}

function concat(parts) {
  const out = new Uint8Array(parts.reduce((s, p) => s + p.length, 0));
  let p = 0;
  for (const part of parts) {
    out.set(part, p);
    p += part.length;
  }
  return out;
}
