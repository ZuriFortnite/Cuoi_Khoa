// ── rightpanel.js 

var ADS = [
  { url: 'https://picsum.photos/seed/tech1/600/400',     caption: '🖥️ The future of tech is now' },
  { url: 'https://picsum.photos/seed/coffee22/600/400',  caption: '☕ Best coffee you\'ll ever have' },
  { url: 'https://picsum.photos/seed/sneaker5/600/400',  caption: '👟 New drops every Friday' },
  { url: 'https://picsum.photos/seed/travel9/600/400',   caption: '✈️ Go somewhere new this weekend' },
  { url: 'https://picsum.photos/seed/food33/600/400',    caption: '🍕 Order in. Eat happy.' },
  { url: 'https://picsum.photos/seed/music77/600/400',   caption: '🎧 Stream unlimited music free' },
  { url: 'https://picsum.photos/seed/nature12/600/400',  caption: '🌿 Live greener. Feel better.' },
  { url: 'https://picsum.photos/seed/gaming44/600/400',  caption: '🎮 Your next fav game is here' },
  { url: 'https://picsum.photos/seed/fashion8/600/400',  caption: '👗 Style that speaks for you' },
  { url: 'https://picsum.photos/seed/books55/600/400',   caption: '📚 Read more. Know more.' },
];

var adIdx = Math.floor(Math.random() * ADS.length);

function showAd() {
  var ad  = ADS[adIdx % ADS.length];
  var img = document.getElementById('ad-img');
  var cap = document.getElementById('ad-caption');
  if (!img || !cap) return;
  img.style.opacity = '0';
  setTimeout(function(){
    img.src = ad.url;
    img.onload = function(){ img.style.opacity = '1'; };
    cap.textContent = ad.caption;
  }, 200);
}

function nextAd() {
  adIdx++;
  showAd();
}

/* Auto-rotate every 8 seconds */
showAd();
setInterval(function(){ adIdx++; showAd(); }, 8000);

/* ── Trending ── */
function buildTrending() {
  var tweets  = JSON.parse(localStorage.getItem('tweeter_tweets') || '[]');
  var wordMap = {};
  tweets.forEach(function(t){
    t.text.split(/\s+/).forEach(function(w){
      w = w.replace(/[^a-z0-9#@]/gi,'').toLowerCase();
      if (w.length > 3) wordMap[w] = (wordMap[w]||0) + 1;
    });
  });

  /* manual trending tags as fallback / decoration */
  var tags = [
    { tag: '#tweeter',    count: 2841 },
    { tag: '#vibes',      count: 1203 },
    { tag: '#lol',        count: 987  },
    { tag: '#tech',       count: 754  },
    { tag: '#fyp',        count: 612  },
  ];

  /* add real words from tweets */
  Object.keys(wordMap).sort(function(a,b){ return wordMap[b]-wordMap[a]; })
    .slice(0,3).forEach(function(w){
      if (wordMap[w] > 1) tags.unshift({ tag: '#'+w, count: wordMap[w]*134 });
    });

  var list = document.getElementById('trending-list');
  if (!list) return;
  list.innerHTML = tags.slice(0,5).map(function(t){
    return '<div class="trend-item">' +
      '<div class="trend-tag">' + t.tag + '</div>' +
      '<div class="trend-count">' + t.count.toLocaleString() + ' tweets</div>' +
      '</div>';
  }).join('');
}

/* ── Who to follow ── */
function buildWhoToFollow() {
  var users    = JSON.parse(localStorage.getItem('tweeter_users') || '{}');
  var following = JSON.parse(localStorage.getItem('tweeter_following_' + currentUser) || '[]');
  var candidates = Object.keys(users)
    .filter(function(u){ return u !== currentUser && !following.includes(u); })
    .slice(0, 4);

  var list = document.getElementById('wtf-list');
  if (!list) return;

  if (!candidates.length) {
    list.innerHTML = '<div style="padding:14px 16px;font-size:14px;color:#b5a78e">you\'re following everyone!! 🎉</div>';
    return;
  }

  list.innerHTML = candidates.map(function(u){
    var user    = users[u] || {};
    var initial = (user.displayName || u)[0].toUpperCase();
    return '<div class="wtf-item">' +
      '<div class="wtf-avatar" style="background:' + (user.color||'#e8503a') + '">' + initial + '</div>' +
      '<div class="wtf-info">' +
        '<div class="wtf-name">' + (user.displayName||u) + '</div>' +
        '<div class="wtf-handle">' + (user.handle||('@'+u)) + '</div>' +
      '</div>' +
      '<button class="wtf-follow-btn" id="wtf-' + u + '" onclick="wtfFollow(\'' + u + '\')">' +
        'follow' +
      '</button>' +
      '</div>';
  }).join('');
}

function wtfFollow(username) {
  var list = JSON.parse(localStorage.getItem('tweeter_following_' + currentUser) || '[]');
  if (!list.includes(username)) list.push(username);
  localStorage.setItem('tweeter_following_' + currentUser, JSON.stringify(list));
  var btn = document.getElementById('wtf-' + username);
  if (btn) { btn.textContent = 'following ✓'; btn.classList.add('done'); }
}

/* init */
buildTrending();
buildWhoToFollow();

/* refresh trending when tweets change */
var _origSave = window.saveTweets;
if (typeof saveTweets !== 'undefined') {
  var _origSaveTweets = saveTweets;
  saveTweets = function(t){ _origSaveTweets(t); buildTrending(); };
}
