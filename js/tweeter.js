// ── auth guard ────────────────────────────────────────────────────────────────
var currentUser = localStorage.getItem('tweeter_session');
if (!currentUser) {
  window.location.href = 'login/login.html';
}

var users    = JSON.parse(localStorage.getItem('tweeter_users') || '{}');
var me       = users[currentUser] || {};
var myColor  = me.color       || '#e8503a';
var myName   = me.displayName || currentUser;
var myHandle = me.handle      || ('@' + currentUser);

document.getElementById('me-avatar').textContent   = myName[0].toUpperCase();
document.getElementById('me-avatar').style.background = myColor;
document.getElementById('me-name').textContent     = myName;
var _mh = document.getElementById('me-handle'); if(_mh) _mh.textContent = myHandle;
document.getElementById('compose-avatar').textContent   = myName[0].toUpperCase();
document.getElementById('compose-avatar').style.background = myColor;

// ── tweet storage ─────────────────────────────────────────────────────────────
function loadTweets() {
  var stored = localStorage.getItem('tweeter_tweets');
  if (stored) return JSON.parse(stored);
  return [
    {id:genId(), username:'ducklord',         name:'ducklord',         handle:'@ducklord',         color:'#e8503a', text:'my names kenny', likes:8934, liked:[], comments:[], ts:Date.now()-6e5},
    {id:genId(), username:'codemonkey',        name:'codemonkey',        handle:'@codemonkey',        color:'#db2777', text:'Lorem Ipsum2',   likes:4521, liked:[], comments:[], ts:Date.now()-12e5},
    {id:genId(), username:'catlover',          name:'catlover',          handle:'@catlover',          color:'#059669', text:'Lorem Ipsum',    likes:2103, liked:[], comments:[], ts:Date.now()-18e5},
    {id:genId(), username:'spacegirl99',       name:'spacegirl99',       handle:'@spacegirl99',       color:'#8b5cf6', text:'hi guys',        likes:189,  liked:[], comments:[], ts:Date.now()-24e5},
    {id:genId(), username:'pizzatime',         name:'pizzatime',         handle:'@pizzatime',         color:'#d97706', text:'Lorem Ipsum',    likes:87,   liked:[], comments:[], ts:Date.now()-30e5},
    {id:genId(), username:'cheeseburger_king', name:'cheeseburger_king', handle:'@cheeseburger_king', color:'#3a7be8', text:'odin din',       likes:42,   liked:[], comments:[], ts:Date.now()-36e5},
  ];
}

function saveTweets(t) { localStorage.setItem('tweeter_tweets', JSON.stringify(t)); }
function genId()       { return Math.random().toString(36).slice(2, 10); }

var tweets     = loadTweets();
var currentTab = 'home';

// ── tab switching ─────────────────────────────────────────────────────────────
function switchTab(tab) {
  currentTab = tab;
  ['home','explore','live','friends'].forEach(function(t){
    var el = document.getElementById('nav-' + t);
    if (el) el.classList.toggle('active', t === tab);
  });
  document.getElementById('compose-box').style.display  = tab === 'home'    ? '' : 'none';
  document.getElementById('explore-box').style.display  = tab === 'explore' ? '' : 'none';
  document.getElementById('header-title').textContent   =
    tab === 'home' ? 'Home' : tab === 'explore' ? 'Explore' : tab === 'live' ? 'Live 🌍' : 'Friends';
  if (tab === 'explore') document.getElementById('searchinput').value = '';
  if (tab === 'live')    { document.getElementById('header-title').textContent = 'Live 🌍'; showLive(); return; }
  if (tab === 'friends') { showFriends(); return; }
  showFeed(tweets);
}

// ── char counter ──────────────────────────────────────────────────────────────
function updateCount() {
  var txt  = document.getElementById('writething').value;
  var left = 280 - txt.length;
  var el   = document.getElementById('charcount');
  el.textContent = left;
  el.className = 'char-count' + (left < 20 ? ' warn' : '') + (left < 0 ? ' over' : '');
}

