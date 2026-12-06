const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

function loadData() {
  try { if (fs.existsSync(DATA_FILE)) return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch (e) {}
  return { rooms: {} };
}
function saveData(data) { fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2)); }
function json(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise((resolve) => {
    let b = ''; req.on('data', c => b += c); req.on('end', () => { try { resolve(JSON.parse(b || '{}')); } catch (e) { resolve({}); } });
  });
}

const HTML = `<!DOCTYPE html>
<html lang="id"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>LoveChat</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Segoe UI',sans-serif;background:linear-gradient(135deg,#ff9a9e,#fad0c4);min-height:100vh;display:flex;align-items:center;justify-content:center}
.card{background:#fff;border-radius:20px;padding:30px;width:90%;max-width:420px;box-shadow:0 10px 40px rgba(0,0,0,.15)}
h1{text-align:center;color:#e91e63;margin-bottom:6px}p.sub{text-align:center;color:#888;margin-bottom:20px;font-size:14px}
input{width:100%;padding:12px 14px;margin:8px 0;border:1px solid #ddd;border-radius:12px;font-size:15px}
button{width:100%;padding:12px;background:#e91e63;color:#fff;border:none;border-radius:12px;font-size:15px;cursor:pointer;margin-top:8px;font-weight:600}
button:hover{background:#c2185b}.sep{text-align:center;margin:14px 0;color:#aaa;font-size:13px}
.code{background:#fde;padding:12px;border-radius:12px;text-align:center;font-size:22px;font-weight:700;color:#c2185b;letter-spacing:4px;margin:10px 0}
.hidden{display:none}
.chat-wrap{display:flex;flex-direction:column;height:80vh;max-width:480px;width:95%;background:#fff;border-radius:20px;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.15)}
.chat-header{background:#e91e63;color:#fff;padding:14px 18px;display:flex;justify-content:space-between;align-items:center}
.chat-header .title{font-weight:700}.chat-header .code{background:rgba(255,255,255,.2);padding:4px 10px;border-radius:8px;font-size:12px;letter-spacing:2px}
.messages{flex:1;overflow-y:auto;padding:16px;background:#fafafa;display:flex;flex-direction:column;gap:8px}
.msg{max-width:75%;padding:10px 14px;border-radius:16px;font-size:14px;line-height:1.4;word-wrap:break-word}
.msg.mine{align-self:flex-end;background:#e91e63;color:#fff;border-bottom-right-radius:4px}
.msg.theirs{align-self:flex-start;background:#fff;color:#333;border:1px solid #eee;border-bottom-left-radius:4px}
.msg .who{font-size:11px;opacity:.7;margin-bottom:2px;font-weight:600}.msg .time{font-size:10px;opacity:.6;margin-top:4px;text-align:right}
.chat-input{display:flex;gap:8px;padding:12px;background:#fff;border-top:1px solid #eee}.chat-input input{flex:1;margin:0}.chat-input button{width:auto;margin:0;padding:10px 18px}
.heart{font-size:28px;text-align:center;margin-bottom:4px}
</style></head><body>
<div id="setup" class="card"><div class="heart">💕</div><h1>LoveChat</h1><p class="sub">App pasangan untuk saling mengkabari</p>
<input id="name" placeholder="Nama kamu" /><button onclick="createRoom()">Buat Ruangan Baru</button>
<div class="sep">— atau —</div><input id="joinCode" placeholder="Kode ruangan (6 huruf)" /><button onclick="joinRoom()">Gabung ke Ruangan</button>
<div id="createdCode" class="hidden code"></div><p id="createdHint" class="hidden" style="text-align:center;color:#888;font-size:12px;margin-top:6px;">Bagikan kode ini ke pasanganmu</p></div>
<div id="chat" class="chat-wrap hidden"><div class="chat-header"><span class="title" id="chatTitle">💕 LoveChat</span><span class="code" id="chatCode"></span></div>
<div class="messages" id="messages"></div><div class="chat-input"><input id="msgInput" placeholder="Tulis pesan..." onkeydown="if(event.key==='Enter')sendMsg()" /><button onclick="sendMsg()">Kirim</button></div></div>
<script>
let code='',name='',lastTime=0;
async function createRoom(){const n=document.getElementById('name').value.trim();if(!n)return alert('Masukkan nama kamu');
const r=await fetch('/api/room/create',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:n})});const d=await r.json();if(d.error)return alert(d.error);
code=d.code;name=d.name;document.getElementById('createdCode').textContent=code;document.getElementById('createdCode').classList.remove('hidden');document.getElementById('createdHint').classList.remove('hidden');setTimeout(enterChat,1200);}
async function joinRoom(){const n=document.getElementById('name').value.trim();const c=document.getElementById('joinCode').value.trim();if(!n)return alert('Masukkan nama kamu');if(!c)return alert('Masukkan kode ruangan');
const r=await fetch('/api/room/join',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:c,name:n})});const d=await r.json();if(d.error)return alert(d.error);code=d.code;name=d.name;enterChat();}
function enterChat(){document.getElementById('setup').classList.add('hidden');document.getElementById('chat').classList.remove('hidden');document.getElementById('chatCode').textContent=code;document.getElementById('chatTitle').textContent='💕 '+name;poll();setInterval(poll,2000);}
async function sendMsg(){const inp=document.getElementById('msgInput');const text=inp.value.trim();if(!text)return;inp.value='';await fetch('/api/message',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,from:name,text})});poll();}
async function poll(){const r=await fetch('/api/messages?code='+code+'&since='+lastTime);const d=await r.json();if(d.error)return;const box=document.getElementById('messages');d.messages.forEach(m=>{const div=document.createElement('div');div.className='msg '+(m.from===name?'mine':'theirs');div.innerHTML='<div class="who">'+m.from+'</div>'+escape(m.text)+'<div class="time">'+new Date(m.time).toLocaleTimeString()+'</div>';box.appendChild(div);lastTime=Math.max(lastTime,m.time);});if(d.messages.length)box.scrollTop=box.scrollHeight;}
function escape(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
</script></body></html>`;

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(HTML);
  }
  if (req.method === 'POST' && url.pathname === '/api/room/create') {
    const { name } = await readBody(req);
    if (!name) return json(res, 400, { error: 'Nama wajib diisi' });
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const data = loadData();
    data.rooms[code] = { code, partners: [name], messages: [], created: Date.now() };
    saveData(data);
    return json(res, 200, { code, name });
  }
  if (req.method === 'POST' && url.pathname === '/api/room/join') {
    const { code, name } = await readBody(req);
    if (!code || !name) return json(res, 400, { error: 'Kode dan nama wajib diisi' });
    const data = loadData();
    const room = data.rooms[code.toUpperCase()];
    if (!room) return json(res, 404, { error: 'Kode tidak ditemukan' });
    if (!room.partners.includes(name)) room.partners.push(name);
    saveData(data);
    return json(res, 200, { code: room.code, name, partners: room.partners });
  }
  if (req.method === 'POST' && url.pathname === '/api/message') {
    const { code, from, text } = await readBody(req);
    if (!code || !from || !text) return json(res, 400, { error: 'Data tidak lengkap' });
    const data = loadData();
    const room = data.rooms[code.toUpperCase()];
    if (!room) return json(res, 404, { error: 'Ruangan tidak ditemukan' });
    const msg = { id: Date.now() + Math.random(), from, text, time: Date.now() };
    room.messages.push(msg);
    saveData(data);
    return json(res, 200, msg);
  }
  if (req.method === 'GET' && url.pathname === '/api/messages') {
    const code = url.searchParams.get('code');
    const since = url.searchParams.get('since');
    if (!code) return json(res, 400, { error: 'Kode wajib diisi' });
    const data = loadData();
    const room = data.rooms[(code || '').toUpperCase()];
    if (!room) return json(res, 404, { error: 'Ruangan tidak ditemukan' });
    let msgs = room.messages;
    if (since) msgs = msgs.filter(m => m.time > Number(since));
    return json(res, 200, { messages: msgs, partners: room.partners });
  }
  res.writeHead(404); res.end('Not found');
});

server.listen(PORT, () => console.log('LoveChat running on http://localhost:' + PORT));
