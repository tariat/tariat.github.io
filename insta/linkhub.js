// 인스타그램 바이오링크 허브.
// 같은 폴더의 data.json을 읽어 렌더한다. 링크 교체는 data.json 수정만으로 가능.
(function () {
  var UTM_BASE = {
    utm_source: 'instagram',
    utm_medium: 'bio',
    utm_campaign: 'linkhub'
  };

  // URL에 UTM 파라미터를 추가한다 (기존 쿼리 파라미터는 보존).
  function withUtm(url, slotId) {
    var u;
    try {
      u = new URL(url, window.location.href);
    } catch (e) {
      return url;
    }
    var params = Object.assign({}, UTM_BASE, { utm_content: slotId });
    Object.keys(params).forEach(function (key) {
      if (!u.searchParams.has(key)) u.searchParams.set(key, params[key]);
    });
    return u.toString();
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function trackedLink(className, id, url) {
    var a = el('a', className);
    a.dataset.track = id;
    a.href = withUtm(url, id);
    // GA4 클릭 이벤트 (beacon: 페이지 이탈 시 이벤트 유실 방지)
    a.addEventListener('click', function () {
      if (typeof gtag === 'function') {
        gtag('event', 'linkhub_click', { link_id: id, transport_type: 'beacon' });
      }
    });
    return a;
  }

  // 강조형 카드 (상단 hero, 또는 "style": "hero"인 섹션의 링크)
  function heroCard(item) {
    var card = trackedLink('hero', item.id || 'hero', item.url);
    var live = el('span', 'live');
    live.appendChild(el('span', 'dot'));
    live.appendChild(document.createTextNode(item.badge || ''));
    card.appendChild(live);
    var row = el('div', 'row');
    row.appendChild(el('span', 'title', item.title));
    row.appendChild(el('span', 'pct', item.pct));
    card.appendChild(row);
    card.appendChild(el('p', 'desc', item.desc));
    return card;
  }

  function render(cfg, wrap) {
    var profile = cfg.profile || {};

    if (cfg.title) document.title = cfg.title;
    if (cfg.description) {
      var meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'description';
        document.head.appendChild(meta);
      }
      meta.content = cfg.description;
    }

    // 프로필 헤더
    var header = el('header', 'profile');
    header.appendChild(el('div', 'avatar', profile.initials));
    header.appendChild(el('h1', null, cfg.h1 || profile.name));
    header.appendChild(el('p', 'handle', [profile.name, profile.handle].filter(Boolean).join(' ')));
    header.appendChild(el('p', 'tagline', profile.tagline));
    wrap.appendChild(header);

    // 시그니처 카드
    if (cfg.hero && cfg.hero.url) wrap.appendChild(heroCard(cfg.hero));

    // 링크 섹션
    (cfg.sections || []).forEach(function (section) {
      wrap.appendChild(el('p', 'section-label', section.label));
      var nav = el('nav', 'links');
      (section.links || []).forEach(function (link) {
        if (!link.url) return;
        if (section.style === 'hero') {
          nav.appendChild(heroCard(link));
          return;
        }
        var a = trackedLink('link', link.id || 'link', link.url);
        var txt = el('span', 'txt');
        txt.appendChild(el('b', null, link.title));
        txt.appendChild(el('span', null, link.desc));
        a.appendChild(txt);
        a.appendChild(el('span', 'arrow', '›'));
        nav.appendChild(a);
      });
      wrap.appendChild(nav);
    });

    wrap.appendChild(el('footer', null, cfg.footer));
  }

  var wrap = document.querySelector('.wrap');

  fetch('data.json?t=' + Date.now()) // 캐시 방지: 링크 교체가 즉시 반영되도록
    .then(function (res) {
      if (!res.ok) throw new Error('data.json load failed');
      return res.json();
    })
    .then(function (cfg) {
      render(cfg, wrap);
    })
    .catch(function (err) {
      wrap.appendChild(el('footer', null, '페이지 정보를 불러오지 못했습니다.'));
      console.error(err);
    });
})();