// ── render feed ───────────────────────────────────────────────────────────────
function showFeed(list) {
  list = list || tweets;
  if (!list.length) {
    document.getElementById('feed').innerHTML = '<div class="empty">nothing here yet.. be the first!! 🐤</div>';
    return;
  }

  var html = '';
  for (var i = 0; i < list.length; i++) {
    var t      = list[i];
    var iLiked = t.liked.includes(currentUser);
    var isMine = t.username === currentUser;
    var cCount = (t.comments && t.comments.length) ? t.comments.length : 0;

    html += '<div class="tweet" id="tw-' + t.id + '">';
    html += '<div class="avatar" style="background:' + t.color + '">' + t.name[0].toUpperCase() + '</div>';
    html += '<div style="flex:1">';
    html += '<span class="name">' + escHtml(t.name) + '</span> <span class="handle">' + escHtml(t.handle) + '</span>';
    html += '<div class="tweettext">' + escHtml(t.text) + '</div>';
    html += '<div class="tweet-actions">';
    html += '<button class="likebtn ' + (iLiked ? 'liked' : '') + '" onclick="likeIt(\'' + t.id + '\')">' + (iLiked ? '❤️' : '🤍') + ' ' + t.likes + '</button>';
    html += '<button class="commentbtn" data-cbtn="' + t.id + '" onclick="toggleComments(\'' + t.id + '\')">💬 ' + cCount + '</button>';
    if (isMine) {
      html += '<button class="delbtn" onclick="deleteIt(\'' + t.id + '\')">🗑 delete</button>';
    }
    html += '</div>';

    // comment section (collapsed by default)
    html += '<div class="comment-section" id="comments-' + t.id + '" style="display:none">';
    html += '<div class="comment-list" id="clist-' + t.id + '"></div>';
    html += '<div class="comment-compose">';
    html += '<div class="comment-avatar" style="background:' + myColor + '">' + myName[0].toUpperCase() + '</div>';
    html += '<input class="comment-input" id="cinput-' + t.id + '" placeholder="write a comment..." onkeydown="if(event.key===\'Enter\')postComment(\'' + t.id + '\')" />';
    html += '<button class="comment-post-btn" onclick="postComment(\'' + t.id + '\')">reply</button>';
    html += '</div></div>';

    html += '</div></div>';
  }

  document.getElementById('feed').innerHTML = html;

  // populate comment lists
  for (var j = 0; j < list.length; j++) {
    renderComments(list[j].id, list[j].comments || []);
  }
}

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ── explore filter ────────────────────────────────────────────────────────────
function filterTweets() {
  var q = document.getElementById('searchinput').value.toLowerCase().trim();
  showFeed(q ? tweets.filter(function(t) {
    return t.text.toLowerCase().includes(q)
        || t.name.toLowerCase().includes(q)
        || t.handle.toLowerCase().includes(q);
  }) : tweets);
}

// ── post ──────────────────────────────────────────────────────────────────────
function postIt() {
  var txt = document.getElementById('writething').value.trim();
  if (!txt || txt.length > 280) return;

  tweets.unshift({
    id:       genId(),
    username: currentUser,
    name:     myName,
    handle:   myHandle,
    color:    myColor,
    text:     txt,
    likes:    0,
    liked:    [],
    comments: [],
    ts:       Date.now()
  });
  document.getElementById('writething').value = '';
  updateCount();
  saveTweets(tweets);
  showFeed(tweets);
}

// ── like ──────────────────────────────────────────────────────────────────────
function likeIt(id) {
  var t = tweets.find(function(x) { return x.id === id; });
  if (!t) return;
  var idx = t.liked.indexOf(currentUser);
  if (idx === -1) { t.liked.push(currentUser); t.likes++; }
  else            { t.liked.splice(idx, 1);    t.likes--; }
  saveTweets(tweets);
  currentTab === 'explore' ? filterTweets() : showFeed(tweets);
}

// ── delete ────────────────────────────────────────────────────────────────────
function deleteIt(id) {
  tweets = tweets.filter(function(x) { return x.id !== id; });
  saveTweets(tweets);
  showFeed(tweets);
}

// ── comments ──────────────────────────────────────────────────────────────────
function toggleComments(id) {
  var box    = document.getElementById('comments-' + id);
  var isOpen = box.style.display !== 'none';
  box.style.display = isOpen ? 'none' : 'block';
  if (!isOpen) {
    var inp = document.getElementById('cinput-' + id);
    if (inp) inp.focus();
  }
}

function postComment(id) {
  var inp = document.getElementById('cinput-' + id);
  var txt = inp.value.trim();
  if (!txt) return;
  var t = tweets.find(function(x) { return x.id === id; });
  if (!t) return;
  if (!t.comments) t.comments = [];
  t.comments.push({ username:currentUser, name:myName, color:myColor, text:txt, ts:Date.now() });
  inp.value = '';
  saveTweets(tweets);
  renderComments(id, t.comments);
  var btn = document.querySelector('[data-cbtn="' + id + '"]');
  if (btn) btn.textContent = '💬 ' + t.comments.length;
}

function renderComments(id, comments) {
  var list = document.getElementById('clist-' + id);
  if (!list) return;
  if (!comments || !comments.length) {
    list.innerHTML = '<div class="no-comments">no comments yet.. say something 👀</div>';
    return;
  }
  var html = '';
  for (var i = 0; i < comments.length; i++) {
    var c = comments[i];
    html += '<div class="comment">';
    html += '<div class="comment-avatar" style="background:' + c.color + '">' + c.name[0].toUpperCase() + '</div>';
    html += '<div class="comment-body"><span class="comment-name">' + escHtml(c.name) + '</span> ';
    html += '<span class="comment-text">' + escHtml(c.text) + '</span></div></div>';
  }
  list.innerHTML = html;
}

// ── logout ────────────────────────────────────────────────────────────────────
function doLogout() {
  localStorage.removeItem('tweeter_session');
  window.location.href = 'login/login.html';
}

// ── ctrl/cmd+enter to post ────────────────────────────────────────────────────
document.getElementById('writething').addEventListener('keydown', function(e) {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) postIt();
});

showFeed(tweets);
