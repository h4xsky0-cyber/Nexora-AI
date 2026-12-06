/* Nexora AI — frontend
   Developer: Asikur Rahman Opu (Asik) */
(() => {
  'use strict';

  /* ------------------------------------------------------------ helpers */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // Lucide-style icon paths (24x24, stroke based)
  const ICONS = {
    'sparkles': '<path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/>',
    'x': '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    'plus': '<path d="M5 12h14"/><path d="M12 5v14"/>',
    'history': '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/>',
    'moon': '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    'sun': '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',
    'heart': '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    'menu': '<line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/>',
    'cpu': '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2"/><path d="M15 20v2"/><path d="M2 15h2"/><path d="M2 9h2"/><path d="M20 15h2"/><path d="M20 9h2"/><path d="M9 2v2"/><path d="M9 20v2"/>',
    'download': '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/>',
    'trash': '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/>',
    'code': '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    'image': '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
    'video': '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>',
    'lightbulb': '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
    'message': '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
    'frame': '<line x1="22" x2="2" y1="6" y2="6"/><line x1="22" x2="2" y1="18" y2="18"/><line x1="6" x2="6" y1="2" y2="22"/><line x1="18" x2="18" y1="2" y2="22"/>',
    'clock': '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    'paperclip': '<path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    'image-plus': '<path d="M16 5h6"/><path d="M19 2v6"/><path d="M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/><circle cx="9" cy="9" r="2"/>',
    'mic': '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/>',
    'arrow-up': '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    'copy': '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    'refresh': '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    'check': '<path d="M20 6 9 17l-5-5"/>',
    'square': '<rect width="14" height="14" x="5" y="5" rx="2.5"/>',
    'alert': '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/>',
    'loader': '<path d="M21 12a9 9 0 1 1-6.219-8.56"/>',
    'file-text': '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>'
  };

  function ic(name, cls = '') {
    return '<svg class="ic ' + cls + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  }
  function setIcon(el, name, cls) { if (el) el.innerHTML = ic(name, cls); }
  function hydrate(root = document) {
    $$('i[data-i]', root).forEach(el => { el.innerHTML = ic(el.dataset.i); el.removeAttribute('data-i'); });
  }

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    setRaw(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };

  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  function md(text) {
    const raw = String(text || '');
    try {
      if (window.marked && window.DOMPurify) {
        const html = window.marked.parse(raw, { breaks: true, gfm: true });
        return window.DOMPurify.sanitize(html);
      }
    } catch (e) { /* fall through */ }
    return '<p>' + esc(raw).replace(/\n/g, '<br>') + '</p>';
  }

  function decorateMd(el) {
    $$('pre', el).forEach(pre => {
      if (pre.dataset.done) return;
      pre.dataset.done = '1';
      const code = $('code', pre);
      if (!code) return;
      try { if (window.hljs) window.hljs.highlightElement(code); } catch (e) { /* ignore */ }
      const lang = ((code.className.match(/language-([\w-]+)/) || [])[1]) || 'code';
      const bar = document.createElement('div');
      bar.className = 'codebar';
      bar.innerHTML = '<span>' + esc(lang) + '</span><button type="button">' + ic('copy') + '<span>কপি</span></button>';
      $('button', bar).onclick = () => copyText(code.textContent, $('button span', bar), 'কপি');
      pre.insertBefore(bar, pre.firstChild);
    });
    $$('a', el).forEach(a => { a.target = '_blank'; a.rel = 'noopener noreferrer'; });
  }

  function copyText(text, labelEl, resetLabel) {
    const done = () => {
      if (labelEl) { labelEl.textContent = 'কপি হয়েছে'; setTimeout(() => (labelEl.textContent = resetLabel), 1500); }
      else toast('কপি হয়েছে');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
    } else fallbackCopy(text, done);
  }
  function fallbackCopy(text, cb) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); cb(); } catch (e) { toast('কপি করা যায়নি'); }
    ta.remove();
  }

  /* ------------------------------------------------------------ state */
  const stage = $('#stage'), messagesEl = $('#messages'), promptEl = $('#prompt'), sendBtn = $('#sendBtn');
  const FALLBACK_MODELS = {
    chat: [{ id: 'openai', label: 'Nexora Smart (Auto)' }],
    image: [{ id: 'tongyi-mai/z-image-turbo', label: 'Z-Image Turbo (দ্রুত)' }],
    video: [{ id: 'google/veo-3.1-fast', label: 'Veo 3.1 Fast' }]
  };
  const RATIOS = {
    image: [['1:1', 'বর্গ ১:১'], ['16:9', 'চওড়া ১৬:৯'], ['9:16', 'লম্বা ৯:১৬'], ['4:3', '৪:৩'], ['3:4', '৩:৪']],
    video: [['16:9', 'চওড়া ১৬:৯'], ['9:16', 'লম্বা ৯:১৬']]
  };
  const PLACEHOLDER = {
    chat: 'Nexora AI-কে কিছু জিজ্ঞেস করুন…',
    image: 'কেমন ছবি চান? বিস্তারিত লিখুন…',
    video: 'কেমন ভিডিও চান? দৃশ্যটি বর্ণনা করুন…'
  };

  let models = FALLBACK_MODELS;
  let chats = LS.get('nexora_chats_v2', []);
  if (!Array.isArray(chats)) chats = [];
  let currentId = null;
  let mode = 'chat';
  let busy = false;
  let abortCtl = null;
  let pollCancel = false;
  let attachedImage = null;   // { data, name }
  let attachedFile = null;    // { name, text }
  const picked = LS.get('nexora_models', {});

  const getChat = () => chats.find(c => c.id === currentId) || null;
  const curMsgs = () => (getChat() ? getChat().messages : []);

  function saveChats() {
    const strip = (k, v) => (k === 'image' ? undefined : v);
    chats.sort((a, b) => b.updated - a.updated);
    chats = chats.slice(0, 40);
    for (let i = 0; i < 12; i++) {
      try { localStorage.setItem('nexora_chats_v2', JSON.stringify(chats, strip)); break; }
      catch (e) { if (chats.length <= 1) break; chats.pop(); }
    }
    renderHistory();
  }

  function ensureChat(firstText) {
    let c = getChat();
    if (!c) {
      c = { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), title: 'নতুন চ্যাট', messages: [], updated: Date.now() };
      chats.unshift(c);
      currentId = c.id;
    }
    if (c.title === 'নতুন চ্যাট' && firstText) c.title = firstText.replace(/\s+/g, ' ').slice(0, 42);
    c.updated = Date.now();
    return c;
  }

  /* ------------------------------------------------------------ theme */
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    LS.setRaw('nexora_theme', theme);
    const meta = $('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0d1017' : '#f4f6fb');
    setIcon($('#themeIcon'), theme === 'dark' ? 'sun' : 'moon');
    $('#themeLabel').textContent = theme === 'dark' ? 'লাইট মোড' : 'ডার্ক মোড';
  }

  /* ------------------------------------------------------------ sidebar */
  function openSide(open) {
    $('#sidebar').classList.toggle('show', open);
    $('#scrim').classList.toggle('show', open);
  }

  function renderHistory() {
    const box = $('#history');
    box.innerHTML = '';
    if (!chats.length) {
      box.innerHTML = '<div class="h-empty">এখনো কোনো চ্যাট নেই</div>';
      return;
    }
    chats.forEach(c => {
      const row = document.createElement('div');
      row.className = 'h-item' + (c.id === currentId ? ' active' : '');
      const open = document.createElement('button');
      open.className = 'h-open';
      open.textContent = c.title;
      open.onclick = () => { loadChat(c.id); openSide(false); };
      const del = document.createElement('button');
      del.className = 'icon-btn h-del';
      del.setAttribute('aria-label', 'চ্যাট মুছুন');
      del.innerHTML = ic('trash');
      del.onclick = e => {
        e.stopPropagation();
        chats = chats.filter(x => x.id !== c.id);
        if (currentId === c.id) { currentId = null; renderAll(); }
        saveChats();
      };
      row.append(open, del);
      box.append(row);
    });
  }

  function loadChat(id) {
    if (busy) return toast('একটু অপেক্ষা করুন…');
    currentId = id;
    clearAttachments();
    renderAll();
    renderHistory();
  }

  function newChat() {
    if (busy) return toast('একটু অপেক্ষা করুন…');
    currentId = null;
    clearAttachments();
    renderAll();
    renderHistory();
    promptEl.focus();
  }

  /* ------------------------------------------------------------ rendering */
  function nearBottom() { return stage.scrollHeight - stage.scrollTop - stage.clientHeight < 160; }
  function scrollDown(force) { if (force || nearBottom()) stage.scrollTop = stage.scrollHeight; }

  function renderAll() {
    messagesEl.innerHTML = '';
    const msgs = curMsgs();
    $('#welcome').hidden = msgs.length > 0;
    const lastAssistantIdx = (() => { for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].role === 'assistant') return i; return -1; })();
    msgs.forEach((m, i) => messagesEl.append(buildMsg(m, i === lastAssistantIdx && i === msgs.length - 1)));
    scrollDown(true);
  }

  function row(role) {
    const el = document.createElement('article');
    el.className = 'msg ' + role;
    const av = document.createElement('div');
    av.className = 'avatar';
    if (role === 'assistant') av.innerHTML = ic('sparkles'); else av.textContent = 'আ';
    const col = document.createElement('div');
    col.className = 'bubble-col';
    el.append(av, col);
    return { el, col };
  }

  function buildMsg(m, isLast) {
    const { el, col } = row(m.role);
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    col.append(bubble);

    if (m.role === 'user') {
      if (m.fileName) bubble.insertAdjacentHTML('beforeend', '<div class="attach-note">' + ic('file-text') + '<span>' + esc(m.fileName) + '</span></div>');
      if (m.image) { const im = document.createElement('img'); im.className = 'userimg'; im.src = m.image; im.alt = 'আপলোড করা ছবি'; bubble.append(im); }
      else if (m.hadImage) bubble.insertAdjacentHTML('beforeend', '<div class="attach-note">' + ic('image') + '<span>ছবি যুক্ত ছিল</span></div>');
      if (m.kind === 'prompt') bubble.insertAdjacentHTML('beforeend', '<div class="attach-note">' + ic(m.media === 'video' ? 'video' : 'image') + '<span>' + (m.media === 'video' ? 'ভিডিও তৈরি' : 'ছবি তৈরি') + '</span></div>');
      const t = document.createElement('span');
      t.textContent = m.display != null ? m.display : m.content;
      bubble.append(t);
      return el;
    }

    // assistant
    if (m.kind === 'image' || m.kind === 'video') {
      bubble.append(mediaCard(m));
    } else {
      bubble.classList.add('md');
      bubble.innerHTML = md(m.content);
      decorateMd(bubble);
      col.append(actionsFor(m, isLast));
    }
    return el;
  }

  function actionsFor(m, isLast) {
    const bar = document.createElement('div');
    bar.className = 'actions';
    const copy = document.createElement('button');
    copy.className = 'act';
    copy.innerHTML = ic('copy') + '<span>কপি</span>';
    copy.onclick = () => copyText(m.content, $('span', copy), 'কপি');
    bar.append(copy);
    if (isLast) {
      const re = document.createElement('button');
      re.className = 'act';
      re.innerHTML = ic('refresh') + '<span>আবার</span>';
      re.onclick = regenerate;
      bar.append(re);
    }
    return bar;
  }

  function mediaCard(m) {
    const card = document.createElement('div');
    card.className = 'media-card';
    let node;
    if (m.kind === 'video') {
      node = document.createElement('video');
      node.src = m.url; node.controls = true; node.playsInline = true; node.preload = 'metadata'; node.loop = true;
    } else {
      node = document.createElement('img');
      node.src = m.url; node.alt = m.prompt || 'AI ছবি'; node.loading = 'lazy';
    }
    node.addEventListener('error', () => {
      card.innerHTML = '<div class="errbox">' + ic('alert') + '<span>এই ফাইলের মেয়াদ শেষ (৬ ঘণ্টা পরে মুছে যায়)। আবার তৈরি করুন।</span></div>';
    });
    const meta = document.createElement('div');
    meta.className = 'media-meta';
    meta.innerHTML = '<p title="' + esc(m.prompt || '') + '">' + esc(m.prompt || '') + '</p>' +
      '<a href="' + esc(m.url) + '" download="nexora-' + m.kind + '-' + Date.now() + (m.kind === 'video' ? '.mp4' : '.png') + '">' + ic('download') + '<span>ডাউনলোড</span></a>';
    card.append(node, meta);
    return card;
  }

  function typingBubble() {
    const { el, col } = row('assistant');
    const b = document.createElement('div');
    b.className = 'bubble md';
    b.innerHTML = '<div class="typing"><span></span><span></span><span></span></div>';
    col.append(b);
    return { el, col, bubble: b };
  }

  function errorBox(msg, retry) {
    const box = document.createElement('div');
    box.className = 'errbox';
    box.innerHTML = ic('alert') + '<span>' + esc(msg) + '</span>';
    if (retry) {
      const b = document.createElement('button');
      b.className = 'act';
      b.innerHTML = ic('refresh') + '<span>আবার চেষ্টা</span>';
      b.onclick = retry;
      box.append(b);
    }
    return box;
  }

  /* ------------------------------------------------------------ mode UI */
  function fillSelect(sel, items, current) {
    sel.innerHTML = '';
    items.forEach(it => {
      const o = document.createElement('option');
      o.value = Array.isArray(it) ? it[0] : it.id;
      o.textContent = Array.isArray(it) ? it[1] : it.label;
      sel.append(o);
    });
    if (current && Array.from(sel.options).some(o => o.value === current)) sel.value = current;
  }

  function setMode(m) {
    mode = m;
    $$('.mode').forEach(b => b.classList.toggle('active', b.dataset.mode === m));
    fillSelect($('#modelSelect'), models[m] || [], picked[m]);
    $('#opts').hidden = m === 'chat';
    $('#durWrap').hidden = m !== 'video';
    if (m !== 'chat') fillSelect($('#ratio'), RATIOS[m], null);
    promptEl.placeholder = PLACEHOLDER[m];
    $('.composer').classList.toggle('no-attach', m !== 'chat');
    if (m !== 'chat') clearAttachments();
  }

  /* ------------------------------------------------------------ attachments */
  function renderChips() {
    const box = $('#chips');
    box.innerHTML = '';
    if (attachedImage) {
      const c = document.createElement('div');
      c.className = 'chip';
      c.innerHTML = '<img alt=""><span></span><button type="button" aria-label="সরান">' + ic('x') + '</button>';
      $('img', c).src = attachedImage.data;
      $('span', c).textContent = attachedImage.name;
      $('button', c).onclick = () => { attachedImage = null; renderChips(); };
      box.append(c);
    }
    if (attachedFile) {
      const c = document.createElement('div');
      c.className = 'chip';
      c.innerHTML = ic('file-text') + '<span></span><button type="button" aria-label="সরান">' + ic('x') + '</button>';
      $('span', c).textContent = attachedFile.name;
      $('button', c).onclick = () => { attachedFile = null; renderChips(); };
      box.append(c);
    }
  }
  function clearAttachments() { attachedImage = null; attachedFile = null; renderChips(); }

  async function extractFile(file) {
    const name = file.name.toLowerCase();
    let text = '';
    if (name.endsWith('.pdf')) {
      if (!window.pdfjsLib) throw new Error('PDF reader লোড হয়নি, ইন্টারনেট চেক করুন।');
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      for (let i = 1; i <= Math.min(pdf.numPages, 20); i++) {
        const page = await pdf.getPage(i);
        const c = await page.getTextContent();
        text += c.items.map(x => x.str).join(' ') + '\n';
      }
    } else if (name.endsWith('.docx')) {
      if (!window.mammoth) throw new Error('DOCX reader লোড হয়নি, ইন্টারনেট চেক করুন।');
      const res = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      text = res.value || '';
    } else {
      text = await file.text();
    }
    text = text.trim();
    if (!text) throw new Error('ফাইলে কোনো লেখা পাওয়া যায়নি।');
    return text.slice(0, 18000);
  }

  /* ------------------------------------------------------------ chat flow */
  function apiMessages(msgs) {
    const out = [];
    msgs.forEach(m => {
      if (m.kind === 'image' || m.kind === 'video' || m.kind === 'prompt') return;
      if (m.role === 'user' && m.image) {
        out.push({ role: 'user', content: [
          { type: 'text', text: m.content || 'এই ছবিটি বর্ণনা করো' },
          { type: 'image_url', image_url: { url: m.image } }
        ] });
      } else if (m.content) {
        out.push({ role: m.role, content: m.content });
      }
    });
    return out;
  }

  function setBusy(v) {
    busy = v;
    sendBtn.disabled = false;
    setIcon(sendBtn, v ? 'square' : 'arrow-up');
    sendBtn.setAttribute('aria-label', v ? 'থামান' : 'পাঠান');
  }

  async function streamReply(target) {
    const msgs = curMsgs();
    abortCtl = new AbortController();
    let full = '';
    let raf = 0;
    const paint = () => {
      raf = 0;
      target.bubble.innerHTML = md(full) || '';
      scrollDown(false);
    };
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages(msgs), model: $('#modelSelect').value }),
        signal: abortCtl.signal
      });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || ('ত্রুটি ' + r.status));
      }
      const reader = r.body.getReader();
      const dec = new TextDecoder();
      let buf = '';
      let finished = false;
      while (!finished) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let idx;
        while ((idx = buf.indexOf('\n\n')) >= 0) {
          const block = buf.slice(0, idx);
          buf = buf.slice(idx + 2);
          let ev = 'message';
          const dataLines = [];
          block.split('\n').forEach(line => {
            if (line.startsWith('event:')) ev = line.slice(6).trim();
            else if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /, ''));
          });
          const data = dataLines.join('\n');
          if (ev === 'error') throw new Error(data || 'অজানা ত্রুটি');
          if (ev === 'done') { finished = true; break; }
          if (!data) continue;
          try { full += JSON.parse(data); } catch (e) { full += data; }
          if (!raf) raf = requestAnimationFrame(paint);
        }
      }
      if (raf) cancelAnimationFrame(raf);
      if (!full.trim()) throw new Error('মডেল থেকে কোনো উত্তর আসেনি, আবার চেষ্টা করুন।');
      finalize(full, target);
    } catch (e) {
      if (raf) cancelAnimationFrame(raf);
      if (e.name === 'AbortError') {
        if (full.trim()) finalize(full, target); else target.el.remove();
      } else {
        target.col.innerHTML = '';
        target.col.append(errorBox(e.message || 'কিছু একটা সমস্যা হয়েছে।', () => { target.el.remove(); runChat(); }));
      }
    } finally {
      abortCtl = null;
    }
  }

  function finalize(text, target) {
    const c = getChat();
    if (!c) return;
    c.messages.push({ role: 'assistant', content: text });
    c.updated = Date.now();
    saveChats();
    renderAll();
  }

  async function runChat() {
    setBusy(true);
    const target = typingBubble();
    messagesEl.append(target.el);
    scrollDown(true);
    await streamReply(target);
    setBusy(false);
    promptEl.focus();
  }

  function regenerate() {
    if (busy) return;
    const c = getChat();
    if (!c) return;
    const last = c.messages[c.messages.length - 1];
    if (last && last.role === 'assistant' && !last.kind) c.messages.pop();
    else if (!last || last.role !== 'user') return;
    renderAll();
    runChat();
  }

  /* ------------------------------------------------------------ media flow */
  function makingCard(kind) {
    const { el, col } = row('assistant');
    const box = document.createElement('div');
    box.className = 'making';
    box.innerHTML = '<div class="shim">' + ic(kind === 'video' ? 'video' : 'image') + '</div>' +
      '<p><span>' + (kind === 'video' ? 'ভিডিও তৈরি হচ্ছে, ১–২ মিনিট লাগতে পারে…' : 'ছবি তৈরি হচ্ছে…') + '</span><span class="timer">০s</span></p>';
    col.append(box);
    return { el, col, box };
  }

  const sleep = ms => new Promise(res => setTimeout(res, ms));

  async function runMedia(kind, prompt) {
    const c = ensureChat(prompt);
    c.messages.push({ role: 'user', content: prompt, kind: 'prompt', media: kind });
    saveChats();
    renderAll();
    setBusy(true);
    pollCancel = false;
    const card = makingCard(kind);
    messagesEl.append(card.el);
    scrollDown(true);
    const started = Date.now();
    const timerEl = $('.timer', card.box);
    const tick = setInterval(() => { timerEl.textContent = Math.floor((Date.now() - started) / 1000) + 's'; }, 1000);

    try {
      const body = { prompt, model: $('#modelSelect').value, ratio: $('#ratio').value };
      if (kind === 'video') body.duration = Number($('#duration').value);
      const r = await fetch('/api/' + kind, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.job) throw new Error(d.error || ('ত্রুটি ' + r.status));

      const limit = kind === 'video' ? 12 * 60 * 1000 : 4 * 60 * 1000;
      let result = null;
      let netFails = 0;
      while (Date.now() - started < limit) {
        if (pollCancel) throw Object.assign(new Error('বাতিল'), { name: 'AbortError' });
        await sleep(2500);
        let jr;
        try {
          jr = await fetch('/api/job/' + d.job);
          netFails = 0;
        } catch (e) {
          if (++netFails > 5) throw new Error('ইন্টারনেট সংযোগ নেই।');
          continue;
        }
        const j = await jr.json().catch(() => ({}));
        if (j.status === 'done') { result = j; break; }
        if (j.status === 'error' || !jr.ok) throw new Error(j.error || 'তৈরি করা যায়নি।');
      }
      if (!result) throw new Error('অনেক সময় লাগছে, একটু পরে আবার চেষ্টা করুন।');

      const chat = getChat();
      if (chat) {
        chat.messages.push({ role: 'assistant', kind, url: result.url, prompt, content: '' });
        chat.updated = Date.now();
        saveChats();
      }
      renderAll();
    } catch (e) {
      if (e.name === 'AbortError') { card.el.remove(); }
      else {
        card.col.innerHTML = '';
        card.col.append(errorBox(e.message || 'তৈরি করা যায়নি।', () => { card.el.remove(); runMedia(kind, prompt); }));
      }
    } finally {
      clearInterval(tick);
      setBusy(false);
      promptEl.focus();
    }
  }

  /* ------------------------------------------------------------ send */
  function send() {
    if (busy) {
      if (abortCtl) abortCtl.abort();
      pollCancel = true;
      return;
    }
    const text = promptEl.value.trim();
    if (mode !== 'chat') {
      if (!text) return toast(mode === 'video' ? 'ভিডিওর বর্ণনা লিখুন' : 'ছবির বর্ণনা লিখুন');
      promptEl.value = '';
      autosize();
      runMedia(mode, text);
      return;
    }
    if (!text && !attachedImage && !attachedFile) return;

    let content = text;
    if (attachedFile) content = (text || 'এই ফাইলটি বিশ্লেষণ করো') + '\n\n[ফাইল: ' + attachedFile.name + ']\n' + attachedFile.text;
    const msg = { role: 'user', content: content || 'এই ছবিটি বর্ণনা করো', display: text || (attachedImage ? 'এই ছবিটি সম্পর্কে বলো' : 'এই ফাইলটি বিশ্লেষণ করো') };
    if (attachedFile) msg.fileName = attachedFile.name;
    if (attachedImage) { msg.image = attachedImage.data; msg.hadImage = true; }

    const c = ensureChat(msg.display);
    c.messages.push(msg);
    promptEl.value = '';
    autosize();
    clearAttachments();
    saveChats();
    renderAll();
    runChat();
  }

  function autosize() {
    promptEl.style.height = 'auto';
    promptEl.style.height = Math.min(promptEl.scrollHeight, 170) + 'px';
  }

  /* ------------------------------------------------------------ export */
  function exportChat() {
    const msgs = curMsgs();
    if (!msgs.length) return toast('এক্সপোর্ট করার মতো চ্যাট নেই');
    const text = msgs.map(m => {
      const who = m.role === 'user' ? 'You' : 'Nexora AI';
      const body = m.kind === 'image' || m.kind === 'video' ? '[' + m.kind + '] ' + (m.prompt || '') : (m.display != null ? m.display : m.content);
      return who + ': ' + body;
    }).join('\n\n---\n\n');
    const blob = new Blob([text + '\n\n— Nexora AI by Asikur Rahman Opu (Asik)\n'], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'nexora-chat.txt';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  /* ------------------------------------------------------------ daily credit popup */
  function todayKey() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function showCredit() {
    const o = $('#creditOverlay');
    o.hidden = false;
    $('#creditOk').focus();
  }
  function hideCredit() { $('#creditOverlay').hidden = true; }

  /* ------------------------------------------------------------ voice */
  function setupVoice() {
    const btn = $('#voiceBtn');
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { btn.style.display = 'none'; return; }
    const rec = new SR();
    rec.lang = 'bn-BD';
    rec.interimResults = false;
    rec.continuous = false;
    let on = false;
    const stopUI = () => { on = false; btn.classList.remove('rec'); setIcon(btn, 'mic'); };
    btn.onclick = () => {
      if (on) { try { rec.stop(); } catch (e) { /* ignore */ } return; }
      try { rec.start(); on = true; btn.classList.add('rec'); setIcon(btn, 'square'); }
      catch (e) { toast('মাইক্রোফোন চালু করা যায়নি'); }
    };
    rec.onresult = e => {
      const t = e.results[0][0].transcript;
      promptEl.value += (promptEl.value ? ' ' : '') + t;
      autosize();
    };
    rec.onerror = () => { stopUI(); toast('ভয়েস ইনপুটে সমস্যা হয়েছে'); };
    rec.onend = stopUI;
  }

  /* ------------------------------------------------------------ init */
  async function loadModels() {
    try {
      const r = await fetch('/api/models');
      if (!r.ok) throw new Error('x');
      const d = await r.json();
      if (d && d.chat && d.image && d.video) models = d;
    } catch (e) { models = FALLBACK_MODELS; }
    setMode(mode);
  }

  function bind() {
    sendBtn.onclick = send;
    promptEl.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
    });
    promptEl.addEventListener('input', autosize);
    $$('.mode').forEach(b => b.onclick = () => { if (!busy) setMode(b.dataset.mode); });
    $('#modelSelect').onchange = e => { picked[mode] = e.target.value; LS.set('nexora_models', picked); };
    $('#newChat').onclick = () => { newChat(); openSide(false); };
    $('#clearBtn').onclick = () => {
      if (busy) return toast('একটু অপেক্ষা করুন…');
      const c = getChat();
      if (!c || !c.messages.length) return;
      chats = chats.filter(x => x.id !== c.id);
      currentId = null;
      saveChats();
      renderAll();
      toast('চ্যাট মুছে ফেলা হয়েছে');
    };
    $('#exportBtn').onclick = exportChat;
    $('#menu').onclick = () => openSide(true);
    $('#closeSide').onclick = () => openSide(false);
    $('#scrim').onclick = () => openSide(false);
    $('#themeToggle').onclick = () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    $('#showCredit').onclick = () => { openSide(false); showCredit(); };
    $('#creditOk').onclick = hideCredit;
    $('#creditClose').onclick = hideCredit;
    $('#creditOverlay').addEventListener('click', e => { if (e.target.id === 'creditOverlay') hideCredit(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { hideCredit(); openSide(false); } });

    $$('.starter').forEach(b => b.onclick = () => {
      if (busy) return;
      setMode(b.dataset.mode);
      promptEl.value = b.dataset.text;
      autosize();
      promptEl.focus();
    });

    $('#fileInput').onchange = async e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      if (f.size > 15 * 1024 * 1024) return toast('ফাইলের সাইজ ১৫ MB-এর কম হতে হবে');
      toast('ফাইল পড়া হচ্ছে…');
      try {
        attachedFile = { name: f.name, text: await extractFile(f) };
        renderChips();
        toast('ফাইল প্রস্তুত');
      } catch (err) { toast(err.message || 'ফাইল পড়া যায়নি'); }
    };

    $('#imageInput').onchange = e => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      if (!['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(f.type)) return toast('JPG, PNG, WEBP বা GIF ছবি দিন');
      if (f.size > 5 * 1024 * 1024) return toast('ছবির সাইজ 5 MB-এর কম হতে হবে');
      const reader = new FileReader();
      reader.onload = () => { attachedImage = { data: reader.result, name: f.name }; renderChips(); };
      reader.onerror = () => toast('ছবি পড়া যায়নি');
      reader.readAsDataURL(f);
    };
  }

  function init() {
    hydrate();
    const savedTheme = LS.raw('nexora_theme');
    applyTheme(savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'dark');
    setIcon(sendBtn, 'arrow-up');
    bind();
    setupVoice();
    renderHistory();
    renderAll();
    setMode('chat');
    loadModels();

    // Show the developer credit once per day
    if (LS.raw('nexora_credit_day') !== todayKey()) {
      LS.setRaw('nexora_credit_day', todayKey());
      setTimeout(showCredit, 700);
    }
  }

  init();
})();
