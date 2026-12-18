// A tiny MQTT 3.1.1 client over WebSocket, just enough for the race: follow one topic, send to
// it, receive from it. Messages go at QoS 1 with a lasting session (same client id each time),
// so the server holds messages for a phone that is asleep and hands them over when it returns.
//
//   const link = connect(url, clientId, topic, onMessage(text), onUp())
//   link.send(text)   queued while not connected, sent on connect
//   link.up()         connected now?
//   link.reconnect()  drop the socket and connect again (after the phone wakes)
//   link.close()      for good
const enc = new TextEncoder();
const dec = new TextDecoder();
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };

function packet(type, head, payload = new Uint8Array(0)) {
  let n = head.length + payload.length;
  const size = [];
  do { size.push((n % 128) | (n >= 128 ? 128 : 0)); n = Math.floor(n / 128); } while (n);
  const out = new Uint8Array(1 + size.length + head.length + payload.length);
  out.set([type, ...size, ...head]);
  out.set(payload, 1 + size.length + head.length);
  return out;
}

export function connect(url, clientId, topic, onMessage, onUp) {
  let ws = null, isUp = false, closed = false, retry = 0, ping = 0, nextId = 1, buf = new Uint8Array(0);
  const outbox = [];
  const id = () => { nextId = nextId % 65535 + 1; return [nextId >> 8, nextId & 255]; };
  const publish = text => ws.send(packet(0x32, [...str(topic), ...id()], enc.encode(text)));

  function open() {
    clearTimeout(retry);
    if (closed) return;
    ws = new WebSocket(url, 'mqtt');
    ws.binaryType = 'arraybuffer';
    // Clean-session flag off (0x00): keep the subscription and queued messages between visits.
    ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 0x00, 0, 60, ...str(clientId)]));
    ws.onmessage = e => { read(new Uint8Array(e.data)); };
    ws.onclose = () => {
      isUp = false;
      clearInterval(ping);
      if (!closed) retry = setTimeout(open, 3000);
    };
    ws.onerror = () => ws.close();
  }

  // A WebSocket frame can hold part of a packet, or several.
  function read(bytes) {
    const all = new Uint8Array(buf.length + bytes.length);
    all.set(buf); all.set(bytes, buf.length);
    let at = 0;
    while (at + 2 <= all.length) {
      let n = 0, mult = 1, i = at + 1, b;
      do { if (i >= all.length) { buf = all.slice(at); return; } b = all[i++]; n += (b & 127) * mult; mult *= 128; } while (b & 128);
      if (i + n > all.length) break;
      handle(all[at], all.subarray(i, i + n));
      at = i + n;
    }
    buf = all.slice(at);
  }

  function handle(first, body) {
    const type = first >> 4;
    if (type === 2) { // CONNACK
      if (body[1] !== 0) return ws.close();
      isUp = true;
      ws.send(packet(0x82, [...id(), ...str(topic), 1])); // SUBSCRIBE at QoS 1
      clearInterval(ping);
      ping = setInterval(() => ws.send(new Uint8Array([0xc0, 0])), 30000);
      outbox.splice(0).forEach(publish);
      onUp();
    } else if (type === 3) { // PUBLISH
      const qos = (first >> 1) & 3;
      let at = 2 + ((body[0] << 8) | body[1]);
      if (qos) { ws.send(new Uint8Array([0x40, 2, body[at], body[at + 1]])); at += 2; } // PUBACK
      onMessage(dec.decode(body.subarray(at)));
    }
  }

  open();
  return {
    send(text) { if (isUp) publish(text); else outbox.push(text); },
    up: () => isUp,
    reconnect() { if (closed) return; ws.onclose = null; ws.close(); isUp = false; clearInterval(ping); open(); },
    close() { closed = true; clearTimeout(retry); clearInterval(ping); if (isUp) ws.send(new Uint8Array([0xe0, 0])); ws.close(); },
  };
}
