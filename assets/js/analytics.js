/* =====================================================================================
 * analytics.js — Google Analytics 4 (gtag.js) для всех страниц блога javharbek.uz.
 *
 * Подключается в <head> каждой страницы: tools/build.py (функция head) и 404.html.
 * Тот же модуль, что в курсе math.javharbek.uz (assets/js/analytics.js), со своим GA_ID.
 *
 * Счётчик включается только если:
 *   • задан идентификатор GA_ID (пустой — аналитика выключена);
 *   • страница открыта на сайте блога (HOSTS), а не локально, не с диска и не в автотестах;
 *   • посетитель не просил не отслеживать (Do Not Track, Global Privacy Control);
 *   • посетитель не отключил аналитику сам: адрес с ?analytics=off запоминает отказ
 *     (localStorage blog:analytics = 'off'), ?analytics=on — снимает его.
 *
 * Настройки приватности: без рекламных cookie (Consent Mode: ad_storage и ad_user_data — denied),
 * без Google signals и персонализации рекламы. IP-адреса GA4 не хранит.
 * ===================================================================================== */
(function () {
  'use strict';
  var GA_ID = 'G-TFREYQSQ78';
  var HOSTS = ['javharbek.uz', 'www.javharbek.uz'];
  var KEY = 'blog:analytics';

  function optedOut() {
    try {
      var q = /[?&]analytics=(on|off)\b/.exec(location.search);
      if (q) {
        if (q[1] === 'off') localStorage.setItem(KEY, 'off');
        else localStorage.removeItem(KEY);
      }
      return localStorage.getItem(KEY) === 'off';
    } catch (e) {
      return false;
    }
  }

  function enabled() {
    if (!/^G-[A-Z0-9]+$/.test(GA_ID)) return false;
    if (location.protocol !== 'https:' || HOSTS.indexOf(location.hostname) < 0) return false;
    if (navigator.webdriver) return false;
    var dnt = navigator.doNotTrack || window.doNotTrack || navigator.msDoNotTrack;
    if (dnt === '1' || dnt === 'yes' || navigator.globalPrivacyControl === true) return false;
    return !optedOut();
  }

  if (window.BLOG_ANALYTICS || !enabled()) return;
  window.BLOG_ANALYTICS = GA_ID;

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = gtag;
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  });
  gtag('js', new Date());
  gtag('config', GA_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });

  var s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
  document.head.appendChild(s);
})();
