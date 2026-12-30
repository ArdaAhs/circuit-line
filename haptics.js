/* =========================================================================
   Circuit Line — Platform-Specific Haptics Engine (iOS Taptic / Android / Web)
   - Strictly BANS Haptics.vibrate() on iOS (uses native Taptic Engine ONLY)
   - Lazy selectionStart() on iOS so selectionChanged() fires crisp Taptic ticks
   - Global rate-limiter (>= 48ms cooldown) prevents stacking / buzzing loops
   - Central timer registry + stopAllHaptics() immediately cancels all pending pulses
   - Strict one-shot guard for win/completion/gameOver notifications
   - Always checks live user setting before every single pulse
   ========================================================================= */
(function (global) {
  'use strict';

  const ImpactStyle = Object.freeze({
    Light: 'LIGHT',
    Medium: 'MEDIUM',
    Heavy: 'HEAVY',
  });

  const NotificationType = Object.freeze({
    Success: 'SUCCESS',
    Warning: 'WARNING',
    Error: 'ERROR',
  });

  const GLOBAL_COOLDOWN_MS = 48;
  const HOVER_COOLDOWN_MS = 56;

  let isEnabledFn = () => true;
  let lastImpulseAt = -1000;
  let lastHoverAt = -1000;
  let iosSelectionPrepared = false;
  const activeTimers = new Set();
  const firedOneShotKeys = new Set();

  function getCapacitor() {
    try {
      return (typeof global !== 'undefined' && global.Capacitor) || null;
    } catch {
      return null;
    }
  }

  function getPlatform() {
    try {
      const cap = getCapacitor();
      if (cap && typeof cap.getPlatform === 'function') {
        const p = String(cap.getPlatform() || '').toLowerCase();
        if (p === 'ios' || p === 'android') return p;
      }
    } catch {}
    return 'web';
  }

  function getCapHaptics() {
    try {
      const cap = getCapacitor();
      if (!cap) return null;
      const isNative = typeof cap.isNativePlatform === 'function'
        ? cap.isNativePlatform()
        : (getPlatform() === 'ios' || getPlatform() === 'android');
      if (!isNative) return null;
      return (cap.Plugins && cap.Plugins.Haptics) || null;
    } catch {
      return null;
    }
  }

  function isEnabled() {
    try {
      return Boolean(isEnabledFn());
    } catch {
      return false;
    }
  }

  function safeCapInvoke(fn) {
    try {
      const res = fn();
      if (res && typeof res.catch === 'function') res.catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  function webShortPulse(durationMs) {
    if (!isEnabled()) return;
    if (getPlatform() !== 'web') return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(Math.max(4, Math.min(30, Math.round(durationMs))));
      }
    } catch {}
  }

  function clearAllTimers() {
    activeTimers.forEach((id) => {
      try { clearTimeout(id); } catch {}
    });
    activeTimers.clear();
  }

  function stopAllHaptics() {
    clearAllTimers();
    const cap = getCapHaptics();
    if (cap && iosSelectionPrepared && typeof cap.selectionEnd === 'function') {
      safeCapInvoke(() => cap.selectionEnd());
    }
    iosSelectionPrepared = false;
    try {
      if (getPlatform() === 'web' && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(0);
      }
    } catch {}
  }

  function resetWinGuards() {
    firedOneShotKeys.clear();
  }

  function canFire(isHover = false, bypassCooldown = false) {
    if (!isEnabled()) return false;
    const now = typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();
    if (isHover) {
      if (now - lastHoverAt < HOVER_COOLDOWN_MS || now - lastImpulseAt < GLOBAL_COOLDOWN_MS) return false;
      lastHoverAt = now;
      lastImpulseAt = now;
      return true;
    }
    if (!bypassCooldown && now - lastImpulseAt < GLOBAL_COOLDOWN_MS) return false;
    lastImpulseAt = now;
    return true;
  }

  function iosSelectionTick(cap) {
    // On iOS Capacitor Haptics.swift, selectionChanged() requires selectionStart() first
    if (!iosSelectionPrepared && typeof cap.selectionStart === 'function') {
      safeCapInvoke(() => cap.selectionStart());
      iosSelectionPrepared = true;
    }
    if (typeof cap.selectionChanged === 'function') {
      safeCapInvoke(() => cap.selectionChanged());
    } else if (typeof cap.impact === 'function') {
      safeCapInvoke(() => cap.impact({ style: ImpactStyle.Light }));
    }
  }

  function dispatchIos(type, cap) {
    // STRICT RULE: NEVER call cap.vibrate() on iOS (it fires harsh CoreHaptics/legacy buzz motor)
    switch (type) {
      case 'tap':
      case 'selection':
      case 'pickup':
      case 'hoverTick':
        iosSelectionTick(cap);
        break;
      case 'place':
      case 'undo':
      case 'test':
      case 'light':
        if (typeof cap.impact === 'function') {
          safeCapInvoke(() => cap.impact({ style: ImpactStyle.Light }));
        }
        break;
      case 'lineClear':
      case 'circuitZap':
      case 'circuitBurst':
      case 'overload':
        if (typeof cap.impact === 'function') {
          safeCapInvoke(() => cap.impact({ style: ImpactStyle.Medium }));
        }
        break;
      case 'empBlast':
      case 'multiClear':
        if (typeof cap.impact === 'function') {
          safeCapInvoke(() => cap.impact({ style: ImpactStyle.Heavy }));
        }
        break;
      case 'celebrate':
      case 'levelUp':
      case 'dailyWin':
        if (typeof cap.notification === 'function') {
          safeCapInvoke(() => cap.notification({ type: NotificationType.Success }));
        }
        break;
      case 'invalid':
      case 'gameOver':
        if (typeof cap.notification === 'function') {
          safeCapInvoke(() => cap.notification({ type: NotificationType.Error }));
        }
        break;
      default:
        iosSelectionTick(cap);
        break;
    }
  }

  function dispatchAndroid(type, cap) {
    // Snappy, short tuned pulses for Android motors (max 30ms — never long buzzing)
    switch (type) {
      case 'hoverTick':
        if (typeof cap.vibrate === 'function') safeCapInvoke(() => cap.vibrate({ duration: 8 }));
        else if (typeof cap.impact === 'function') safeCapInvoke(() => cap.impact({ style: ImpactStyle.Light }));
        break;
      case 'tap':
      case 'selection':
      case 'pickup':
      case 'light':
        if (typeof cap.impact === 'function') safeCapInvoke(() => cap.impact({ style: ImpactStyle.Light }));
        else if (typeof cap.vibrate === 'function') safeCapInvoke(() => cap.vibrate({ duration: 10 }));
        break;
      case 'place':
      case 'undo':
      case 'test':
        if (typeof cap.impact === 'function') safeCapInvoke(() => cap.impact({ style: ImpactStyle.Light }));
        else if (typeof cap.vibrate === 'function') safeCapInvoke(() => cap.vibrate({ duration: 12 }));
        break;
      case 'lineClear':
      case 'circuitZap':
        if (typeof cap.impact === 'function') safeCapInvoke(() => cap.impact({ style: ImpactStyle.Medium }));
        else if (typeof cap.vibrate === 'function') safeCapInvoke(() => cap.vibrate({ duration: 18 }));
        break;
      case 'multiClear':
      case 'circuitBurst':
      case 'overload':
        if (typeof cap.vibrate === 'function') safeCapInvoke(() => cap.vibrate({ duration: 22 }));
        else if (typeof cap.impact === 'function') safeCapInvoke(() => cap.impact({ style: ImpactStyle.Medium }));
        break;
      case 'empBlast':
        if (typeof cap.vibrate === 'function') safeCapInvoke(() => cap.vibrate({ duration: 30 }));
        else if (typeof cap.impact === 'function') safeCapInvoke(() => cap.impact({ style: ImpactStyle.Heavy }));
        break;
      case 'celebrate':
      case 'levelUp':
      case 'dailyWin':
        if (typeof cap.notification === 'function') safeCapInvoke(() => cap.notification({ type: NotificationType.Success }));
        else if (typeof cap.vibrate === 'function') safeCapInvoke(() => cap.vibrate({ duration: 20 }));
        break;
      case 'invalid':
      case 'gameOver':
        if (typeof cap.notification === 'function') safeCapInvoke(() => cap.notification({ type: NotificationType.Error }));
        else if (typeof cap.vibrate === 'function') safeCapInvoke(() => cap.vibrate({ duration: 26 }));
        break;
      default:
        if (typeof cap.impact === 'function') safeCapInvoke(() => cap.impact({ style: ImpactStyle.Light }));
        break;
    }
  }

  function dispatchWeb(type) {
    switch (type) {
      case 'hoverTick': webShortPulse(5); break;
      case 'tap':
      case 'selection':
      case 'pickup':
      case 'light': webShortPulse(8); break;
      case 'place':
      case 'undo':
      case 'test': webShortPulse(12); break;
      case 'lineClear':
      case 'circuitZap': webShortPulse(18); break;
      case 'multiClear':
      case 'circuitBurst':
      case 'overload': webShortPulse(22); break;
      case 'empBlast': webShortPulse(28); break;
      case 'celebrate':
      case 'levelUp':
      case 'dailyWin': webShortPulse(20); break;
      case 'invalid':
      case 'gameOver': webShortPulse(24); break;
      default: webShortPulse(8); break;
    }
  }

  function trigger(type, opts) {
    const isHover = type === 'hoverTick';
    const bypassCooldown = Boolean(opts && opts.bypassCooldown);
    if (!canFire(isHover, bypassCooldown)) return false;

    const platform = getPlatform();
    const cap = getCapHaptics();

    if (platform === 'ios' && cap) {
      dispatchIos(type, cap);
      return true;
    }
    if (platform === 'android' && cap) {
      dispatchAndroid(type, cap);
      return true;
    }
    dispatchWeb(type);
    return true;
  }

  function triggerOnce(key, type) {
    if (!key) return trigger(type);
    if (firedOneShotKeys.has(key)) return false;
    firedOneShotKeys.add(key);
    // Cancel any queued pulses before firing a terminal celebration/game-over notification
    clearAllTimers();
    return trigger(type, { bypassCooldown: true });
  }

  // Stop any pending haptics automatically if the app goes to background
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopAllHaptics();
    });
  }
  if (typeof global !== 'undefined' && typeof global.addEventListener === 'function') {
    global.addEventListener('pagehide', stopAllHaptics);
  }

  const CircuitHaptics = {
    ImpactStyle,
    NotificationType,
    configure(opts) {
      if (opts && typeof opts.isEnabled === 'function') {
        isEnabledFn = opts.isEnabled;
      }
    },
    getPlatform,
    stopAll: stopAllHaptics,
    stopAllHaptics,
    resetWinGuards,
    trigger,
    triggerOnce,
    testTap() { trigger('test', { bypassCooldown: true }); },
    tap() { trigger('tap'); },
    selection() { trigger('selection'); },
    pickup() { trigger('pickup'); },
    hoverTick() { trigger('hoverTick'); },
    place() { trigger('place'); },
    undo() { trigger('undo'); },
    invalid() { trigger('invalid'); },
    lineClear(comboMult = 1) { trigger(comboMult >= 2 ? 'multiClear' : 'lineClear'); },
    circuitZap() { trigger('circuitZap'); },
    circuitBurst() { trigger('circuitBurst'); },
    overload() { trigger('overload'); },
    empBlast() { trigger('empBlast'); },
    levelUp() { trigger('levelUp'); },
    celebrate(oneShotKey) {
      if (oneShotKey) return triggerOnce(oneShotKey, 'celebrate');
      return trigger('celebrate');
    },
    gameOver(oneShotKey) {
      if (oneShotKey) return triggerOnce(oneShotKey, 'gameOver');
      return trigger('gameOver', { bypassCooldown: true });
    },
  };

  global.CircuitHaptics = CircuitHaptics;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CircuitHaptics;
  }
})(typeof window !== 'undefined' ? window : globalThis);
