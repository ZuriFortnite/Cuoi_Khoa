// ── apifeed.js — Live Reddit feed ────────────────────────────────────────────
// Reddit's JSON API: zero auth, zero API key, works from file://
// Just append .json to any Reddit URL — that's literally it.

var SUBS = ['popular','funny','worldnews','gaming','technology','aww','memes','todayilearned'];
var currentSub  = 'popular';
var liveAll     = [];
var liveSearchQ = '';
var afterToken  = null;

function timeAgo(utcSeconds) {
  var diff = Date.now() / 1000 - utcSeconds;
  var m = Math.floor(diff / 60);
  if (m < 1)  return 'now';
  if (m < 60) return m + 'm';
  var h = Math.floor(m / 60);
  if (h < 24) return h + 'h';
  return Math.floor(h / 24) + 'd';
}

function fmtNum(n) {
  return n >= 1000 ? (n / 1000).toFixed(1) + 'k' : n;
}

function loadLiveFeed(append) {
  var feed = document.getElementById('feed');
  if (!append) {
    feed.innerHTML = '<div class="live-loading"><div class="live-spinner"></div> loading r/' + currentSub + '...</div>';
    liveAll    = [];
    afterToken = null;
  } else {
    var btn = document.getElementById('load-more-btn');
    if (btn) btn.textContent = 'loading...';
  }

  var url = 'https://www.reddit.com/r/' + currentSub + '.json?limit=25'
    + (afterToken ? '&after=' + afterToken : '');

  fetch(url, { headers: { 'Accept': 'application/json' } })
    .then(function(r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function(json) {
      afterToken = json.data.after || null;
      var posts  = (json.data.children || [])
        .map(function(c) { return c.data; })
        .filter(function(p) { return !p.stickied && p.title; });
      liveAll = append ? liveAll.concat(posts) : posts;
      renderLiveFeed();
    })
    .catch(function(err) {
      document.getElementById('feed').innerHTML =
        '<div class="live-error">' +
        '<div class="live-error-icon">😵</div>' +
        '<div class="live-error-title">couldn\'t load</div>' +
        '<div class="live-error-sub">' + err.message + '</div>' +
        '<button class="live-retry-btn" onclick="loadLiveFeed()">retry</button>' +
        '</div>';
    });
}

function renderLiveFeed() {
  var feed = document.getElementById('feed');
  if (!feed) return;

  var q    = liveSearchQ.toLowerCase();
  var list = q
    ? liveAll.filter(function(p) {
        return (p.title + ' ' + p.author + ' ' + p.subreddit).toLowerCase().includes(q);
      })
    : liveAll;

  var colors = ['#e8503a','#db2777','#059669','#8b5cf6','#d97706','#3a7be8','#0891b2','#65a30d'];

  var html = '<div class="live-toolbar" style="flex-direction:column;gap:10px;align-items:stretch">';

  // subreddit tab strip
  html += '<div class="sub-tabs">';
  SUBS.forEach(function(s) {
    html += '<button class="sub-tab' + (s === currentSub ? ' active' : '') + '" ' +
      'onclick="currentSub=\'' + s + '\';liveSearchQ=\'\';loadLiveFeed()">r/' + s + '</button>';
  });
  html += '</div>';

  // search bar
  html += '<div style="display:flex;gap:8px">';
  html += '<input class="live-search" placeholder="🔍 filter posts..." ' +
    'value="' + escHtml(liveSearchQ) + '" oninput="liveSearchQ=this.value;renderLiveFeed()" />';
  html += '<button class="live-refresh-btn" onclick="liveSearchQ=\'\';loadLiveFeed()" title="refresh">🔄</button>';
  html += '</div></div>';

  if (!list.length) {
    html += '<div class="empty">no posts match "' + escHtml(q) + '" 😶</div>';
  }

  list.forEach(function(p) {
    var colorIdx = p.author.split('').reduce(function(a,c){ return a + c.charCodeAt(0); }, 0) % colors.length;
    var color    = colors[colorIdx];

    // full image preview from Reddit's preview API
    var preview = null;
    try {
      var imgs = p.preview.images;
      if (imgs && imgs[0]) {
        var res = imgs[0].resolutions;
        preview = res && res.length
          ? res[res.length - 1].url.replace(/&amp;/g, '&')
          : imgs[0].source.url.replace(/&amp;/g, '&');
      }
    } catch(e) {}

    var postUrl = 'https://reddit.com' + p.permalink;

    html += '<div class="tweet live-tweet">';
    html += '<div class="avatar" style="background:' + color + ';flex-shrink:0">' + p.author[0].toUpperCase() + '</div>';
    html += '<div style="flex:1;min-width:0">';
    html += '<span class="name">u/' + escHtml(p.author) + '</span> ';
    html += '<span class="handle">r/' + escHtml(p.subreddit) + '</span> ';
    html += '<span class="live-time">· ' + timeAgo(p.created_utc) + '</span>';
    html += '<div class="tweettext" style="font-weight:600">' + escHtml(p.title) + '</div>';

    if (p.selftext) {
      html += '<div class="tweettext" style="font-size:15px;color:#5a5040;margin-top:-4px">' +
        escHtml(p.selftext.slice(0, 200)) + (p.selftext.length > 200 ? '…' : '') + '</div>';
    }

    if (preview) {
      html += '<div style="border-radius:14px;overflow:hidden;margin:8px 0;max-height:280px">' +
        '<img src="' + preview + '" style="width:100%;height:100%;object-fit:cover;display:block" ' +
        'loading="lazy" onerror="this.parentElement.style.display=\'none\'" />' +
        '</div>';
    }

    html += '<div class="tweet-actions">';
    html += '<span class="likebtn" style="cursor:default">⬆️ ' + fmtNum(p.score) + '</span>';
    html += '<span class="commentbtn" style="cursor:default">💬 ' + fmtNum(p.num_comments) + '</span>';
    html += '<a href="' + postUrl + '" target="_blank" class="live-open-link">↗ open</a>';
    html += '</div></div></div>';
  });

  if (afterToken) {
    html += '<div style="padding:20px;text-align:center">' +
      '<button class="live-more-btn" id="load-more-btn" onclick="loadLiveFeed(true)">load more</button>' +
      '</div>';
  }

  feed.innerHTML = html;
}

function showLive() {
  if (!liveAll.length) loadLiveFeed(false);
  else renderLiveFeed();
}
