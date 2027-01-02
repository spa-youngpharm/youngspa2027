/* 강의자료 잠금: AES-256-GCM, 암호에서 PBKDF2-SHA256으로 열쇠를 만듦
   파일 구조: salt 16바이트 + iv 12바이트 + 암호문(파일명 길이 2바이트 + 파일명 + 내용) */
const Lock = {
  async key(password, salt) {
    const raw = await crypto.subtle.importKey("raw", new TextEncoder().encode(password.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 }, raw, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  },
  async close(name, buffer, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const title = new TextEncoder().encode(name.normalize("NFC"));
    const plain = new Uint8Array(2 + title.length + buffer.byteLength);
    plain.set([title.length >> 8, title.length & 255]);
    plain.set(title, 2);
    plain.set(new Uint8Array(buffer), 2 + title.length);
    return new Blob([salt, iv, await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await this.key(password, salt), plain)]);
  },
  async open(buffer, password) {
    const b = new Uint8Array(buffer), iv = b.slice(16, 28);
    const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, await this.key(password, b.slice(0, 16)), b.slice(28)));
    const n = plain[0] * 256 + plain[1];
    return { name: new TextDecoder().decode(plain.slice(2, 2 + n)), data: plain.slice(2 + n) };
  },
  // 여러 파일을 압축파일(zip) 하나로 묶음. 압축은 하지 않고 담기만 함
  zip(files) {
    const crc = d => {
      let c = -1;
      for (const x of d) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xEDB88320 : 0); }
      return ~c >>> 0;
    };
    const now = new Date(), used = new Set(), body = [], dir = [];
    const time = now.getHours() << 11 | now.getMinutes() << 5 | now.getSeconds() >> 1;
    const date = now.getFullYear() - 1980 << 9 | now.getMonth() + 1 << 5 | now.getDate();
    let at = 0, size = 0;
    for (const f of files) {
      let name = f.name;
      for (let i = 2; used.has(name); i++) name = f.name.replace(/(\.[^.]*)?$/, ` (${i})$1`);
      used.add(name);
      const title = new TextEncoder().encode(name), n = f.data.length;
      const head = new DataView(new ArrayBuffer(26));
      // 0x800: 파일 이름이 UTF-8(한글)이라는 표시
      [20, 0x800, 0, time, date].forEach((v, i) => head.setUint16(i * 2, v, true));
      [crc(f.data), n, n].forEach((v, i) => head.setUint32(10 + i * 4, v, true));
      head.setUint16(22, title.length, true);
      const h = new Uint8Array(head.buffer), end = new DataView(new ArrayBuffer(14));
      end.setUint32(10, at, true);
      body.push(new Uint8Array([80, 75, 3, 4]), h, title, f.data);
      dir.push(new Uint8Array([80, 75, 1, 2, 20, 0]), h, new Uint8Array(end.buffer), title);
      at += 30 + title.length + n;
      size += 46 + title.length;
    }
    const tail = new DataView(new ArrayBuffer(22));
    tail.setUint32(0, 0x06054b50, true);
    tail.setUint16(8, files.length, true);
    tail.setUint16(10, files.length, true);
    tail.setUint32(12, size, true);
    tail.setUint32(16, at, true);
    const parts = [...body, ...dir, new Uint8Array(tail.buffer)], out = new Uint8Array(at + size + 22);
    let p = 0;
    for (const x of parts) { out.set(x, p); p += x.length; }
    return out;
  }
};
