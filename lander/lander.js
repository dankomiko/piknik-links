/* Piknik: wires the final screen's download buttons from /config.js, the same store links the invite page uses.
   A store that isn't live yet shows as "coming soon" under the buttons instead of a dead link. */
(function () {
  var cfg = window.PIKNIK_LINKS || {};
  var isUrl = function (v) { return typeof v === 'string' && /^https?:\/\//i.test(v.trim()); };
  var $ = function (id) { return document.getElementById(id); };

  var ios = isUrl(cfg.appStoreUrl) ? cfg.appStoreUrl.trim() : '';
  var play = isUrl(cfg.playStoreUrl) ? cfg.playStoreUrl.trim() : '';
  var apk = !play && isUrl(cfg.apkUrl) ? cfg.apkUrl.trim() : '';
  var android = play || apk;

  function wire(el, url, label) {
    if (!el || !url) return;
    el.href = url;
    el.target = '_blank';
    el.rel = 'noopener noreferrer';
    el.querySelector('span').textContent = label;
    el.hidden = false;
  }
  wire($('get-ios'), ios, 'Download on the App Store');
  wire($('get-android'), android, play ? 'Get it on Google Play' : 'Download for Android');

  var facts = [
    { title: 'iPhone', text: ios ? 'On the App Store' : 'Coming soon' },
    { title: 'Android', text: play ? 'On Google Play' : (apk ? 'Installs directly' : 'Coming soon') }
  ];
  var list = $('facts');
  if (list) facts.forEach(function (f) {
    var li = document.createElement('li');
    var b = document.createElement('b');
    var s = document.createElement('span');
    b.textContent = f.title;
    s.textContent = f.text;
    li.append(b, s);
    list.append(li);
  });
})();
