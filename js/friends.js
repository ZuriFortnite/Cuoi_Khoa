// ── friends.js ─────────────────────────────────────────────────────────────
// Combined follow + DM. Depends on currentUser / myColor / myName (tweeter.js)

var activeDmUser = null;

/* ── storage helpers ── */
function getFollowing() {
  return JSON.parse(localStorage.getItem('tweeter_following_' + currentUser) || '[]');
}
function setFollowing(arr) {
  localStorage.setItem('tweeter_following_' + currentUser, JSON.stringify(arr));
}
function chatKey(a, b) { return 'tweeter_chat_' + [a,b].sort().join('__'); }
function loadMsgs(other) {
  return JSON.parse(localStorage.getItem(chatKey(currentUser, other)) || '[]');
}
function saveMsgs(other, msgs) {
  localStorage.setItem(chatKey(currentUser, other), JSON.stringify(msgs));
}

/* ── toggle follow ── */
function toggleFollow(username, e) {
  if (e) e.stopPropagation();
  var list = getFollowing();
  var idx  = list.indexOf(username);
  if (idx === -1) list.push(username);
  else            list.splice(idx, 1);
  setFollowing(list);
  showFriends();
}

/* ── open DM ── */
function openDm(username) {
  activeDmUser = username;
  showFriends();
  setTimeout(function(){
    var inp = document.getElementById('chat-input');
    if (inp) inp.focus();
    var area = document.getElementById('messages-area');
    if (area) area.scrollTop = area.scrollHeight;
  }, 30);
}

/* ── send message ── */
function sendMessage() {
  if (!activeDmUser) return;
  var inp = document.getElementById('chat-input');
  if (!inp) return;
  var txt = inp.value.trim();
  if (!txt) return;
  var msgs = loadMsgs(activeDmUser);
  msgs.push({ from: currentUser, text: txt, ts: Date.now() });
  saveMsgs(activeDmUser, msgs);
  inp.value = '';
  renderChatRight(activeDmUser);
  setTimeout(function(){
    var area = document.getElementById('messages-area');
    if (area) area.scrollTop = area.scrollHeight;
  }, 20);
}

/* ── main render ── */
function showFriends() {
  var users     = JSON.parse(localStorage.getItem('tweeter_users') || '{}');
  var following = getFollowing();
  var others    = Object.keys(users).filter(function(u){ return u !== currentUser; });
  var followed  = others.filter(function(u){ return following.includes(u); });
  var discover  = others.filter(function(u){ return !following.includes(u); });

  /* left panel */
  var leftHtml = '';

  /* search bar */
  leftHtml += '<div class="friends-search-wrap">' +
    '<input class="friends-search" id="friend-search" placeholder="🔍  search people..." oninput="filterFriends()" />' +
    '</div><div class="friends-scroll" id="friends-scroll">';

  leftHtml += buildLeftList(followed, discover, users);
  leftHtml += '</div>';

  /* right panel */
  var rightHtml = activeDmUser && users[activeDmUser]
    ? buildChatRight(activeDmUser, users[activeDmUser])
    : buildEmptyState(followed.length);

  document.getElementById('feed').innerHTML =
    '<div class="friends-page">' +
    '<div class="friends-left"><div class="friends-left-header"><span class="friends-left-title">Friends</span></div>' + leftHtml + '</div>' +
    '<div class="chat-right" id="chat-right">' + rightHtml + '</div>' +
    '</div>';

  /* scroll chat to bottom */
  var area = document.getElementById('messages-area');
  if (area) area.scrollTop = area.scrollHeight;

  /* focus chat input */
  var inp = document.getElementById('chat-input');
  if (inp) inp.focus();
}

function buildLeftList(followed, discover, users) {
  var html = '';

  if (followed.length) {
    html += '<div class="friends-section-label">💬 messages</div>';
    followed.forEach(function(u) {
      var user  = users[u] || {};
      var msgs  = loadMsgs(u);
      var last  = msgs.length ? msgs[msgs.length - 1] : null;
      var preview = last
        ? (last.from === currentUser ? 'You: ' : '') + last.text
        : 'tap to say hi 👋';
      var timeStr = last ? relTime(last.ts) : '';
      var initial = (user.displayName || u)[0].toUpperCase();
      var isActive = activeDmUser === u ? ' active' : '';
      html += '<div class="friend-row' + isActive + '" onclick="openDm(\'' + u + '\')">' +
        '<div class="friend-avatar" style="background:' + (user.color||'#e8503a') + '">' + initial + '</div>' +
        '<div class="friend-meta">' +
          '<div class="friend-name">' + escHtml(user.displayName || u) + '</div>' +
          '<div class="friend-preview">' + escHtml(preview.slice(0,42)) + '</div>' +
        '</div>' +
        '<div class="friend-time">' + timeStr + '</div>' +
        '</div>';
    });
  }

  if (discover.length) {
    html += '<div class="friends-section-label">👀 discover</div>';
    discover.forEach(function(u) {
      var user = users[u] || {};
      var initial = (user.displayName || u)[0].toUpperCase();
      html += '<div class="discover-row">' +
        '<div class="friend-avatar" style="background:' + (user.color||'#e8503a') + '">' + initial + '</div>' +
        '<div class="discover-meta">' +
          '<div class="discover-name">' + escHtml(user.displayName || u) + '</div>' +
          '<div class="discover-handle">' + escHtml(user.handle || ('@'+u)) + '</div>' +
        '</div>' +
        '<button class="follow-btn follow" onclick="toggleFollow(\'' + u + '\', event)">follow</button>' +
        '</div>';
    });
  }

  if (!followed.length && !discover.length) {
    html += '<div class="no-friends-yet">no other users yet..<br>invite someone to join! 🐤</div>';
  }

  return html;
}

