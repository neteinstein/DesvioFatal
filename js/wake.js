/* Desvio Fatal — keep the screen on while playing.
 * Phones dim and lock the screen after a short while, which interrupts a
 * game (and, online, drops the connection to the room). The Screen Wake Lock
 * API asks the browser to keep it on. The browser lets go of the lock when
 * the page is hidden, so it is asked for again when the page comes back.
 * Where the API doesn't exist, nothing happens. */
(function (root) {
  'use strict';

  var reasons = {};   // 'game', 'room' … → true while that part wants the screen on
  var lock = null;
  var asking = false;

  function wanted() {
    for (var k in reasons) if (reasons[k]) return true;
    return false;
  }

  function supported() {
    return !!(root.navigator && root.navigator.wakeLock && root.navigator.wakeLock.request);
  }

  function acquire() {
    if (!supported() || lock || asking || !wanted() || root.document.visibilityState !== 'visible') return;
    asking = true;
    root.navigator.wakeLock.request('screen').then(function (l) {
      asking = false;
      if (!wanted()) { l.release().catch(function () {}); return; }
      lock = l;
      l.addEventListener('release', function () { if (lock === l) lock = null; });
    }, function () {
      // Refused (battery saver, not allowed here…): the screen just sleeps as usual.
      asking = false;
    });
  }

  function release() {
    if (!lock) return;
    var l = lock;
    lock = null;
    l.release().catch(function () {});
  }

  /** `reason` wants the screen kept on (`on`) or no longer needs it. */
  function want(reason, on) {
    reasons[reason] = !!on;
    if (wanted()) acquire();
    else release();
  }

  if (root.document) {
    root.document.addEventListener('visibilitychange', function () {
      if (root.document.visibilityState === 'visible') acquire();
    });
  }

  root.DFWake = { want: want, get active() { return !!lock; }, supported: supported };
})(typeof globalThis !== "undefined" ? globalThis : this);