function buildEmptyState(hasFollowing) {
  if (!hasFollowing) {
    return '<div class="chat-empty-state">' +
      '<div class="big-icon">👥</div>' +
      '<div class="big-text">follow someone first</div>' +
      '<div class="small-text">then you can DM them right here</div>' +
      '</div>';
  }
  return '<div class="chat-empty-state">' +
    '<div class="big-icon">💬</div>' +
    '<div class="big-text">pick a convo</div>' +
    '<div class="small-text">select someone on the left to start chatting</div>' +
    '</div>';
}

function buildChatRight(username, user) {
  var initial = (user.displayName || username)[0].toUpperCase();
  var msgs    = loadMsgs(username);

  var msgsHtml = '';
  var lastDate = '';

  if (!msgs.length) {
    msgsHtml = '<div style="text-align:center;color:#b5a78e;padding:40px 0;font-size:16px">no messages yet — say something!! 👋</div>';
  } else {
    msgs.forEach(function(m) {
      var mine    = m.from === currentUser;
      var d       = new Date(m.ts);
      var dateStr = d.toLocaleDateString([], {weekday:'long', month:'short', day:'numeric'});
      if (dateStr !== lastDate) {
        msgsHtml += '<div class="day-divider">' + dateStr + '</div>';
        lastDate = dateStr;
      }
      var timeStr = d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
      msgsHtml += '<div class="msg-row ' + (mine ? 'mine' : '') + '">';
      if (!mine) {
        msgsHtml += '<div class="msg-tiny-avatar" style="background:' + (user.color||'#e8503a') + '">' + initial + '</div>';
      }
      msgsHtml += '<div class="msg-bubble-col">' +
        '<div class="msg-bubble ' + (mine ? 'mine' : 'theirs') + '">' + escHtml(m.text) + '</div>' +
        '<div class="msg-time">' + timeStr + '</div>' +
        '</div></div>';
    });
  }

  return '<div class="chat-top">' +
    '<div class="chat-top-avatar" style="background:' + (user.color||'#e8503a') + '">' + initial + '</div>' +
    '<div><div class="chat-top-name">' + escHtml(user.displayName || username) + '</div>' +
      '<div class="chat-top-handle">' + escHtml(user.handle || ('@'+username)) + '</div></div>' +
    '<button class="follow-btn unfollow" style="margin-left:auto" onclick="toggleFollow(\'' + username + '\', event)">unfollow</button>' +
    '</div>' +
    '<div class="messages-area" id="messages-area">' + msgsHtml + '</div>' +
    '<div class="chat-input-bar">' +
    '<input class="chat-input" id="chat-input" placeholder="write something..." onkeydown="if(event.key===\'Enter\')sendMessage()" />' +
    '<button class="chat-send-btn" onclick="sendMessage()">send 🐤</button>' +
    '</div>';
}

function renderChatRight(username) {
  var users = JSON.parse(localStorage.getItem('tweeter_users') || '{}');
  var el    = document.getElementById('chat-right');
  if (el && users[username]) el.innerHTML = buildChatRight(username, users[username]);
}

/* ── filter/search ── */
function filterFriends() {
  var q = document.getElementById('friend-search').value.toLowerCase().trim();
  if (!q) { showFriends(); return; }
  var users    = JSON.parse(localStorage.getItem('tweeter_users') || '{}');
  var following = getFollowing();
  var others   = Object.keys(users).filter(function(u){ return u !== currentUser; });
  var followed  = others.filter(function(u){
    return following.includes(u) && (u.includes(q) || (users[u].displayName||'').toLowerCase().includes(q));
  });
  var discover  = others.filter(function(u){
    return !following.includes(u) && (u.includes(q) || (users[u].displayName||'').toLowerCase().includes(q));
  });
  var scroll = document.getElementById('friends-scroll');
  if (scroll) scroll.innerHTML = buildLeftList(followed, discover, users);
}

/* ── relative time ── */
function relTime(ts) {
  var diff = Date.now() - ts;
  var m = Math.floor(diff / 60000);
  if (m < 1)  return 'now';
  if (m < 60) return m + 'm';
  var h = Math.floor(m / 60);
  if (h < 24) return h + 'h';
  return Math.floor(h / 24) + 'd';
}
