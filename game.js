(() => {
  'use strict';

  // =========================================================================
  // Constants & Configuration
  // =========================================================================
  const TRAY_SLOTS = 3;
  const LEGACY_BEST_KEY = 'circuit_line_best_score_v1';
  const PROFILE_STORAGE_KEY = 'circuit_line_profile_v1';
  const LEGACY_ACTIVE_RUN_KEY = 'circuit_line_active_run_v1';
  const ACTIVE_RUNS_STORAGE_KEY = 'circuit_line_active_runs_v2';
  const FTUE_STORAGE_KEY = 'circuit_line_ftue_done';
  const SEEN_TIPS_STORAGE_KEY = 'circuit_line_seen_tips_v1';
  const RATING_STORAGE_KEY = 'circuit_line_rated_prompted';
  const SAVE_VERSION = 1;
  const MUTE_STORAGE_KEY = 'circuit_line_muted_v1';
  const SPAWN_TIME_BUDGET_MS = 3.5; // Hard worst-case wall-clock budget for non-Daily tray solver
  const SPAWN_NODE_BUDGET = 360;    // Deterministic node budget (keeps Daily 100% identical across devices)

  const CIRCUIT_BONUS = 250;
  const CIRCUIT_ARC_DELAY = 0.35; // ~350ms electric arc anticipation before clearing
  const MAX_EMP = 3;              // Cap stored EMP charges at 3
  const MAX_EMP_BONUS = 200;      // Bonus score when bar fills while already at 3/3 EMP
  const START_ROTATE_TOKENS = 2;  // Start each run with 2 Rotate tokens
  const MAX_ROTATE_TOKENS = 3;    // Cap Rotate tokens at 3 (+1 every 2 stage-ups)
  const START_HINT_BALANCE = 3;   // New players start with 3 persistent Hints in wallet
  const HINT_AD_REWARD_AMT = 2;   // Rewarded ad refill grants +2 Hints (AdManager ready)
  const MAX_HINT_BALANCE = 99;    // Generous wallet ceiling
  const COLOR_SURGE_BONUS = 150;  // Bonus for >=70% same-color Circuit Clear (len >= 3)
  const FUSE_CLEAR_BONUS = 50;    // Bonus when a cracked Fuse/Locked tile is cleared on 2nd hit
  const MULTI_CLEAR_BONUS = 100;  // Bonus per extra simultaneous row/col line cleared
  const OVERHEAT_DEFUSE_BONUS = 100; // Bonus for clearing a countdown block before 0
  const DIODE_BLAST_BONUS = 100;  // Bonus when Circuit Clear triggers a Diode Line Blaster
  const SHIFT_SOCKET_MOVES = 6;   // Moves between Shifting Socket terminal slides
  const OVERLOAD_DURATION = 3;    // 3 moves of x2 Overload Frenzy
  const TOTAL_ADVENTURE_LEVELS = 100;
  const DAILY_EPOCH = '2026-12-22'; // Day #1 launch epoch for Daily Circuit mode
  const RUSH_PRESETS = {
    60:  { sec: 60,  key: 'rush_60',  timeKey: 'rush_60_time',  diffKey: 'rush_60_diff' },
    90:  { sec: 90,  key: 'rush_90',  timeKey: 'rush_90_time',  diffKey: 'rush_90_diff' },
    120: { sec: 120, key: 'rush_120', timeKey: 'rush_120_time', diffKey: 'rush_120_diff' },
  };
  const RUSH_PRESET_ORDER = [60, 90, 120];
  const RUSH_DEFAULT_SECONDS = 90;
  const RUSH_LINE_SINGLE_BONUS = 1.5;
  const RUSH_CIRCUIT_BONUS_SEC = 4;
  const RUSH_GOLD_CIRCUIT_EXTRA_SEC = 1;
  const RUSH_REVIVE_SECONDS = 15;
  const POINTS_PER_CELL = 10;
  const POINTS_PER_LINE = 100;
  const POINTS_PER_EMP_CELL = 15;
  const MAX_PARTICLES = 60;       // Strict cap for mobile/tablet GPU frame rates
  const MAX_FLOATING_TEXTS = 24;  // Pre-allocated Tier-1 score popup pool
  const MAX_SHOCKWAVES = 12;      // Pre-allocated ring shockwave pool
  const MAX_CLEARING_CELLS = 100; // Pre-allocated impact flash / shatter cell pool (up to 10x10)
  const MAX_LINE_FLASHES = 20;    // Pre-allocated row/col flash pool
  const MAX_BG_PULSES = 6;        // Calm ambient micro-dots (ultra-subtle while thinking)
  const MAX_PCB_WAVES = 32;       // Pre-allocated Zero-GC reactive energy wave pool (Circuit/Line/EMP/Overload)
  const MAX_DPR = 1.5;            // Cap canvas backing store DPR for high-res tablets

  const GOLD_PRIMARY = '#fbbf24';
  const GOLD_BRIGHT = '#fef08a';
  const GOLD_CORE = '#fffbeb';

  // =========================================================================
  // 5 Selectable Grid Presets (Dynamic GRID_ROWS x GRID_COLS)
  // =========================================================================
  const GRID_PRESETS = {
    '5x5': {
      id: '5x5',
      cols: 5,
      rows: 5,
      dimLabel: '5×5',
      nameKey: 'grid_5x5_name',
      diffKey: 'grid_5x5_diff',
      miniPoolOnly: true,
    },
    '6x6': {
      id: '6x6',
      cols: 6,
      rows: 6,
      dimLabel: '6×6',
      nameKey: 'grid_5x5_name',
      diffKey: 'grid_5x5_diff',
      miniPoolOnly: true,
    },
    '7x7': {
      id: '7x7',
      cols: 7,
      rows: 7,
      dimLabel: '7×7',
      nameKey: 'grid_8x8_name',
      diffKey: 'grid_8x8_diff',
      miniPoolOnly: false,
    },
    '6x8': {
      id: '6x8',
      cols: 6,
      rows: 8,
      dimLabel: '6×8',
      nameKey: 'grid_6x8_name',
      diffKey: 'grid_6x8_diff',
      miniPoolOnly: false,
    },
    '8x8': {
      id: '8x8',
      cols: 8,
      rows: 8,
      dimLabel: '8×8',
      nameKey: 'grid_8x8_name',
      diffKey: 'grid_8x8_diff',
      miniPoolOnly: false,
    },
    '9x9': {
      id: '9x9',
      cols: 9,
      rows: 9,
      dimLabel: '9×9',
      nameKey: 'grid_9x9_name',
      diffKey: 'grid_9x9_diff',
      miniPoolOnly: false,
    },
    '10x10': {
      id: '10x10',
      cols: 10,
      rows: 10,
      dimLabel: '10×10',
      nameKey: 'grid_10x10_name',
      diffKey: 'grid_10x10_diff',
      miniPoolOnly: false,
    },
  };
  const GRID_PRESET_ORDER = ['5x5', '6x8', '8x8', '9x9', '10x10'];

  // =========================================================================
  // Centralized Localization Dictionary (TR / EN)
  // =========================================================================
  const I18N = {
    en: {
      score: 'SCORE',
      best: 'BEST',
      time: 'TIME',
      voltage: 'VOLTAGE',
      ready: 'READY!',
      emp: 'EMP',
      cancel: 'CANCEL',
      lvl: 'LVL',
      tagline: 'Bridge the terminals. Ignite the grid.',
      streak: 'STREAK',
      daySuffix: 'd',
      modeClassic: 'Classic',
      modeRush: 'Rush',
      rushDurationLabel: 'TIME / DIFFICULTY',
      rush_60_time: '60s',
      rush_60_diff: 'Hard',
      rush_90_time: '90s',
      rush_90_diff: 'Standard',
      rush_120_time: '120s',
      rush_120_diff: 'Extended',
      modeDaily: 'Daily',
      modeLevels: 'Levels',
      modeZen: 'Chill',
      zenClearBoard: 'Clear Board',
      zenAutoRelief: 'SPACE CLEARED',
      zenBoardCleared: 'Board cleared!',
      guide: 'Guide',
      guideTitle: 'HOW TO PLAY',
      guideBasicsTitle: 'BASICS',
      guideGlossaryTitle: 'SPECIAL TILES & MECHANICS',
      guideStep1: 'Drag blocks from the bottom tray onto the grid.',
      guideStep2: 'Fill full rows/columns OR connect the two glowing terminals to fire a Circuit Clear!',
      guideStep3: 'Use Hold, Rotate, Undo, and your charged EMP Bomb for clutch saves.',
      ftueSkip: 'Skip',
      replayTutorial: 'Replay Tutorial',
      ftueStep1: 'Drag the block into the gap to clear the row!',
      ftueStep1Done: 'Nice! Full rows & columns clear instantly.',
      ftueStep2: 'Connect ⚡ Source to the socket for a Circuit Clear!',
      ftueStep2Done: 'Circuit fired! Big bonus score & Voltage charged!',
      ftueStep3: 'Won’t fit! Tap Rotate (↻) to turn the block.',
      ftueStep3Pick: 'Tap the block, pick direction, then tap Apply!',
      ftueStep3Apply: 'Choose -90° / +90° and tap ✓ Apply!',
      ftueStep3Drop: 'Nice! Now drag the flat block into the row!',
      ftueStep3Done: 'Rotate unlocks tight spots whenever you need!',
      ftueStep4: 'Drag this block into the Hold slot to save it!',
      ftueStep4Done: 'Saved! Park any tricky block in Hold for later.',
      ftueStep5: 'Tap EMP, then blast the center 3×3 cluster!',
      ftueStep5Aim: 'Now tap the glowing center blocks to detonate EMP!',
      ftueReady: 'Ready!',
      gl_terminals_n: 'Circuit Terminals',
      gl_terminals_d: 'Route power from the ⚡ Source socket to any target socket (or Gold 2x) for a Circuit Clear.',
      gl_golden_n: 'Golden Chip',
      gl_golden_d: 'Route a circuit through this chip to double the bonus (+500) and blast 4 adjacent tiles.',
      gl_emp_n: 'EMP Bomb',
      gl_emp_d: 'Fill the Voltage bar to earn up to 3 EMP charges. Tap EMP then any cell for a 3×3 blast.',
      gl_fuse_n: 'Fuse / Locked Tile',
      gl_fuse_d: 'Takes 2 clears to break: 1st hit cracks it open, 2nd hit shatters it for +50 bonus.',
      gl_insulator_n: 'Insulator Wall',
      gl_insulator_d: 'Blocks lightning paths—route around it or clear it with a full row, column, or EMP.',
      gl_overheat_n: 'Overheating Block',
      gl_overheat_d: 'Ticks down each move. Clear before 0 for +100, or it bursts into Locked Tiles.',
      gl_shift_n: 'Shifting Socket',
      gl_shift_d: 'Slides 1 cell along its edge every 6 moves—watch the small countdown pip.',
      gl_diode_n: 'Diode / Line Blaster',
      gl_diode_d: 'When lightning hits it, sweeps and clears its entire horizontal row or vertical column.',
      gl_charged_n: 'Charged Core',
      gl_charged_d: 'Placing this glowing core immediately cracks all orthogonally adjacent Locked Fuses.',
      selectLevel: 'ADVENTURE LEVELS',
      moves: 'MOVES',
      movesLeft: 'LEFT',
      moveWord: 'moves',
      levelWord: 'LEVEL',
      levelHeader: 'Level {n}',
      levelComplete: 'LEVEL COMPLETE!',
      levelFailed: 'LEVEL FAILED',
      outOfMoves: 'Out of moves!',
      nextLevel: 'Next Level',
      retry: 'Retry',
      allLevelsBtn: 'All 100 Levels',
      continueLevelPill: 'Continue from Level {n}',
      dailySolvePill: "Solve today's circuit · 8×8",
      dailySolvedPill: "Today's puzzle completed ✓",
      chapter1: 'Ch. 1 (1–10): Core Circuits, Vaults & First Boss',
      chapter2: 'Ch. 2 (11–25): Fuse Gates, Pillars & Golden Cores',
      chapter3: 'Ch. 3 (26–45): Insulator Mazes, Diodes & Cross Clears',
      chapter4: 'Ch. 4 (46–70): Heat Chambers & Shifting Sockets',
      chapter5: 'Ch. 5 (71–100): Master Arenas & Grand Bosses',
      obj_circuits: 'Circuit',
      obj_lines: 'Lines',
      obj_fusesBroken: 'Fuse',
      obj_goldenChips: 'Gold',
      obj_diodes: 'Diode',
      obj_overheatsDefused: 'Heat',
      obj_crossClears: 'Cross',
      obj_score: 'Score',
      tpl_warmup_clean: 'Clean Start',
      tpl_golden_core: 'Golden Core',
      tpl_fuse_gate: 'Fuse Gate',
      tpl_insulator_labyrinth: 'Insulator Maze',
      tpl_diode_crossroad: 'Diode Crossroad',
      tpl_twin_pillars: 'Twin Pillars',
      tpl_heat_chamber: 'Heat Chamber',
      tpl_diamond_arena: 'Diamond Arena',
      tpl_bridge_gap: 'Bridge Gap',
      tpl_central_vault: 'Central Vault',
      tpl_diagonal_canyon: 'Diagonal Canyon',
      tpl_h_corridor: 'H-Corridor',
      tpl_cross_forge: 'Cross Forge',
      tpl_shifting_reactor: 'Shifting Reactor',
      bossTag: 'BOSS',
      crossClear: 'CROSS CLEAR!',
      tripleCross: 'TRIPLE CROSS!',
      megaCross: 'MEGA CROSS!',
      doubleClear: 'DOUBLE CLEAR!',
      tripleClear: 'TRIPLE!',
      megaClear: 'MEGA!',
      overloadBanner: 'OVERLOAD x2!',
      diodeBlast: 'DIODE BLAST!',
      coreZap: 'CORE ZAP!',
      defusedBonus: 'DEFUSED! +100',
      overheatWarn: 'OVERHEAT!',
      socketShiftCallout: 'SOCKET SHIFT!',
      nudgePtsLeft: '{n} pts to beat best!',
      tipTitle_golden: 'Golden Chip',
      hint_golden: 'Route a circuit through it for 2× bonus + cross blast!',
      tipTitle_fuse: 'Locked Fuse',
      hint_fuse: 'Locked Fuses take 2 clears to break (+50 pts)!',
      tipTitle_insulator: 'Insulator Wall',
      hint_insulator: 'Insulator Walls block lightning—clear them with lines or EMP!',
      tipTitle_diode: 'Diode Blaster',
      hint_diode: 'Route a circuit through a Diode to blast its entire row/col!',
      tipTitle_overheat: 'Overheating Block',
      hint_overheat: 'Clear Countdown Fuses before 0 or they spawn Locked Tiles!',
      tipTitle_shift: 'Shifting Socket',
      hint_shift: 'Shifting Sockets slide every 6 moves—watch the pip!',
      tipTitle_charged: 'Charged Core',
      hint_charged: 'Charged Core zaps adjacent Locked Fuses on placement!',
      dailyTag: 'DAILY',
      dailyComplete: 'DAILY COMPLETE!',
      dailySolvedSub: 'Today’s circuit connected!',
      dailyLockedMeta: '8×8 · Daily Puzzle',
      shareResult: 'Share Result',
      shareCard: 'Share Card',
      replay: 'Replay',
      copiedToast: 'Result copied to clipboard!',
      cardSavedToast: 'Score card saved!',
      cardSharedToast: 'Score card shared!',
      fuseCracked: 'FUSE CRACKED!',
      fuseBonus: 'FUSE +50',
      cardFinalScore: 'FINAL SCORE',
      cardCircuits: 'CIRCUITS',
      cardMaxCombo: 'MAX COMBO',
      cardStage: 'STAGE',
      gridSize: 'GRID SIZE',
      grid_5x5_name: 'Mini',
      grid_5x5_diff: 'Easy',
      grid_6x8_name: 'Narrow',
      grid_6x8_diff: 'Hard',
      grid_8x8_name: 'Classic',
      grid_8x8_diff: 'Normal',
      grid_9x9_name: 'Wide',
      grid_9x9_diff: 'Relaxed',
      grid_10x10_name: 'Master',
      grid_10x10_diff: 'Long',
      play: 'PLAY',
      resumeRun: 'RESUME',
      newGame: 'NEW GAME',
      scoreWord: 'Score',
      pressBackAgain: 'Press back again to exit',
      customize: 'Style',
      badges: 'Stats',
      settings: 'Settings',
      sound: 'Sound',
      muted: 'Muted',
      paused: 'PAUSED',
      resume: 'Resume',
      themesAndSkins: 'Themes & Skins',
      restart: 'Restart',
      mainMenu: 'Main Menu',
      customizeTitle: 'CUSTOMIZE',
      tabThemes: 'Arena Themes',
      tabSkins: 'Block Skins',
      active: 'ACTIVE',
      select: 'SELECT',
      locked: 'LOCKED',
      unlocked: 'Unlocked',
      defaultUnlock: 'Default',
      settingsTitle: 'SETTINGS',
      language: 'Language',
      musicAudio: 'Music',
      musicStyle: 'Music Style',
      musicStyleCalm: 'Calm / Lo-Fi',
      musicStyleCyber: 'Cyber / Synth',
      musicStyleFocus: 'Focus / Minimal',
      sfxAudio: 'Game SFX',
      touchOffset: 'Touch Finger Offset',
      haptics: 'Haptic Vibration',
      screenShake: 'Screen Shake',
      bgAnimation: 'Background Animation',
      bgAnimationHint: 'Reactive in-game circuit waves',
      graphicsQuality: 'Graphics Quality',
      graphicsQualityHint: 'Smoother effects for older devices',
      gfxHigh: 'High',
      gfxPerf: 'Performance',
      colorblind: 'Colorblind Mode',
      colorblindHint: 'High-contrast geometric patterns on each block',
      reducedMotion: 'Reduced Motion',
      reducedMotionHint: 'Disables shake, flashes & heavy animations',
      breakBase: 'Blocks',
      breakCircuit: 'Circuit',
      breakCombo: 'Max Combo',
      playAgain: 'Play Again',
      statsBadges: 'STATS & BADGES',
      tabStats: 'Statistics',
      tabBadges: 'Badges',
      statBestScore: 'Best Score',
      statGamesPlayed: 'Games Played',
      statTotalCircuits: 'Total Circuits',
      statBestRun: 'Best Run',
      statDailyStreak: 'Daily Streak',
      statFavoriteGrid: 'Favorite Grid',
      statRushPrefix: 'Rush',
      statCircuitsSuffix: 'circuits',
      newBestScore: 'NEW BEST SCORE',
      newBestChip: 'NEW BEST',
      gameOver: 'GAME OVER',
      noMoves: 'No moves remaining',
      timesUp: "Time's up!",
      rushPtsFromBest: '{n} pts from best!',
      reviveEmp: 'REVIVE (EMP CLEAR)',
      reviveRush: 'REVIVE (+15s & EMP)',
      onboardingHint: 'Connect both terminals with blocks!',
      empTargetHint: 'TAP ANY CELL TO DETONATE 3x3 EMP',
      circuitClear: 'CIRCUIT CLEAR!',
      goldenChip: 'GOLDEN CHIP!',
      goldenTerminal: 'x2 GOLDEN!',
      superGolden: 'SUPER GOLDEN!',
      lineClear: 'LINE CLEAR!',
      empBlast: 'EMP BLAST!',
      empEarned: '+1 EMP!',
      maxEmpBonus: 'MAX EMP! +200',
      hold: 'HOLD',
      rotate: 'ROTATE',
      rotApply: 'Apply',
      rotateHint: 'TAP A BLOCK TO CHOOSE ROTATION',
      rotatePickHint: 'CHOOSE DIRECTION & APPLY',
      rotateEarned: '+1 ROTATE!',
      symmetricHint: 'SYMMETRIC!',
      colorSurge: 'COLOR SURGE! +150',
      holdUsedTurn: '1 SWAP / TURN',
      stageUp: 'STAGE UP!',
      newBest: 'NEW BEST!',
      revived: 'REVIVED!',
      undoDone: 'UNDO!',
      comboWord: 'COMBO',
      multiWord: 'MULTI',
      theme_cyan: 'Cyber Navy',
      theme_arctic: 'Arctic Lab',
      theme_amber: 'Amber Foundry',
      theme_solar: 'Solar Flare',
      theme_pink: 'Amethyst Pulse',
      theme_emerald: 'Emerald PCB',
      theme_mono: 'Obsidian Gold',
      req_stage2: 'LVL 2 or 1,000 pts',
      req_stage3: 'LVL 3 or 2,000 pts',
      req_stage4: 'LVL 4 or 2,500 pts',
      req_stage5: 'LVL 5 or 3,500 pts',
      req_stage6: 'LVL 6 or 5,000 pts',
      skin_jewel: 'Classic Gloss',
      skin_pcb: 'Circuit Board',
      skin_glass: 'Tinted Glass',
      skin_wireframe: 'Neon Wireframe',
      skin_matte: 'Matte Ceramic',
      skin_keycap3d: '3D Keycap',
      skin_crystal3d: '3D Crystal',
      skin_carbon: 'Frosted Glass',
      skin_holo: 'Microchip',
      skin_sovereign: 'Sovereign Gold',
      skin_jelly: 'Jelly Gel',
      skin_plasma: 'Liquid Pulse',
      prestigeTag: 'PRESTIGE',
      dynamicTag: '⚡ DYNAMIC',
      pokeToTry: 'Tap tile to test!',
      skinUnlockedToast: '✨ New Style Unlocked: {name}!',
      challengeTarget: 'TARGET',
      challengeBtnShort: 'Challenge / Code',
      challengeFriend: 'Challenge',
      challengeModalTitle: 'FRIEND CHALLENGE',
      challengeModalDesc: 'Enter a friend’s code to play the exact same board & piece sequence offline.',
      challengeStart: 'Start Challenge',
      challengeOrCreate: 'OR CREATE ONE',
      challengeShareCode: 'Share Code',
      challengeInvalid: 'Invalid code format (e.g. CL-C8-49281-18450)',
      challengePreviewClassic: 'Classic · {grid} · Target {target}',
      challengePreviewRush: 'Rush {sec}s · {grid} · Target {target}',
      challengeBeaten: 'CHALLENGE BEATEN! ✓',
      challengeCopied: 'Challenge code copied!',
      challengeShared: 'Challenge shared!',
      challengeShareText: '⚡ Circuit Line Challenge! Beat {target} pts on the exact same board — enter code: {code}',
      challengeShareOpenText: '⚡ Circuit Line Challenge! Play the exact same board with code: {code}',
      rateTitle: 'Enjoying Circuit Line?',
      rateDesc: 'If you love the game, a quick rating helps indie puzzle games grow!',
      rateNow: 'Rate Now ★',
      rateLater: 'Maybe Later',
      rateThanksToast: 'Thank you for supporting Circuit Line! ★',
      badge_score10k_n: 'Volt Breaker',
      badge_score10k_d: 'Reach 10,000 score in any mode',
      badge_score35k_n: 'High Voltage',
      badge_score35k_d: 'Reach 35,000 score in any mode',
      badge_score75k_n: 'Grid Architect',
      badge_score75k_d: 'Reach 75,000 score in any mode',
      badge_score150k_n: 'Circuit Legend',
      badge_score150k_d: 'Reach 150,000 score in any mode',
      badge_combo5_n: 'Chain Reaction',
      badge_combo5_d: 'Hit a x5 combo streak',
      badge_combo8_n: 'Unstoppable Surge',
      badge_combo8_d: 'Hit a x8 combo streak',
      badge_tripleClear_n: 'Cross Master',
      badge_tripleClear_d: 'Clear 3+ lines at once 3 times',
      badge_doubleOverload_n: 'Twin Overload',
      badge_doubleOverload_d: 'Trigger Overload x2 twice in one run',
      badge_circuits15_n: 'Circuit Apprentice',
      badge_circuits15_d: 'Complete 15 total Circuit Clears',
      badge_circuits50_n: 'Master Electrician',
      badge_circuits50_d: 'Complete 50 total Circuit Clears',
      badge_circuits150_n: 'Tesla Grandmaster',
      badge_circuits150_d: 'Complete 150 total Circuit Clears',
      badge_goldenRun_n: 'Gold Rush',
      badge_goldenRun_d: 'Clear 3 Golden Chips in a single run',
      badge_stage6_n: 'Deep Core',
      badge_stage6_d: 'Reach Stage 6 in a run',
      badge_rushMaster_n: 'Speed Demon',
      badge_rushMaster_d: 'Score 15,000+ in Rush mode',
      badge_level10_n: 'Chapter I Clear',
      badge_level10_d: 'Complete Adventure Level 10',
      badge_level25_n: 'Fuse Breaker',
      badge_level25_d: 'Complete Adventure Level 25',
      badge_level50_n: 'Halfway Hero',
      badge_level50_d: 'Complete Adventure Level 50',
      badge_level100_n: 'Adventure Champion',
      badge_level100_d: 'Complete all 100 Adventure Levels',
      badge_stars15_n: 'Perfectionist',
      badge_stars15_d: 'Earn 3 Stars on 15 Adventure Levels',
      badge_pureWin_n: 'Purist',
      badge_pureWin_d: 'Win an Adventure Level without EMP or Undo',
      badge_daily3_n: 'Daily Spark',
      badge_daily3_d: 'Reach a 3-day Daily Circuit streak',
      badge_daily7_n: 'Weekly Current',
      badge_daily7_d: 'Reach a 7-day Daily Circuit streak',
      badge_daily14_n: 'Unbroken Circuit',
      badge_daily14_d: 'Reach a 14-day Daily Circuit streak',
      splashInit: 'INITIALIZING CIRCUIT...',
      splashReady: 'READY',
      hintLabel: 'Smart Hint',
      hintRefillTitle: 'Get +2 Hints',
      hintAddedToast: '+{n} Hints added! 💡',
      hintBossBonusToast: 'Boss Clear! +1 Hint 💡',
      hintDailyBonusToast: 'Daily Clear! +1 Hint 💡',
      hintCircuitCallout: 'CIRCUIT MOVE!',
      hintCrossCallout: 'MULTI-CLEAR!',
      hintNoMoveToast: 'No legal moves left!',
      hintRotateOrEmpToast: 'No fit as-is — try Rotate or EMP!',
    },
    tr: {
      score: 'SKOR',
      best: 'EN İYİ',
      time: 'SÜRE',
      voltage: 'VOLTAJ',
      ready: 'HAZIR!',
      emp: 'EMP',
      cancel: 'İPTAL',
      lvl: 'SVY',
      tagline: 'Terminalleri birleştir. Devreyi ateşle.',
      streak: 'SERİ',
      daySuffix: 'g',
      modeClassic: 'Klasik',
      modeRush: 'Hızlı',
      rushDurationLabel: 'SÜRE / ZORLUK',
      rush_60_time: '60sn',
      rush_60_diff: 'Zor',
      rush_90_time: '90sn',
      rush_90_diff: 'Standart',
      rush_120_time: '120sn',
      rush_120_diff: 'Uzun',
      modeDaily: 'Günlük',
      modeLevels: 'Seviyeler',
      modeZen: 'Rahat',
      zenClearBoard: 'Tahtayı Temizle',
      zenAutoRelief: 'ALAN AÇILDI',
      zenBoardCleared: 'Tahta temizlendi!',
      guide: 'Rehber',
      guideTitle: 'NASIL OYNANIR',
      guideBasicsTitle: 'TEMELLER',
      guideGlossaryTitle: 'ÖZEL KARELER & MEKANİKLER',
      guideStep1: 'Alttaki blokları sürükleyip ızgaraya yerleştir.',
      guideStep2: 'Tam satır/sütun doldur VEYA iki parlak terminali bloklarla birleştirip Devre Temizleme başlat!',
      guideStep3: 'Sıkıştığında Önbellek, Döndür, Geri Al ve EMP Bombası ile oyunu kurtar.',
      ftueSkip: 'Atla',
      replayTutorial: 'Eğitimi Tekrarla',
      ftueStep1: 'Bloğu boşluğa sürükle ve satırı temizle!',
      ftueStep1Done: 'Harika! Tam satır ve sütunlar anında temizlenir.',
      ftueStep2: '⚡ Kaynağı sokete bağla, Devre Temizleme başlat!',
      ftueStep2Done: 'Devre tamam! Skor katlanır, Voltaj dolar!',
      ftueStep3: 'Sığmıyor! Çevirmek için Döndür’e (↻) bas.',
      ftueStep3Pick: 'Bloğa dokun, yönü seç ve Uygula’ya bas!',
      ftueStep3Apply: '-90° / +90° seç ve ✓ Uygula’ya bas!',
      ftueStep3Drop: 'Süper! Şimdi yatay bloğu satıra yerleştir!',
      ftueStep3Done: 'Döndür ile sıkışık boşlukları kolayca aç!',
      ftueStep4: 'Bu bloğu saklamak için Önbellek yuvasına sürükle!',
      ftueStep4Done: 'Saklandı! Zor blokları Önbellek’te bekletebilirsin.',
      ftueStep5: 'EMP’ye basıp ortadaki 3×3 bloğu patlat!',
      ftueStep5Aim: 'Şimdi EMP’yi patlatmak için ortadaki bloklara dokun!',
      ftueReady: 'Hazırsın!',
      gl_terminals_n: 'Terminaller',
      gl_terminals_d: '⚡ Güç Kaynağından hedef soketlere (veya Altın 2x’e) bloklarla elektrik akımı ulaştır, Devre Temizleme tetikle.',
      gl_golden_n: 'Altın Çip',
      gl_golden_d: 'Devre yıldırımı üzerinden geçerse bonusu 2’ye katlar (+500) ve 4 komşu kareyi patlatır.',
      gl_emp_n: 'EMP Bombası',
      gl_emp_d: 'Voltaj barını doldurup 3’e kadar EMP biriktir; EMP’ye dokunup 3×3 alanı patlat.',
      gl_fuse_n: 'Sigorta / Kilitli Kare',
      gl_fuse_d: '2 vuruşta kırılır: ilk temizlik kilidi çatlatır, ikincisi kırıp +50 bonus verir.',
      gl_insulator_n: 'Yalıtkan Duvar',
      gl_insulator_d: 'Elektrik akımını keser—etrafından dolaş ya da satır/sütun veya EMP ile temizle.',
      gl_overheat_n: 'Aşırı Isınan Blok',
      gl_overheat_d: 'Her hamlede geri sayar. 0 olmadan temizlersen +100 verir, yoksa kilitli blok üretir.',
      gl_shift_n: 'Kayan Terminal',
      gl_shift_d: 'Her 6 hamlede kenarı boyunca 1 kare kayar; üzerindeki küçük sayacı takip et.',
      gl_diode_n: 'Diyot Lazer',
      gl_diode_d: 'Devre yıldırımı içinden geçtiğinde ok yönündeki tüm satır veya sütunu lazerle siler.',
      gl_charged_n: 'Şarjlı Çekirdek',
      gl_charged_d: 'Yerleştirildiğinde 4 bitişik yöndeki tüm Kilitli Sigortaları anında çatlatır.',
      selectLevel: 'MACERA SEVİYELERİ',
      moves: 'HAMLE',
      movesLeft: 'KALAN',
      moveWord: 'hamle',
      levelWord: 'SEVİYE',
      levelHeader: 'Bölüm {n}',
      levelComplete: 'SEVİYE TAMAM!',
      levelFailed: 'SEVİYE BAŞARISIZ',
      outOfMoves: 'Hamle hakkın bitti!',
      nextLevel: 'Sonraki Seviye',
      retry: 'Tekrar Dene',
      allLevelsBtn: 'Tüm 100 Seviye',
      continueLevelPill: "Bölüm {n}'den devam et",
      dailySolvePill: 'Bugünün devresini çöz · 8×8',
      dailySolvedPill: 'Bugünün bulmacası tamamlandı ✓',
      chapter1: 'Bölüm 1 (1–10): Temel Devreler, Kasalar & İlk Boss',
      chapter2: 'Bölüm 2 (11–25): Sigorta Kapıları, Sütunlar & Altın Çipler',
      chapter3: 'Bölüm 3 (26–45): Yalıtkan Labirent, Diyot & Çapraz Patlatma',
      chapter4: 'Bölüm 4 (46–70): Isı Odaları & Kayan Terminaller',
      chapter5: 'Bölüm 5 (71–100): Usta Arenaları & Büyük Bosslar',
      obj_circuits: 'Devre',
      obj_lines: 'Satır',
      obj_fusesBroken: 'Sigorta',
      obj_goldenChips: 'Altın',
      obj_diodes: 'Diyot',
      obj_overheatsDefused: 'Isı',
      obj_crossClears: 'Çapraz',
      obj_score: 'Skor',
      tpl_warmup_clean: 'Temiz Başlangıç',
      tpl_golden_core: 'Merkez Çekirdek',
      tpl_fuse_gate: 'Sigorta Kapısı',
      tpl_insulator_labyrinth: 'Yalıtkan Labirent',
      tpl_diode_crossroad: 'Diyot Kavşağı',
      tpl_twin_pillars: 'İkiz Sütunlar',
      tpl_heat_chamber: 'Isı Odası',
      tpl_diamond_arena: 'Elmas Arena',
      tpl_bridge_gap: 'Köprü Geçidi',
      tpl_central_vault: 'Merkez Kasa',
      tpl_diagonal_canyon: 'Çapraz Kanyon',
      tpl_h_corridor: 'H-Koridor',
      tpl_cross_forge: 'Çapraz Ocak',
      tpl_shifting_reactor: 'Kayan Reaktör',
      bossTag: 'ÖZEL',
      crossClear: 'ÇAPRAZ PATLAMA!',
      tripleCross: 'ÜÇLÜ ÇAPRAZ!',
      megaCross: 'MEGA ÇAPRAZ!',
      doubleClear: 'ÇİFT PATLAMA!',
      tripleClear: 'ÜÇLÜ!',
      megaClear: 'MEGA!',
      overloadBanner: 'AŞIRI YÜK x2!',
      diodeBlast: 'DİYOT PATLAMASI!',
      coreZap: 'ÇEKİRDEK ŞOKU!',
      defusedBonus: 'SOĞUTULDU! +100',
      overheatWarn: 'AŞIRI ISINMA!',
      socketShiftCallout: 'SOKET KAYDI!',
      nudgePtsLeft: 'Rekora {n} puan kaldı!',
      tipTitle_golden: 'Altın Çip',
      hint_golden: 'Devreyi üstünden geçir: 2× bonus + 4 yöne patlama!',
      tipTitle_fuse: 'Sigorta Karesi',
      hint_fuse: 'Sigorta Kareleri 2 vuruşta kırılır (+50 puan)!',
      tipTitle_insulator: 'Yalıtkan Duvar',
      hint_insulator: 'Yalıtkan Duvar elektriği keser—satır/sütun veya EMP ile kır!',
      tipTitle_diode: 'Diyot Lazer',
      hint_diode: 'Devreyi Diyot karesinden geçir, tüm satır/sütunu patlat!',
      tipTitle_overheat: 'Aşırı Isınan Blok',
      hint_overheat: 'Sayaç 0 olmadan temizle yoksa etrafa kilitli blok üretir!',
      tipTitle_shift: 'Kayan Terminal',
      hint_shift: 'Kayan Soket her 6 hamlede bir 1 kare kayar!',
      tipTitle_charged: 'Şarjlı Çekirdek',
      hint_charged: 'Şarjlı Çekirdek yerleştirilince komşu Sigorta kilitlerini zayıflatır!',
      dailyTag: 'GÜNLÜK',
      dailyComplete: 'GÜNLÜK TAMAMLANDI!',
      dailySolvedSub: 'Günün devresi bağlandı!',
      dailyLockedMeta: '8×8 · Günlük Bulmaca',
      shareResult: 'Sonucu Paylaş',
      shareCard: 'Kartı Paylaş',
      replay: 'Tekrar',
      copiedToast: 'Sonuç panoya kopyalandı!',
      cardSavedToast: 'Skor kartı indirildi!',
      cardSharedToast: 'Skor kartı paylaşıldı!',
      fuseCracked: 'SİGORTA KIRILDI!',
      fuseBonus: 'SİGORTA +50',
      cardFinalScore: 'SON SKOR',
      cardCircuits: 'DEVRE',
      cardMaxCombo: 'MAKS KOMBO',
      cardStage: 'SEVİYE',
      gridSize: 'IZGARA BOYUTU',
      grid_5x5_name: 'Mini',
      grid_5x5_diff: 'Kolay',
      grid_6x8_name: 'Dar',
      grid_6x8_diff: 'Zor',
      grid_8x8_name: 'Klasik',
      grid_8x8_diff: 'Orta',
      grid_9x9_name: 'Geniş',
      grid_9x9_diff: 'Rahat',
      grid_10x10_name: 'Usta',
      grid_10x10_diff: 'Uzun',
      play: 'OYNA',
      resumeRun: 'DEVAM ET',
      newGame: 'YENİ OYUN',
      scoreWord: 'Skor',
      pressBackAgain: 'Çıkmak için tekrar bas',
      customize: 'Stil',
      badges: 'İstatistik',
      settings: 'Ayarlar',
      sound: 'Ses',
      muted: 'Sessiz',
      paused: 'DURAKLATILDI',
      resume: 'Devam Et',
      themesAndSkins: 'Temalar & Bloklar',
      restart: 'Yeniden Başlat',
      mainMenu: 'Ana Menü',
      customizeTitle: 'ÖZELLEŞTİR',
      tabThemes: 'Arena Temaları',
      tabSkins: 'Blok Görünümü',
      active: 'AKTİF',
      select: 'SEÇ',
      locked: 'KİLİTLİ',
      unlocked: 'Açık',
      defaultUnlock: 'Varsayılan',
      settingsTitle: 'AYARLAR',
      language: 'Dil / Language',
      musicAudio: 'Müzik Sesi',
      musicStyle: 'Müzik Tarzı',
      musicStyleCalm: 'Sakin / Lo-Fi',
      musicStyleCyber: 'Cyber / Synth',
      musicStyleFocus: 'Odak / Minimal',
      sfxAudio: 'Oyun Sesi',
      touchOffset: 'Dokunmatik Parmağa Mesafe',
      haptics: 'Titreşim (Haptic)',
      screenShake: 'Ekran Sarsıntısı',
      bgAnimation: 'Arka Plan Animasyonu',
      bgAnimationHint: 'Oyun içi tepkisel devre dalgaları',
      graphicsQuality: 'Grafik Kalitesi',
      graphicsQualityHint: 'Eski cihazlar için akıcı efektler',
      gfxHigh: 'Yüksek',
      gfxPerf: 'Performans',
      colorblind: 'Renk Körü Modu',
      colorblindHint: 'Her blok rengine yüksek kontrastlı geometrik desen',
      reducedMotion: 'Azaltılmış Hareket',
      reducedMotionHint: 'Sarsıntı, flaş ve yoğun animasyonları azaltır',
      breakBase: 'Bloklar',
      breakCircuit: 'Devre',
      breakCombo: 'Maks Kombo',
      playAgain: 'Tekrar Oyna',
      statsBadges: 'İSTATİSTİK & ROZETLER',
      tabStats: 'İstatistikler',
      tabBadges: 'Rozetler',
      statBestScore: 'En İyi Skor',
      statGamesPlayed: 'Oynanan Oyun',
      statTotalCircuits: 'Toplam Devre',
      statBestRun: 'En İyi Seri',
      statDailyStreak: 'Günlük Seri',
      statFavoriteGrid: 'Favori Izgara',
      statRushPrefix: 'Hızlı',
      statCircuitsSuffix: 'devre',
      newBestScore: 'YENİ REKOR!',
      newBestChip: 'YENİ REKOR',
      gameOver: 'OYUN BİTTİ',
      noMoves: 'Oynanacak hamle kalmadı',
      timesUp: 'Süre doldu!',
      rushPtsFromBest: 'Rekora {n} puan kaldı!',
      reviveEmp: 'DEVAM ET (EMP TEMİZLE)',
      reviveRush: 'DEVAM ET (+15sn & EMP)',
      onboardingHint: 'İki terminali bloklarla birleştir!',
      empTargetHint: '3x3 EMP PATLATMAK İÇİN BİR KAREYE DOKUN',
      circuitClear: 'DEVRE TAMAM!',
      goldenChip: 'ALTIN ÇİP!',
      goldenTerminal: 'x2 ALTIN!',
      superGolden: 'SÜPER ALTIN!',
      lineClear: 'SATIR TEMİZ!',
      empBlast: 'EMP PATLAMASI!',
      empEarned: '+1 EMP!',
      maxEmpBonus: 'MAKS EMP! +200',
      hold: 'ÖNBELLEK',
      rotate: 'DÖNDÜR',
      rotApply: 'Uygula',
      rotateHint: 'YÖN SEÇMEK İÇİN BLOĞA DOKUN',
      rotatePickHint: 'YÖNÜ SEÇ VE UYGULA',
      rotateEarned: '+1 DÖNDÜR!',
      symmetricHint: 'SİMETRİK!',
      colorSurge: 'RENK DALGASI! +150',
      holdUsedTurn: 'TURDA 1 DEĞİŞİM',
      stageUp: 'SEVİYE ATLADIN!',
      newBest: 'YENİ REKOR!',
      revived: 'DEVAM!',
      undoDone: 'GERİ ALINDI!',
      comboWord: 'KOMBO',
      multiWord: 'ÇOKLU',
      theme_cyan: 'Gece Devresi',
      theme_arctic: 'Arktik Lab',
      theme_amber: 'Bakır Atölye',
      theme_solar: 'Güneş Patlaması',
      theme_pink: 'Ametist Nabız',
      theme_emerald: 'Zümrüt Devre',
      theme_mono: 'Siyah Altın',
      req_stage2: 'SVY 2 veya 1.000 puan',
      req_stage3: 'SVY 3 veya 2.000 puan',
      req_stage4: 'SVY 4 veya 2.500 puan',
      req_stage5: 'SVY 5 veya 3.500 puan',
      req_stage6: 'SVY 6 veya 5.000 puan',
      skin_jewel: 'Klasik Parlak',
      skin_pcb: 'Devre Kartı',
      skin_glass: 'Cam Efekt',
      skin_wireframe: 'Neon Çerçeve',
      skin_matte: 'Mat Seramik',
      skin_keycap3d: '3D Küp',
      skin_crystal3d: '3D Kristal',
      skin_carbon: 'Buzlu Cam',
      skin_holo: 'Mikroçip',
      skin_sovereign: 'Altın İletken',
      skin_jelly: 'Jöle Jel',
      skin_plasma: 'Canlı Plazma',
      prestigeTag: 'PRESTİJ',
      dynamicTag: '⚡ DİNAMİK',
      pokeToTry: 'Denemek için dokun!',
      skinUnlockedToast: '✨ Yeni Stil Açıldı: {name}!',
      challengeTarget: 'HEDEF',
      challengeBtnShort: 'Meydan Oku / Kod',
      challengeFriend: 'Meydan Oku',
      challengeModalTitle: 'ARKADAŞINA MEYDAN OKU',
      challengeModalDesc: 'Arkadaşının kodunu gir, internetsiz olarak birebir aynı tahta ve blok sırasıyla yarış!',
      challengeStart: 'Meydan Okumayı Başlat',
      challengeOrCreate: 'VEYA YENİ KOD OLUŞTUR',
      challengeShareCode: 'Kodu Paylaş',
      challengeInvalid: 'Geçersiz kod formatı (ör. CL-C8-49281-18450)',
      challengePreviewClassic: 'Klasik · {grid} · Hedef {target}',
      challengePreviewRush: 'Hızlı {sec}sn · {grid} · Hedef {target}',
      challengeBeaten: 'MEYDAN OKUMA KAZANILDI! ✓',
      challengeCopied: 'Meydan okuma kodu kopyalandı!',
      challengeShared: 'Meydan okuma paylaşıldı!',
      challengeShareText: '⚡ Circuit Line Meydan Okuma! Aynı tahtada {target} puanı geçebilir misin? Kod: {code}',
      challengeShareOpenText: '⚡ Circuit Line Meydan Okuma! Aynı tahtada yarışalım — Kod: {code}',
      rateTitle: 'Circuit Line hoşuna gitti mi?',
      rateDesc: 'Oyunu sevdiysen kısa bir değerlendirme büyümemize çok destek olur!',
      rateNow: 'Değerlendir ★',
      rateLater: 'Belki Sonra',
      rateThanksToast: 'Circuit Line’a desteğin için teşekkürler! ★',
      badge_score10k_n: 'Voltaj Kırıcı',
      badge_score10k_d: 'Herhangi bir modda 10.000 puana ulaş',
      badge_score35k_n: 'Yüksek Voltaj',
      badge_score35k_d: 'Herhangi bir modda 35.000 puana ulaş',
      badge_score75k_n: 'Izgara Mimarı',
      badge_score75k_d: 'Herhangi bir modda 75.000 puana ulaş',
      badge_score150k_n: 'Devre Efsanesi',
      badge_score150k_d: 'Herhangi bir modda 150.000 puana ulaş',
      badge_combo5_n: 'Zincirleme Tepki',
      badge_combo5_d: 'x5 kombo serisine ulaş',
      badge_combo8_n: 'Durdurulamaz Akım',
      badge_combo8_d: 'x8 kombo serisine ulaş',
      badge_tripleClear_n: 'Çapraz Usta',
      badge_tripleClear_d: 'Aynı anda 3+ satır/sütunu 3 kez temizle',
      badge_doubleOverload_n: 'Çifte Aşırı Yük',
      badge_doubleOverload_d: 'Tek oyunda 2 kez Aşırı Yük x2 tetikle',
      badge_circuits15_n: 'Devre Çırağı',
      badge_circuits15_d: 'Toplam 15 Devre Temizleme yap',
      badge_circuits50_n: 'Usta Elektrikçi',
      badge_circuits50_d: 'Toplam 50 Devre Temizleme yap',
      badge_circuits150_n: 'Büyük Usta',
      badge_circuits150_d: 'Toplam 150 Devre Temizleme yap',
      badge_goldenRun_n: 'Altına Hücum',
      badge_goldenRun_d: 'Tek oyunda 3 Altın Çip temizle',
      badge_stage6_n: 'Derin Çekirdek',
      badge_stage6_d: 'Bir oyunda Seviye 6’ya ulaş',
      badge_rushMaster_n: 'Hız Şeytanı',
      badge_rushMaster_d: 'Hızlı modda 15.000+ puan yap',
      badge_level10_n: 'Bölüm I Tamam',
      badge_level10_d: 'Macera Seviye 10’u tamamla',
      badge_level25_n: 'Sigorta Kıran',
      badge_level25_d: 'Macera Seviye 25’i tamamla',
      badge_level50_n: 'Yarı Yol Kahramanı',
      badge_level50_d: 'Macera Seviye 50’yi tamamla',
      badge_level100_n: 'Macera Şampiyonu',
      badge_level100_d: 'Tüm 100 Macera Seviyesini tamamla',
      badge_stars15_n: 'Mükemmeliyetçi',
      badge_stars15_d: '15 Macera Seviyesinde 3 Yıldız kazan',
      badge_pureWin_n: 'Saf Yetenek',
      badge_pureWin_d: 'EMP ve Geri Al kullanmadan bir Seviye kazan',
      badge_daily3_n: 'Günlük Kıvılcım',
      badge_daily3_d: '3 günlük Günlük Devre serisi yap',
      badge_daily7_n: 'Haftalık Akım',
      badge_daily7_d: '7 günlük Günlük Devre serisi yap',
      badge_daily14_n: 'Kesintisiz Devre',
      badge_daily14_d: '14 günlük Günlük Devre serisi yap',
      splashInit: 'DEVRE BAŞLATILIYOR...',
      splashReady: 'HAZIR',
      hintLabel: 'Akıllı İpucu',
      hintRefillTitle: '+2 İpucu Kazan',
      hintAddedToast: '+{n} İpucu eklendi! 💡',
      hintBossBonusToast: 'Özel Bölüm! +1 İpucu 💡',
      hintDailyBonusToast: 'Günlük Devre! +1 İpucu 💡',
      hintCircuitCallout: 'DEVRE HAMLESİ!',
      hintCrossCallout: 'ÇAPRAZ HAMLE!',
      hintNoMoveToast: 'Geçerli hamle kalmadı!',
      hintRotateOrEmpToast: 'Bu açıyla yer yok — Döndür veya EMP kullan!',
    },
  };

  function tr(key) {
    const lang = profile.settings.lang === 'tr' ? 'tr' : 'en';
    return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
  }

  // =========================================================================
  // 7 Arena Themes & 5 Independent Block Skins
  // =========================================================================
  const THEMES = {
    cyan: {
      id: 'cyan', nameKey: 'theme_cyan', reqKey: 'defaultUnlock', unlockStage: 1, unlockScore: 0, isLight: false,
      accent: '#22d3ee', accentRgb: '34, 211, 238', accentBright: '#a5f3fc', accentCore: '#ecfeff',
      pulseARgb: '34, 211, 238', pulseBRgb: '245, 158, 11', traceRgb: '56, 189, 248',
      swatchBg: '#08101e', swatchDotA: '#22d3ee', swatchDotB: '#f59e0b',
      boardBg: '#0e182c', cellA: '#15233d', cellB: '#182844', trayBg: 'rgba(14, 24, 44, 0.9)',
      swatch: 'linear-gradient(135deg, #22d3ee 0%, #08101e 100%)', metaTheme: '#08101e',
    },
    arctic: {
      id: 'arctic', nameKey: 'theme_arctic', reqKey: 'defaultUnlock', unlockStage: 1, unlockScore: 0, isLight: true,
      accent: '#0284c7', accentRgb: '2, 132, 199', accentBright: '#0369a1', accentCore: '#f0f9ff',
      pulseARgb: '2, 132, 199', pulseBRgb: '217, 119, 6', traceRgb: '51, 65, 85',
      swatchBg: '#edf2f7', swatchDotA: '#0284c7', swatchDotB: '#d97706',
      boardBg: '#e2e8f0', cellA: '#dbe4ee', cellB: '#cbd5e1', trayBg: 'rgba(255, 255, 255, 0.94)',
      swatch: 'linear-gradient(135deg, #f1f5f9 0%, #0284c7 100%)', metaTheme: '#edf2f7',
    },
    emerald: {
      id: 'emerald', nameKey: 'theme_emerald', reqKey: 'req_stage2', unlockStage: 2, unlockScore: 1000, isLight: false,
      accent: '#10b981', accentRgb: '16, 185, 129', accentBright: '#6ee7b7', accentCore: '#ecfdf5',
      pulseARgb: '16, 185, 129', pulseBRgb: '217, 119, 6', traceRgb: '217, 119, 6',
      swatchBg: '#061812', swatchDotA: '#10b981', swatchDotB: '#d97706',
      boardBg: '#0a2119', cellA: '#0f2c22', cellB: '#133428', trayBg: 'rgba(10, 33, 25, 0.92)',
      swatch: 'linear-gradient(135deg, #10b981 0%, #061812 100%)', metaTheme: '#061812',
    },
    amber: {
      id: 'amber', nameKey: 'theme_amber', reqKey: 'req_stage3', unlockStage: 3, unlockScore: 2000, isLight: false,
      accent: '#f59e0b', accentRgb: '245, 158, 11', accentBright: '#fde68a', accentCore: '#fffbeb',
      pulseARgb: '245, 158, 11', pulseBRgb: '251, 113, 133', traceRgb: '217, 119, 6',
      swatchBg: '#160f0c', swatchDotA: '#f59e0b', swatchDotB: '#fb7185',
      boardBg: '#211510', cellA: '#2c1c15', cellB: '#322018', trayBg: 'rgba(33, 21, 16, 0.92)',
      swatch: 'linear-gradient(135deg, #f59e0b 0%, #160f0c 100%)', metaTheme: '#160f0c',
    },
    pink: {
      id: 'pink', nameKey: 'theme_pink', reqKey: 'req_stage4', unlockStage: 4, unlockScore: 2500, isLight: false,
      accent: '#a855f7', accentRgb: '168, 85, 247', accentBright: '#d8b4fe', accentCore: '#faf5ff',
      pulseARgb: '168, 85, 247', pulseBRgb: '34, 211, 238', traceRgb: '192, 132, 252',
      swatchBg: '#100b1e', swatchDotA: '#a855f7', swatchDotB: '#22d3ee',
      boardBg: '#18102d', cellA: '#21163c', cellB: '#261a45', trayBg: 'rgba(24, 16, 45, 0.92)',
      swatch: 'linear-gradient(135deg, #a855f7 0%, #100b1e 100%)', metaTheme: '#100b1e',
    },
    solar: {
      id: 'solar', nameKey: 'theme_solar', reqKey: 'req_stage5', unlockStage: 5, unlockScore: 3500, isLight: false,
      accent: '#f97316', accentRgb: '249, 115, 22', accentBright: '#fdba74', accentCore: '#fff7ed',
      pulseARgb: '249, 115, 22', pulseBRgb: '244, 63, 94', traceRgb: '251, 113, 133',
      swatchBg: '#16080d', swatchDotA: '#f97316', swatchDotB: '#f43f5e',
      boardBg: '#220d15', cellA: '#2e121d', cellB: '#351521', trayBg: 'rgba(34, 13, 21, 0.92)',
      swatch: 'linear-gradient(135deg, #f97316 0%, #16080d 100%)', metaTheme: '#16080d',
    },
    mono: {
      id: 'mono', nameKey: 'theme_mono', reqKey: 'req_stage6', unlockStage: 6, unlockScore: 5000, isLight: false, prestige: true,
      accent: '#eab308', accentRgb: '234, 179, 8', accentBright: '#fef08a', accentCore: '#fefce8',
      pulseARgb: '234, 179, 8', pulseBRgb: '226, 232, 240', traceRgb: '234, 179, 8',
      swatchBg: '#0a0a0d', swatchDotA: '#eab308', swatchDotB: '#e2e8f0',
      boardBg: '#121217', cellA: '#1a1a22', cellB: '#1f1f29', trayBg: 'rgba(18, 18, 23, 0.94)',
      swatch: 'linear-gradient(135deg, #eab308 0%, #0a0a0d 100%)', metaTheme: '#0a0a0d',
    },
  };
  const THEME_ORDER = ['cyan', 'arctic', 'emerald', 'amber', 'pink', 'solar', 'mono'];

  const SKINS = {
    jewel: { id: 'jewel', nameKey: 'skin_jewel', reqKey: 'defaultUnlock', unlockStage: 1, unlockScore: 0 },
    pcb: { id: 'pcb', nameKey: 'skin_pcb', reqKey: 'defaultUnlock', unlockStage: 1, unlockScore: 0 },
    glass: { id: 'glass', nameKey: 'skin_glass', reqKey: 'req_stage2', unlockStage: 2, unlockScore: 1000 },
    keycap3d: { id: 'keycap3d', nameKey: 'skin_keycap3d', reqKey: 'req_stage3', unlockStage: 3, unlockScore: 2000 },
    wireframe: { id: 'wireframe', nameKey: 'skin_wireframe', reqKey: 'req_stage4', unlockStage: 4, unlockScore: 2500 },
    matte: { id: 'matte', nameKey: 'skin_matte', reqKey: 'req_stage5', unlockStage: 5, unlockScore: 3500 },
    carbon: { id: 'carbon', nameKey: 'skin_carbon', prestige: true, unlockBadgeId: 'circuits15' },
    crystal3d: { id: 'crystal3d', nameKey: 'skin_crystal3d', prestige: true, unlockBadgeId: 'level10' },
    holo: { id: 'holo', nameKey: 'skin_holo', prestige: true, unlockBadgeId: 'circuits50' },
    sovereign: { id: 'sovereign', nameKey: 'skin_sovereign', prestige: true, unlockBadgeId: 'score35k' },
    jelly: { id: 'jelly', nameKey: 'skin_jelly', prestige: true, dynamic: true, unlockBadgeId: 'combo5' },
    plasma: { id: 'plasma', nameKey: 'skin_plasma', prestige: true, dynamic: true, unlockBadgeId: 'stage6' },
  };
  const SKIN_ORDER = ['jewel', 'pcb', 'glass', 'keycap3d', 'wireframe', 'matte', 'carbon', 'crystal3d', 'holo', 'sovereign', 'jelly', 'plasma'];

  // Crisp Inline SVG Icon Library for Stats & Badges
  const ICONS = {
    crown: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 16L3 6l5.5 4L12 4l3.5 6L21 6l-2 10H5zm0 2h14v2H5v-2z"/></svg>',
    gamepad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4M8 10v4"/><circle cx="15.5" cy="11" r="1" fill="currentColor"/><circle cx="17.5" cy="13" r="1" fill="currentColor"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L4.5 13.5H11L10 22L19.5 10.5H13L13 2Z"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/></svg>',
    flame: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 2.5c.3 3.2-1.8 5.2-3.4 6.8-1.4 1.4-2.6 2.8-2.6 5.2a5.5 5.5 0 0 0 11 0c0-3.1-1.9-5.8-3.4-7.6-.3 1.4-1.2 2.4-2.1 2.7.8-2.2 1.1-4.8.5-7.1z"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 6.8L21 11.2l-6.6 2.4L12 20.5l-2.4-6.9L3 11.2l6.6-2.4L12 2z"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>',
    chip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="2"/><rect x="10" y="10" width="4" height="4"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></svg>',
    timer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg>',
  };

  // Rebalanced Hard & Rewarding Badges with Progress Calculators & Custom Icons
  const BADGE_DEFS = [
    // Score Milestones
    { id: 'score10k', icon: 'spark', nameKey: 'badge_score10k_n', descKey: 'badge_score10k_d', target: 10000, getCurrent: () => getPeakBestScore() },
    { id: 'score35k', icon: 'bolt', nameKey: 'badge_score35k_n', descKey: 'badge_score35k_d', target: 35000, getCurrent: () => getPeakBestScore() },
    { id: 'score75k', icon: 'trophy', nameKey: 'badge_score75k_n', descKey: 'badge_score75k_d', target: 75000, getCurrent: () => getPeakBestScore() },
    { id: 'score150k', icon: 'crown', nameKey: 'badge_score150k_n', descKey: 'badge_score150k_d', target: 150000, getCurrent: () => getPeakBestScore() },
    // Combo & Multi-Clear
    { id: 'combo5', icon: 'flame', nameKey: 'badge_combo5_n', descKey: 'badge_combo5_d', target: 5, getCurrent: () => Math.max(state.maxComboThisRun || 0, profile.maxComboEver || 0) },
    { id: 'combo8', icon: 'flame', nameKey: 'badge_combo8_n', descKey: 'badge_combo8_d', target: 8, getCurrent: () => Math.max(state.maxComboThisRun || 0, profile.maxComboEver || 0) },
    { id: 'tripleClear', icon: 'grid', nameKey: 'badge_tripleClear_n', descKey: 'badge_tripleClear_d', target: 3, getCurrent: () => profile.tripleClearsCount || 0 },
    { id: 'doubleOverload', icon: 'bolt', nameKey: 'badge_doubleOverload_n', descKey: 'badge_doubleOverload_d', target: 2, getCurrent: () => Math.max(state.runOverloads || 0, profile.bestRunOverloads || 0) },
    // Circuit Mastery
    { id: 'circuits15', icon: 'spark', nameKey: 'badge_circuits15_n', descKey: 'badge_circuits15_d', target: 15, getCurrent: () => profile.totalCircuits || 0 },
    { id: 'circuits50', icon: 'bolt', nameKey: 'badge_circuits50_n', descKey: 'badge_circuits50_d', target: 50, getCurrent: () => profile.totalCircuits || 0 },
    { id: 'circuits150', icon: 'crown', nameKey: 'badge_circuits150_n', descKey: 'badge_circuits150_d', target: 150, getCurrent: () => profile.totalCircuits || 0 },
    { id: 'goldenRun', icon: 'chip', nameKey: 'badge_goldenRun_n', descKey: 'badge_goldenRun_d', target: 3, getCurrent: () => Math.max(state.runGoldenChips || 0, profile.bestRunGoldenChips || 0) },
    { id: 'stage6', icon: 'target', nameKey: 'badge_stage6_n', descKey: 'badge_stage6_d', target: 6, getCurrent: () => Math.max(state.stage || 1, profile.maxStageReached || 1) },
    // Rush 90s & Levels
    { id: 'rushMaster', icon: 'timer', nameKey: 'badge_rushMaster_n', descKey: 'badge_rushMaster_d', target: 15000, getCurrent: () => getPeakRushBestScore() },
    { id: 'level10', icon: 'gamepad', nameKey: 'badge_level10_n', descKey: 'badge_level10_d', target: 10, getCurrent: () => getMaxCompletedLevel() },
    { id: 'level25', icon: 'gamepad', nameKey: 'badge_level25_n', descKey: 'badge_level25_d', target: 25, getCurrent: () => getMaxCompletedLevel() },
    { id: 'level50', icon: 'trophy', nameKey: 'badge_level50_n', descKey: 'badge_level50_d', target: 50, getCurrent: () => getMaxCompletedLevel() },
    { id: 'level100', icon: 'crown', nameKey: 'badge_level100_n', descKey: 'badge_level100_d', target: 100, getCurrent: () => getMaxCompletedLevel() },
    { id: 'stars15', icon: 'spark', nameKey: 'badge_stars15_n', descKey: 'badge_stars15_d', target: 15, getCurrent: () => countThreeStarLevels() },
    // Skill & Discipline
    { id: 'pureWin', icon: 'target', nameKey: 'badge_pureWin_n', descKey: 'badge_pureWin_d', target: 1, getCurrent: () => profile.pureLevelWins || 0 },
    { id: 'daily3', icon: 'flame', nameKey: 'badge_daily3_n', descKey: 'badge_daily3_d', target: 3, getCurrent: () => Math.max(profile.maxDailyPuzzleStreak || 0, profile.dailyPuzzleStreak || 0) },
    { id: 'daily7', icon: 'flame', nameKey: 'badge_daily7_n', descKey: 'badge_daily7_d', target: 7, getCurrent: () => Math.max(profile.maxDailyPuzzleStreak || 0, profile.dailyPuzzleStreak || 0) },
    { id: 'daily14', icon: 'crown', nameKey: 'badge_daily14_n', descKey: 'badge_daily14_d', target: 14, getCurrent: () => Math.max(profile.maxDailyPuzzleStreak || 0, profile.dailyPuzzleStreak || 0) },
  ];

  function createEmptyBadgesMap() {
    const map = {};
    for (let i = 0; i < BADGE_DEFS.length; i++) map[BADGE_DEFS[i].id] = false;
    return map;
  }

  // Glossy geometric jewel-tone block palette (each assigned a Colorblind symbol)
  const JEWEL_PALETTE = [
    { name: 'ruby', base: '#ef4444', light: '#fca5a5', mid: '#dc2626', dark: '#991b1b', symbol: 'circle' },
    { name: 'sapphire', base: '#3b82f6', light: '#93c5fd', mid: '#2563eb', dark: '#1e40af', symbol: 'triangle' },
    { name: 'emerald', base: '#10b981', light: '#6ee7b7', mid: '#059669', dark: '#065f46', symbol: 'diamond' },
    { name: 'amethyst', base: '#a855f7', light: '#d8b4fe', mid: '#9333ea', dark: '#6b21a8', symbol: 'cross' },
    { name: 'amber', base: '#f59e0b', light: '#fde68a', mid: '#d97706', dark: '#92400e', symbol: 'square' },
    { name: 'rose', base: '#ec4899', light: '#f9a8d4', mid: '#db2777', dark: '#9d174d', symbol: 'bar' },
    { name: 'topaz', base: '#f97316', light: '#fdba74', mid: '#ea580c', dark: '#9a3412', symbol: 'x' },
  ];
  const PALETTE_BY_NAME = new Map(JEWEL_PALETTE.map((c) => [c.name, c]));

  function getShapeKey(cells) {
    return cells.map((row) => row.join('')).join('/');
  }

  // Full Polyomino Library (categorized for dynamic scaling & anti-repeat variety)
  // Categories: 'foundation' (flexible fillers), 'connector' (straight bridges), 'challenge' (complex/large shapes)
  const RAW_SHAPE_LIBRARY = [
    { weight: 5, category: 'foundation', cells: [[1]] },
    { weight: 8, category: 'foundation', cells: [[1, 1]] },
    { weight: 8, category: 'foundation', cells: [[1], [1]] },
    { weight: 8, category: 'foundation', cells: [[1, 1, 1]] },
    { weight: 8, category: 'foundation', cells: [[1], [1], [1]] },
    { weight: 6, category: 'foundation', cells: [[1, 0], [1, 1]] },
    { weight: 6, category: 'foundation', cells: [[0, 1], [1, 1]] },
    { weight: 6, category: 'foundation', cells: [[1, 1], [1, 0]] },
    { weight: 6, category: 'foundation', cells: [[1, 1], [0, 1]] },
    { weight: 6, category: 'connector', cells: [[1, 1, 1, 1]] },
    { weight: 6, category: 'connector', cells: [[1], [1], [1], [1]] },
    { weight: 9, category: 'foundation', cells: [[1, 1], [1, 1]] },
    { weight: 5, category: 'challenge', cells: [[1, 1, 1], [0, 1, 0]] },
    { weight: 5, category: 'challenge', cells: [[0, 1, 0], [1, 1, 1]] },
    { weight: 5, category: 'challenge', cells: [[1, 0], [1, 1], [1, 0]] },
    { weight: 5, category: 'challenge', cells: [[0, 1], [1, 1], [0, 1]] },
    { weight: 4, category: 'challenge', cells: [[1, 0], [1, 0], [1, 1]] },
    { weight: 4, category: 'challenge', cells: [[0, 1], [0, 1], [1, 1]] },
    { weight: 4, category: 'challenge', cells: [[1, 1], [1, 0], [1, 0]] },
    { weight: 4, category: 'challenge', cells: [[1, 1], [0, 1], [0, 1]] },
    { weight: 4, category: 'challenge', cells: [[1, 1, 1], [1, 0, 0]] },
    { weight: 4, category: 'challenge', cells: [[1, 1, 1], [0, 0, 1]] },
    { weight: 4, category: 'challenge', cells: [[1, 0, 0], [1, 1, 1]] },
    { weight: 4, category: 'challenge', cells: [[0, 0, 1], [1, 1, 1]] },
    { weight: 4, category: 'challenge', cells: [[0, 1, 1], [1, 1, 0]] },
    { weight: 4, category: 'challenge', cells: [[1, 1, 0], [0, 1, 1]] },
    { weight: 4, category: 'challenge', cells: [[1, 0], [1, 1], [0, 1]] },
    { weight: 4, category: 'challenge', cells: [[0, 1], [1, 1], [1, 0]] },
    { weight: 3, category: 'connector', cells: [[1, 1, 1, 1, 1]] },
    { weight: 3, category: 'connector', cells: [[1], [1], [1], [1], [1]] },
    { weight: 3, category: 'challenge', cells: [[1, 0, 0], [1, 0, 0], [1, 1, 1]] },
    { weight: 3, category: 'challenge', cells: [[0, 0, 1], [0, 0, 1], [1, 1, 1]] },
    { weight: 3, category: 'challenge', cells: [[1, 1, 1], [1, 0, 0], [1, 0, 0]] },
    { weight: 3, category: 'challenge', cells: [[1, 1, 1], [0, 0, 1], [0, 0, 1]] },
    { weight: 3, category: 'challenge', cells: [[1, 1, 1], [1, 1, 1]] },
    { weight: 3, category: 'challenge', cells: [[1, 1], [1, 1], [1, 1]] },
    { weight: 2, category: 'challenge', cells: [[1, 1, 1], [1, 1, 1], [1, 1, 1]] },
  ];

  const SHAPE_LIBRARY = RAW_SHAPE_LIBRARY.map((entry) => {
    const rows = entry.cells.length;
    const cols = entry.cells[0].length;
    let cellCount = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (entry.cells[r][c]) cellCount++;
      }
    }
    return {
      weight: entry.weight,
      category: entry.category,
      cells: entry.cells,
      rows,
      cols,
      cellCount,
      isHuge: cellCount >= 5 || (rows >= 3 && cols >= 3),
      key: getShapeKey(entry.cells),
    };
  });

  // Compact Mini Pool (ONLY small pieces for 5x5 Mini mode: 1x1, 1x2, 2x1, 1x3, 3x1, small 3-cell L)
  const MINI_SHAPE_LIBRARY = SHAPE_LIBRARY.slice(0, 9);

  // =========================================================================
  // Profile, Per-Grid Best Scores & Dual Audio Settings Persistence
  // =========================================================================
  function getTodayLocalDateKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function dayDiff(dateA, dateB) {
    if (!dateA || !dateB) return 999;
    const [ya, ma, da] = dateA.split('-').map(Number);
    const [yb, mb, db] = dateB.split('-').map(Number);
    return Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 86400000);
  }

  function getDailyDayNumber(dateKey = getTodayLocalDateKey()) {
    return Math.max(1, dayDiff(DAILY_EPOCH, dateKey) + 1);
  }

  // Deterministic Mulberry32 PRNG for Wordle-style Daily Circuit mode
  function hashStringToSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function createSeededRng(seed) {
    let a = seed >>> 0;
    return {
      next() {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      },
      getState() {
        return a;
      },
      setState(val) {
        a = val >>> 0;
      },
    };
  }

  function detectDefaultLang() {
    try {
      const navLang = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
      return navLang.startsWith('tr') ? 'tr' : 'en';
    } catch {
      return 'en';
    }
  }

  function createEmptyGridBestMap() {
    const map = {};
    for (let i = 0; i < GRID_PRESET_ORDER.length; i++) {
      map[GRID_PRESET_ORDER[i]] = { classic: 0, rush_60: 0, rush_90: 0, rush_120: 0 };
    }
    return map;
  }

  function normalizeRushDuration(val) {
    const n = Number(val);
    return RUSH_PRESETS[n] ? n : RUSH_DEFAULT_SECONDS;
  }

  function getRushBestKey(sec = state.rushDuration) {
    return (RUSH_PRESETS[normalizeRushDuration(sec)] || RUSH_PRESETS[90]).key;
  }

  function createEmptyGridCounts() {
    const map = {};
    for (let i = 0; i < GRID_PRESET_ORDER.length; i++) {
      map[GRID_PRESET_ORDER[i]] = 0;
    }
    return map;
  }

  function loadProfile() {
    const defaults = {
      bestScore: 0,
      rushBestScore: 0,
      gridBestScores: createEmptyGridBestMap(),
      gridPlayCounts: createEmptyGridCounts(),
      gamesPlayed: 0,
      totalCircuits: 0,
      bestRunCircuits: 0,
      empUsedCount: 0,
      goldenChipsCleared: 0,
      maxStageReached: 1,
      maxComboEver: 0,
      tripleClearsCount: 0,
      bestRunOverloads: 0,
      bestRunGoldenChips: 0,
      pureLevelWins: 0,
      maxDailyPuzzleStreak: 0,
      firstCircuitDone: false,
      selectedTheme: 'cyan',
      selectedSkin: 'jewel',
      selectedMode: 'classic',
      selectedGrid: '8x8',
      selectedRushDuration: RUSH_DEFAULT_SECONDS,
      dailyStreak: 1,
      lastPlayedDate: '',
      dailyCompletedDate: '',
      dailyBestMoves: 0,
      dailyPuzzleStreak: 0,
      dailySolvedCount: 0,
      hintBalance: START_HINT_BALANCE,
      adventure: {
        unlockedLevel: 1,
        selectedLevel: 1,
        stars: {},
        seenHints: {},
      },
      settings: {
        touchOffset: 60,
        musicEnabled: true,
        musicVolume: 55,
        musicStyle: 'calm',
        sfxEnabled: true,
        sfxVolume: 80,
        haptics: true,
        shake: true,
        bgAnimation: true,
        graphicsQuality: 'high',
        colorblind: false,
        reducedMotion: typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false,
        lang: detectDefaultLang(),
      },
      badges: createEmptyBadgesMap(),
    };

    try {
      const legacyBest = parseInt(localStorage.getItem(LEGACY_BEST_KEY) || '0', 10);
      if (Number.isFinite(legacyBest) && legacyBest > 0) {
        defaults.bestScore = legacyBest;
        defaults.gridBestScores['8x8'].classic = legacyBest;
      }

      const legacyMuted = localStorage.getItem(MUTE_STORAGE_KEY);
      if (legacyMuted === '1') {
        defaults.settings.musicEnabled = false;
        defaults.settings.sfxEnabled = false;
      }

      const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          Object.assign(defaults, parsed);

          // Merge per-grid best scores cleanly & migrate legacy 8x8 / Rush 90s best scores
          const mergedBest = createEmptyGridBestMap();
          if (parsed.gridBestScores && typeof parsed.gridBestScores === 'object') {
            for (const id of GRID_PRESET_ORDER) {
              const src = parsed.gridBestScores[id];
              if (src) {
                mergedBest[id].classic = Number(src.classic) || 0;
                mergedBest[id].rush_60 = Number(src.rush_60) || 0;
                mergedBest[id].rush_90 = Math.max(Number(src.rush_90) || 0, Number(src.rush) || 0);
                mergedBest[id].rush_120 = Number(src.rush_120) || 0;
              }
            }
          }
          if ((parsed.bestScore || 0) > mergedBest['8x8'].classic) {
            mergedBest['8x8'].classic = parsed.bestScore;
          }
          if (legacyBest > mergedBest['8x8'].classic) {
            mergedBest['8x8'].classic = legacyBest;
          }
          if ((parsed.rushBestScore || 0) > mergedBest['8x8'].rush_90) {
            mergedBest['8x8'].rush_90 = parsed.rushBestScore;
          }
          defaults.gridBestScores = mergedBest;

          const mergedCounts = createEmptyGridCounts();
          if (parsed.gridPlayCounts && typeof parsed.gridPlayCounts === 'object') {
            for (const id of GRID_PRESET_ORDER) {
              mergedCounts[id] = Number(parsed.gridPlayCounts[id]) || 0;
            }
          }
          defaults.gridPlayCounts = mergedCounts;

          // Safe badge migration: preserve any existing unlocked keys & initialize all new hard badges
          const nextBadges = createEmptyBadgesMap();
          if (parsed.badges && typeof parsed.badges === 'object') {
            for (const def of BADGE_DEFS) {
              if (parsed.badges[def.id] === true) nextBadges[def.id] = true;
            }
          }
          defaults.badges = nextBadges;

          defaults.maxComboEver = Math.max(0, Number(parsed.maxComboEver) || 0);
          defaults.tripleClearsCount = Math.max(0, Number(parsed.tripleClearsCount) || 0);
          defaults.bestRunOverloads = Math.max(0, Number(parsed.bestRunOverloads) || 0);
          defaults.bestRunGoldenChips = Math.max(0, Number(parsed.bestRunGoldenChips) || 0);
          defaults.pureLevelWins = Math.max(0, Number(parsed.pureLevelWins) || 0);
          defaults.hintBalance = parsed.hintBalance !== undefined && Number.isFinite(Number(parsed.hintBalance))
            ? Math.max(0, Math.min(MAX_HINT_BALANCE, Math.floor(Number(parsed.hintBalance))))
            : START_HINT_BALANCE;
          defaults.maxDailyPuzzleStreak = Math.max(
            Number(parsed.maxDailyPuzzleStreak) || 0,
            Number(parsed.dailyPuzzleStreak) || 0
          );

          const parsedAdv = parsed.adventure || {};
          defaults.adventure = {
            unlockedLevel: Math.max(1, Math.min(TOTAL_ADVENTURE_LEVELS, Number(parsedAdv.unlockedLevel) || 1)),
            selectedLevel: Math.max(1, Math.min(TOTAL_ADVENTURE_LEVELS, Number(parsedAdv.selectedLevel) || Number(parsedAdv.unlockedLevel) || 1)),
            stars: parsedAdv.stars && typeof parsedAdv.stars === 'object' ? { ...parsedAdv.stars } : {},
            seenHints: parsedAdv.seenHints && typeof parsedAdv.seenHints === 'object' ? { ...parsedAdv.seenHints } : {},
          };

          // Migrate legacy single `sound` flag to separate `musicEnabled` & `sfxEnabled`
          const parsedSet = parsed.settings || {};
          const legacySoundFlag = typeof parsedSet.sound === 'boolean' ? parsedSet.sound : legacyMuted !== '1';
          defaults.settings = Object.assign(
            {
              touchOffset: 60,
              musicEnabled: legacySoundFlag,
              musicVolume: 55,
              musicStyle: 'calm',
              sfxEnabled: legacySoundFlag,
              sfxVolume: 80,
              haptics: true,
              shake: true,
              bgAnimation: true,
              graphicsQuality: 'high',
              colorblind: false,
              reducedMotion: typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false,
              lang: detectDefaultLang(),
            },
            parsedSet
          );
          if (typeof parsedSet.musicEnabled !== 'boolean') defaults.settings.musicEnabled = legacySoundFlag;
          if (typeof parsedSet.sfxEnabled !== 'boolean') defaults.settings.sfxEnabled = legacySoundFlag;
          if (typeof defaults.settings.bgAnimation !== 'boolean') defaults.settings.bgAnimation = true;
          defaults.settings.graphicsQuality = defaults.settings.graphicsQuality === 'perf' ? 'perf' : 'high';
        }
      }
    } catch {
      // Ignore storage errors
    }

    defaults.settings.touchOffset = Math.max(20, Math.min(110, Number(defaults.settings.touchOffset) || 60));
    defaults.settings.musicVolume = Math.max(0, Math.min(100, Number(defaults.settings.musicVolume ?? 55)));
    defaults.settings.sfxVolume = Math.max(0, Math.min(100, Number(defaults.settings.sfxVolume ?? 80)));
    if (defaults.settings.musicStyle !== 'cyber' && defaults.settings.musicStyle !== 'focus') {
      defaults.settings.musicStyle = 'calm';
    }

    const today = getTodayLocalDateKey();
    if (!defaults.lastPlayedDate) {
      defaults.dailyStreak = 1;
      defaults.lastPlayedDate = today;
    } else if (defaults.lastPlayedDate !== today) {
      const diff = dayDiff(defaults.lastPlayedDate, today);
      defaults.dailyStreak = diff === 1 ? (defaults.dailyStreak || 0) + 1 : 1;
      defaults.lastPlayedDate = today;
    }

    if (!THEMES[defaults.selectedTheme]) defaults.selectedTheme = 'cyan';
    if (!SKINS[defaults.selectedSkin]) defaults.selectedSkin = 'jewel';
    if (!GRID_PRESETS[defaults.selectedGrid]) defaults.selectedGrid = '8x8';
    defaults.selectedRushDuration = normalizeRushDuration(defaults.selectedRushDuration);
    if (
      defaults.selectedMode !== 'rush' &&
      defaults.selectedMode !== 'daily' &&
      defaults.selectedMode !== 'levels' &&
      defaults.selectedMode !== 'zen'
    ) {
      defaults.selectedMode = 'classic';
    }

    return defaults;
  }

  function saveProfile() {
    try {
      profile.bestScore = getPeakClassicBestScore();
      profile.rushBestScore = getPeakRushBestScore();
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
      localStorage.setItem(LEGACY_BEST_KEY, String(profile.gridBestScores['8x8'].classic));
      const allMuted = !profile.settings.musicEnabled && !profile.settings.sfxEnabled;
      localStorage.setItem(MUTE_STORAGE_KEY, allMuted ? '1' : '0');
    } catch {
      // Ignore quota errors
    }
  }

  const profile = loadProfile();

  function getPeakClassicBestScore() {
    let peak = profile.bestScore || 0;
    for (const id of GRID_PRESET_ORDER) {
      if (profile.gridBestScores[id].classic > peak) peak = profile.gridBestScores[id].classic;
    }
    return peak;
  }

  function getPeakRushBestScore() {
    let peak = profile.rushBestScore || 0;
    for (const id of GRID_PRESET_ORDER) {
      const entry = profile.gridBestScores[id];
      if (!entry) continue;
      if ((entry.rush_60 || 0) > peak) peak = entry.rush_60;
      if ((entry.rush_90 || 0) > peak) peak = entry.rush_90;
      if ((entry.rush_120 || 0) > peak) peak = entry.rush_120;
    }
    return peak;
  }

  function getPeakBestScore() {
    return Math.max(getPeakClassicBestScore(), getPeakRushBestScore());
  }

  function getMaxCompletedLevel() {
    let maxLvl = 0;
    const map = (profile.adventure && profile.adventure.stars) || {};
    for (const key in map) {
      if ((Number(map[key]) || 0) > 0) {
        const n = Number(key) || 0;
        if (n > maxLvl) maxLvl = n;
      }
    }
    return maxLvl;
  }

  function countThreeStarLevels() {
    let count = 0;
    const map = (profile.adventure && profile.adventure.stars) || {};
    for (const key in map) {
      if ((Number(map[key]) || 0) >= 3) count++;
    }
    return count;
  }

  function countPlayedGrids() {
    let n = 0;
    for (const id of GRID_PRESET_ORDER) {
      if ((profile.gridPlayCounts[id] || 0) > 0) n++;
    }
    return n;
  }

  function getFavoriteGridId() {
    let bestId = profile.selectedGrid || '8x8';
    let bestCount = -1;
    for (const id of GRID_PRESET_ORDER) {
      const c = profile.gridPlayCounts[id] || 0;
      if (c > bestCount) {
        bestCount = c;
        bestId = id;
      }
    }
    return bestCount > 0 ? bestId : profile.selectedGrid;
  }

  function isThemeUnlocked(themeId) {
    const t = THEMES[themeId];
    if (!t) return false;
    return profile.maxStageReached >= t.unlockStage || getPeakBestScore() >= t.unlockScore;
  }

  function getBadgeDefById(badgeId) {
    for (let i = 0; i < BADGE_DEFS.length; i++) {
      if (BADGE_DEFS[i].id === badgeId) return BADGE_DEFS[i];
    }
    return null;
  }

  function isSkinUnlocked(skinId) {
    const s = SKINS[skinId];
    if (!s) return false;
    if (s.unlockBadgeId) {
      if (profile.badges && profile.badges[s.unlockBadgeId]) return true;
      const b = getBadgeDefById(s.unlockBadgeId);
      return Boolean(b && b.getCurrent() >= b.target);
    }
    return profile.maxStageReached >= s.unlockStage || getPeakBestScore() >= s.unlockScore;
  }

  function getActiveTheme() {
    if (!isThemeUnlocked(profile.selectedTheme)) profile.selectedTheme = 'cyan';
    return THEMES[profile.selectedTheme] || THEMES.cyan;
  }

  function getActiveSkinId() {
    if (!isSkinUnlocked(profile.selectedSkin)) profile.selectedSkin = 'jewel';
    return profile.selectedSkin;
  }

  function getActiveGridPreset() {
    if (state.mode === 'daily') return GRID_PRESETS['8x8'];
    if (state.mode === 'levels' && state.levelConfig && GRID_PRESETS[state.levelConfig.gridPreset]) {
      return GRID_PRESETS[state.levelConfig.gridPreset];
    }
    return GRID_PRESETS[state.gridPreset] || GRID_PRESETS['8x8'];
  }

  function isDailySolvedToday() {
    return profile.dailyCompletedDate === getTodayLocalDateKey();
  }

  function getCurrentModeBest() {
    if (state.mode === 'daily') {
      return isDailySolvedToday() ? (profile.dailyBestMoves || 0) : 0;
    }
    const entry = profile.gridBestScores[state.gridPreset] || { classic: 0, rush_60: 0, rush_90: 0, rush_120: 0 };
    if (state.mode === 'rush') {
      return Number(entry[getRushBestKey(state.rushDuration)]) || 0;
    }
    return Number(entry.classic) || 0;
  }

  function setCurrentModeBest(val) {
    if (state.mode === 'daily') return;
    const entry = profile.gridBestScores[state.gridPreset];
    if (!entry) return;
    if (state.mode === 'rush') entry[getRushBestKey(state.rushDuration)] = val;
    else entry.classic = val;
  }

  // =========================================================================
  // Layered Native Haptics (@capacitor/haptics with Web Vibrate Fallback)
  // Uses Capacitor.Plugins.Haptics (impact, notification & vibrate({duration}))
  // for reliable native Android vibration even on older WebViews (Galaxy A8+ etc.),
  // safely guarded so devices without a vibration motor never throw.
  // =========================================================================
  const Haptics = (() => {
    const webSupported = typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
    let lastHoverTickAt = 0;

    function isNativeCapacitor() {
      try {
        return Boolean(typeof window !== 'undefined' && window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
      } catch {
        return false;
      }
    }

    function getCapHaptics() {
      if (!isNativeCapacitor()) return null;
      try {
        return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics) || null;
      } catch {
        return null;
      }
    }

    function webPulse(pattern) {
      if (!webSupported || isNativeCapacitor()) return;
      try { navigator.vibrate(pattern); } catch {}
    }

    function capCall(fn) {
      try {
        const res = fn();
        if (res && typeof res.catch === 'function') res.catch(() => {});
        return true;
      } catch {
        return false;
      }
    }

    function nativeImpact(style, fallbackPattern) {
      if (!profile.settings.haptics) return;
      const cap = getCapHaptics();
      if (cap && typeof cap.impact === 'function') {
        capCall(() => cap.impact({ style }));
        return;
      }
      webPulse(fallbackPattern);
    }

    function nativeVibrate(durationMs, fallbackPattern) {
      if (!profile.settings.haptics) return;
      const cap = getCapHaptics();
      if (cap && typeof cap.vibrate === 'function') {
        capCall(() => cap.vibrate({ duration: durationMs }));
        return;
      }
      if (cap && typeof cap.impact === 'function') {
        capCall(() => cap.impact({ style: durationMs >= 32 ? 'HEAVY' : 'MEDIUM' }));
        return;
      }
      webPulse(fallbackPattern || durationMs);
    }

    function nativeNotify(type, fallbackPattern) {
      if (!profile.settings.haptics) return;
      const cap = getCapHaptics();
      if (cap && typeof cap.notification === 'function') {
        capCall(() => cap.notification({ type }));
        return;
      }
      webPulse(fallbackPattern);
    }

    function triggerHaptic(type) {
      if (!profile.settings.haptics) return;
      switch (type) {
        case 'tap':
        case 'selection':
        case 'pickup':
        case 'light':
          nativeImpact('LIGHT', 10);
          break;
        case 'test':
          // Crisp immediate confirmation pulse when toggling Haptics ON in Settings
          nativeImpact('LIGHT', 14);
          break;
        case 'place':
          nativeImpact('LIGHT', 12);
          break;
        case 'undo':
          nativeImpact('LIGHT', [10, 18, 10]);
          break;
        case 'invalid':
          nativeNotify('WARNING', [14, 24, 14]);
          break;
        case 'lineClear':
          nativeImpact('MEDIUM', 20);
          break;
        case 'multiClear':
          nativeImpact('HEAVY', [18, 26, 26]);
          setTimeout(() => { if (profile.settings.haptics) nativeVibrate(24, 24); }, 48);
          break;
        case 'circuitZap':
          nativeImpact('HEAVY', [24, 30, 38]);
          setTimeout(() => { if (profile.settings.haptics) nativeVibrate(38, 38); }, 52);
          break;
        case 'circuitBurst':
          nativeVibrate(42, 42);
          break;
        case 'overload':
          nativeVibrate(34, [20, 26, 32]);
          break;
        case 'empBlast':
          nativeVibrate(60, [36, 28, 48]);
          break;
        case 'celebrate':
          nativeNotify('SUCCESS', [16, 20, 16, 20, 28]);
          break;
        case 'gameOver':
          nativeNotify('ERROR', [28, 40, 40]);
          break;
        default:
          nativeImpact('LIGHT', 10);
          break;
      }
    }

    return {
      trigger: triggerHaptic,
      testTap() { triggerHaptic('test'); },
      tap() { triggerHaptic('tap'); },
      selection() { triggerHaptic('selection'); },
      pickup() { triggerHaptic('pickup'); },
      hoverTick() {
        if (!profile.settings.haptics) return;
        const now = performance.now();
        if (now - lastHoverTickAt < 34) return;
        lastHoverTickAt = now;
        const cap = getCapHaptics();
        if (cap && typeof cap.selectionChanged === 'function') {
          capCall(() => cap.selectionChanged());
          return;
        }
        webPulse(5);
      },
      place() { triggerHaptic('place'); },
      undo() { triggerHaptic('undo'); },
      invalid() { triggerHaptic('invalid'); },
      lineClear(comboMult = 1) { triggerHaptic(comboMult >= 2 ? 'multiClear' : 'lineClear'); },
      circuitZap() { triggerHaptic('circuitZap'); },
      circuitBurst() { triggerHaptic('circuitBurst'); },
      overload() { triggerHaptic('overload'); },
      empBlast() { triggerHaptic('empBlast'); },
      celebrate() { triggerHaptic('celebrate'); },
      gameOver() { triggerHaptic('gameOver'); },
    };
  })();

  // =========================================================================
  // Synthesized Ambient Lo-Fi Synthwave Music + Hardened SFX Engine (Web Audio API)
  // Includes Master DynamicsCompressor (anti-clipping), Android WebView lifecycle
  // recovery after lock/calls/app-switch, and zero background interval wakeups.
  // =========================================================================
  const AudioFX = (() => {
    let ac = null;
    let masterComp = null;
    let masterGain = null;
    let sfxBus = null;
    let musicBus = null;
    let musicFilter = null;
    let noiseBuffer = null;

    let musicTimerId = null;
    let musicStep = 0;
    let musicBar = 0;
    let musicDucked = true;    // Softly ducked on Start Screen / Pause
    let musicTension = false;  // Raised filter + tighter arpeggio when board >= 75% full
    let appBackgrounded = false; // Suspended cleanly when minimized on Android
    let iosSilentUnlocked = false;
    let currentStepMs = 460;

    // Dreamy 8-bar lo-fi / calm synthwave chord progression (Hz)
    const CHORD_PROGRESSION = [
      [130.81, 196.0, 246.94, 293.66, 329.63], // Cmaj9
      [110.0, 164.81, 220.0, 246.94, 329.63],  // Am9
      [174.61, 220.0, 261.63, 329.63, 392.0],  // Fmaj9
      [196.0, 246.94, 293.66, 329.63, 392.0],  // G6
      [164.81, 196.0, 246.94, 293.66, 392.0],  // Em7
      [146.83, 220.0, 261.63, 329.63, 349.23], // Dm9
      [174.61, 220.0, 261.63, 329.63, 440.0],  // Fmaj7
      [196.0, 261.63, 293.66, 349.23, 392.0],  // Gsus4
    ];

    // Style-specific arpeggio patterns
    const ARP_PATTERNS = [
      [2, -1, 4, 3, -1, 2, 1, -1],
      [3, -1, 2, -1, 4, 2, -1, 3],
      [1, 3, -1, 4, -1, 3, 2, -1],
    ];
    const TENSION_ARP_PATTERNS = [
      [2, 3, 4, 2, 3, 4, 1, 3],
      [3, 4, 2, 3, 4, 2, 3, 1],
      [1, 3, 2, 4, 3, 2, 4, 3],
    ];
    const CYBER_ARP_PATTERNS = [
      [0, 2, 3, 4, 2, 4, 3, 1],
      [1, 3, 4, 2, 4, 3, 2, 0],
    ];
    const FOCUS_ARP_PATTERNS = [
      [2, -1, -1, -1, 4, -1, -1, -1],
      [3, -1, -1, 2, -1, -1, -1, -1],
    ];

    // Major Pentatonic Motivating Combo Scale: C -> D -> E -> G -> A -> High C (capped at x5+)
    const PENTATONIC_RATIOS = [1.0, 1.125, 1.25, 1.5, 1.6667, 2.0];
    function pentatonicComboRatio(combo = 1) {
      const idx = Math.max(0, Math.min(PENTATONIC_RATIOS.length - 1, Math.round(combo) - 1));
      return PENTATONIC_RATIOS[idx];
    }

    function getTargetStepMs() {
      const style = profile.settings.musicStyle || 'calm';
      if (style === 'cyber') return 310;
      if (style === 'focus') return 560;
      return 460;
    }

    function stopMusicScheduler() {
      if (musicTimerId !== null) {
        clearInterval(musicTimerId);
        musicTimerId = null;
      }
    }

    function startMusicScheduler() {
      stopMusicScheduler();
      if (!ac || appBackgrounded || (typeof document !== 'undefined' && document.hidden)) return;
      currentStepMs = getTargetStepMs();
      musicTimerId = setInterval(runMusicTick, currentStepMs);
    }

    function ensureContext(fromUserGesture = false) {
      try {
        if (ac && ac.state === 'closed') {
          ac = null;
          masterComp = null;
          masterGain = null;
          sfxBus = null;
          musicBus = null;
          musicFilter = null;
          noiseBuffer = null;
          stopMusicScheduler();
        }

        if (!ac) {
          if (!fromUserGesture) return null;
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return null;
          ac = new AudioCtx();

          // Master ceiling gain + DynamicsCompressor prevents clipping during rapid multi-clears/combos
          masterGain = ac.createGain();
          masterGain.gain.value = 0.88;
          masterGain.connect(ac.destination);

          let masterInput = masterGain;
          if (typeof ac.createDynamicsCompressor === 'function') {
            try {
              masterComp = ac.createDynamicsCompressor();
              masterComp.threshold.value = -14;
              masterComp.knee.value = 18;
              masterComp.ratio.value = 6;
              masterComp.attack.value = 0.003;
              masterComp.release.value = 0.15;
              masterComp.connect(masterGain);
              masterInput = masterComp;
            } catch {
              masterComp = null;
            }
          }

          sfxBus = ac.createGain();
          sfxBus.connect(masterInput);

          musicFilter = ac.createBiquadFilter();
          musicFilter.type = 'lowpass';
          musicFilter.frequency.value = 820;
          musicFilter.Q.value = 0.7;

          musicBus = ac.createGain();
          musicBus.gain.value = 0.0001;
          musicFilter.connect(musicBus);
          musicBus.connect(masterInput);

          ac.onstatechange = () => {
            if (!ac) return;
            if (ac.state === 'running' && !appBackgrounded && !(typeof document !== 'undefined' && document.hidden)) {
              updateAudioGains();
              if (musicTimerId === null) startMusicScheduler();
            } else if (ac.state !== 'running') {
              stopMusicScheduler();
            }
          };

          updateAudioGains();
          startMusicScheduler();
        }

        if ((ac.state === 'suspended' || ac.state === 'interrupted') && fromUserGesture && !appBackgrounded) {
          ac.resume()
            .then(() => {
              updateAudioGains();
              if (musicTimerId === null) startMusicScheduler();
            })
            .catch(() => {});
        }

        // iOS Safari reliable Web Audio unlock: play a silent 1-sample buffer on the first user gesture
        if (fromUserGesture && !iosSilentUnlocked && ac && ac.state !== 'closed') {
          try {
            const silentBuf = ac.createBuffer(1, 1, 22050);
            const silentSrc = ac.createBufferSource();
            silentSrc.buffer = silentBuf;
            silentSrc.connect(ac.destination);
            if (typeof silentSrc.start === 'function') silentSrc.start(0);
            iosSilentUnlocked = true;
          } catch {}
        }
        return ac;
      } catch {
        return null;
      }
    }

    function updateAudioGains() {
      if (!ac || ac.state === 'closed') return;
      try {
        const now = ac.currentTime;
        const style = profile.settings.musicStyle || 'calm';

        if (sfxBus) {
          const sfxTarget = profile.settings.sfxEnabled ? (profile.settings.sfxVolume / 100) : 0;
          sfxBus.gain.setTargetAtTime(sfxTarget, now, 0.025);
        }

        if (musicBus) {
          const hidden = appBackgrounded || (typeof document !== 'undefined' && document.hidden);
          const rawVol = profile.settings.musicEnabled && !hidden ? (profile.settings.musicVolume / 100) : 0;
          const duckFactor = musicDucked ? 0.34 : 1.0;
          const styleGain = style === 'focus' ? 0.18 : style === 'cyber' ? 0.25 : 0.24;
          const musicTarget = rawVol * styleGain * duckFactor;
          musicBus.gain.setTargetAtTime(musicTarget, now, 0.09);
        }

        if (musicFilter) {
          let baseCutoff = style === 'cyber' ? 1280 : style === 'focus' ? 680 : 800;
          if (musicTension && !musicDucked) baseCutoff = style === 'cyber' ? 2100 : style === 'focus' ? 1050 : 1480;
          musicFilter.frequency.setTargetAtTime(baseCutoff, now, 0.4);
        }
      } catch {}
    }

    function cleanupNodesOnEnd(srcNode, ...extraNodes) {
      srcNode.onended = () => {
        try { srcNode.disconnect(); } catch {}
        for (let i = 0; i < extraNodes.length; i++) {
          try { extraNodes[i].disconnect(); } catch {}
        }
      };
    }

    function playAmbientPad(chord, durationSec, style) {
      if (!ac || ac.state !== 'running' || !musicFilter || !profile.settings.musicEnabled || document.hidden || appBackgrounded) return;
      try {
        const now = ac.currentTime;
        const dur = Math.max(0.2, durationSec);
        const voicing = style === 'focus'
          ? [chord[0], chord[2]]
          : [chord[0], chord[2], chord[3 + (musicBar % 2)]];
        for (let i = 0; i < voicing.length; i++) {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = style === 'focus' ? 'sine' : (i === 0 ? 'triangle' : 'sine');
          const detune = i === 0 ? 0 : (i === 1 ? -4 : 4);
          osc.frequency.setValueAtTime(voicing[i], now);
          osc.detune.setValueAtTime(detune, now);

          const peak = style === 'focus'
            ? (i === 0 ? 0.11 : 0.065)
            : (i === 0 ? 0.14 : 0.085);
          const attack = style === 'focus' ? 1.25 : 0.85;
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(peak, now + attack);
          g.gain.exponentialRampToValueAtTime(0.0001, now + dur + 0.65);

          osc.connect(g);
          g.connect(musicFilter);
          cleanupNodesOnEnd(osc, g);
          osc.start(now);
          osc.stop(now + dur + 0.72);
        }
      } catch {}
    }

    function playCyberBassPulse(rootFreq, durationSec) {
      if (!ac || ac.state !== 'running' || !musicFilter || !profile.settings.musicEnabled || document.hidden || appBackgrounded) return;
      try {
        const now = ac.currentTime;
        const dur = Math.max(0.08, durationSec);
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(Math.max(30, rootFreq * 0.5), now);

        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.095, now + 0.018);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.85);

        osc.connect(g);
        g.connect(musicFilter);
        cleanupNodesOnEnd(osc, g);
        osc.start(now);
        osc.stop(now + dur);
      } catch {}
    }

    function playAmbientArpNote(freq, style) {
      if (!ac || ac.state !== 'running' || !musicFilter || !profile.settings.musicEnabled || document.hidden || appBackgrounded) return;
      try {
        const now = ac.currentTime;
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = style === 'cyber' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(Math.max(40, freq * 2), now);

        const peak = style === 'cyber' ? 0.072 : style === 'focus' ? 0.048 : 0.065;
        const tail = style === 'cyber' ? 0.34 : style === 'focus' ? 0.95 : 0.68;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(peak, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + tail);

        osc.connect(g);
        g.connect(musicFilter);
        cleanupNodesOnEnd(osc, g);
        osc.start(now);
        osc.stop(now + tail + 0.05);
      } catch {}
    }

    function runMusicTick() {
      if (!ac || ac.state !== 'running' || appBackgrounded || document.hidden || !profile.settings.musicEnabled) return;
      const style = profile.settings.musicStyle || 'calm';
      const chord = CHORD_PROGRESSION[musicBar % CHORD_PROGRESSION.length];
      const stepInBar = musicStep % 8;

      if (stepInBar === 0) {
        playAmbientPad(chord, (currentStepMs * 8) / 1000, style);
      }

      if (style === 'cyber' && !musicDucked) {
        if (musicTension || stepInBar % 2 === 0) {
          playCyberBassPulse(chord[0], (currentStepMs * 1.15) / 1000);
        }
      }

      let activePatterns = ARP_PATTERNS;
      if (style === 'cyber') activePatterns = CYBER_ARP_PATTERNS;
      else if (style === 'focus') activePatterns = musicTension ? ARP_PATTERNS : FOCUS_ARP_PATTERNS;
      else if (musicTension) activePatterns = TENSION_ARP_PATTERNS;

      const pattern = activePatterns[Math.floor(musicBar / 2) % activePatterns.length];
      const toneIdx = pattern[stepInBar];
      if (toneIdx >= 0 && toneIdx < chord.length && !musicDucked) {
        playAmbientArpNote(chord[toneIdx], style);
      }

      musicStep++;
      if (musicStep % 8 === 0) musicBar++;
    }

    function getNoiseBuffer(ctxAudio) {
      if (noiseBuffer) return noiseBuffer;
      const len = Math.floor(ctxAudio.sampleRate * 0.4);
      const buf = ctxAudio.createBuffer(1, len, ctxAudio.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      noiseBuffer = buf;
      return buf;
    }

    function playTone(freq, endFreq, duration, type = 'sine', gainPeak = 0.09, delay = 0) {
      if (!profile.settings.sfxEnabled || profile.settings.sfxVolume <= 0 || appBackgrounded) return;
      const ctxAudio = ensureContext(true);
      if (!ctxAudio || !sfxBus || ctxAudio.state === 'closed') return;
      try {
        const dur = Math.max(0.015, Number(duration) || 0.05);
        const startF = Math.max(35, Number(freq) || 220);
        const targetF = Math.max(35, Number(endFreq) || startF);
        const peak = Math.max(0.001, Math.min(0.35, Number(gainPeak) || 0.08));
        const now = ctxAudio.currentTime + Math.max(0, Number(delay) || 0);
        const osc = ctxAudio.createOscillator();
        const gain = ctxAudio.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(startF, now);
        if (targetF !== startF) {
          osc.frequency.exponentialRampToValueAtTime(targetF, now + dur);
        }
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.01, dur * 0.35));
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(sfxBus);
        cleanupNodesOnEnd(osc, gain);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch {}
    }

    function playFilteredNoise(duration, startFreq, endFreq, qVal, gainPeak, delay = 0) {
      if (!profile.settings.sfxEnabled || profile.settings.sfxVolume <= 0 || appBackgrounded) return;
      const ctxAudio = ensureContext(true);
      if (!ctxAudio || !sfxBus || ctxAudio.state === 'closed') return;
      try {
        const dur = Math.max(0.015, Number(duration) || 0.05);
        const startF = Math.max(80, Number(startFreq) || 1200);
        const targetF = Math.max(80, Number(endFreq) || startF);
        const peak = Math.max(0.001, Math.min(0.35, Number(gainPeak) || 0.06));
        const now = ctxAudio.currentTime + Math.max(0, Number(delay) || 0);
        const src = ctxAudio.createBufferSource();
        src.buffer = getNoiseBuffer(ctxAudio);

        const filter = ctxAudio.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(startF, now);
        filter.frequency.exponentialRampToValueAtTime(targetF, now + dur);
        filter.Q.value = Math.max(0.5, Number(qVal) || 2);

        const gain = ctxAudio.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peak, now + Math.min(0.012, dur * 0.35));
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(sfxBus);
        cleanupNodesOnEnd(src, filter, gain);
        src.start(now);
        src.stop(now + dur + 0.02);
      } catch {}
    }

    return {
      unlock() {
        ensureContext(true);
        updateAudioGains();
      },
      // Ultra-cheap gesture recovery check: no-op in 1 condition if already running
      ensureAlive() {
        if (appBackgrounded || (typeof document !== 'undefined' && document.hidden)) return;
        if (ac && ac.state === 'running') {
          if (musicTimerId === null) startMusicScheduler();
          return;
        }
        ensureContext(true);
        updateAudioGains();
      },
      setMusicDucked(ducked) {
        musicDucked = Boolean(ducked);
        updateAudioGains();
      },
      setBackgrounded(isBg) {
        appBackgrounded = Boolean(isBg);
        updateAudioGains();
        if (appBackgrounded) {
          stopMusicScheduler();
          if (ac && ac.state === 'running') {
            ac.suspend().catch(() => {});
          }
        } else if (ac) {
          if (ac.state === 'suspended' || ac.state === 'interrupted') {
            ac.resume()
              .then(() => {
                updateAudioGains();
                startMusicScheduler();
              })
              .catch(() => {});
          } else if (ac.state === 'running') {
            startMusicScheduler();
          }
        }
      },
      setTension(isHigh) {
        if (musicTension === Boolean(isHigh)) return;
        musicTension = Boolean(isHigh);
        updateAudioGains();
      },
      setMusicStyle() {
        updateAudioGains();
        const nextMs = getTargetStepMs();
        if (ac && !appBackgrounded && nextMs !== currentStepMs) {
          startMusicScheduler();
        }
      },
      syncGains() {
        updateAudioGains();
      },
      buttonClick() {
        playTone(520, 680, 0.038, 'sine', 0.05);
        playFilteredNoise(0.025, 3200, 4400, 4.0, 0.025, 0);
      },
      pickup() {
        playTone(320, 510, 0.055, 'sine', 0.062);
        playFilteredNoise(0.028, 2200, 3600, 3.2, 0.03, 0);
      },
      place() {
        // Warm tactile snap + subtle low thump
        playTone(175, 88, 0.08, 'triangle', 0.115, 0);
        playTone(580, 430, 0.038, 'sine', 0.052, 0);
        playFilteredNoise(0.032, 1800, 1100, 2.2, 0.042, 0);
      },
      rotate() {
        playTone(520, 780, 0.06, 'triangle', 0.072, 0);
        playTone(880, 1080, 0.042, 'sine', 0.045, 0.028);
      },
      holdSwap() {
        playTone(300, 460, 0.07, 'sine', 0.07, 0);
        playTone(460, 380, 0.06, 'triangle', 0.05, 0.038);
      },
      fuseCrack() {
        playFilteredNoise(0.095, 2800, 5400, 4.0, 0.095, 0);
        playTone(1080, 680, 0.08, 'triangle', 0.085, 0);
        playTone(1620, 1220, 0.06, 'sine', 0.055, 0.022);
      },
      overheatBuzz() {
        playTone(155, 95, 0.24, 'sawtooth', 0.09, 0);
        playTone(130, 82, 0.24, 'square', 0.055, 0.08);
      },
      laserSweep() {
        playFilteredNoise(0.24, 3400, 950, 2.8, 0.105, 0);
        playTone(1320, 440, 0.22, 'sawtooth', 0.06, 0);
        playTone(880, 1760, 0.2, 'sine', 0.08, 0.035);
      },
      socketShift() {
        playTone(280, 420, 0.055, 'triangle', 0.06, 0);
        playTone(420, 340, 0.05, 'sine', 0.045, 0.04);
      },
      chargedZap() {
        playFilteredNoise(0.11, 2400, 5200, 3.4, 0.085, 0);
        playTone(660, 1320, 0.09, 'triangle', 0.08, 0);
      },
      overloadStart() {
        playTone(523.25, 659.25, 0.14, 'triangle', 0.085, 0);
        playTone(659.25, 783.99, 0.16, 'triangle', 0.09, 0.055);
        playTone(1046.5, 1318.5, 0.28, 'sine', 0.1, 0.11);
      },
      undo() {
        playTone(460, 260, 0.12, 'triangle', 0.085, 0);
        playTone(320, 520, 0.09, 'sine', 0.06, 0.07);
      },
      invalid() { playTone(175, 120, 0.08, 'sine', 0.048); },
      lineClear(combo = 1, multiCount = 1) {
        const ratio = pentatonicComboRatio(combo);
        const root = 440 * ratio;
        const isMulti = multiCount >= 2;
        // Layer 1: Punchy low-end sub thump (deeper on Cross/Multi-Clear)
        playTone(isMulti ? 135 : 155, isMulti ? 46 : 58, isMulti ? 0.15 : 0.11, 'sine', isMulti ? 0.145 : 0.115, 0);
        // Layer 2: Crisp subtle snap transient
        playFilteredNoise(0.055, 2600, 4600, 2.8, isMulti ? 0.07 : 0.05, 0);
        // Layer 3: Sparkling pentatonic harmonic chime
        playTone(root, root * 1.02, 0.18, 'triangle', 0.092, 0.01);
        playTone(root * 1.25, root * 1.5, 0.24, 'sine', 0.088, 0.05);
        // Wide dual-note shimmer on Multi-Clear / Cross Clear
        if (isMulti) {
          playTone(root * 1.5, root * 1.5, 0.28, 'triangle', 0.08, 0.075);
          playTone(root * 2.0, root * 2.0, 0.3, 'sine', 0.07, 0.11);
        }
        // Extra harmonic fifth at x4 and sparkle shimmer at x5+
        if (combo >= 4) {
          playTone(root * 1.5, root * 1.5, 0.26, 'sine', 0.065, 0.095);
        }
        if (combo >= 5) {
          playTone(root * 1.25, root * 2.0, 0.32, 'sine', 0.055, 0.13);
        }
      },
      circuitZap() {
        // Crisp electric arc crackle + rising energetic sweep
        playFilteredNoise(0.28, 1800, 4600, 3.4, 0.11, 0);
        playFilteredNoise(0.14, 3800, 6200, 4.2, 0.065, 0.09);
        playTone(210, 820, 0.27, 'sawtooth', 0.052, 0);
        playTone(420, 1260, 0.25, 'triangle', 0.042, 0.04);
      },
      circuitBurst(combo = 1) {
        const ratio = pentatonicComboRatio(combo);
        const base = 523.25 * ratio;
        // Punchy low impact + rising bright major synth chord
        playTone(130, 52, 0.17, 'sine', 0.13, 0);
        playTone(base, base, 0.24, 'triangle', 0.095, 0);
        playTone(base * 1.25, base * 1.25, 0.26, 'triangle', 0.092, 0.042);
        playTone(base * 1.5, base * 1.5, 0.32, 'sine', 0.098, 0.085);
        if (combo >= 4) {
          playTone(base * 2.0, base * 2.0, 0.34, 'sine', 0.068, 0.125);
        }
      },
      colorSurge(combo = 1) {
        const ratio = pentatonicComboRatio(combo);
        const base = 587.33 * ratio;
        playTone(140, 58, 0.16, 'sine', 0.12, 0);
        playTone(base, base, 0.22, 'triangle', 0.085, 0);
        playTone(base * 1.25, base * 1.25, 0.26, 'sine', 0.085, 0.04);
        playTone(base * 1.5, base * 1.5, 0.28, 'triangle', 0.09, 0.08);
        playTone(base * 2.0, base * 2.04, 0.36, 'sine', 0.09, 0.12);
      },
      goldenSpark(combo = 1) {
        const ratio = Math.min(1.5, pentatonicComboRatio(combo));
        const base = 659.25 * ratio;
        playTone(145, 58, 0.15, 'sine', 0.11, 0);
        playTone(base, base, 0.18, 'sine', 0.088, 0);
        playTone(base * 1.25, base * 1.25, 0.2, 'sine', 0.088, 0.048);
        playTone(base * 1.5, base * 1.5, 0.24, 'triangle', 0.09, 0.096);
        playTone(base * 2.0, base * 2.06, 0.34, 'sine', 0.095, 0.145);
      },
      empTarget() {
        playTone(580, 880, 0.08, 'sine', 0.068, 0);
        playTone(880, 1160, 0.07, 'triangle', 0.05, 0.06);
      },
      empDetonate() {
        playTone(165, 38, 0.34, 'sawtooth', 0.12, 0);
        playTone(95, 36, 0.38, 'sine', 0.13, 0);
        playFilteredNoise(0.34, 2400, 320, 1.8, 0.12, 0.01);
        playTone(620, 220, 0.22, 'triangle', 0.07, 0.05);
      },
      stageUp() {
        playTone(523.25, 523.25, 0.14, 'triangle', 0.08, 0);
        playTone(659.25, 659.25, 0.14, 'triangle', 0.085, 0.08);
        playTone(783.99, 1046.5, 0.28, 'sine', 0.095, 0.16);
      },
      newBest() {
        playTone(587.33, 587.33, 0.14, 'triangle', 0.085, 0);
        playTone(739.99, 739.99, 0.14, 'triangle', 0.085, 0.07);
        playTone(880.0, 880.0, 0.16, 'triangle', 0.09, 0.14);
        playTone(1174.66, 1174.66, 0.34, 'sine', 0.1, 0.21);
      },
      gameOver() {
        playTone(349.23, 293.66, 0.2, 'triangle', 0.085, 0);
        playTone(293.66, 220.0, 0.24, 'triangle', 0.085, 0.15);
        playTone(220.0, 164.81, 0.36, 'sine', 0.08, 0.31);
      },
      rushTick(isUrgent = false) {
        if (isUrgent) {
          playTone(980, 740, 0.048, 'triangle', 0.068, 0);
          playTone(1460, 1180, 0.032, 'sine', 0.042, 0.035);
        } else {
          playTone(760, 580, 0.04, 'sine', 0.042, 0);
        }
      },
    };
  })();

  // =========================================================================
  // DOM Elements
  // =========================================================================
  const appEl = document.getElementById('app');
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d', { alpha: true });

  const hudEl = document.querySelector('.hud');
  const hudLeftEl = hudEl ? hudEl.querySelector('.hud-left') : null;
  const hudActionsEl = hudEl ? hudEl.querySelector('.hud-actions') : null;
  const scoreEl = document.getElementById('scoreValue');
  const scoreDeltaBadge = document.getElementById('scoreDeltaBadge');
  const heroNewBestBadge = document.getElementById('heroNewBestBadge');
  const comboHudBadge = document.getElementById('comboHudBadge');
  const comboHudValue = document.getElementById('comboHudValue');
  const rushTimerPill = document.getElementById('rushTimerPill');
  const rushTimerValue = document.getElementById('rushTimerValue');
  const dailyMovesPill = document.getElementById('dailyMovesPill');
  const dailyMovesValue = document.getElementById('dailyMovesValue');
  const levelMovesPill = document.getElementById('levelMovesPill');
  const levelMovesValue = document.getElementById('levelMovesValue');
  const bestPillEl = document.getElementById('bestPill');
  const bestScoreEl = document.getElementById('bestScoreValue');
  const zenModePill = document.getElementById('zenModePill');
  const challengeTargetPill = document.getElementById('challengeTargetPill');
  const challengeTargetValue = document.getElementById('challengeTargetValue');
  const openChallengeBtn = document.getElementById('openChallengeBtn');
  const gameOverChallengeBtn = document.getElementById('gameOverChallengeBtn');
  const challengeOverlay = document.getElementById('challengeOverlay');
  const closeChallengeBtn = document.getElementById('closeChallengeBtn');
  const challengeCodeInput = document.getElementById('challengeCodeInput');
  const challengePreviewPill = document.getElementById('challengePreviewPill');
  const startChallengeBtn = document.getElementById('startChallengeBtn');
  const generatedChallengeCode = document.getElementById('generatedChallengeCode');
  const copyCreatedChallengeBtn = document.getElementById('copyCreatedChallengeBtn');
  const rateOverlay = document.getElementById('rateOverlay');
  const rateNowBtn = document.getElementById('rateNowBtn');
  const rateDismissBtn = document.getElementById('rateDismissBtn');
  const stageBadgeEl = document.getElementById('stageBadge');
  const overloadBadgeEl = document.getElementById('overloadBadge');
  const levelObjStrip = document.getElementById('levelObjStrip');
  const levelTitleHeader = document.getElementById('levelTitleHeader');
  const levelObjChips = document.getElementById('levelObjChips');
  const ftueBanner = document.getElementById('ftueBanner');
  const ftueText = document.getElementById('ftueText');
  const ftueSkipBtn = document.getElementById('ftueSkipBtn');
  const ftueDots = ftueBanner ? Array.from(ftueBanner.querySelectorAll('.ftue-dot')) : [];
  const firstSeenTipEl = document.getElementById('firstSeenTip');
  const firstSeenTipIcon = document.getElementById('firstSeenTipIcon');
  const firstSeenTipTitle = document.getElementById('firstSeenTipTitle');
  const firstSeenTipBody = document.getElementById('firstSeenTipBody');
  const firstSeenTipClose = document.getElementById('firstSeenTipClose');
  const rotatePickerBar = document.getElementById('rotatePickerBar');
  const rotCcwBtn = document.getElementById('rotCcwBtn');
  const rotCwBtn = document.getElementById('rotCwBtn');
  const rotAngleLabel = document.getElementById('rotAngleLabel');
  const rotConfirmBtn = document.getElementById('rotConfirmBtn');
  const rotCancelBtn = document.getElementById('rotCancelBtn');
  const voltageStripEl = document.getElementById('voltageStrip');
  const voltageToolsEl = document.getElementById('voltageTools');
  const mobileToolDockEl = document.getElementById('mobileToolDock');
  const voltagePctEl = document.getElementById('voltagePct');
  const voltageTrackEl = document.getElementById('voltageTrack');
  const voltageCellsEl = document.getElementById('voltageCells');
  const voltageFillEl = document.getElementById('voltageFill');
  const voltageTicksEl = document.getElementById('voltageTicks');
  const hintBtn = document.getElementById('hintBtn');
  const hintCountBadge = document.getElementById('hintCountBadge');
  const rotateBtn = document.getElementById('rotateBtn');
  const rotateCountBadge = document.getElementById('rotateCountBadge');
  const undoBtn = document.getElementById('undoBtn');
  const empBtn = document.getElementById('empBtn');
  const empBtnLabel = document.getElementById('empBtnLabel');
  const empCountBadge = document.getElementById('empCountBadge');

  const muteBtn = document.getElementById('muteBtn');
  const iconSoundOn = muteBtn.querySelector('.icon-sound-on');
  const iconSoundOff = muteBtn.querySelector('.icon-sound-off');
  const pauseBtn = document.getElementById('pauseBtn');

  // Start Screen
  const startOverlay = document.getElementById('startOverlay');
  const menuBgCanvas = document.getElementById('menuBgCanvas');
  const startBestValue = document.getElementById('startBestValue');
  const startStreakValue = document.getElementById('startStreakValue');
  const modeClassicBtn = document.getElementById('modeClassicBtn');
  const classicGridChip = document.getElementById('classicGridChip');
  const modeRushBtn = document.getElementById('modeRushBtn');
  const rushDurationChip = document.getElementById('rushDurationChip');
  const modeDailyBtn = document.getElementById('modeDailyBtn');
  const dailyStatusChip = document.getElementById('dailyStatusChip');
  const dailySolvedBadge = document.getElementById('dailySolvedBadge');
  const modeLevelsBtn = document.getElementById('modeLevelsBtn');
  const levelsProgressBadge = document.getElementById('levelsProgressBadge');
  const modeZenBtn = document.getElementById('modeZenBtn');
  const zenGridChip = document.getElementById('zenGridChip');
  const homeConfigPopover = document.getElementById('homeConfigPopover');
  const homeConfigTitle = document.getElementById('homeConfigTitle');
  const closeHomeConfigBtn = document.getElementById('closeHomeConfigBtn');
  const gridPickerWrap = document.getElementById('gridPickerWrap');
  const rushDurationSection = document.getElementById('rushDurationSection');
  const rushPresetRow = document.getElementById('rushPresetRow');
  const gridSizeSection = document.getElementById('gridSizeSection');
  const gridPresetRow = document.getElementById('gridPresetRow');
  const levelsContextPill = document.getElementById('levelsContextPill');
  const levelsContextText = document.getElementById('levelsContextText');
  const dailyContextPill = document.getElementById('dailyContextPill');
  const dailyContextText = document.getElementById('dailyContextText');
  const dailyContextDay = document.getElementById('dailyContextDay');
  const resumeRunBtn = document.getElementById('resumeRunBtn');
  const resumeRunSub = document.getElementById('resumeRunSub');
  const playBtn = document.getElementById('playBtn');
  const playBtnLabel = document.getElementById('playBtnLabel');
  const startThemesBtn = document.getElementById('startThemesBtn');
  const startBadgesBtn = document.getElementById('startBadgesBtn');
  const startGuideBtn = document.getElementById('startGuideBtn');
  const startSettingsBtn = document.getElementById('startSettingsBtn');
  const startSoundBtn = document.getElementById('startSoundBtn');
  const startSoundOn = startSoundBtn.querySelector('.start-sound-on');
  const startSoundOff = startSoundBtn.querySelector('.start-sound-off');
  const startSoundLabel = document.getElementById('startSoundLabel');

  // Pause Menu
  const pauseOverlay = document.getElementById('pauseOverlay');
  const pauseModeLabel = document.getElementById('pauseModeLabel');
  const resumeBtn = document.getElementById('resumeBtn');
  const pauseClearBoardBtn = document.getElementById('pauseClearBoardBtn');
  const pauseGuideBtn = document.getElementById('pauseGuideBtn');
  const pauseThemesBtn = document.getElementById('pauseThemesBtn');
  const pauseSettingsBtn = document.getElementById('pauseSettingsBtn');
  const pauseRestartBtn = document.getElementById('pauseRestartBtn');
  const pauseHomeBtn = document.getElementById('pauseHomeBtn');

  // Customize Modal (Themes & Skins)
  const themesOverlay = document.getElementById('themesOverlay');
  const closeThemesBtn = document.getElementById('closeThemesBtn');
  const tabThemesBtn = document.getElementById('tabThemesBtn');
  const tabSkinsBtn = document.getElementById('tabSkinsBtn');
  const themeGrid = document.getElementById('themeGrid');
  const skinGrid = document.getElementById('skinGrid');

  // Settings Modal (Dual Audio Controls)
  const settingsOverlay = document.getElementById('settingsOverlay');
  const closeSettingsBtn = document.getElementById('closeSettingsBtn');
  const langTrBtn = document.getElementById('langTrBtn');
  const langEnBtn = document.getElementById('langEnBtn');
  const setMusicToggle = document.getElementById('setMusicToggle');
  const musicVolSlider = document.getElementById('musicVolSlider');
  const musicVolVal = document.getElementById('musicVolVal');
  const musicStyleCalmBtn = document.getElementById('musicStyleCalmBtn');
  const musicStyleCyberBtn = document.getElementById('musicStyleCyberBtn');
  const musicStyleFocusBtn = document.getElementById('musicStyleFocusBtn');
  const setSfxToggle = document.getElementById('setSfxToggle');
  const sfxVolSlider = document.getElementById('sfxVolSlider');
  const sfxVolVal = document.getElementById('sfxVolVal');
  const touchOffsetSlider = document.getElementById('touchOffsetSlider');
  const touchOffsetVal = document.getElementById('touchOffsetVal');
  const setHapticsToggle = document.getElementById('setHapticsToggle');
  const setShakeToggle = document.getElementById('setShakeToggle');
  const setBgAnimToggle = document.getElementById('setBgAnimToggle');
  const gfxHighBtn = document.getElementById('gfxHighBtn');
  const gfxPerfBtn = document.getElementById('gfxPerfBtn');
  const setColorblindToggle = document.getElementById('setColorblindToggle');
  const setReducedMotionToggle = document.getElementById('setReducedMotionToggle');

  // Redesigned Statistics & Badges Modal
  const badgesOverlay = document.getElementById('badgesOverlay');
  const closeBadgesBtn = document.getElementById('closeBadgesBtn');
  const tabStatsBtn = document.getElementById('tabStatsBtn');
  const tabBadgesBtn = document.getElementById('tabBadgesBtn');
  const statsCardsGrid = document.getElementById('statsCardsGrid');
  const badgesList = document.getElementById('badgesList');

  // Game Over Overlay
  const gameOverOverlay = document.getElementById('gameOverOverlay');
  const gameOverSubtitle = document.getElementById('gameOverSubtitle');
  const finalScoreEl = document.getElementById('finalScoreValue');
  const finalBestEl = document.getElementById('finalBestValue');
  const gameOverBreakdown = document.getElementById('gameOverBreakdown');
  const goBreakBase = document.getElementById('goBreakBase');
  const goBreakCircuit = document.getElementById('goBreakCircuit');
  const goBreakCombo = document.getElementById('goBreakCombo');
  const levelWinBreakdown = document.getElementById('levelWinBreakdown');
  const lvlBreakBase = document.getElementById('lvlBreakBase');
  const lvlBreakCircuit = document.getElementById('lvlBreakCircuit');
  const lvlBreakCombo = document.getElementById('lvlBreakCombo');
  const newBestBadge = document.getElementById('newBestBadge');
  const reviveBtn = document.getElementById('reviveBtn');
  const reviveBtnLabel = document.getElementById('reviveBtnLabel');
  const playAgainBtn = document.getElementById('playAgainBtn');
  const playAgainBtnLabel = document.getElementById('playAgainBtnLabel');
  const gameOverShareCardBtn = document.getElementById('gameOverShareCardBtn');
  const gameOverHomeBtn = document.getElementById('gameOverHomeBtn');

  // Daily Complete Overlay & Toast Banner
  const dailyCompleteOverlay = document.getElementById('dailyCompleteOverlay');
  const dailyCompleteBadge = document.getElementById('dailyCompleteBadge');
  const dailyCompleteSubtitle = document.getElementById('dailyCompleteSubtitle');
  const dailyFinalMovesValue = document.getElementById('dailyFinalMovesValue');
  const dailyBestMovesValue = document.getElementById('dailyBestMovesValue');
  const dailyShareTextBtn = document.getElementById('dailyShareTextBtn');
  const dailyShareCardBtn = document.getElementById('dailyShareCardBtn');
  const dailyReplayBtn = document.getElementById('dailyReplayBtn');
  const dailyHomeBtn = document.getElementById('dailyHomeBtn');
  const toastBanner = document.getElementById('toastBanner');

  // Visual Guide / Tile Glossary Modal
  const guideOverlay = document.getElementById('guideOverlay');
  const closeGuideBtn = document.getElementById('closeGuideBtn');
  const replayTutorialBtn = document.getElementById('replayTutorialBtn');
  const guideBasicsList = document.getElementById('guideBasicsList');
  const glossaryGrid = document.getElementById('glossaryGrid');

  // Adventure / Levels Modals
  const levelSelectOverlay = document.getElementById('levelSelectOverlay');
  const closeLevelSelectBtn = document.getElementById('closeLevelSelectBtn');
  const totalStarsBadge = document.getElementById('totalStarsBadge');
  const chapterTabsRow = document.getElementById('chapterTabsRow');
  const chapterDescBar = document.getElementById('chapterDescBar');
  const levelGridEl = document.getElementById('levelGrid');

  const levelCompleteOverlay = document.getElementById('levelCompleteOverlay');
  const levelCompleteBadge = document.getElementById('levelCompleteBadge');
  const levelCompleteStars = document.getElementById('levelCompleteStars');
  const levelFinalScoreValue = document.getElementById('levelFinalScoreValue');
  const levelRemainingMovesValue = document.getElementById('levelRemainingMovesValue');
  const nextLevelBtn = document.getElementById('nextLevelBtn');
  const levelCompleteReplayBtn = document.getElementById('levelCompleteReplayBtn');
  const levelCompleteMapBtn = document.getElementById('levelCompleteMapBtn');

  const levelFailedOverlay = document.getElementById('levelFailedOverlay');
  const levelFailedBadge = document.getElementById('levelFailedBadge');
  const levelFailedSubtitle = document.getElementById('levelFailedSubtitle');
  const levelFailedObjs = document.getElementById('levelFailedObjs');
  const levelRetryBtn = document.getElementById('levelRetryBtn');
  const levelFailedMapBtn = document.getElementById('levelFailedMapBtn');
  const levelFailedHomeBtn = document.getElementById('levelFailedHomeBtn');

  const metaThemeColor = document.querySelector('meta[name="theme-color"]');

  // =========================================================================
  // Game State (Fully Dynamic gridRows x gridCols)
  // =========================================================================
  let pieceIdCounter = 1;
  let activeSubModalReturnTo = null;
  let activeCustomizeTab = 'themes';
  let activeStatsTab = 'stats';
  let priorQuickMuteState = { music: true, sfx: true };

  const initialPreset = GRID_PRESETS[profile.selectedGrid] || GRID_PRESETS['8x8'];

  const state = {
    screen: 'start',
    mode: profile.selectedMode,
    gridPreset: initialPreset.id,
    gridRows: initialPreset.rows,
    gridCols: initialPreset.cols,

    rushDuration: normalizeRushDuration(profile.selectedRushDuration),
    rushTimeLeft: normalizeRushDuration(profile.selectedRushDuration),
    rushElapsed: 0,
    lastRushTickSec: 21,
    lastTimerDisplaySec: normalizeRushDuration(profile.selectedRushDuration),
    gameOverReason: 'moves',

    grid: createEmptyGrid(initialPreset.rows, initialPreset.cols),
    tray: [null, null, null],
    prevTrayKeys: [],
    prev2TrayKeys: [],
    holdPiece: null,
    holdSwappedThisTurn: false,
    trayRefillCount: 0,

    inputTerm: { side: 'left', index: 3, visualIndex: 3, role: 'input', isGolden: false },
    outputTerms: [{ side: 'right', index: 4, visualIndex: 4, role: 'output', isGolden: false }],
    energizedEdges: [],
    energizedTermIds: new Set(),
    energizedNearGoal: false,
    energizedMaxDist: 0,

    score: 0,
    displayScore: 0,
    scoreAnimFrom: 0,
    scoreAnimTime: 0.25,
    scoreAnimDuration: 0.25,
    lastDisplayedInt: 0,
    initialBestScore: 0,
    surpassedBestThisRun: false,
    runCircuits: 0,
    runCircuitScore: 0,
    runOverloads: 0,
    runGoldenChips: 0,
    runUsedEmp: false,
    stage: 1,
    stageProgress: 0, // Circuit Clears toward next stage / EMP charge
    empCharges: 0,    // Stackable EMP count (0..MAX_EMP)
    empTargeting: false,
    empHoverCell: null,
    rotateTokens: START_ROTATE_TOKENS,
    rotateMode: false,
    rotateSelectedSlot: null,
    rotatePreviewTurns: 1,
    rotatePreviewPiece: null,
    activeHint: null, // { slotRef, r, c, piece, reason }
    hintRefilling: false,
    hintFocusBoost: 0,
    queuedHintTap: false,
    isLowSpace: false,
    musicTension: false,
    reviveUsed: false,
    undoUsed: false,
    undoSnapshot: null,
    combo: 0,
    maxComboThisRun: 0,
    movesThisRun: 0,
    movesSinceLastCircuit: 99,
    overloadMoves: 0,
    overloadJustTriggered: false,
    shiftCountdown: SHIFT_SOCKET_MOVES,
    shiftDir: 1,
    recordNudgeShown: false,
    dailyDateKey: '',
    dailyRng: null,
    runSeed: 0,
    runRng: null,
    challenge: null, // { code, mode, gridPreset, rushDuration, seed, target, beaten }

    // Adventure / Levels State (100 Escalating Levels)
    levelNum: profile.adventure.selectedLevel || 1,
    levelConfig: null,
    levelMovesLeft: 20,
    levelProgress: {
      circuits: 0,
      lines: 0,
      fusesBroken: 0,
      goldenChips: 0,
      diodes: 0,
      overheatsDefused: 0,
      crossClears: 0,
      score: 0,
    },
    levelOutcome: null, // 'complete' | 'failed' | null

    isPaused: false,
    isGameOver: false,
    drag: null,
    returning: [],
    lightningBolts: [],
    laserBeams: [],
    eventBanner: null,
    eventQueue: [],
    pendingCircuitClear: null,
    hitStopTimer: 0,
    shakeTime: 0,
    shakeDuration: 0.25,
    shakeMagnitude: 0,
    shakeDirX: 0,
    shakeDirY: 0,
    boardPulseAccent: 0,
    boardPulseGold: 0,
    time: 0,
  };

  // =========================================================================
  // Zero-GC Pre-Allocated Effect Object Pools (ZERO per-frame alloc / splice!)
  // =========================================================================
  const particlePool = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    x: 0, y: 0, vx: 0, vy: 0,
    size: 4, color: '#ffffff', sparkType: 'rounded',
    rot: 0, vrot: 0, life: 0, duration: 0.35, gravity: 320,
  }));
  let particleCursor = 0;

  const floatingTextPool = Array.from({ length: MAX_FLOATING_TEXTS }, () => ({
    active: false,
    x: 0, y: 0, text: '', color: '#ffffff', fontSize: 17, life: 0, duration: 0.68,
  }));
  let floatingTextCursor = 0;

  const shockwavePool = Array.from({ length: MAX_SHOCKWAVES }, () => ({
    active: false,
    x: 0, y: 0, maxRadius: 48, isGold: false, life: 0, duration: 0.44,
  }));
  let shockwaveCursor = 0;

  const clearingCellPool = Array.from({ length: MAX_CLEARING_CELLS }, () => ({
    active: false,
    r: 0, c: 0, color: JEWEL_PALETTE[0], isCircuit: false, isGold: false, life: 0, duration: 0.25,
  }));
  let clearingCellCursor = 0;

  const lineFlashPool = Array.from({ length: MAX_LINE_FLASHES }, () => ({
    active: false,
    type: 'row', index: 0, life: 0, duration: 0.32,
  }));
  let lineFlashCursor = 0;

  const bgPulsePool = Array.from({ length: MAX_BG_PULSES }, () => ({
    active: false,
    traceIdx: 0, progress: 0, speed: 0.11, dir: 1,
  }));

  // Zero-GC Pre-Allocated Reactive Motherboard Energy Wave Pool (max 32 concurrent outward waves)
  const pcbWavePool = Array.from({ length: MAX_PCB_WAVES }, () => ({
    active: false,
    traceIdx: 0,
    progress: 0,
    speed: 1.8,
    tailLen: 0.24,
    tone: 'primary', // 'primary' | 'secondary' | 'gold'
    width: 2.2,
    alpha: 0.9,
  }));
  let pcbWaveCursor = 0;
  let overloadWaveTimer = 0;

  function acquirePcbWave() {
    for (let i = 0; i < MAX_PCB_WAVES; i++) {
      const idx = (pcbWaveCursor + i) % MAX_PCB_WAVES;
      if (!pcbWavePool[idx].active) {
        pcbWaveCursor = (idx + 1) % MAX_PCB_WAVES;
        pcbWavePool[idx].active = true;
        return pcbWavePool[idx];
      }
    }
    const slot = pcbWavePool[pcbWaveCursor];
    pcbWaveCursor = (pcbWaveCursor + 1) % MAX_PCB_WAVES;
    slot.active = true;
    return slot;
  }

  function clearReactivePcbWaves() {
    for (let i = 0; i < MAX_PCB_WAVES; i++) pcbWavePool[i].active = false;
    pcbWaveCursor = 0;
    overloadWaveTimer = 0;
    if (layout.pcbTraces) {
      for (let i = 0; i < layout.pcbTraces.length; i++) layout.pcbTraces[i].nodeGlow = 0;
    }
  }

  // Zero-GC pool for ~220ms "Power Snap" surge animations on newly energized cells
  const MAX_POWER_SNAPS = 24;
  const powerSnapPool = Array.from({ length: MAX_POWER_SNAPS }, () => ({
    active: false,
    r: 0,
    c: 0,
    delay: 0,
    life: 0,
    duration: 0.22,
  }));
  let powerSnapCursor = 0;

  function spawnPowerSnap(r, c, delay = 0) {
    if (profile.settings.reducedMotion) return;
    let slot = null;
    for (let i = 0; i < MAX_POWER_SNAPS; i++) {
      const idx = (powerSnapCursor + i) % MAX_POWER_SNAPS;
      if (!powerSnapPool[idx].active) {
        powerSnapCursor = (idx + 1) % MAX_POWER_SNAPS;
        slot = powerSnapPool[idx];
        break;
      }
    }
    if (!slot) {
      slot = powerSnapPool[powerSnapCursor];
      powerSnapCursor = (powerSnapCursor + 1) % MAX_POWER_SNAPS;
    }
    slot.active = true;
    slot.r = r;
    slot.c = c;
    slot.delay = delay;
    slot.life = 0;
    slot.duration = 0.22;
  }

  function clearPowerSnaps() {
    for (let i = 0; i < MAX_POWER_SNAPS; i++) powerSnapPool[i].active = false;
    powerSnapCursor = 0;
  }

  function isPerfGraphics() {
    return profile.settings.graphicsQuality === 'perf';
  }

  function getEffectiveDpr() {
    return isPerfGraphics() ? 1.0 : Math.min(window.devicePixelRatio || 1, MAX_DPR);
  }

  function isBgAnimationActive() {
    return Boolean(profile.settings.bgAnimation) && !profile.settings.reducedMotion && !isPerfGraphics();
  }

  function acquireParticle() {
    const cap = isPerfGraphics() ? 16 : MAX_PARTICLES;
    if (particleCursor >= cap) particleCursor = 0;
    for (let i = 0; i < cap; i++) {
      const idx = (particleCursor + i) % cap;
      if (!particlePool[idx].active) {
        particleCursor = (idx + 1) % cap;
        particlePool[idx].active = true;
        return particlePool[idx];
      }
    }
    const slot = particlePool[particleCursor];
    particleCursor = (particleCursor + 1) % cap;
    slot.active = true;
    return slot;
  }

  function acquireFloatingText() {
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      const idx = (floatingTextCursor + i) % MAX_FLOATING_TEXTS;
      if (!floatingTextPool[idx].active) {
        floatingTextCursor = (idx + 1) % MAX_FLOATING_TEXTS;
        floatingTextPool[idx].active = true;
        return floatingTextPool[idx];
      }
    }
    const slot = floatingTextPool[floatingTextCursor];
    floatingTextCursor = (floatingTextCursor + 1) % MAX_FLOATING_TEXTS;
    slot.active = true;
    return slot;
  }

  function spawnShockwave(x, y, maxRadius, isGold, duration = 0.44) {
    let slot = null;
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const idx = (shockwaveCursor + i) % MAX_SHOCKWAVES;
      if (!shockwavePool[idx].active) {
        shockwaveCursor = (idx + 1) % MAX_SHOCKWAVES;
        slot = shockwavePool[idx];
        break;
      }
    }
    if (!slot) {
      slot = shockwavePool[shockwaveCursor];
      shockwaveCursor = (shockwaveCursor + 1) % MAX_SHOCKWAVES;
    }
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.maxRadius = maxRadius;
    slot.isGold = Boolean(isGold);
    slot.life = 0;
    slot.duration = duration;
  }

  function spawnClearingCell(r, c, color, isCircuit, isGold, duration = 0.25) {
    let slot = null;
    for (let i = 0; i < MAX_CLEARING_CELLS; i++) {
      const idx = (clearingCellCursor + i) % MAX_CLEARING_CELLS;
      if (!clearingCellPool[idx].active) {
        clearingCellCursor = (idx + 1) % MAX_CLEARING_CELLS;
        slot = clearingCellPool[idx];
        break;
      }
    }
    if (!slot) {
      slot = clearingCellPool[clearingCellCursor];
      clearingCellCursor = (clearingCellCursor + 1) % MAX_CLEARING_CELLS;
    }
    slot.active = true;
    slot.r = r;
    slot.c = c;
    slot.color = color || JEWEL_PALETTE[0];
    slot.isCircuit = Boolean(isCircuit);
    slot.isGold = Boolean(isGold);
    slot.life = 0;
    slot.duration = duration;
  }

  function spawnLineFlash(type, index, duration = 0.32) {
    if (profile.settings.reducedMotion) return;
    let slot = null;
    for (let i = 0; i < MAX_LINE_FLASHES; i++) {
      const idx = (lineFlashCursor + i) % MAX_LINE_FLASHES;
      if (!lineFlashPool[idx].active) {
        lineFlashCursor = (idx + 1) % MAX_LINE_FLASHES;
        slot = lineFlashPool[idx];
        break;
      }
    }
    if (!slot) {
      slot = lineFlashPool[lineFlashCursor];
      lineFlashCursor = (lineFlashCursor + 1) % MAX_LINE_FLASHES;
    }
    slot.active = true;
    slot.type = type;
    slot.index = index;
    slot.life = 0;
    slot.duration = duration;
  }

  function clearAllEffectPools() {
    for (let i = 0; i < MAX_PARTICLES; i++) particlePool[i].active = false;
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) floatingTextPool[i].active = false;
    for (let i = 0; i < MAX_SHOCKWAVES; i++) shockwavePool[i].active = false;
    for (let i = 0; i < MAX_CLEARING_CELLS; i++) clearingCellPool[i].active = false;
    for (let i = 0; i < MAX_LINE_FLASHES; i++) lineFlashPool[i].active = false;
    particleCursor = 0;
    floatingTextCursor = 0;
    shockwaveCursor = 0;
    clearingCellCursor = 0;
    lineFlashCursor = 0;
    if (typeof activeCellSprings !== 'undefined') activeCellSprings.clear();
    if (typeof clearReactivePcbWaves === 'function') clearReactivePcbWaves();
    if (typeof clearPowerSnaps === 'function') clearPowerSnaps();
  }

  // Layout metrics (supports arbitrary rectangular boardW x boardH)
  const layout = {
    width: 0,
    height: 0,
    dpr: 1,
    cachedRows: 0,
    cachedCols: 0,
    cellSize: 40,
    boardX: 0,
    boardY: 0,
    boardW: 320,
    boardH: 320,
    boardPad: 8,
    termRadius: 12,
    trayX: 0,
    trayY: 0,
    trayW: 320,
    trayH: 100,
    isSideTray: false,
    trayCellSize: 18,
    slotRects: [],
    holdRect: null,
    tracePaths: [],
    pcbTraces: [],
    voltageNodes: [],
  };

  // =========================================================================
  // Offscreen Render Caches (Rebuilt ONLY on grid/theme/skin/colorblind/resize)
  // =========================================================================
  const cache = {
    staticScene: null,
    boardTiles: new Map(),
    trayTiles: new Map(),
    energizedOverlay: null,
    fuseLockedOverlay: null,
    fuseCrackedOverlay: null,
    insulatorTile: null,
    overheatOverlay: null,
    diodeHOverlay: null,
    diodeVOverlay: null,
    diodeHTray: null,
    diodeVTray: null,
    chargedCoreBoard: null,
    chargedCoreTray: null,
    goldenChipBoard: null,
    goldenChipTray: null,
    accentHalo: null,
    targetHalo: null,
    goldHalo: null,
    haloSize: 0,
    inputSocket: null,
    accentSocket: null,
    targetLitSocket: null,
    goldSocket: null,
    goldLitSocket: null,
    socketSize: 0,
    accentParticle: null,
    goldParticle: null,
  };

  function createOffscreen(cssW, cssH, dpr = layout.dpr) {
    const safeW = Number.isFinite(cssW) && cssW > 0 ? cssW : 1;
    const safeH = Number.isFinite(cssH) && cssH > 0 ? cssH : 1;
    const maxDpr = isPerfGraphics() ? 1.0 : MAX_DPR;
    const safeDpr = Number.isFinite(dpr) && dpr > 0 ? Math.min(dpr, maxDpr) : 1;
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(safeW * safeDpr));
    c.height = Math.max(1, Math.round(safeH * safeDpr));
    const g = c.getContext('2d');
    if (g) g.setTransform(safeDpr, 0, 0, safeDpr, 0, 0);
    return { canvas: c, ctx: g };
  }

  function roundRectPath(c, x, y, w, h, r) {
    if (w <= 0 || h <= 0) {
      c.beginPath();
      return;
    }
    const radius = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
    c.beginPath();
    c.moveTo(x + radius, y);
    c.arcTo(x + w, y, x + w, y + h, radius);
    c.arcTo(x + w, y + h, x, y + h, radius);
    c.arcTo(x, y + h, x, y, radius);
    c.arcTo(x, y, x + w, y, radius);
    c.closePath();
  }

  function drawColorblindSymbol(g, cx, cy, ts, symbol) {
    const rad = Math.max(2.8, ts * 0.23);
    const strokeW = Math.max(1.7, ts * 0.085);
    const backW = strokeW + Math.max(1.4, ts * 0.06);

    function traceShape() {
      g.beginPath();
      if (symbol === 'circle') {
        g.arc(cx, cy, rad * 0.78, 0, Math.PI * 2);
      } else if (symbol === 'triangle') {
        g.moveTo(cx, cy - rad);
        g.lineTo(cx + rad * 0.96, cy + rad * 0.8);
        g.lineTo(cx - rad * 0.96, cy + rad * 0.8);
        g.closePath();
      } else if (symbol === 'diamond') {
        g.moveTo(cx, cy - rad);
        g.lineTo(cx + rad, cy);
        g.lineTo(cx, cy + rad);
        g.lineTo(cx - rad, cy);
        g.closePath();
      } else if (symbol === 'cross') {
        g.moveTo(cx - rad, cy);
        g.lineTo(cx + rad, cy);
        g.moveTo(cx, cy - rad);
        g.lineTo(cx, cy + rad);
      } else if (symbol === 'square') {
        const side = rad * 1.44;
        g.rect(cx - side * 0.5, cy - side * 0.5, side, side);
      } else if (symbol === 'bar') {
        // Crisp diagonal slash bar so it is unmistakably distinct from horizontal/cross
        const d = rad * 0.88;
        g.moveTo(cx - d, cy + d);
        g.lineTo(cx + d, cy - d);
      } else if (symbol === 'x') {
        const d = rad * 0.8;
        g.moveTo(cx - d, cy - d);
        g.lineTo(cx + d, cy + d);
        g.moveTo(cx + d, cy - d);
        g.lineTo(cx - d, cy + d);
      }
    }

    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const isFilled = symbol === 'triangle' || symbol === 'diamond' || symbol === 'square';
    const isRing = symbol === 'circle';

    // High-contrast subtle dark halo stroke baked once into offscreen sprite (0 FPS cost!)
    traceShape();
    g.strokeStyle = 'rgba(2, 6, 23, 0.52)';
    g.lineWidth = backW;
    g.stroke();

    // Crisp bright foreground geometric pattern
    traceShape();
    if (isFilled) {
      g.fillStyle = 'rgba(255, 255, 255, 0.95)';
      g.fill();
    } else if (isRing) {
      g.strokeStyle = 'rgba(255, 255, 255, 0.96)';
      g.lineWidth = strokeW;
      g.stroke();
      g.beginPath();
      g.arc(cx, cy, rad * 0.28, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255, 255, 255, 0.96)';
      g.fill();
    } else {
      g.strokeStyle = 'rgba(255, 255, 255, 0.96)';
      g.lineWidth = strokeW;
      g.stroke();
    }
    g.restore();
  }

  function renderTileSkin(g, size, color, skinId, withColorblind = false) {
    const pad = Math.min(size * 0.14, Math.max(1.2, size * 0.055));
    const tx = pad;
    const ty = pad;
    const ts = size - pad * 2;
    if (ts <= 1) return;
    const r = Math.max(2, ts * 0.2);

    if (skinId === 'wireframe') {
      roundRectPath(g, tx, ty, ts, ts, r);
      g.fillStyle = 'rgba(8, 13, 26, 0.88)';
      g.fill();

      roundRectPath(g, tx + 2, ty + 2, ts - 4, ts - 4, Math.max(1.5, r * 0.7));
      g.fillStyle = color.dark;
      g.globalAlpha = 0.22;
      g.fill();
      g.globalAlpha = 1;

      roundRectPath(g, tx + 1, ty + 1, ts - 2, ts - 2, r);
      g.strokeStyle = color.base;
      g.lineWidth = Math.max(2, ts * 0.09);
      g.stroke();

      const innerPad = Math.max(3.5, ts * 0.18);
      if (ts - innerPad * 2 > 3) {
        roundRectPath(g, tx + innerPad, ty + innerPad, ts - innerPad * 2, ts - innerPad * 2, Math.max(1, r * 0.5));
        g.strokeStyle = color.light;
        g.lineWidth = Math.max(1, ts * 0.042);
        g.stroke();
      }
    } else if (skinId === 'glass') {
      roundRectPath(g, tx, ty + 1.2, ts, ts, r);
      g.fillStyle = 'rgba(2, 6, 23, 0.25)';
      g.fill();

      const grad = g.createLinearGradient(tx, ty, tx + ts, ty + ts);
      grad.addColorStop(0, color.light);
      grad.addColorStop(0.55, color.base);
      grad.addColorStop(1, color.dark);

      roundRectPath(g, tx, ty, ts, ts, r);
      g.globalAlpha = 0.66;
      g.fillStyle = grad;
      g.fill();
      g.globalAlpha = 1;

      g.save();
      roundRectPath(g, tx, ty, ts, ts, r);
      g.clip();
      const frost = g.createLinearGradient(tx, ty, tx + ts * 0.7, ty + ts * 0.7);
      frost.addColorStop(0, 'rgba(255, 255, 255, 0.48)');
      frost.addColorStop(0.5, 'rgba(255, 255, 255, 0.12)');
      frost.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = frost;
      g.fillRect(tx, ty, ts, ts);
      g.restore();

      roundRectPath(g, tx + 1.4, ty + 1.4, ts - 2.8, ts - 2.8, Math.max(1.5, r - 1));
      g.strokeStyle = 'rgba(255, 255, 255, 0.75)';
      g.lineWidth = Math.max(1, ts * 0.04);
      g.stroke();
    } else if (skinId === 'pcb') {
      roundRectPath(g, tx, ty + 1.4, ts, ts, r);
      g.fillStyle = 'rgba(2, 6, 23, 0.42)';
      g.fill();

      const grad = g.createLinearGradient(tx, ty, tx, ty + ts);
      grad.addColorStop(0, color.base);
      grad.addColorStop(1, color.dark);
      roundRectPath(g, tx, ty, ts, ts, r);
      g.fillStyle = grad;
      g.fill();

      g.strokeStyle = 'rgba(15, 23, 42, 0.36)';
      g.lineWidth = Math.max(1.1, ts * 0.055);
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(tx + ts * 0.22, ty + ts * 0.25);
      g.lineTo(tx + ts * 0.5, ty + ts * 0.25);
      g.lineTo(tx + ts * 0.68, ty + ts * 0.45);
      g.lineTo(tx + ts * 0.78, ty + ts * 0.45);
      g.moveTo(tx + ts * 0.24, ty + ts * 0.74);
      g.lineTo(tx + ts * 0.44, ty + ts * 0.74);
      g.lineTo(tx + ts * 0.62, ty + ts * 0.58);
      g.stroke();

      const padR = Math.max(1.2, ts * 0.068);
      g.fillStyle = '#fde68a';
      const pads = [[0.22, 0.25], [0.78, 0.45], [0.24, 0.74], [0.62, 0.58]];
      for (let i = 0; i < pads.length; i++) {
        g.beginPath();
        g.arc(tx + ts * pads[i][0], ty + ts * pads[i][1], padR, 0, Math.PI * 2);
        g.fill();
      }

      roundRectPath(g, tx + 0.6, ty + 0.6, ts - 1.2, ts - 1.2, r);
      g.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      g.lineWidth = 1;
      g.stroke();
    } else if (skinId === 'keycap3d') {
      // 3D Keycap / 3D Küp — Faux-3D extruded mechanical keycap with raised luminous top face & 45° bevels
      const lipH = Math.max(3, ts * 0.19);
      const topInsetX = Math.max(2, ts * 0.095);
      const topInsetY = Math.max(1.5, ts * 0.06);
      const topW = ts - topInsetX * 2;
      const topH = ts - lipH - topInsetY * 0.8;

      roundRectPath(g, tx + 0.5, ty + 2, ts - 1, ts - 1, r);
      g.fillStyle = 'rgba(2, 6, 23, 0.45)';
      g.fill();

      const skirtGrad = g.createLinearGradient(tx, ty, tx, ty + ts);
      skirtGrad.addColorStop(0, color.mid);
      skirtGrad.addColorStop(0.62, color.dark);
      skirtGrad.addColorStop(1, '#090d16');
      roundRectPath(g, tx, ty, ts, ts, r);
      g.fillStyle = skirtGrad;
      g.fill();

      g.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      g.lineWidth = Math.max(0.8, ts * 0.028);
      g.beginPath();
      g.moveTo(tx + 2, ty + 2);
      g.lineTo(tx + topInsetX + 1, ty + topInsetY + 1);
      g.moveTo(tx + ts - 2, ty + 2);
      g.lineTo(tx + ts - topInsetX - 1, ty + topInsetY + 1);
      g.stroke();

      const faceR = Math.max(2, r * 0.72);
      const faceGrad = g.createLinearGradient(tx + topInsetX, ty + topInsetY, tx + topInsetX, ty + topInsetY + topH);
      faceGrad.addColorStop(0, color.light);
      faceGrad.addColorStop(0.22, color.base);
      faceGrad.addColorStop(1, color.mid);
      roundRectPath(g, tx + topInsetX, ty + topInsetY, topW, topH, faceR);
      g.fillStyle = faceGrad;
      g.fill();

      if (topW > 8 && topH > 8) {
        const dishGrad = g.createLinearGradient(tx, ty + topInsetY, tx, ty + topInsetY + topH);
        dishGrad.addColorStop(0, 'rgba(0, 0, 0, 0.14)');
        dishGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.05)');
        dishGrad.addColorStop(1, 'rgba(255, 255, 255, 0.22)');
        roundRectPath(g, tx + topInsetX + 1.5, ty + topInsetY + 1.5, topW - 3, topH - 3, Math.max(1.5, faceR - 1));
        g.fillStyle = dishGrad;
        g.fill();
      }

      roundRectPath(g, tx + topInsetX + 0.5, ty + topInsetY + 0.5, topW - 1, topH - 1, faceR);
      g.strokeStyle = 'rgba(255, 255, 255, 0.58)';
      g.lineWidth = Math.max(0.9, ts * 0.032);
      g.stroke();
    } else if (skinId === 'crystal3d') {
      // 3D Crystal / 3D Kristal — Faceted geometric 3D prism bevels + diagonal specular gleam
      roundRectPath(g, tx, ty + 1.6, ts, ts, r);
      g.fillStyle = 'rgba(2, 6, 23, 0.5)';
      g.fill();

      const bev = Math.max(3, ts * 0.22);
      const x0 = tx;
      const y0 = ty;
      const x1 = tx + ts;
      const y1 = ty + ts;
      const ix0 = x0 + bev;
      const iy0 = y0 + bev;
      const ix1 = x1 - bev;
      const iy1 = y1 - bev;

      g.save();
      roundRectPath(g, tx, ty, ts, ts, r);
      g.clip();

      g.beginPath();
      g.moveTo(x0, y0); g.lineTo(x1, y0); g.lineTo(ix1, iy0); g.lineTo(ix0, iy0);
      g.closePath();
      g.fillStyle = color.light;
      g.fill();

      g.beginPath();
      g.moveTo(x0, y0); g.lineTo(ix0, iy0); g.lineTo(ix0, iy1); g.lineTo(x0, y1);
      g.closePath();
      g.fillStyle = color.base;
      g.fill();

      g.beginPath();
      g.moveTo(x1, y0); g.lineTo(x1, y1); g.lineTo(ix1, iy1); g.lineTo(ix1, iy0);
      g.closePath();
      g.fillStyle = color.mid;
      g.fill();

      g.beginPath();
      g.moveTo(x0, y1); g.lineTo(ix0, iy1); g.lineTo(ix1, iy1); g.lineTo(x1, y1);
      g.closePath();
      g.fillStyle = color.dark;
      g.fill();

      const tableGrad = g.createLinearGradient(ix0, iy0, ix1, iy1);
      tableGrad.addColorStop(0, color.light);
      tableGrad.addColorStop(0.5, color.base);
      tableGrad.addColorStop(1, color.mid);
      g.fillStyle = tableGrad;
      g.fillRect(ix0, iy0, Math.max(1, ix1 - ix0), Math.max(1, iy1 - iy0));

      g.beginPath();
      g.moveTo(x0 + ts * 0.14, y0);
      g.lineTo(x0 + ts * 0.36, y0);
      g.lineTo(x0, y0 + ts * 0.36);
      g.lineTo(x0, y0 + ts * 0.14);
      g.closePath();
      g.fillStyle = 'rgba(255, 255, 255, 0.56)';
      g.fill();

      g.strokeStyle = 'rgba(255, 255, 255, 0.38)';
      g.lineWidth = Math.max(0.8, ts * 0.028);
      g.beginPath();
      g.moveTo(x0, y0); g.lineTo(ix0, iy0);
      g.moveTo(x1, y0); g.lineTo(ix1, iy0);
      g.moveTo(x0, y1); g.lineTo(ix0, iy1);
      g.moveTo(x1, y1); g.lineTo(ix1, iy1);
      g.strokeRect(ix0, iy0, Math.max(1, ix1 - ix0), Math.max(1, iy1 - iy0));
      g.stroke();
      g.restore();

      roundRectPath(g, tx + 0.6, ty + 0.6, ts - 1.2, ts - 1.2, r);
      g.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      g.lineWidth = 1;
      g.stroke();
    } else if (skinId === 'jelly') {
      // Dynamic Skin 1: Jelly Gel / Jöle Jel — Plump translucent gummy tile + curved glossy highlight pill
      const jr = Math.min(ts * 0.34, r * 1.55);

      roundRectPath(g, tx + 0.5, ty + 1.8, ts - 1, ts - 0.8, jr);
      g.fillStyle = color.dark;
      g.globalAlpha = 0.42;
      g.fill();
      g.globalAlpha = 1;

      const bodyGrad = g.createRadialGradient(
        tx + ts * 0.36, ty + ts * 0.3, ts * 0.08,
        tx + ts * 0.5, ty + ts * 0.55, ts * 0.68
      );
      bodyGrad.addColorStop(0, color.light);
      bodyGrad.addColorStop(0.55, color.base);
      bodyGrad.addColorStop(1, color.dark);
      roundRectPath(g, tx, ty, ts, ts, jr);
      g.globalAlpha = 0.88;
      g.fillStyle = bodyGrad;
      g.fill();
      g.globalAlpha = 1;

      const corePad = ts * 0.16;
      roundRectPath(g, tx + corePad, ty + corePad, ts - corePad * 2, ts - corePad * 2, Math.max(2, jr * 0.68));
      g.fillStyle = 'rgba(255, 255, 255, 0.16)';
      g.fill();

      g.save();
      roundRectPath(g, tx + 1, ty + 1, ts - 2, ts - 2, jr);
      g.clip();
      g.beginPath();
      g.ellipse(tx + ts * 0.52, ty + ts * 0.94, ts * 0.36, ts * 0.14, 0, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255, 255, 255, 0.34)';
      g.fill();
      g.restore();

      g.save();
      g.translate(tx + ts * 0.3, ty + ts * 0.24);
      g.rotate(-0.46);
      roundRectPath(g, -ts * 0.16, -ts * 0.06, ts * 0.32, ts * 0.12, ts * 0.06);
      g.fillStyle = 'rgba(255, 255, 255, 0.86)';
      g.fill();
      g.restore();

      g.beginPath();
      g.arc(tx + ts * 0.64, ty + ts * 0.2, Math.max(1.1, ts * 0.048), 0, Math.PI * 2);
      g.fillStyle = 'rgba(255, 255, 255, 0.72)';
      g.fill();

      roundRectPath(g, tx + 0.8, ty + 0.8, ts - 1.6, ts - 1.6, jr);
      g.strokeStyle = 'rgba(255, 255, 255, 0.42)';
      g.lineWidth = Math.max(1, ts * 0.038);
      g.stroke();
    } else if (skinId === 'plasma') {
      // Dynamic Skin 2: Liquid Pulse / Canlı Plazma — Dark obsidian energy capsule + glowing plasma core
      roundRectPath(g, tx, ty + 1.5, ts, ts, r);
      g.fillStyle = 'rgba(2, 6, 23, 0.55)';
      g.fill();

      const shellGrad = g.createLinearGradient(tx, ty, tx + ts, ty + ts);
      shellGrad.addColorStop(0, '#1e293b');
      shellGrad.addColorStop(0.5, '#0f172a');
      shellGrad.addColorStop(1, '#050812');
      roundRectPath(g, tx, ty, ts, ts, r);
      g.fillStyle = shellGrad;
      g.fill();

      const inset = Math.max(2.6, ts * 0.14);
      const cw = ts - inset * 2;
      if (cw > 4) {
        const coreGrad = g.createRadialGradient(
          tx + ts * 0.5, ty + ts * 0.5, cw * 0.08,
          tx + ts * 0.5, ty + ts * 0.5, cw * 0.65
        );
        coreGrad.addColorStop(0, '#ffffff');
        coreGrad.addColorStop(0.28, color.light);
        coreGrad.addColorStop(0.72, color.base);
        coreGrad.addColorStop(1, color.dark);
        roundRectPath(g, tx + inset, ty + inset, cw, cw, Math.max(2, r * 0.62));
        g.fillStyle = coreGrad;
        g.fill();
      }

      roundRectPath(g, tx + 1, ty + 1, ts - 2, ts - 2, r);
      g.strokeStyle = color.base;
      g.lineWidth = Math.max(1.5, ts * 0.06);
      g.stroke();

      g.beginPath();
      g.moveTo(tx + r + 1, ty + 1.2);
      g.lineTo(tx + ts - r - 1, ty + 1.2);
      g.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      g.lineWidth = 1;
      g.stroke();
    } else if (skinId === 'carbon') {
      // Prestige Skin 1 (kept internal key 'carbon' for zero save loss): Frosted Glass / Buzlu Cam
      // Translucent tinted glass tile, crisp 1.5px frosted outer rim, diagonal glass-sheen band & inner depth
      const isLightTheme = Boolean(getActiveTheme().isLight);

      roundRectPath(g, tx, ty + 1.3, ts, ts, r);
      g.fillStyle = isLightTheme ? 'rgba(15, 23, 42, 0.22)' : 'rgba(2, 6, 23, 0.4)';
      g.fill();

      // Soft tinted translucent glass body
      const bodyGrad = g.createLinearGradient(tx, ty, tx + ts, ty + ts);
      bodyGrad.addColorStop(0, color.light);
      bodyGrad.addColorStop(0.52, color.base);
      bodyGrad.addColorStop(1, color.dark);
      roundRectPath(g, tx, ty, ts, ts, r);
      g.globalAlpha = isLightTheme ? 0.8 : 0.72;
      g.fillStyle = bodyGrad;
      g.fill();
      g.globalAlpha = 1;

      // Frosted milky diffusion veil + subtle diagonal glass-sheen band across top-left corner
      g.save();
      roundRectPath(g, tx, ty, ts, ts, r);
      g.clip();

      const frostVeil = g.createLinearGradient(tx, ty, tx + ts, ty + ts);
      frostVeil.addColorStop(0, isLightTheme ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.24)');
      frostVeil.addColorStop(0.55, 'rgba(255, 255, 255, 0.08)');
      frostVeil.addColorStop(1, 'rgba(15, 23, 42, 0.12)');
      g.fillStyle = frostVeil;
      g.fillRect(tx, ty, ts, ts);

      // Primary diagonal glass-sheen band across top-left corner
      g.beginPath();
      g.moveTo(tx - ts * 0.1, ty + ts * 0.42);
      g.lineTo(tx + ts * 0.42, ty - ts * 0.1);
      g.lineTo(tx + ts * 0.72, ty - ts * 0.1);
      g.lineTo(tx - ts * 0.1, ty + ts * 0.72);
      g.closePath();
      const bandGrad = g.createLinearGradient(tx, ty, tx + ts * 0.55, ty + ts * 0.55);
      bandGrad.addColorStop(0, 'rgba(255, 255, 255, 0.52)');
      bandGrad.addColorStop(0.65, 'rgba(255, 255, 255, 0.18)');
      bandGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = bandGrad;
      g.fill();

      // Secondary crisp hairline sheen accent
      g.beginPath();
      g.moveTo(tx - ts * 0.05, ty + ts * 0.79);
      g.lineTo(tx + ts * 0.79, ty - ts * 0.05);
      g.strokeStyle = 'rgba(255, 255, 255, 0.28)';
      g.lineWidth = Math.max(1.1, ts * 0.045);
      g.stroke();
      g.restore();

      // Delicate inner depth highlight frame
      const inPad = Math.max(2.6, ts * 0.11);
      if (ts - inPad * 2 > 4) {
        roundRectPath(g, tx + inPad, ty + inPad, ts - inPad * 2, ts - inPad * 2, Math.max(1.5, r * 0.62));
        g.strokeStyle = 'rgba(255, 255, 255, 0.32)';
        g.lineWidth = Math.max(0.85, ts * 0.028);
        g.stroke();
      }

      // Crisp 1.5px bright frosted glass outer rim
      roundRectPath(g, tx + 0.75, ty + 0.75, ts - 1.5, ts - 1.5, r);
      g.strokeStyle = isLightTheme ? 'rgba(255, 255, 255, 0.94)' : 'rgba(255, 255, 255, 0.8)';
      g.lineWidth = 1.5;
      g.stroke();

      // Subtle color-preserving rim anchor on light theme so glass never fades into alabaster
      if (isLightTheme) {
        roundRectPath(g, tx + 0.35, ty + 0.35, ts - 0.7, ts - 0.7, r);
        g.strokeStyle = color.dark;
        g.globalAlpha = 0.28;
        g.lineWidth = 0.85;
        g.stroke();
        g.globalAlpha = 1;
      }
    } else if (skinId === 'holo') {
      // Prestige Skin 2 (kept internal key 'holo' for zero save loss): Microchip / Mikroçip
      // High-craft precision IC hardware: vibrant colored outer bevel, deep graphite core, metallic corner pins & etched traces
      const isLightTheme = Boolean(getActiveTheme().isLight);

      roundRectPath(g, tx, ty + 1.5, ts, ts, r);
      g.fillStyle = isLightTheme ? 'rgba(15, 23, 42, 0.32)' : 'rgba(2, 6, 23, 0.56)';
      g.fill();

      // Sharp, vibrant colored outer bevel housing
      const bevelGrad = g.createLinearGradient(tx, ty, tx + ts, ty + ts);
      bevelGrad.addColorStop(0, color.light);
      bevelGrad.addColorStop(0.35, color.base);
      bevelGrad.addColorStop(1, color.dark);
      roundRectPath(g, tx, ty, ts, ts, r);
      g.fillStyle = bevelGrad;
      g.fill();

      // Deep matte graphite/obsidian silicon inner core (#111622 dark / #1e293b Arctic Lab)
      const bevW = Math.max(2.8, ts * 0.145);
      const coreW = ts - bevW * 2;
      const coreR = Math.max(1.8, r * 0.54);
      if (coreW > 5) {
        const cx0 = tx + bevW;
        const cy0 = ty + bevW;
        const coreGrad = g.createLinearGradient(cx0, cy0, cx0 + coreW, cy0 + coreW);
        if (isLightTheme) {
          coreGrad.addColorStop(0, '#273549');
          coreGrad.addColorStop(0.5, '#1e293b');
          coreGrad.addColorStop(1, '#152030');
        } else {
          coreGrad.addColorStop(0, '#182032');
          coreGrad.addColorStop(0.5, '#111622');
          coreGrad.addColorStop(1, '#090d16');
        }
        roundRectPath(g, cx0, cy0, coreW, coreW, coreR);
        g.fillStyle = coreGrad;
        g.fill();

        // Subtle geometric PCB trace etchings inside the silicon core (keeps center clear for Colorblind symbols)
        const midX = tx + ts * 0.5;
        const midY = ty + ts * 0.5;
        const dieHalf = coreW * 0.22;
        g.save();
        g.strokeStyle = color.light;
        g.globalAlpha = 0.36;
        g.lineWidth = Math.max(0.8, ts * 0.03);
        g.lineCap = 'round';
        g.lineJoin = 'round';
        g.beginPath();
        // Etched silicon die outline
        roundRectPath(g, midX - dieHalf, midY - dieHalf, dieHalf * 2, dieHalf * 2, Math.max(1, coreR * 0.35));
        // 4 precision bus leads radiating to chip edges
        g.moveTo(midX, cy0 + 1.2); g.lineTo(midX, midY - dieHalf);
        g.moveTo(midX, cy0 + coreW - 1.2); g.lineTo(midX, midY + dieHalf);
        g.moveTo(cx0 + 1.2, midY); g.lineTo(midX - dieHalf, midY);
        g.moveTo(cx0 + coreW - 1.2, midY); g.lineTo(midX + dieHalf, midY);
        // Subtle 45-degree corner trace notches
        const cOff = coreW * 0.16;
        g.moveTo(cx0 + cOff, cy0 + 1.4); g.lineTo(cx0 + 1.4, cy0 + cOff);
        g.moveTo(cx0 + coreW - cOff, cy0 + coreW - 1.4); g.lineTo(cx0 + coreW - 1.4, cy0 + coreW - cOff);
        g.stroke();

        // Crisp inner core bevel hairline
        roundRectPath(g, cx0 + 0.4, cy0 + 0.4, coreW - 0.8, coreW - 0.8, coreR);
        g.globalAlpha = 0.24;
        g.strokeStyle = '#ffffff';
        g.lineWidth = 0.8;
        g.stroke();
        g.restore();
      }

      // Tiny crisp metallic corner pins / solder leads
      const pinS = Math.max(1.6, ts * 0.075);
      const pinOff = Math.max(1.2, bevW * 0.42);
      g.fillStyle = '#e2e8f0';
      const pinCoords = [
        [tx + pinOff, ty + pinOff],
        [tx + ts - pinOff - pinS, ty + pinOff],
        [tx + pinOff, ty + ts - pinOff - pinS],
        [tx + ts - pinOff - pinS, ty + ts - pinOff - pinS],
      ];
      for (let pi = 0; pi < pinCoords.length; pi++) {
        g.fillRect(pinCoords[pi][0], pinCoords[pi][1], pinS, pinS);
      }

      // Machined top specular catchlight on outer colored bevel
      roundRectPath(g, tx + 0.6, ty + 0.6, ts - 1.2, ts - 1.2, r);
      g.strokeStyle = 'rgba(255, 255, 255, 0.36)';
      g.lineWidth = 0.9;
      g.stroke();
    } else if (skinId === 'sovereign') {
      // Prestige Skin 3: Sovereign Gold — brushed metallic gold rim framing jewel core
      roundRectPath(g, tx, ty + 1.5, ts, ts, r);
      g.fillStyle = 'rgba(2, 6, 23, 0.5)';
      g.fill();

      const goldRim = g.createLinearGradient(tx, ty, tx + ts, ty + ts);
      goldRim.addColorStop(0, '#fef08a');
      goldRim.addColorStop(0.38, '#f59e0b');
      goldRim.addColorStop(0.7, '#d97706');
      goldRim.addColorStop(1, '#fef3c7');
      roundRectPath(g, tx, ty, ts, ts, r);
      g.fillStyle = goldRim;
      g.fill();

      const rimW = Math.max(2.2, ts * 0.115);
      const innerSize = ts - rimW * 2;
      if (innerSize > 4) {
        const coreGrad = g.createLinearGradient(tx + rimW, ty + rimW, tx + ts - rimW, ty + ts - rimW);
        coreGrad.addColorStop(0, color.light);
        coreGrad.addColorStop(0.35, color.base);
        coreGrad.addColorStop(1, color.dark);
        roundRectPath(g, tx + rimW, ty + rimW, innerSize, innerSize, Math.max(1.5, r * 0.65));
        g.fillStyle = coreGrad;
        g.fill();

        g.save();
        roundRectPath(g, tx + rimW, ty + rimW, innerSize, innerSize, Math.max(1.5, r * 0.65));
        g.clip();
        const sheen = g.createLinearGradient(tx, ty, tx, ty + ts * 0.5);
        sheen.addColorStop(0, 'rgba(254, 243, 199, 0.36)');
        sheen.addColorStop(1, 'rgba(254, 243, 199, 0)');
        g.fillStyle = sheen;
        g.fillRect(tx + rimW, ty + rimW, innerSize, innerSize * 0.5);
        g.restore();
      }
    } else if (skinId === 'matte') {
      roundRectPath(g, tx, ty + 1.5, ts, ts, r);
      g.fillStyle = color.dark;
      g.fill();

      const grad = g.createLinearGradient(tx, ty, tx, ty + ts);
      grad.addColorStop(0, color.base);
      grad.addColorStop(1, color.mid);
      roundRectPath(g, tx, ty, ts, ts - 1.2, r);
      g.fillStyle = grad;
      g.fill();

      roundRectPath(g, tx + 0.7, ty + 0.7, ts - 1.4, ts - 2.4, r);
      g.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      g.lineWidth = 1;
      g.stroke();
    } else {
      roundRectPath(g, tx, ty + 1.4, ts, ts, r);
      g.fillStyle = 'rgba(2, 6, 23, 0.42)';
      g.fill();

      const grad = g.createLinearGradient(tx, ty, tx + ts, ty + ts);
      grad.addColorStop(0, color.light);
      grad.addColorStop(0.28, color.base);
      grad.addColorStop(0.75, color.mid);
      grad.addColorStop(1, color.dark);

      roundRectPath(g, tx, ty, ts, ts, r);
      g.fillStyle = grad;
      g.fill();

      const inset = Math.max(2, ts * 0.14);
      const innerSize = ts - inset * 2;
      if (innerSize > 4) {
        const innerGrad = g.createLinearGradient(tx + inset, ty + inset, tx + ts - inset, ty + ts - inset);
        innerGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
        innerGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.04)');
        innerGrad.addColorStop(1, 'rgba(0, 0, 0, 0.22)');

        roundRectPath(g, tx + inset, ty + inset, innerSize, innerSize, Math.max(1.5, r * 0.6));
        g.fillStyle = innerGrad;
        g.fill();

        g.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        g.lineWidth = Math.max(0.8, ts * 0.025);
        g.stroke();
      }

      g.save();
      roundRectPath(g, tx, ty, ts, ts, r);
      g.clip();
      const glossGrad = g.createLinearGradient(tx, ty, tx, ty + ts * 0.46);
      glossGrad.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
      glossGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = glossGrad;
      g.fillRect(tx, ty, ts, ts * 0.46);
      g.restore();

      roundRectPath(g, tx + 0.5, ty + 0.5, ts - 1, ts - 1, r);
      g.strokeStyle = 'rgba(255, 255, 255, 0.26)';
      g.lineWidth = 1;
      g.stroke();
    }

    if (withColorblind) {
      drawColorblindSymbol(g, size * 0.5, size * 0.5, ts, color.symbol);
    }
  }

  function buildTileSprite(size, color) {
    const { canvas: spr, ctx: g } = createOffscreen(size, size);
    renderTileSkin(g, size, color, getActiveSkinId(), profile.settings.colorblind);
    return spr;
  }

  function buildGoldenChipSprite(size) {
    const { canvas: spr, ctx: g } = createOffscreen(size, size);
    const pad = Math.min(size * 0.14, Math.max(1.2, size * 0.055));
    const tx = pad;
    const ty = pad;
    const ts = size - pad * 2;
    if (ts <= 4) return spr;
    const r = Math.max(2, ts * 0.2);

    const grad = g.createLinearGradient(tx, ty, tx + ts, ty + ts);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.35, '#fbbf24');
    grad.addColorStop(0.75, '#d97706');
    grad.addColorStop(1, '#92400e');

    roundRectPath(g, tx, ty, ts, ts, r);
    g.fillStyle = grad;
    g.fill();

    roundRectPath(g, tx + 0.8, ty + 0.8, ts - 1.6, ts - 1.6, r);
    g.strokeStyle = '#fef9c3';
    g.lineWidth = Math.max(1.2, ts * 0.05);
    g.stroke();

    const cx = size * 0.5;
    const cy = size * 0.5;
    const die = ts * 0.42;
    const half = die * 0.5;
    const pinLen = Math.max(1.8, ts * 0.11);

    g.strokeStyle = '#fef3c7';
    g.lineWidth = Math.max(1.1, ts * 0.055);
    g.lineCap = 'round';
    const offsets = [-die * 0.24, die * 0.24];
    for (let i = 0; i < offsets.length; i++) {
      const o = offsets[i];
      g.beginPath();
      g.moveTo(cx + o, cy - half); g.lineTo(cx + o, cy - half - pinLen);
      g.moveTo(cx + o, cy + half); g.lineTo(cx + o, cy + half + pinLen);
      g.moveTo(cx - half, cy + o); g.lineTo(cx - half - pinLen, cy + o);
      g.moveTo(cx + half, cy + o); g.lineTo(cx + half + pinLen, cy + o);
      g.stroke();
    }

    roundRectPath(g, cx - half, cy - half, die, die, Math.max(1.5, die * 0.2));
    g.fillStyle = '#451a03';
    g.fill();
    g.strokeStyle = '#fef08a';
    g.lineWidth = Math.max(1, ts * 0.04);
    g.stroke();

    g.fillStyle = '#fef08a';
    g.beginPath();
    g.arc(cx, cy, Math.max(1.2, die * 0.18), 0, Math.PI * 2);
    g.fill();

    return spr;
  }

  // Offscreen cached Fuse / Locked Tile overlays (ZERO ctx.shadowBlur)
  function buildFuseLockedOverlaySprite(size) {
    const { canvas: spr, ctx: g } = createOffscreen(size, size);
    const pad = Math.min(size * 0.14, Math.max(1.2, size * 0.055));
    const tx = pad;
    const ty = pad;
    const ts = size - pad * 2;
    if (ts <= 4) return spr;
    const r = Math.max(2, ts * 0.2);

    // Metallic dark tint + amber/steel reinforced armor rim
    roundRectPath(g, tx, ty, ts, ts, r);
    g.fillStyle = 'rgba(15, 23, 42, 0.44)';
    g.fill();

    // Brushed metallic outer frame
    const frameGrad = g.createLinearGradient(tx, ty, tx + ts, ty + ts);
    frameGrad.addColorStop(0, '#fde68a');
    frameGrad.addColorStop(0.45, '#f59e0b');
    frameGrad.addColorStop(1, '#94a3b8');
    roundRectPath(g, tx + 1.4, ty + 1.4, ts - 2.8, ts - 2.8, r);
    g.strokeStyle = frameGrad;
    g.lineWidth = Math.max(2.4, ts * 0.1);
    g.stroke();

    // Inner dark bezel
    const inset = Math.max(3.5, ts * 0.15);
    if (ts - inset * 2 > 4) {
      roundRectPath(g, tx + inset, ty + inset, ts - inset * 2, ts - inset * 2, Math.max(1.5, r * 0.5));
      g.strokeStyle = 'rgba(255, 255, 255, 0.35)';
      g.lineWidth = Math.max(0.9, ts * 0.03);
      g.stroke();
    }

    // Corner rivets
    const rivR = Math.max(1.1, ts * 0.048);
    const ro = Math.max(3.8, ts * 0.16);
    g.fillStyle = '#fef3c7';
    const corners = [
      [tx + ro, ty + ro],
      [tx + ts - ro, ty + ro],
      [tx + ro, ty + ts - ro],
      [tx + ts - ro, ty + ts - ro],
    ];
    for (let i = 0; i < corners.length; i++) {
      g.beginPath();
      g.arc(corners[i][0], corners[i][1], rivR, 0, Math.PI * 2);
      g.fill();
    }

    // Crisp padlock icon in center
    const cx = size * 0.5;
    const cy = size * 0.5;
    const bw = ts * 0.34;
    const bh = ts * 0.27;
    const shackleR = bw * 0.32;

    g.strokeStyle = '#fef3c7';
    g.lineWidth = Math.max(1.8, ts * 0.068);
    g.lineCap = 'round';
    g.beginPath();
    g.arc(cx, cy - bh * 0.36, shackleR, Math.PI, 0, false);
    g.stroke();

    roundRectPath(g, cx - bw * 0.5, cy - bh * 0.34, bw, bh, Math.max(1.5, ts * 0.06));
    g.fillStyle = '#fbbf24';
    g.fill();
    g.strokeStyle = '#451a03';
    g.lineWidth = Math.max(1, ts * 0.038);
    g.stroke();

    // Keyhole dot
    g.fillStyle = '#451a03';
    g.beginPath();
    g.arc(cx, cy + bh * 0.14, Math.max(1.2, ts * 0.042), 0, Math.PI * 2);
    g.fill();

    return spr;
  }

  function buildFuseCrackedOverlaySprite(size) {
    const { canvas: spr, ctx: g } = createOffscreen(size, size);
    const pad = Math.min(size * 0.14, Math.max(1.2, size * 0.055));
    const tx = pad;
    const ty = pad;
    const ts = size - pad * 2;
    if (ts <= 4) return spr;
    const r = Math.max(2, ts * 0.2);

    // Chipped amber dashed border indicating unlocked 2nd-hit bonus (+50)
    g.save();
    roundRectPath(g, tx + 1.2, ty + 1.2, ts - 2.4, ts - 2.4, r);
    g.setLineDash([Math.max(3, ts * 0.16), Math.max(2, ts * 0.1)]);
    g.strokeStyle = 'rgba(251, 191, 36, 0.85)';
    g.lineWidth = Math.max(1.6, ts * 0.06);
    g.stroke();
    g.setLineDash([]);

    // Jagged diagonal fracture crack across tile
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(tx + ts * 0.16, ty + ts * 0.18);
    g.lineTo(tx + ts * 0.44, ty + ts * 0.38);
    g.lineTo(tx + ts * 0.36, ty + ts * 0.56);
    g.lineTo(tx + ts * 0.64, ty + ts * 0.68);
    g.lineTo(tx + ts * 0.84, ty + ts * 0.84);
    g.strokeStyle = 'rgba(15, 23, 42, 0.72)';
    g.lineWidth = Math.max(2.6, ts * 0.095);
    g.stroke();

    g.strokeStyle = '#fef08a';
    g.lineWidth = Math.max(1.3, ts * 0.045);
    g.stroke();

    // Small secondary branch crack
    g.beginPath();
    g.moveTo(tx + ts * 0.44, ty + ts * 0.38);
    g.lineTo(tx + ts * 0.68, ty + ts * 0.26);
    g.strokeStyle = 'rgba(254, 240, 138, 0.82)';
    g.lineWidth = Math.max(1, ts * 0.036);
    g.stroke();
    g.restore();

    return spr;
  }

  // Offscreen cached Insulator Wall (Dark hatched metallic dead zone — blocks BFS, ZERO shadowBlur)
  function buildInsulatorTileSprite(size) {
    const { canvas: spr, ctx: g } = createOffscreen(size, size);
    const pad = Math.min(size * 0.14, Math.max(1.2, size * 0.055));
    const tx = pad;
    const ty = pad;
    const ts = size - pad * 2;
    if (ts <= 4) return spr;
    const r = Math.max(2, ts * 0.2);

    const grad = g.createLinearGradient(tx, ty, tx + ts, ty + ts);
    grad.addColorStop(0, '#334155');
    grad.addColorStop(0.5, '#1e293b');
    grad.addColorStop(1, '#0f172a');
    roundRectPath(g, tx, ty, ts, ts, r);
    g.fillStyle = grad;
    g.fill();

    // Diagonal insulator hazard stripes clipped cleanly inside tile
    g.save();
    roundRectPath(g, tx + 1.5, ty + 1.5, ts - 3, ts - 3, Math.max(1.5, r - 1));
    g.clip();
    g.strokeStyle = 'rgba(148, 163, 184, 0.24)';
    g.lineWidth = Math.max(2.5, ts * 0.11);
    const step = Math.max(6, ts * 0.26);
    for (let x = -ts; x < ts * 2; x += step) {
      g.beginPath();
      g.moveTo(tx + x, ty + ts + 4);
      g.lineTo(tx + x + ts, ty - 4);
      g.stroke();
    }
    g.restore();

    // Metallic dark outer border + inner "no current" slashed emblem
    roundRectPath(g, tx + 1, ty + 1, ts - 2, ts - 2, r);
    g.strokeStyle = '#64748b';
    g.lineWidth = Math.max(1.8, ts * 0.068);
    g.stroke();

    const cx = size * 0.5;
    const cy = size * 0.5;
    const rad = Math.max(3, ts * 0.22);
    g.beginPath();
    g.arc(cx, cy, rad, 0, Math.PI * 2);
    g.fillStyle = 'rgba(15, 23, 42, 0.78)';
    g.fill();
    g.strokeStyle = '#94a3b8';
    g.lineWidth = Math.max(1.4, ts * 0.055);
    g.stroke();

    g.beginPath();
    g.moveTo(cx - rad * 0.65, cy - rad * 0.65);
    g.lineTo(cx + rad * 0.65, cy + rad * 0.65);
    g.strokeStyle = '#f87171';
    g.lineWidth = Math.max(1.6, ts * 0.06);
    g.stroke();

    return spr;
  }

  // Offscreen cached Overheating / Countdown Warning Frame (number drawn dynamically)
  function buildOverheatOverlaySprite(size) {
    const { canvas: spr, ctx: g } = createOffscreen(size, size);
    const pad = Math.min(size * 0.14, Math.max(1.2, size * 0.055));
    const tx = pad;
    const ty = pad;
    const ts = size - pad * 2;
    if (ts <= 4) return spr;
    const r = Math.max(2, ts * 0.2);

    roundRectPath(g, tx, ty, ts, ts, r);
    g.fillStyle = 'rgba(127, 29, 29, 0.56)';
    g.fill();

    roundRectPath(g, tx + 1.2, ty + 1.2, ts - 2.4, ts - 2.4, r);
    g.strokeStyle = 'rgba(249, 115, 22, 0.35)';
    g.lineWidth = Math.max(4, ts * 0.14);
    g.stroke();

    roundRectPath(g, tx + 1.3, ty + 1.3, ts - 2.6, ts - 2.6, r);
    g.strokeStyle = '#fb923c';
    g.lineWidth = Math.max(1.8, ts * 0.068);
    g.stroke();

    // Inner dark badge circle behind countdown numeral
    const cx = size * 0.5;
    const cy = size * 0.5;
    g.beginPath();
    g.arc(cx, cy, ts * 0.32, 0, Math.PI * 2);
    g.fillStyle = 'rgba(69, 10, 10, 0.86)';
    g.fill();
    g.strokeStyle = '#fca5a5';
    g.lineWidth = Math.max(1.1, ts * 0.04);
    g.stroke();

    return spr;
  }

  // Offscreen cached Diode / Line Blaster Overlay (Horizontal 'h' or Vertical 'v')
  function buildDiodeOverlaySprite(size, dir, theme) {
    const { canvas: spr, ctx: g } = createOffscreen(size, size);
    const pad = Math.min(size * 0.14, Math.max(1.2, size * 0.055));
    const tx = pad;
    const ty = pad;
    const ts = size - pad * 2;
    if (ts <= 4) return spr;
    const r = Math.max(2, ts * 0.2);

    roundRectPath(g, tx + 1.2, ty + 1.2, ts - 2.4, ts - 2.4, r);
    g.strokeStyle = theme.accentBright;
    g.lineWidth = Math.max(1.6, ts * 0.065);
    g.stroke();

    const cx = size * 0.5;
    const cy = size * 0.5;
    const reach = ts * 0.34;
    const head = Math.max(2.6, ts * 0.15);

    g.save();
    g.translate(cx, cy);
    if (dir === 'v') g.rotate(Math.PI * 0.5);

    // Dark pill behind glowing arrows for crisp legibility on any color
    roundRectPath(g, -reach - 1, -ts * 0.19, (reach + 1) * 2, ts * 0.38, ts * 0.16);
    g.fillStyle = 'rgba(8, 13, 26, 0.72)';
    g.fill();

    // Glow beam line + dual arrows
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = '#ffffff';
    g.lineWidth = Math.max(1.6, ts * 0.07);
    g.beginPath();
    g.moveTo(-reach * 0.72, 0);
    g.lineTo(reach * 0.72, 0);
    // Left chevron
    g.moveTo(-reach * 0.36, -head * 0.65);
    g.lineTo(-reach * 0.82, 0);
    g.lineTo(-reach * 0.36, head * 0.65);
    // Right chevron
    g.moveTo(reach * 0.36, -head * 0.65);
    g.lineTo(reach * 0.82, 0);
    g.lineTo(reach * 0.36, head * 0.65);
    g.stroke();
    g.restore();

    return spr;
  }

  // Offscreen cached Charged Core Overlay (zaps orthogonally adjacent Fuse tiles on placement)
  function buildChargedCoreOverlaySprite(size) {
    const { canvas: spr, ctx: g } = createOffscreen(size, size);
    const pad = Math.min(size * 0.14, Math.max(1.2, size * 0.055));
    const ts = size - pad * 2;
    if (ts <= 4) return spr;

    const cx = size * 0.5;
    const cy = size * 0.5;
    const coreR = ts * 0.32;

    // Electric radial glow (pre-rendered once — ZERO shadowBlur)
    const rad = g.createRadialGradient(cx, cy, 1, cx, cy, coreR * 1.45);
    rad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    rad.addColorStop(0.45, 'rgba(56, 189, 248, 0.75)');
    rad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    g.fillStyle = rad;
    g.beginPath();
    g.arc(cx, cy, coreR * 1.45, 0, Math.PI * 2);
    g.fill();

    // 4-point electric star core
    const outer = ts * 0.31;
    const inner = ts * 0.11;
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const radPt = i % 2 === 0 ? outer : inner;
      const px = cx + Math.cos(ang) * radPt;
      const py = cy + Math.sin(ang) * radPt;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fillStyle = '#ffffff';
    g.fill();
    g.strokeStyle = '#0284c7';
    g.lineWidth = Math.max(1, ts * 0.04);
    g.stroke();

    return spr;
  }

  function buildEnergizedOverlaySprite(size, theme) {
    // Sleek "Powered-Up" Block Sheen: crisp 1.75px theme-accented inner rim + subtle luminous wash
    // Keeps block color, 3D bevel, Jelly texture, and Colorblind symbols 100% unobstructed (ZERO shadowBlur)
    const { canvas: spr, ctx: g } = createOffscreen(size, size);
    const pad = Math.min(size * 0.14, Math.max(1.2, size * 0.055));
    const ts = size - pad * 2;
    const inset = Math.max(1.8, ts * 0.068);
    const ix = pad + inset;
    const iy = pad + inset;
    const iw = Math.max(4, ts - inset * 2);
    const r = Math.max(2, ts * 0.2 - inset * 0.6);

    // Gentle luminous top-to-bottom brightness sheen
    roundRectPath(g, ix, iy, iw, iw, r);
    const washGrad = g.createLinearGradient(ix, iy, ix, iy + iw);
    if (theme.isLight) {
      washGrad.addColorStop(0, 'rgba(240, 249, 255, 0.34)');
      washGrad.addColorStop(0.48, 'rgba(240, 249, 255, 0.06)');
      washGrad.addColorStop(1, 'rgba(2, 132, 199, 0.12)');
    } else {
      washGrad.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
      washGrad.addColorStop(0.48, `rgba(${theme.accentRgb}, 0.05)`);
      washGrad.addColorStop(1, `rgba(${theme.accentRgb}, 0.14)`);
    }
    g.fillStyle = washGrad;
    g.fill();

    // Soft inner accent rim glow (layered alpha stroke, zero shadowBlur)
    roundRectPath(g, ix + 0.5, iy + 0.5, iw - 1, iw - 1, r);
    g.strokeStyle = theme.isLight
      ? 'rgba(2, 132, 199, 0.28)'
      : `rgba(${theme.accentRgb}, 0.34)`;
    g.lineWidth = Math.max(3.0, ts * 0.072);
    g.stroke();

    // Crisp 1.75px theme-accented bright inner rim edge
    roundRectPath(g, ix + 0.5, iy + 0.5, iw - 1, iw - 1, r);
    g.strokeStyle = theme.isLight ? '#0284c7' : theme.accentBright;
    g.lineWidth = 1.75;
    g.stroke();

    // Razor-thin luminous specular highlight tucked right inside the rim
    roundRectPath(g, ix + 1.7, iy + 1.7, Math.max(2, iw - 3.4), Math.max(2, iw - 3.4), Math.max(1.2, r - 1));
    g.strokeStyle = theme.isLight
      ? 'rgba(240, 249, 255, 0.92)'
      : 'rgba(255, 255, 255, 0.72)';
    g.lineWidth = 1;
    g.stroke();

    return spr;
  }

  function buildHaloSprite(termRadius, rgbStr) {
    const haloSize = Math.ceil(termRadius * 4.4);
    const { canvas: haloCanvas, ctx: hg } = createOffscreen(haloSize, haloSize);
    const hcx = haloSize * 0.5;
    const hcy = haloSize * 0.5;
    const haloGrad = hg.createRadialGradient(hcx, hcy, termRadius * 0.2, hcx, hcy, haloSize * 0.5);
    haloGrad.addColorStop(0, `rgba(${rgbStr}, 0.62)`);
    haloGrad.addColorStop(0.42, `rgba(${rgbStr}, 0.22)`);
    haloGrad.addColorStop(0.75, `rgba(${rgbStr}, 0.05)`);
    haloGrad.addColorStop(1, `rgba(${rgbStr}, 0)`);
    hg.fillStyle = haloGrad;
    hg.beginPath();
    hg.arc(hcx, hcy, haloSize * 0.5, 0, Math.PI * 2);
    hg.fill();
    return { canvas: haloCanvas, size: haloSize };
  }

  // =========================================================================
  // Universal Semantic Terminal Palette & Silhouettes (Invariant Across All Themes)
  // 1) Power Source (⚡): ALWAYS Electric Cyan + Circle
  // 2) Normal Target (◎): ALWAYS Emerald Green + Chamfered Octagon
  // 3) 2x Bonus Target:   ALWAYS Prestige Gold + Double-Rimmed Diamond-Hexagon
  // =========================================================================
  function getSourcePalette(theme) {
    if (theme.isLight) {
      return {
        primary: '#0284c7',
        bright: '#38bdf8',
        core: '#f0f9ff',
        rgb: '2, 132, 199',
      };
    }
    return {
      primary: '#22d3ee',
      bright: '#a5f3fc',
      core: '#ecfeff',
      rgb: '34, 211, 238',
    };
  }

  function getTargetPalette(theme, isGolden = false) {
    if (isGolden) {
      // 2x Bonus Target: ALWAYS Prestige Gold (sun-gold on Amber Foundry, deep amber-gold on Arctic Lab)
      if (theme.isLight) {
        return {
          primary: '#d97706',
          bright: '#f59e0b',
          core: '#fffbeb',
          rgb: '217, 119, 6',
        };
      }
      if (theme.id === 'amber') {
        return {
          primary: '#fde047',
          bright: '#fef9c3',
          core: '#ffffff',
          rgb: '253, 224, 71',
        };
      }
      return {
        primary: '#fbbf24',
        bright: '#fef08a',
        core: '#fffbeb',
        rgb: '251, 191, 36',
      };
    }

    // Normal Target (◎): ALWAYS Emerald Green (brighter lime-mint on Emerald PCB, deep forest emerald on Arctic Lab)
    if (theme.isLight) {
      return {
        primary: '#059669',
        bright: '#10b981',
        core: '#ecfdf5',
        rgb: '5, 150, 105',
      };
    }
    if (theme.id === 'emerald') {
      return {
        primary: '#4ade80',
        bright: '#86efac',
        core: '#f0fdf4',
        rgb: '74, 222, 128',
      };
    }
    return {
      primary: '#10b981',
      bright: '#34d399',
      core: '#ecfdf5',
      rgb: '16, 185, 129',
    };
  }

  function chamferedOctagonPath(g, cx, cy, half, cut) {
    g.beginPath();
    g.moveTo(cx - half + cut, cy - half);
    g.lineTo(cx + half - cut, cy - half);
    g.lineTo(cx + half, cy - half + cut);
    g.lineTo(cx + half, cy + half - cut);
    g.lineTo(cx + half - cut, cy + half);
    g.lineTo(cx - half + cut, cy + half);
    g.lineTo(cx - half, cy + half - cut);
    g.lineTo(cx - half, cy - half + cut);
    g.closePath();
  }

  function diamondHexagonPath(g, cx, cy, rad) {
    g.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i - Math.PI / 2;
      const x = cx + Math.cos(a) * rad;
      const y = cy + Math.sin(a) * rad;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
  }

  function buildSocketSprite(termRadius, primary, bright, core, rgbStr, isGolden = false, isLight = false, role = 'output', isLit = false) {
    const sockSize = Math.ceil(termRadius * 3.35);
    const { canvas: sockCanvas, ctx: sg } = createOffscreen(sockSize, sockSize);
    const scx = sockSize * 0.5;
    const scy = sockSize * 0.5;
    const backingFill = isLight ? '#ffffff' : '#090d16';
    const backingRim = isLight ? '#cbd5e1' : 'rgba(255, 255, 255, 0.16)';

    if (role === 'input') {
      // 1) POWER SOURCE (⚡): Electric Cyan + Circular Orb + High-Contrast Backing Plate (ZERO shadowBlur)
      const backR = termRadius * 1.24;
      sg.beginPath();
      sg.arc(scx, scy, backR, 0, Math.PI * 2);
      sg.fillStyle = backingFill;
      sg.fill();
      sg.strokeStyle = backingRim;
      sg.lineWidth = 1.1;
      sg.stroke();

      const orbR = termRadius * 1.02;
      sg.beginPath();
      sg.arc(scx, scy, orbR, 0, Math.PI * 2);
      const srcGrad = sg.createRadialGradient(
        scx - orbR * 0.25, scy - orbR * 0.25, 0.8,
        scx, scy, orbR
      );
      srcGrad.addColorStop(0, core);
      srcGrad.addColorStop(0.55, bright);
      srcGrad.addColorStop(1, primary);
      sg.fillStyle = srcGrad;
      sg.fill();

      sg.strokeStyle = `rgba(${rgbStr}, 0.34)`;
      sg.lineWidth = Math.max(4.5, termRadius * 0.38);
      sg.stroke();

      sg.strokeStyle = isLight ? '#0369a1' : '#ffffff';
      sg.lineWidth = Math.max(1.7, termRadius * 0.15);
      sg.stroke();

      // Bold centered ⚡ icon
      const s = termRadius * 0.58;
      sg.beginPath();
      sg.moveTo(scx + s * 0.16, scy - s * 1.02);
      sg.lineTo(scx - s * 0.62, scy + s * 0.12);
      sg.lineTo(scx - s * 0.04, scy + s * 0.12);
      sg.lineTo(scx - s * 0.2, scy + s * 1.02);
      sg.lineTo(scx + s * 0.64, scy - s * 0.14);
      sg.lineTo(scx + s * 0.06, scy - s * 0.14);
      sg.closePath();
      sg.fillStyle = isLight ? '#ffffff' : '#082f49';
      sg.fill();
      return { canvas: sockCanvas, size: sockSize };
    }

    if (isGolden) {
      // 3) 2x BONUS TARGET: Prestige Gold + Double-Rimmed Diamond-Hexagon + High-Contrast Backing Plate
      const backHexR = termRadius * 1.32;
      diamondHexagonPath(sg, scx, scy, backHexR);
      sg.fillStyle = backingFill;
      sg.fill();
      sg.strokeStyle = backingRim;
      sg.lineWidth = 1.1;
      sg.lineJoin = 'round';
      sg.stroke();

      // Outer Gold Rim (1st rim of double-rimmed hexagon)
      const outerHexR = termRadius * 1.14;
      diamondHexagonPath(sg, scx, scy, outerHexR);
      sg.fillStyle = isLight ? '#fffbeb' : '#261404';
      sg.fill();

      sg.strokeStyle = `rgba(${rgbStr}, ${isLit ? 0.48 : 0.32})`;
      sg.lineWidth = Math.max(4.5, termRadius * 0.4);
      sg.stroke();

      sg.strokeStyle = isLit ? core : primary;
      sg.lineWidth = Math.max(2.0, termRadius * 0.18);
      sg.stroke();

      // Inner Gold Core + 2nd Rim (gleaming metallic diamond-hexagon ready for bold "2x" badge)
      const innerHexR = termRadius * 0.84;
      const coreGrad = sg.createLinearGradient(scx - innerHexR, scy - innerHexR, scx + innerHexR, scy + innerHexR);
      coreGrad.addColorStop(0, core);
      coreGrad.addColorStop(0.5, bright);
      coreGrad.addColorStop(1, primary);
      diamondHexagonPath(sg, scx, scy, innerHexR);
      sg.fillStyle = coreGrad;
      sg.fill();

      sg.strokeStyle = isLit ? '#ffffff' : (isLight ? '#92400e' : core);
      sg.lineWidth = Math.max(1.2, termRadius * 0.11);
      sg.stroke();

      return { canvas: sockCanvas, size: sockSize };
    }

    // 2) NORMAL TARGET (◎): Emerald Green + Chamfered Octagon + High-Contrast Backing Plate
    const backHalf = termRadius * 1.22;
    const backCut = backHalf * 0.42;
    chamferedOctagonPath(sg, scx, scy, backHalf, backCut);
    sg.fillStyle = backingFill;
    sg.fill();
    sg.strokeStyle = backingRim;
    sg.lineWidth = 1.1;
    sg.lineJoin = 'round';
    sg.stroke();

    const half = termRadius * 1.02;
    const cut = half * 0.42;
    chamferedOctagonPath(sg, scx, scy, half, cut);
    sg.fillStyle = isLit
      ? (isLight ? '#d1fae5' : '#09241b')
      : (isLight ? '#ffffff' : '#071713');
    sg.fill();

    sg.strokeStyle = `rgba(${rgbStr}, ${isLit ? 0.46 : 0.28})`;
    sg.lineWidth = Math.max(4.5, termRadius * 0.4);
    sg.stroke();

    chamferedOctagonPath(sg, scx, scy, half, cut);
    sg.strokeStyle = isLit ? bright : primary;
    sg.lineWidth = Math.max(2.1, termRadius * 0.2);
    sg.stroke();

    if (isLit) {
      const litGrad = sg.createRadialGradient(scx, scy, 0.5, scx, scy, half * 0.85);
      litGrad.addColorStop(0, core);
      litGrad.addColorStop(0.55, `rgba(${rgbStr}, 0.58)`);
      litGrad.addColorStop(1, `rgba(${rgbStr}, 0.08)`);
      chamferedOctagonPath(sg, scx, scy, half * 0.84, cut * 0.84);
      sg.fillStyle = litGrad;
      sg.fill();
    }

    // Crisp Target Crosshair / Concentric Receiver Ring Icon (◎ + 4 ticks)
    const outerRingR = termRadius * 0.54;
    sg.beginPath();
    sg.arc(scx, scy, outerRingR, 0, Math.PI * 2);
    sg.strokeStyle = isLit ? core : primary;
    sg.globalAlpha = isLit ? 0.96 : 0.9;
    sg.lineWidth = Math.max(1.3, termRadius * 0.12);
    sg.stroke();

    const innerRingR = termRadius * 0.23;
    sg.beginPath();
    sg.arc(scx, scy, innerRingR, 0, Math.PI * 2);
    if (isLit) {
      sg.fillStyle = core;
      sg.fill();
    } else {
      sg.strokeStyle = isLight ? primary : bright;
      sg.lineWidth = Math.max(1.2, termRadius * 0.11);
      sg.stroke();
    }

    const tickIn = outerRingR - termRadius * 0.12;
    const tickOut = outerRingR + termRadius * 0.21;
    sg.beginPath();
    sg.moveTo(scx, scy - tickOut); sg.lineTo(scx, scy - tickIn);
    sg.moveTo(scx, scy + tickIn); sg.lineTo(scx, scy + tickOut);
    sg.moveTo(scx - tickOut, scy); sg.lineTo(scx - tickIn, scy);
    sg.moveTo(scx + tickIn, scy); sg.lineTo(scx + tickOut, scy);
    sg.strokeStyle = isLit ? core : (isLight ? primary : bright);
    sg.globalAlpha = 1;
    sg.lineWidth = Math.max(1.3, termRadius * 0.12);
    sg.lineCap = 'round';
    sg.stroke();

    return { canvas: sockCanvas, size: sockSize };
  }

  function buildSparkParticleSprite(core, primary, rgbStr) {
    const { canvas: pCanvas, ctx: pg } = createOffscreen(16, 16);
    const pGrad = pg.createRadialGradient(8, 8, 0.5, 8, 8, 8);
    pGrad.addColorStop(0, core);
    pGrad.addColorStop(0.45, primary);
    pGrad.addColorStop(1, `rgba(${rgbStr}, 0)`);
    pg.fillStyle = pGrad;
    pg.beginPath();
    pg.arc(8, 8, 8, 0, Math.PI * 2);
    pg.fill();
    return pCanvas;
  }

  // =========================================================================
  // Shared Smooth PCB Trace Geometry & Zero-GC Path-Following Helpers
  // Pre-samples quadratic Bézier corner fillets (radius ~10-14px, clamped <= 40%
  // of shorter adjacent segment) + cumulative arc-length tables ONCE on rebuild.
  // =========================================================================
  function buildSmoothPcbPolyline(rawPts, cornerRadius = 12, stepsPerBend = 6) {
    if (!rawPts || rawPts.length < 2) return null;

    // Normalize input points ({x,y} or [x,y]) & deduplicate micro-segments (< 0.5px)
    const clean = [];
    for (let i = 0; i < rawPts.length; i++) {
      const p = rawPts[i];
      const x = Array.isArray(p) ? p[0] : p.x;
      const y = Array.isArray(p) ? p[1] : p.y;
      if (clean.length === 0) {
        clean.push({ x, y });
      } else {
        const prev = clean[clean.length - 1];
        if (Math.hypot(x - prev.x, y - prev.y) >= 0.5) {
          clean.push({ x, y });
        }
      }
    }
    if (clean.length < 2) return null;

    const smoothPts = [clean[0]];
    for (let i = 1; i < clean.length - 1; i++) {
      const a = clean[i - 1];
      const p = clean[i];
      const b = clean[i + 1];

      const v1x = p.x - a.x;
      const v1y = p.y - a.y;
      const len1 = Math.hypot(v1x, v1y);
      const v2x = b.x - p.x;
      const v2y = b.y - p.y;
      const len2 = Math.hypot(v2x, v2y);

      if (len1 < 1 || len2 < 1) {
        smoothPts.push(p);
        continue;
      }

      const u1x = v1x / len1;
      const u1y = v1y / len1;
      const u2x = v2x / len2;
      const u2y = v2y / len2;
      const dot = u1x * u2x + u1y * u2y;

      // Nearly collinear -> no bend fillet needed
      if (dot > 0.9985) {
        smoothPts.push(p);
        continue;
      }

      // Safely clamp fillet inset to <= 40% of the shorter adjacent segment
      const inset = Math.min(cornerRadius, len1 * 0.4, len2 * 0.4);
      if (inset < 1.2) {
        smoothPts.push(p);
        continue;
      }

      const t1x = p.x - u1x * inset;
      const t1y = p.y - u1y * inset;
      const t2x = p.x + u2x * inset;
      const t2y = p.y + u2y * inset;

      // Pre-sample tangent-continuous quadratic Bézier fillet from T1 -> P -> T2
      for (let s = 0; s <= stepsPerBend; s++) {
        const t = s / stepsPerBend;
        const inv = 1 - t;
        const qx = inv * inv * t1x + 2 * inv * t * p.x + t * t * t2x;
        const qy = inv * inv * t1y + 2 * inv * t * p.y + t * t * t2y;
        const last = smoothPts[smoothPts.length - 1];
        if (Math.hypot(qx - last.x, qy - last.y) >= 0.4) {
          smoothPts.push({ x: qx, y: qy });
        }
      }
    }

    const lastRaw = clean[clean.length - 1];
    const lastSmooth = smoothPts[smoothPts.length - 1];
    if (Math.hypot(lastRaw.x - lastSmooth.x, lastRaw.y - lastSmooth.y) >= 0.4) {
      smoothPts.push(lastRaw);
    }

    const n = smoothPts.length;
    if (n < 2) return null;

    // Precompute cumulative arc-length table ONCE on rebuild (Zero-GC binary search at runtime)
    const cumLen = new Float32Array(n);
    let totalLen = 0;
    cumLen[0] = 0;
    for (let i = 1; i < n; i++) {
      totalLen += Math.hypot(smoothPts[i].x - smoothPts[i - 1].x, smoothPts[i].y - smoothPts[i - 1].y);
      cumLen[i] = totalLen;
    }
    if (totalLen < 8) return null;

    return {
      pts: smoothPts,
      cumLen,
      totalLen,
      endPt: smoothPts[n - 1],
    };
  }

  function buildStaticSceneCache(theme) {
    const { width, height, boardX, boardY, boardW, boardH, boardPad, cellSize, trayX, trayY, trayW, trayH } = layout;
    const { canvas: sc, ctx: g } = createOffscreen(width, height);

    const frameX = boardX - boardPad;
    const frameY = boardY - boardPad;
    const frameW = boardW + boardPad * 2;
    const frameH = boardH + boardPad * 2;
    const frameRadius = Math.max(14, cellSize * 0.34);

    // =========================================================================
    // Full-Viewport Procedural Architectural PCB Trace Network (Baked Once!)
    // Anchored directly to the board's rows, columns & outer perimeter (8-12% calm idle opacity)
    // =========================================================================
    const pcbTraces = [];
    const voltageNodes = [];

    function pushPcbTrace(pts, side, gridIndex, isPrimary = true) {
      const smooth = buildSmoothPcbPolyline(pts, 12, 6);
      if (!smooth || smooth.totalLen < 10) return;
      pcbTraces.push({
        pts: smooth.pts,
        cumLen: smooth.cumLen,
        totalLen: smooth.totalLen,
        side,
        gridIndex,
        isPrimary,
        nodeGlow: 0,
        endPt: smooth.endPt,
      });
    }

    // Helper: pick evenly distributed grid row/col indices so traces align precisely with board cells
    function pickAlignedIndices(count, maxTracks) {
      if (count <= maxTracks) {
        const arr = [];
        for (let i = 0; i < count; i++) arr.push(i);
        return arr;
      }
      const arr = [];
      for (let i = 0; i < maxTracks; i++) {
        const idx = Math.round((i / Math.max(1, maxTracks - 1)) * (count - 1));
        if (arr[arr.length - 1] !== idx) arr.push(idx);
      }
      return arr;
    }

    const isWide = width >= 680;
    const rowTracks = pickAlignedIndices(state.gridRows, isWide ? 6 : 4);
    const colTracks = pickAlignedIndices(state.gridCols, isWide ? 5 : 3);
    const leftSpace = frameX;
    const rightSpace = width - (frameX + frameW);
    const topSpace = frameY;
    const bottomSpace = height - (frameY + frameH);

    // 1. Subtle architectural PCB dot matrix across full stage (calm, 0 distraction)
    const dotStep = isWide ? 44 : 36;
    g.save();
    g.fillStyle = theme.isLight ? 'rgba(51, 65, 85, 0.065)' : `rgba(${theme.traceRgb || theme.accentRgb}, 0.05)`;
    for (let dy = dotStep * 0.5; dy < height; dy += dotStep) {
      for (let dx = dotStep * 0.5; dx < width; dx += dotStep) {
        if (dx > frameX - 4 && dx < frameX + frameW + 4 && dy > frameY - 4 && dy < frameY + frameH + 4) continue;
        g.fillRect(dx, dy, 1.4, 1.4);
      }
    }
    g.restore();

    // 2. Left-edge traces radiating from board row centers toward left viewport edge & corners
    if (leftSpace > 18) {
      const midIdx = (rowTracks.length - 1) * 0.5;
      for (let i = 0; i < rowTracks.length; i++) {
        const r = rowTracks[i];
        const ry = boardY + (r + 0.5) * cellSize;
        const spread = (i - midIdx) / Math.max(1, midIdx || 1); // -1 .. +1
        const reach = Math.max(20, leftSpace - 10);
        const jogX1 = frameX - reach * (0.24 + (i % 2) * 0.1);
        const jogY = Math.max(14, Math.min(height - 14, ry + spread * Math.min(82, height * 0.13)));
        const chamferDx = Math.min(Math.abs(jogY - ry), reach * 0.34);
        const jogX2 = Math.max(10, jogX1 - chamferDx);
        const endX = Math.max(8, frameX - reach * (i === 0 || i === rowTracks.length - 1 ? 0.96 : 0.78 + (i % 2) * 0.14));
        pushPcbTrace(
          [
            { x: frameX, y: ry },
            { x: jogX1, y: ry },
            { x: jogX2, y: jogY },
            { x: endX, y: jogY },
          ],
          'left',
          r,
          true
        );
      }
    }

    // 3. Right-edge traces: on wide landscape tablets bridge board -> side tray -> right edge!
    if (layout.isSideTray) {
      const gapX = trayX - (frameX + frameW);
      const farRightSpace = width - (trayX + trayW);
      const midIdx = (rowTracks.length - 1) * 0.5;
      for (let i = 0; i < rowTracks.length; i++) {
        const r = rowTracks[i];
        const ry = boardY + (r + 0.5) * cellSize;
        const spread = (i - midIdx) / Math.max(1, midIdx || 1);
        // Short clean bridge from board right edge into side tray
        if (gapX > 8 && ry >= trayY + 12 && ry <= trayY + trayH - 12) {
          pushPcbTrace(
            [
              { x: frameX + frameW, y: ry },
              { x: trayX, y: ry },
            ],
            'right',
            r,
            false
          );
        }
        // Main outward bus from side tray right edge to viewport edge & corners
        if (farRightSpace > 18) {
          const startX = ry >= trayY + 10 && ry <= trayY + trayH - 10 ? trayX + trayW : frameX + frameW;
          const avail = width - startX - 10;
          const jogX1 = startX + avail * (0.26 + (i % 2) * 0.1);
          const jogY = Math.max(14, Math.min(height - 14, ry + spread * Math.min(82, height * 0.13)));
          const chamferDx = Math.min(Math.abs(jogY - ry), avail * 0.34);
          const jogX2 = Math.min(width - 10, jogX1 + chamferDx);
          const endX = Math.min(width - 8, startX + avail * (i === 0 || i === rowTracks.length - 1 ? 0.96 : 0.8 + (i % 2) * 0.12));
          pushPcbTrace(
            [
              { x: startX, y: ry },
              { x: jogX1, y: ry },
              { x: jogX2, y: jogY },
              { x: endX, y: jogY },
            ],
            'right',
            r,
            true
          );
        }
      }
    } else if (rightSpace > 18) {
      const midIdx = (rowTracks.length - 1) * 0.5;
      for (let i = 0; i < rowTracks.length; i++) {
        const r = rowTracks[i];
        const ry = boardY + (r + 0.5) * cellSize;
        const spread = (i - midIdx) / Math.max(1, midIdx || 1);
        const reach = Math.max(20, rightSpace - 10);
        const startX = frameX + frameW;
        const jogX1 = startX + reach * (0.24 + (i % 2) * 0.1);
        const jogY = Math.max(14, Math.min(height - 14, ry + spread * Math.min(64, height * 0.1)));
        const chamferDx = Math.min(Math.abs(jogY - ry), reach * 0.34);
        const jogX2 = Math.min(width - 10, jogX1 + chamferDx);
        const endX = Math.min(width - 8, startX + reach * (i === 0 || i === rowTracks.length - 1 ? 0.95 : 0.78 + (i % 2) * 0.12));
        pushPcbTrace(
          [
            { x: startX, y: ry },
            { x: jogX1, y: ry },
            { x: jogX2, y: jogY },
            { x: endX, y: jogY },
          ],
          'right',
          r,
          true
        );
      }
    }

    // 4. Top-edge column traces fanning cleanly toward top corners
    if (topSpace > 16) {
      const midC = (colTracks.length - 1) * 0.5;
      for (let i = 0; i < colTracks.length; i++) {
        const c = colTracks[i];
        const cx = boardX + (c + 0.5) * cellSize;
        const spread = (i - midC) / Math.max(1, midC || 1);
        const reach = Math.max(14, topSpace - 8);
        const jogY1 = frameY - reach * 0.36;
        const jogX = Math.max(14, Math.min(width - 14, cx + spread * Math.min(96, width * 0.12)));
        const chamferDy = Math.min(Math.abs(jogX - cx) * 0.7, reach * 0.36);
        const jogY2 = Math.max(8, jogY1 - chamferDy);
        const endY = Math.max(6, frameY - reach * 0.92);
        pushPcbTrace(
          [
            { x: cx, y: frameY },
            { x: cx, y: jogY1 },
            { x: jogX, y: jogY2 },
            { x: jogX, y: endY },
          ],
          'top',
          c,
          true
        );
      }
    }

    // 5. Bottom-edge column traces (bridge into bottom tray on portrait; fan to bottom corners on landscape)
    if (bottomSpace > 16) {
      const midC = (colTracks.length - 1) * 0.5;
      for (let i = 0; i < colTracks.length; i++) {
        const c = colTracks[i];
        const cx = boardX + (c + 0.5) * cellSize;
        const spread = (i - midC) / Math.max(1, midC || 1);
        if (!layout.isSideTray && trayY > frameY + frameH + 8) {
          pushPcbTrace(
            [
              { x: cx, y: frameY + frameH },
              { x: cx, y: trayY },
            ],
            'bottom',
            c,
            true
          );
        } else {
          const reach = Math.max(14, bottomSpace - 8);
          const startY = frameY + frameH;
          const jogY1 = startY + reach * 0.36;
          const jogX = Math.max(14, Math.min(width - 14, cx + spread * Math.min(96, width * 0.12)));
          const chamferDy = Math.min(Math.abs(jogX - cx) * 0.7, reach * 0.36);
          const jogY2 = Math.min(height - 8, jogY1 + chamferDy);
          const endY = Math.min(height - 6, startY + reach * 0.92);
          pushPcbTrace(
            [
              { x: cx, y: startY },
              { x: cx, y: jogY1 },
              { x: jogX, y: jogY2 },
              { x: jogX, y: endY },
            ],
            'bottom',
            c,
            true
          );
        }
      }
    }

    // 6. Perimeter Voltage indicator node positions (8 subtle steady nodes framing the board)
    const vOffsets = [0.22, 0.78];
    for (let i = 0; i < vOffsets.length; i++) {
      const f = vOffsets[i];
      if (frameX > 16) voltageNodes.push({ x: Math.max(8, frameX - 11), y: frameY + frameH * f });
      if (width - (frameX + frameW) > 16) voltageNodes.push({ x: Math.min(width - 8, frameX + frameW + 11), y: frameY + frameH * f });
      if (frameY > 14) voltageNodes.push({ x: frameX + frameW * f, y: Math.max(7, frameY - 10) });
      if (height - (frameY + frameH) > 14) voltageNodes.push({ x: frameX + frameW * f, y: Math.min(height - 7, frameY + frameH + 10) });
    }

    layout.pcbTraces = pcbTraces;
    layout.tracePaths = pcbTraces.map((trObj) => trObj.pts);
    layout.voltageNodes = voltageNodes;

    // Bake static PCB traces, hollow vias & subtle corner IC pad clusters onto staticScene (8-12% calm opacity!)
    g.save();
    const traceColor = theme.isLight
      ? 'rgba(51, 65, 85, 0.115)'
      : `rgba(${theme.traceRgb || theme.accentRgb}, 0.11)`;
    const nodeRingColor = theme.isLight
      ? 'rgba(51, 65, 85, 0.24)'
      : `rgba(${theme.traceRgb || theme.accentRgb}, 0.24)`;
    const nodeFillBg = theme.isLight ? '#edf2f7' : (theme.metaTheme || '#08101e');

    g.strokeStyle = traceColor;
    g.lineWidth = 1.45;
    g.lineCap = 'round';
    g.lineJoin = 'round';

    for (let i = 0; i < pcbTraces.length; i++) {
      const trObj = pcbTraces[i];
      const pts = trObj.pts;
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let j = 1; j < pts.length; j++) g.lineTo(pts[j].x, pts[j].y);
      g.stroke();

      if (trObj.isPrimary) {
        const last = trObj.endPt;
        g.beginPath();
        g.arc(last.x, last.y, 3.3, 0, Math.PI * 2);
        g.fillStyle = nodeFillBg;
        g.fill();
        g.strokeStyle = nodeRingColor;
        g.lineWidth = 1.3;
        g.stroke();
        g.strokeStyle = traceColor;
        g.lineWidth = 1.45;
      }
    }

    // Subtle architectural IC pad clusters in wide tablet corners (calm ~9% opacity)
    if (isWide && leftSpace > 96) {
      const pads = [
        { x: Math.max(22, leftSpace * 0.28), y: Math.max(30, frameY * 0.55) },
        { x: Math.max(22, leftSpace * 0.28), y: Math.min(height - 44, frameY + frameH + (height - (frameY + frameH)) * 0.45) },
      ];
      g.strokeStyle = traceColor;
      g.fillStyle = traceColor;
      g.lineWidth = 1.1;
      for (let i = 0; i < pads.length; i++) {
        const px = pads[i].x;
        const py = pads[i].y;
        roundRectPath(g, px, py, 16, 16, 3.5);
        g.stroke();
        g.fillRect(px + 5, py + 5, 6, 6);
        // Tiny IC pins
        g.beginPath();
        g.moveTo(px + 4, py - 4); g.lineTo(px + 4, py);
        g.moveTo(px + 12, py - 4); g.lineTo(px + 12, py);
        g.moveTo(px + 4, py + 16); g.lineTo(px + 4, py + 20);
        g.moveTo(px + 12, py + 16); g.lineTo(px + 12, py + 20);
        g.stroke();
      }
    }

    // Draw resting perimeter Voltage indicator sockets (dim until charged)
    for (let i = 0; i < voltageNodes.length; i++) {
      const vn = voltageNodes[i];
      g.beginPath();
      g.arc(vn.x, vn.y, 2.5, 0, Math.PI * 2);
      g.fillStyle = nodeRingColor;
      g.fill();
    }
    g.restore();

    // =========================================================================
    // Physical "Tabletop Toy" Molded Board Chassis + Recessed Grid Wells (Baked Once!)
    // =========================================================================
    // Soft ambient contact shadow beneath the 3D base lip (ZERO shadowBlur)
    const shadowBaseAlpha = theme.isLight ? 0.055 : 0.16;
    for (let s = 3; s >= 1; s--) {
      const expand = s * 3.5;
      roundRectPath(
        g,
        frameX - expand * 0.35,
        frameY + 6 + s * 2.4,
        frameW + expand * 0.7,
        frameH + expand * 0.45,
        frameRadius + expand * 0.3
      );
      g.fillStyle = `rgba(15, 23, 42, ${shadowBaseAlpha / s + (theme.isLight ? 0.015 : 0.06)})`;
      g.fill();
    }

    // Physical 6px darker bottom 3D base extrusion lip
    const chassisLip = 6;
    const lipFill = theme.isLight
      ? '#b7c7da'
      : theme.id === 'amber'
        ? '#0d0705'
        : theme.id === 'emerald'
          ? '#030e0a'
          : theme.id === 'pink'
            ? '#080512'
            : theme.id === 'solar'
              ? '#0b0306'
              : theme.id === 'mono'
                ? '#050507'
                : '#050b16';
    roundRectPath(g, frameX, frameY + chassisLip, frameW, frameH, frameRadius);
    g.fillStyle = lipFill;
    g.fill();

    // Molded main hardware chassis bezel
    roundRectPath(g, frameX, frameY, frameW, frameH, frameRadius);
    g.fillStyle = theme.boardBg;
    g.fill();

    // Crisp outer chassis contour
    g.strokeStyle = theme.isLight ? 'rgba(148, 163, 184, 0.55)' : `rgba(${theme.accentRgb}, 0.22)`;
    g.lineWidth = 1.3;
    g.stroke();

    // Tactile top bezel specular highlight rim (gives molded plastic/anodized hardware feel)
    g.save();
    roundRectPath(g, frameX + 1, frameY + 1, frameW - 2, frameH - 2, Math.max(10, frameRadius - 1));
    g.clip();
    g.beginPath();
    g.moveTo(frameX + frameRadius * 0.6, frameY + 1.4);
    g.lineTo(frameX + frameW - frameRadius * 0.6, frameY + 1.4);
    g.strokeStyle = theme.isLight ? 'rgba(255, 255, 255, 0.88)' : 'rgba(255, 255, 255, 0.14)';
    g.lineWidth = 1.8;
    g.stroke();
    g.restore();

    // Dynamic gridRows x gridCols softly recessed inner grid wells (baked once into static canvas)
    const cellGap = Math.max(1.8, cellSize * 0.065);
    const cellR = Math.max(5, cellSize * 0.18);
    const wellTopShadow = theme.isLight ? 'rgba(15, 23, 42, 0.11)' : 'rgba(2, 6, 23, 0.34)';
    const wellBottomLip = theme.isLight ? 'rgba(255, 255, 255, 0.62)' : 'rgba(255, 255, 255, 0.045)';
    for (let r = 0; r < state.gridRows; r++) {
      for (let c = 0; c < state.gridCols; c++) {
        const cx = boardX + c * cellSize + cellGap;
        const cy = boardY + r * cellSize + cellGap;
        const cs = cellSize - cellGap * 2;
        roundRectPath(g, cx, cy, cs, cs, cellR);
        g.fillStyle = (r + c) % 2 === 0 ? theme.cellA : theme.cellB;
        g.fill();

        // Subtle recessed inner top shadow + soft bottom edge catchlight
        g.save();
        roundRectPath(g, cx, cy, cs, cs, cellR);
        g.clip();
        g.beginPath();
        g.moveTo(cx + 1, cy + 1.2);
        g.lineTo(cx + cs - 1, cy + 1.2);
        g.strokeStyle = wellTopShadow;
        g.lineWidth = 2.0;
        g.stroke();

        g.beginPath();
        g.moveTo(cx + 2, cy + cs - 0.8);
        g.lineTo(cx + cs - 2, cy + cs - 0.8);
        g.strokeStyle = wellBottomLip;
        g.lineWidth = 1.2;
        g.stroke();
        g.restore();
      }
    }

    // =========================================================================
    // De-Boxed Tabletop Piece Dock: Soft Recessed Piece Well Pads (NO harsh sidebar box or <hr> lines!)
    // =========================================================================
    // Ultra-soft recessed tabletop pad mat (zero harsh 1px HTML card outline)
    roundRectPath(g, trayX, trayY, trayW, trayH, 22);
    g.fillStyle = theme.isLight ? 'rgba(203, 213, 225, 0.38)' : 'rgba(2, 6, 23, 0.34)';
    g.fill();

    // 3 gentle tactile soft-well pads for the draggable pieces (crisp legibility on phones & tablets)
    const padFill = theme.isLight ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 255, 255, 0.055)';
    const padBorder = theme.isLight ? 'rgba(148, 163, 184, 0.34)' : 'rgba(255, 255, 255, 0.09)';
    const padShadow = theme.isLight ? 'rgba(15, 23, 42, 0.06)' : 'rgba(2, 6, 23, 0.28)';
    for (let i = 0; i < TRAY_SLOTS; i++) {
      const sr = layout.slotRects[i];
      if (!sr) continue;
      const insetX = Math.max(4, Math.min(8, sr.w * 0.055));
      const insetY = Math.max(4, Math.min(8, sr.h * 0.055));
      const wx = sr.x + insetX;
      const wy = sr.y + insetY;
      const ww = Math.max(12, sr.w - insetX * 2);
      const wh = Math.max(12, sr.h - insetY * 2);
      const wr = Math.min(18, Math.min(ww, wh) * 0.2);

      roundRectPath(g, wx, wy, ww, wh, wr);
      g.fillStyle = padFill;
      g.fill();
      g.strokeStyle = padBorder;
      g.lineWidth = 1.1;
      g.stroke();

      // Subtle inner top bevel so each slot feels like a gently molded tray well
      g.save();
      roundRectPath(g, wx, wy, ww, wh, wr);
      g.clip();
      g.beginPath();
      g.moveTo(wx + 4, wy + 1);
      g.lineTo(wx + ww - 4, wy + 1);
      g.strokeStyle = padShadow;
      g.lineWidth = 1.6;
      g.stroke();
      g.restore();
    }

    // Distinct Recessed Hold / Storage Pocket Pad (unmistakable storage pocket with dashed inner well)
    const holdR = layout.holdRect;
    if (holdR) {
      const hr = 16;
      roundRectPath(g, holdR.x, holdR.y, holdR.w, holdR.h, hr);
      g.fillStyle = theme.isLight ? 'rgba(226, 232, 240, 0.72)' : 'rgba(4, 9, 20, 0.56)';
      g.fill();

      // Recessed pocket top inner shadow
      g.save();
      roundRectPath(g, holdR.x, holdR.y, holdR.w, holdR.h, hr);
      g.clip();
      g.beginPath();
      g.moveTo(holdR.x + 6, holdR.y + 1.5);
      g.lineTo(holdR.x + holdR.w - 6, holdR.y + 1.5);
      g.strokeStyle = theme.isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(0, 0, 0, 0.45)';
      g.lineWidth = 2.6;
      g.stroke();
      g.restore();

      // Clean dashed inner pocket frame
      g.save();
      roundRectPath(g, holdR.x + 2, holdR.y + 2, holdR.w - 4, holdR.h - 4, hr - 2);
      g.setLineDash([5, 4]);
      g.strokeStyle = theme.isLight ? 'rgba(2, 132, 199, 0.42)' : `rgba(${theme.accentRgb}, 0.34)`;
      g.lineWidth = 1.4;
      g.stroke();
      g.setLineDash([]);
      g.restore();
    }

    cache.staticScene = sc;
    initBackgroundPulses();
  }

  function initBackgroundPulses() {
    const traces = layout.pcbTraces || [];
    const primaryIndices = [];
    for (let i = 0; i < traces.length; i++) {
      if (traces[i].isPrimary) primaryIndices.push(i);
    }
    const count = primaryIndices.length === 0 ? 0 : Math.min(MAX_BG_PULSES, Math.min(5, primaryIndices.length));
    for (let i = 0; i < MAX_BG_PULSES; i++) {
      const slot = bgPulsePool[i];
      if (i < count) {
        slot.active = true;
        slot.traceIdx = primaryIndices[(i * 2) % primaryIndices.length];
        slot.progress = (i * 0.21) % 1;
        slot.speed = 0.075 + (i % 3) * 0.025;
        slot.dir = 1;
      } else {
        slot.active = false;
      }
    }
  }

  function launchPcbWave(traceIdx, tone = 'primary', speed = 1.75, tailLen = 0.26, width = 2.4, alpha = 0.92) {
    if (!isBgAnimationActive() || state.screen !== 'playing') return;
    const traces = layout.pcbTraces;
    if (!traces || traceIdx < 0 || traceIdx >= traces.length) return;
    const w = acquirePcbWave();
    w.traceIdx = traceIdx;
    w.progress = 0;
    w.speed = speed;
    w.tailLen = tailLen;
    w.tone = tone;
    w.width = width;
    w.alpha = alpha;
  }

  function firePcbCircuitWave(inputTerm, outputTerm, isGolden = false) {
    if (!isBgAnimationActive()) return;
    const traces = layout.pcbTraces || [];
    if (traces.length === 0) return;
    const sides = new Set();
    if (inputTerm && inputTerm.side) sides.add(inputTerm.side);
    if (outputTerm && outputTerm.side) sides.add(outputTerm.side);
    if (sides.size === 0) { sides.add('left'); sides.add('right'); }

    let launched = 0;
    for (let i = 0; i < traces.length; i++) {
      const trObj = traces[i];
      if (sides.has(trObj.side) || (trObj.isPrimary && i % 3 === 0)) {
        const tone = isGolden
          ? (launched % 2 === 0 ? 'gold' : 'primary')
          : (launched % 3 === 1 ? 'secondary' : 'primary');
        launchPcbWave(i, tone, 1.7 + (launched % 3) * 0.18, 0.3, isGolden ? 2.8 : 2.4, 0.96);
        launched++;
      }
    }
  }

  function firePcbLineSignals(fullRows, fullCols, comboMult = 1) {
    if (!isBgAnimationActive()) return;
    const traces = layout.pcbTraces || [];
    if (traces.length === 0) return;
    const boost = Math.min(0.45, Math.max(0, (comboMult - 1) * 0.14));
    const tone = comboMult >= 3 ? 'secondary' : 'primary';

    // Align outward signals with the nearest left & right traces for each cleared row
    for (let rIdx = 0; rIdx < fullRows.length; rIdx++) {
      const r = fullRows[rIdx];
      let bestL = -1; let bestLDist = 999;
      let bestR = -1; let bestRDist = 999;
      for (let i = 0; i < traces.length; i++) {
        if (!traces[i].isPrimary) continue;
        const dist = Math.abs(traces[i].gridIndex - r);
        if (traces[i].side === 'left' && dist < bestLDist) { bestLDist = dist; bestL = i; }
        if (traces[i].side === 'right' && dist < bestRDist) { bestRDist = dist; bestR = i; }
      }
      if (bestL !== -1) launchPcbWave(bestL, tone, 1.45 + boost, 0.22, 2.0 + boost, 0.8);
      if (bestR !== -1) launchPcbWave(bestR, tone, 1.45 + boost, 0.22, 2.0 + boost, 0.8);
    }

    // Align outward signals with the nearest top & bottom traces for each cleared column
    for (let cIdx = 0; cIdx < fullCols.length; cIdx++) {
      const c = fullCols[cIdx];
      let bestT = -1; let bestTDist = 999;
      let bestB = -1; let bestBDist = 999;
      for (let i = 0; i < traces.length; i++) {
        if (!traces[i].isPrimary) continue;
        const dist = Math.abs(traces[i].gridIndex - c);
        if (traces[i].side === 'top' && dist < bestTDist) { bestTDist = dist; bestT = i; }
        if (traces[i].side === 'bottom' && dist < bestBDist) { bestBDist = dist; bestB = i; }
      }
      if (bestT !== -1) launchPcbWave(bestT, tone, 1.5 + boost, 0.22, 2.0 + boost, 0.8);
      if (bestB !== -1) launchPcbWave(bestB, tone, 1.5 + boost, 0.22, 2.0 + boost, 0.8);
    }
  }

  function firePcbEmpRadialWave(isGolden = false) {
    if (!isBgAnimationActive()) return;
    const traces = layout.pcbTraces || [];
    for (let i = 0; i < traces.length; i++) {
      if (!traces[i].isPrimary) continue;
      const tone = isGolden ? 'gold' : (i % 2 === 0 ? 'primary' : 'secondary');
      launchPcbWave(i, tone, 2.05, 0.32, 2.7, 0.98);
    }
  }

  function rebuildBlockSpritesOnly() {
    if (layout.width <= 0 || layout.cellSize <= 0) return;
    try {
      cache.boardTiles.clear();
      cache.trayTiles.clear();
      for (let i = 0; i < JEWEL_PALETTE.length; i++) {
        const col = JEWEL_PALETTE[i];
        cache.boardTiles.set(col.name, buildTileSprite(layout.cellSize, col));
        cache.trayTiles.set(col.name, buildTileSprite(layout.trayCellSize, col));
      }
    } catch {
      // Defensive guard: never crash on transient Android WebView canvas failure
    }
  }

  function rebuildAllCaches() {
    if (layout.width <= 0 || layout.height <= 0 || layout.cellSize <= 0) return;
    try {
      const theme = getActiveTheme();
      rebuildBlockSpritesOnly();

      cache.energizedOverlay = buildEnergizedOverlaySprite(layout.cellSize, theme);
      cache.fuseLockedOverlay = buildFuseLockedOverlaySprite(layout.cellSize);
      cache.fuseCrackedOverlay = buildFuseCrackedOverlaySprite(layout.cellSize);
      cache.insulatorTile = buildInsulatorTileSprite(layout.cellSize);
      cache.overheatOverlay = buildOverheatOverlaySprite(layout.cellSize);
      cache.diodeHOverlay = buildDiodeOverlaySprite(layout.cellSize, 'h', theme);
      cache.diodeVOverlay = buildDiodeOverlaySprite(layout.cellSize, 'v', theme);
      cache.diodeHTray = buildDiodeOverlaySprite(layout.trayCellSize, 'h', theme);
      cache.diodeVTray = buildDiodeOverlaySprite(layout.trayCellSize, 'v', theme);
      cache.chargedCoreBoard = buildChargedCoreOverlaySprite(layout.cellSize);
      cache.chargedCoreTray = buildChargedCoreOverlaySprite(layout.trayCellSize);
      cache.goldenChipBoard = buildGoldenChipSprite(layout.cellSize);
      cache.goldenChipTray = buildGoldenChipSprite(layout.trayCellSize);

      const sourcePal = getSourcePalette(theme);
      const targetPal = getTargetPalette(theme, false);
      const goldPal = getTargetPalette(theme, true);
      const aHalo = buildHaloSprite(layout.termRadius, sourcePal.rgb);
      const tHalo = buildHaloSprite(layout.termRadius, targetPal.rgb);
      const gHalo = buildHaloSprite(layout.termRadius, goldPal.rgb);
      cache.accentHalo = aHalo.canvas;
      cache.targetHalo = tHalo.canvas;
      cache.goldHalo = gHalo.canvas;
      cache.haloSize = aHalo.size;

      const inSock = buildSocketSprite(
        layout.termRadius, sourcePal.primary, sourcePal.bright, sourcePal.core, sourcePal.rgb, false, theme.isLight, 'input', false
      );
      const aSock = buildSocketSprite(
        layout.termRadius, targetPal.primary, targetPal.bright, targetPal.core, targetPal.rgb, false, theme.isLight, 'output', false
      );
      const litSock = buildSocketSprite(
        layout.termRadius, targetPal.primary, targetPal.bright, targetPal.core, targetPal.rgb, false, theme.isLight, 'output', true
      );
      const gSock = buildSocketSprite(
        layout.termRadius, goldPal.primary, goldPal.bright, goldPal.core, goldPal.rgb, true, theme.isLight, 'output', false
      );
      const gLitSock = buildSocketSprite(
        layout.termRadius, goldPal.primary, goldPal.bright, goldPal.core, goldPal.rgb, true, theme.isLight, 'output', true
      );
      cache.inputSocket = inSock.canvas;
      cache.accentSocket = aSock.canvas;
      cache.targetLitSocket = litSock.canvas;
      cache.goldSocket = gSock.canvas;
      cache.goldLitSocket = gLitSock.canvas;
      cache.socketSize = aSock.size;

      cache.accentParticle = buildSparkParticleSprite(theme.accentCore, theme.accent, theme.accentRgb);
      cache.goldParticle = buildSparkParticleSprite(GOLD_CORE, GOLD_PRIMARY, '251, 191, 36');

      buildStaticSceneCache(theme);
    } catch {
      // Defensive guard: never crash on transient GPU/offscreen failure
    }
  }

  function applyTheme(themeId, rebuildCanvas = true) {
    const id = isThemeUnlocked(themeId) ? themeId : 'cyan';
    profile.selectedTheme = id;
    const theme = THEMES[id];
    document.documentElement.setAttribute('data-theme', id);
    if (metaThemeColor) metaThemeColor.setAttribute('content', theme.metaTheme);
    try {
      const isNative = Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
      const capStatusBar = isNative && window.Capacitor.Plugins && window.Capacitor.Plugins.StatusBar;
      if (capStatusBar) {
        capStatusBar.setBackgroundColor({ color: theme.metaTheme }).catch(() => {});
        capStatusBar.setStyle({ style: theme.isLight ? 'LIGHT' : 'DARK' }).catch(() => {});
      }
    } catch {}
    saveProfile();
    if (rebuildCanvas && layout.width > 0) rebuildAllCaches();
    MenuCircuitBg.rebuild(theme, true);
  }

  function applySkin(skinId) {
    const id = isSkinUnlocked(skinId) ? skinId : 'jewel';
    profile.selectedSkin = id;
    saveProfile();
    rebuildBlockSpritesOnly();
  }

  function selectGridPreset(presetId) {
    const preset = GRID_PRESETS[presetId] || GRID_PRESETS['8x8'];
    profile.selectedGrid = preset.id;
    state.gridPreset = preset.id;
    state.gridRows = preset.rows;
    state.gridCols = preset.cols;
    saveProfile();

    // Defer heavy board/sprite rebuilds until PLAY is pressed so Start Screen switching is 0ms instant!
    syncStartScreenUI();
    renderGridPresetPicker();
    syncResumeButtonUI();
  }

  function selectRushDuration(sec) {
    const valid = normalizeRushDuration(sec);
    profile.selectedRushDuration = valid;
    state.rushDuration = valid;
    saveProfile();

    // Lightweight state-only update on Start Screen (zero board/background stutter!)
    syncStartScreenUI();
    renderGridPresetPicker();
    syncResumeButtonUI();
  }

  function applyTranslations() {
    document.documentElement.lang = profile.settings.lang;
    const nodes = document.querySelectorAll('[data-i18n]');
    for (let i = 0; i < nodes.length; i++) {
      const key = nodes[i].getAttribute('data-i18n');
      if (key) nodes[i].textContent = tr(key);
    }
    syncMuteButtonUI();
    syncVoltageAndStageUI(false);
    syncStartScreenUI();
    scanForFirstSeenTips();
    syncResumeButtonUI();
    renderGridPresetPicker();
    syncSettingsUI();
    syncPauseModeLabel();
    syncLevelObjectivesUI();
    if (!themesOverlay.classList.contains('hidden')) renderCustomizeModal();
    if (!badgesOverlay.classList.contains('hidden')) renderStatsBadgesModal();
    if (!levelSelectOverlay.classList.contains('hidden')) renderLevelSelectModal();
    if (!guideOverlay.classList.contains('hidden')) renderGuideModal();
    if (tutorial.active) syncTutorialBannerUI();
  }

  // =========================================================================
  // Dynamic Grid, Polyomino & Terminal Geometry Helpers
  // =========================================================================
  function createEmptyGrid(rows = state.gridRows, cols = state.gridCols) {
    return Array.from({ length: rows }, () => Array(cols).fill(null));
  }

  function cloneGrid(grid) {
    return grid.map((row) => row.slice());
  }

  function terminalEntryCell(term) {
    const maxR = state.gridRows - 1;
    const maxC = state.gridCols - 1;
    if (term.side === 'left') return { r: Math.min(maxR, term.index), c: 0 };
    if (term.side === 'right') return { r: Math.min(maxR, term.index), c: maxC };
    if (term.side === 'top') return { r: 0, c: Math.min(maxC, term.index) };
    return { r: maxR, c: Math.min(maxC, term.index) };
  }

  function terminalAnchor(term, useVisual = true) {
    const { boardX, boardY, boardW, boardH, boardPad, cellSize, termRadius } = layout;
    const idx = useVisual ? term.visualIndex : term.index;
    const offset = termRadius * 0.72;

    if (term.side === 'left') {
      const y = boardY + (idx + 0.5) * cellSize;
      return { x: boardX - boardPad - offset, y, prongX: boardX + 2, prongY: y };
    }
    if (term.side === 'right') {
      const y = boardY + (idx + 0.5) * cellSize;
      return { x: boardX + boardW + boardPad + offset, y, prongX: boardX + boardW - 2, prongY: y };
    }
    if (term.side === 'top') {
      const x = boardX + (idx + 0.5) * cellSize;
      return { x, y: boardY - boardPad - offset, prongX: x, prongY: boardY + 2 };
    }
    const x = boardX + (idx + 0.5) * cellSize;
    return { x, y: boardY + boardH + boardPad + offset, prongX: x, prongY: boardY + boardH - 2 };
  }

  function getActiveShapePool() {
    return getActiveGridPreset().miniPoolOnly ? MINI_SHAPE_LIBRARY : SHAPE_LIBRARY;
  }

  function getActiveRand() {
    if (state.mode === 'daily' && state.dailyRng) return state.dailyRng.next();
    if (state.runRng) return state.runRng.next();
    return Math.random();
  }

  function countShapeCells(shape) {
    let n = 0;
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c]) n++;
      }
    }
    return n;
  }

  function countOccupiedCells(board = state.grid) {
    let count = 0;
    for (let r = 0; r < state.gridRows; r++) {
      const row = board[r];
      for (let c = 0; c < state.gridCols; c++) {
        if (row[c] !== null) count++;
      }
    }
    return count;
  }

  function hasGoldenChipOnBoardOrTray() {
    for (let r = 0; r < state.gridRows; r++) {
      for (let c = 0; c < state.gridCols; c++) {
        if (state.grid[r][c] && state.grid[r][c].isGoldenChip) return true;
      }
    }
    for (let i = 0; i < TRAY_SLOTS; i++) {
      if (state.tray[i] && state.tray[i].goldenChip) return true;
    }
    if (state.holdPiece && state.holdPiece.goldenChip) return true;
    return false;
  }

  function makePieceFromShape(shape, embedGolden = false) {
    const color = JEWEL_PALETTE[Math.floor(getActiveRand() * JEWEL_PALETTE.length)];
    let goldenChip = null;
    if (embedGolden) {
      const coords = [];
      for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
          if (shape[r][c]) coords.push({ r, c });
        }
      }
      if (coords.length > 0) goldenChip = coords[Math.floor(getActiveRand() * coords.length)];
    }
    return {
      id: pieceIdCounter++,
      shape,
      rows: shape.length,
      cols: shape[0].length,
      cellCount: countShapeCells(shape),
      color,
      goldenChip,
      diode: null,       // { r, c, dir: 'h' | 'v' }
      chargedCore: null, // { r, c }
      canFit: true,
      spawnProgress: 0,
      rotateAnim: 0,
    };
  }

  function canPlace(shape, startRow, startCol, board = state.grid) {
    const rows = shape.length;
    const cols = shape[0].length;
    if (startRow < 0 || startCol < 0 || startRow + rows > state.gridRows || startCol + cols > state.gridCols) {
      return false;
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (shape[r][c] && board[startRow + r][startCol + c] !== null) return false;
      }
    }
    return true;
  }

  function canShapeFitAnywhere(shape, board = state.grid) {
    const maxR = state.gridRows - shape.length;
    const maxC = state.gridCols - shape[0].length;
    for (let r = 0; r <= maxR; r++) {
      for (let c = 0; c <= maxC; c++) {
        if (canPlace(shape, r, c, board)) return true;
      }
    }
    return false;
  }

  function canPieceFitAnywhere(piece, board = state.grid) {
    if (!piece) return false;
    return canShapeFitAnywhere(piece.shape, board);
  }

  // =========================================================================
  // Event-Driven 4-Directional BFS (Dynamic gridRows x gridCols)
  // =========================================================================
  const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  function isConductiveCell(cell) {
    return Boolean(cell && !cell.isInsulator);
  }

  function findPathBetweenTerminals(board, termA, termB) {
    const rows = state.gridRows;
    const cols = state.gridCols;
    const start = terminalEntryCell(termA);
    const end = terminalEntryCell(termB);
    if (!isConductiveCell(board[start.r][start.c]) || !isConductiveCell(board[end.r][end.c])) return null;

    const startIdx = start.r * cols + start.c;
    const endIdx = end.r * cols + end.c;
    if (startIdx === endIdx) return [{ r: start.r, c: start.c }];

    const queue = [startIdx];
    const visited = new Uint8Array(rows * cols);
    const parent = new Int16Array(rows * cols).fill(-1);
    visited[startIdx] = 1;

    let head = 0;
    while (head < queue.length) {
      const currIdx = queue[head++];
      if (currIdx === endIdx) {
        const path = [];
        let idx = currIdx;
        while (idx !== -1) {
          path.push({ r: (idx / cols) | 0, c: idx % cols });
          idx = parent[idx];
        }
        path.reverse();
        return path;
      }

      const r = (currIdx / cols) | 0;
      const c = currIdx % cols;
      for (let i = 0; i < 4; i++) {
        const nr = r + DIRS[i][0];
        const nc = c + DIRS[i][1];
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
          const nIdx = nr * cols + nc;
          if (!visited[nIdx] && isConductiveCell(board[nr][nc])) {
            visited[nIdx] = 1;
            parent[nIdx] = currIdx;
            queue.push(nIdx);
          }
        }
      }
    }

    return null;
  }

  function findActiveCircuitMatch(board) {
    let normalMatch = null;
    for (let i = 0; i < state.outputTerms.length; i++) {
      const out = state.outputTerms[i];
      const path = findPathBetweenTerminals(board, state.inputTerm, out);
      if (path) {
        if (out.isGolden) return { path, outputTerm: out };
        if (!normalMatch) normalMatch = { path, outputTerm: out };
      }
    }
    return normalMatch;
  }

  function floodMask(board, startR, startC) {
    const rows = state.gridRows;
    const cols = state.gridCols;
    const total = rows * cols;
    const mask = new Uint8Array(total);
    const dist = new Int16Array(total);
    dist.fill(-1);
    if (!board[startR] || !isConductiveCell(board[startR][startC])) {
      return { mask, dist, count: 0, maxDist: 0 };
    }

    const startIdx = startR * cols + startC;
    const queue = [startIdx];
    mask[startIdx] = 1;
    dist[startIdx] = 0;
    let maxDist = 0;
    let head = 0;
    while (head < queue.length) {
      const idx = queue[head++];
      const d = dist[idx];
      const r = (idx / cols) | 0;
      const c = idx % cols;
      for (let i = 0; i < 4; i++) {
        const nr = r + DIRS[i][0];
        const nc = c + DIRS[i][1];
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
          const nIdx = nr * cols + nc;
          if (!mask[nIdx] && isConductiveCell(board[nr][nc])) {
            mask[nIdx] = 1;
            const nd = d + 1;
            dist[nIdx] = nd;
            if (nd > maxDist) maxDist = nd;
            queue.push(nIdx);
          }
        }
      }
    }
    return { mask, dist, count: queue.length, maxDist };
  }

  function computeEnergizedState(triggerSnap = false) {
    const rows = state.gridRows;
    const cols = state.gridCols;
    const energizedIds = new Set();

    // True one-way power flow: live electricity flows ONLY from the ⚡ Power Source (inputTerm)!
    // Strictly event-driven BFS — caches distFromSource, directed edges, and near-goal state (0 BFS per frame).
    const inEntry = terminalEntryCell(state.inputTerm);
    const sourceRes = floodMask(state.grid, inEntry.r, inEntry.c);
    const mask = sourceRes.mask;
    const dist = sourceRes.dist;
    if (sourceRes.count > 0) energizedIds.add(0);

    const outEntries = [];
    for (let i = 0; i < state.outputTerms.length; i++) {
      const outEntry = terminalEntryCell(state.outputTerms[i]);
      outEntries.push(outEntry);
      if (mask[outEntry.r * cols + outEntry.c]) {
        energizedIds.add(i + 1);
      }
    }

    state.energizedTermIds = energizedIds;
    state.energizedMaxDist = sourceRes.maxDist;

    const edges = [];
    const newlyEnergized = triggerSnap ? [] : null;
    let minNewDist = 9999;
    let minGoalDist = 9999;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = state.grid[r][c];
        if (!cell) continue;
        const idx = r * cols + c;
        const wasConn = Boolean(cell.energized);
        const isConn = Boolean(mask[idx]);
        const d1 = isConn ? dist[idx] : -1;
        cell.energized = isConn;
        cell.distFromSource = d1;

        if (isConn) {
          if (newlyEnergized && !wasConn) {
            newlyEnergized.push({ r, c, d: d1 });
            if (d1 < minNewDist) minNewDist = d1;
          }

          for (let oi = 0; oi < outEntries.length; oi++) {
            const md = Math.abs(r - outEntries[oi].r) + Math.abs(c - outEntries[oi].c);
            if (md < minGoalDist) minGoalDist = md;
          }

          // Orient each orthogonal edge outward from the ⚡ source (distFrom <= distTo)
          if (c + 1 < cols && mask[idx + 1]) {
            const d2 = dist[idx + 1];
            if (d1 <= d2) {
              edges.push({ r1: r, c1: c, r2: r, c2: c + 1, distFrom: d1, distTo: d2 });
            } else {
              edges.push({ r1: r, c1: c + 1, r2: r, c2: c, distFrom: d2, distTo: d1 });
            }
          }
          if (r + 1 < rows && mask[idx + cols]) {
            const d2 = dist[idx + cols];
            if (d1 <= d2) {
              edges.push({ r1: r, c1: c, r2: r + 1, c2: c, distFrom: d1, distTo: d2 });
            } else {
              edges.push({ r1: r + 1, c1: c, r2: r, c2: c, distFrom: d2, distTo: d1 });
            }
          }
        }
      }
    }

    state.energizedEdges = edges;
    state.energizedNearGoal = sourceRes.count > 0 && minGoalDist <= 2;

    // Trigger juicy ~220ms "Power Snap" surge rippling across newly linked cells
    if (newlyEnergized && newlyEnergized.length > 0 && state.screen === 'playing') {
      for (let i = 0; i < newlyEnergized.length; i++) {
        const item = newlyEnergized[i];
        const stagger = Math.min(0.085, Math.max(0, (item.d - minNewDist) * 0.024));
        spawnPowerSnap(item.r, item.c, stagger);
      }
    }
  }

  // =========================================================================
  // Dynamic Terminal Variety (Adapts Cleanly to Any gridRows x gridCols)
  // =========================================================================
  function randInt(min, max) {
    const lo = Math.min(min, max);
    const hi = Math.max(min, max);
    return lo + Math.floor(Math.random() * (hi - lo + 1));
  }

  function makeTerminal(side, index, role, isGolden = false, prevTerm = null) {
    const maxIdx = side === 'left' || side === 'right' ? state.gridRows - 1 : state.gridCols - 1;
    const clamped = Math.max(0, Math.min(maxIdx, index));
    const visualIndex = prevTerm && prevTerm.side === side ? prevTerm.visualIndex : clamped;
    return { side, index: clamped, visualIndex, role, isGolden };
  }

  function spawnDynamicTerminals() {
    const R = state.gridRows;
    const C = state.gridCols;
    const prevIn = state.inputTerm;
    const prevOut = state.outputTerms[0] || null;
    const score = state.score;

    let mode = 'lr';
    let dualOutput = false;

    if (score >= 2500) {
      dualOutput = Math.random() < 0.48;
      const roll = Math.random();
      mode = roll < 0.35 ? 'lr' : roll < 0.68 ? 'tb' : 'diag';
    } else if (score >= 1000) {
      const roll = Math.random();
      mode = roll < 0.38 ? 'lr' : roll < 0.68 ? 'tb' : 'diag';
    }

    const lowR = Math.max(0, Math.floor(R * 0.3));
    const highR = Math.min(R - 1, Math.floor(R * 0.65));
    const lowC = Math.max(0, Math.floor(C * 0.3));
    const highC = Math.min(C - 1, Math.floor(C * 0.65));

    let bestCandidate = null;
    for (let attempt = 0; attempt < 40; attempt++) {
      let inT;
      let outs = [];

      if (mode === 'lr') {
        const lRow = randInt(0, R - 1);
        const rRow = randInt(0, R - 1);
        inT = makeTerminal('left', lRow, 'input', false, prevIn);
        outs.push(makeTerminal('right', rRow, 'output', false, prevOut));
        if (dualOutput) {
          const altRoll = Math.random();
          if (altRoll < 0.45) outs.push(makeTerminal('top', randInt(highC, C - 1), 'output', true));
          else if (altRoll < 0.9) outs.push(makeTerminal('bottom', randInt(highC, C - 1), 'output', true));
          else outs.push(makeTerminal('right', (rRow + randInt(2, Math.max(2, R - 2))) % R, 'output', true));
        }
      } else if (mode === 'tb') {
        const tCol = randInt(0, C - 1);
        const bCol = randInt(0, C - 1);
        inT = makeTerminal('top', tCol, 'input', false, prevIn);
        outs.push(makeTerminal('bottom', bCol, 'output', false, prevOut));
        if (dualOutput) {
          outs.push(makeTerminal(Math.random() < 0.5 ? 'left' : 'right', randInt(highR, R - 1), 'output', true));
        }
      } else {
        const diagType = Math.floor(Math.random() * 4);
        if (diagType === 0) {
          inT = makeTerminal('left', randInt(0, lowR), 'input', false, prevIn);
          outs.push(makeTerminal('right', randInt(highR, R - 1), 'output', false, prevOut));
          if (dualOutput) outs.push(makeTerminal('bottom', randInt(highC, C - 1), 'output', true));
        } else if (diagType === 1) {
          inT = makeTerminal('left', randInt(highR, R - 1), 'input', false, prevIn);
          outs.push(makeTerminal('right', randInt(0, lowR), 'output', false, prevOut));
          if (dualOutput) outs.push(makeTerminal('top', randInt(highC, C - 1), 'output', true));
        } else if (diagType === 2) {
          inT = makeTerminal('top', randInt(0, lowC), 'input', false, prevIn);
          outs.push(makeTerminal('bottom', randInt(highC, C - 1), 'output', false, prevOut));
          if (dualOutput) outs.push(makeTerminal('right', randInt(highR, R - 1), 'output', true));
        } else {
          inT = makeTerminal('left', randInt(0, lowR), 'input', false, prevIn);
          outs.push(makeTerminal('bottom', randInt(highC, C - 1), 'output', false, prevOut));
          if (dualOutput) outs.push(makeTerminal('right', randInt(0, lowR), 'output', true));
        }
      }

      const cells = [inT, ...outs].map(terminalEntryCell);
      let overlap = false;
      for (let i = 0; i < cells.length; i++) {
        for (let j = i + 1; j < cells.length; j++) {
          if (cells[i].r === cells[j].r && cells[i].c === cells[j].c) overlap = true;
        }
      }
      if (overlap) continue;

      const sameAsPrev =
        prevIn && prevOut &&
        inT.side === prevIn.side && inT.index === prevIn.index &&
        outs[0].side === prevOut.side && outs[0].index === prevOut.index;
      if (sameAsPrev && attempt < 25) continue;

      const alreadyConnected = outs.some((o) => findPathBetweenTerminals(state.grid, inT, o) !== null);
      if (!alreadyConnected) {
        bestCandidate = { inputTerm: inT, outputTerms: outs };
        break;
      }
      if (!bestCandidate) bestCandidate = { inputTerm: inT, outputTerms: outs };
    }

    if (bestCandidate) {
      state.inputTerm = bestCandidate.inputTerm;
      state.outputTerms = bestCandidate.outputTerms;
    }
  }

  // =========================================================================
  // Smart, Fair, Anti-Repeat Piece / Tray Generator (Block Blast Style)
  // Strictly event-driven (NEVER inside rAF), bounded sub-ms flat-array solver,
  // 100% deterministic via getActiveRand() in Daily mode.
  // =========================================================================
  function encodeBoardFast(board) {
    const rows = state.gridRows;
    const cols = state.gridCols;
    const flat = new Uint8Array(rows * cols);
    for (let r = 0; r < rows; r++) {
      const row = board[r];
      const base = r * cols;
      for (let c = 0; c < cols; c++) {
        const cell = row[c];
        if (!cell) continue;
        // 1 = normal conductive, 2 = insulator (non-conductive), 3 = locked fuse (2-hit)
        flat[base + c] = cell.isInsulator ? 2 : cell.fuseHp === 2 ? 3 : 1;
      }
    }
    return flat;
  }

  function canPlaceFast(flat, shape, sr, sc, cols) {
    const sRows = shape.length;
    const sCols = shape[0].length;
    for (let r = 0; r < sRows; r++) {
      const sRow = shape[r];
      const base = (sr + r) * cols + sc;
      for (let c = 0; c < sCols; c++) {
        if (sRow[c] && flat[base + c] !== 0) return false;
      }
    }
    return true;
  }

  function canShapeFitFlat(flat, shape, rows, cols) {
    const maxR = rows - shape.length;
    const maxC = cols - shape[0].length;
    if (maxR < 0 || maxC < 0) return false;
    for (let r = 0; r <= maxR; r++) {
      for (let c = 0; c <= maxC; c++) {
        if (canPlaceFast(flat, shape, r, c, cols)) return true;
      }
    }
    return false;
  }

  function canShapeFitAnyRotationFlat(flat, shape, rows, cols) {
    if (canShapeFitFlat(flat, shape, rows, cols)) return true;
    let cur = shape;
    for (let rot = 0; rot < 3; rot++) {
      cur = rotateShape90CW(cur);
      if (canShapeFitFlat(flat, cur, rows, cols)) return true;
    }
    return false;
  }

  function findFastCircuitPath(flat, rows, cols) {
    const inCell = terminalEntryCell(state.inputTerm);
    const startIdx = inCell.r * cols + inCell.c;
    if (flat[startIdx] !== 1 && flat[startIdx] !== 3) return null;

    const total = rows * cols;
    const outs = state.outputTerms;
    const targets = [];
    for (let i = 0; i < outs.length; i++) {
      const ec = terminalEntryCell(outs[i]);
      const eIdx = ec.r * cols + ec.c;
      if (flat[eIdx] === 1 || flat[eIdx] === 3) targets.push(eIdx);
    }
    if (targets.length === 0) return null;

    const visited = new Uint8Array(total);
    const parent = new Int16Array(total).fill(-1);
    const queue = [startIdx];
    visited[startIdx] = 1;

    let head = 0;
    while (head < queue.length) {
      const curr = queue[head++];
      for (let t = 0; t < targets.length; t++) {
        if (curr === targets[t]) {
          const path = [];
          let p = curr;
          while (p !== -1) {
            path.push(p);
            p = parent[p];
          }
          return path;
        }
      }
      const r = (curr / cols) | 0;
      const c = curr % cols;
      if (r > 0) {
        const n = curr - cols;
        if (!visited[n] && (flat[n] === 1 || flat[n] === 3)) { visited[n] = 1; parent[n] = curr; queue.push(n); }
      }
      if (r + 1 < rows) {
        const n = curr + cols;
        if (!visited[n] && (flat[n] === 1 || flat[n] === 3)) { visited[n] = 1; parent[n] = curr; queue.push(n); }
      }
      if (c > 0) {
        const n = curr - 1;
        if (!visited[n] && (flat[n] === 1 || flat[n] === 3)) { visited[n] = 1; parent[n] = curr; queue.push(n); }
      }
      if (c + 1 < cols) {
        const n = curr + 1;
        if (!visited[n] && (flat[n] === 1 || flat[n] === 3)) { visited[n] = 1; parent[n] = curr; queue.push(n); }
      }
    }
    return null;
  }

  function simulatePlaceAndClearFast(flat, shape, sr, sc, rows, cols, checkCircuit) {
    const next = flat.slice();
    const sRows = shape.length;
    const sCols = shape[0].length;
    for (let r = 0; r < sRows; r++) {
      const sRow = shape[r];
      const base = (sr + r) * cols + sc;
      for (let c = 0; c < sCols; c++) {
        if (sRow[c]) next[base + c] = 1;
      }
    }

    const fullRows = [];
    for (let r = 0; r < rows; r++) {
      let full = true;
      const base = r * cols;
      for (let c = 0; c < cols; c++) {
        if (next[base + c] === 0) { full = false; break; }
      }
      if (full) fullRows.push(r);
    }

    const fullCols = [];
    for (let c = 0; c < cols; c++) {
      let full = true;
      for (let r = 0; r < rows; r++) {
        if (next[r * cols + c] === 0) { full = false; break; }
      }
      if (full) fullCols.push(c);
    }

    const circuitPath = checkCircuit ? findFastCircuitPath(next, rows, cols) : null;
    const linesCleared = fullRows.length + fullCols.length;
    const circuitCleared = circuitPath ? 1 : 0;

    if (linesCleared > 0 || circuitCleared > 0) {
      const clearMask = new Uint8Array(rows * cols);
      for (let i = 0; i < fullRows.length; i++) {
        const base = fullRows[i] * cols;
        for (let c = 0; c < cols; c++) clearMask[base + c] = 1;
      }
      for (let i = 0; i < fullCols.length; i++) {
        const c = fullCols[i];
        for (let r = 0; r < rows; r++) clearMask[r * cols + c] = 1;
      }
      if (circuitPath) {
        for (let i = 0; i < circuitPath.length; i++) clearMask[circuitPath[i]] = 1;
      }
      for (let idx = 0; idx < clearMask.length; idx++) {
        if (!clearMask[idx]) continue;
        // Locked fuse (3) cracks into normal (1); normal/insulator clears to 0
        next[idx] = next[idx] === 3 ? 1 : 0;
      }
    }

    return { next, linesCleared, circuitCleared };
  }

  // Finds up to `limit` best placements for `shape` on `flat`, prioritizing line/circuit clears & dense adjacency
  function findTopPlacementsFast(flat, shape, rows, cols, limit) {
    const sRows = shape.length;
    const sCols = shape[0].length;
    const maxR = rows - sRows;
    const maxC = cols - sCols;
    if (maxR < 0 || maxC < 0) return [];

    // Precompute row & col fill counts in O(R*C) for instant clear-completion scoring
    const rowFill = new Uint8Array(rows);
    const colFill = new Uint8Array(cols);
    for (let r = 0; r < rows; r++) {
      const base = r * cols;
      let rf = 0;
      for (let c = 0; c < cols; c++) {
        if (flat[base + c] !== 0) {
          rf++;
          colFill[c]++;
        }
      }
      rowFill[r] = rf;
    }

    const shapeRowAdd = new Uint8Array(sRows);
    const shapeColAdd = new Uint8Array(sCols);
    for (let r = 0; r < sRows; r++) {
      for (let c = 0; c < sCols; c++) {
        if (shape[r][c]) {
          shapeRowAdd[r]++;
          shapeColAdd[c]++;
        }
      }
    }

    const top = [];
    for (let sr = 0; sr <= maxR; sr++) {
      for (let sc = 0; sc <= maxC; sc++) {
        if (!canPlaceFast(flat, shape, sr, sc, cols)) continue;

        let score = 0;
        for (let r = 0; r < sRows; r++) {
          const nf = rowFill[sr + r] + shapeRowAdd[r];
          if (nf === cols) score += 120;
          else if (nf === cols - 1) score += 12;
        }
        for (let c = 0; c < sCols; c++) {
          const nf = colFill[sc + c] + shapeColAdd[c];
          if (nf === rows) score += 120;
          else if (nf === rows - 1) score += 12;
        }
        // Mild preference for compact edge-packing when no line completes
        if (score === 0) {
          if (sr === 0 || sr === maxR) score += 2;
          if (sc === 0 || sc === maxC) score += 2;
        }

        if (top.length < limit) {
          top.push({ sr, sc, score });
          if (top.length === limit) top.sort((a, b) => b.score - a.score);
        } else if (score > top[limit - 1].score) {
          top[limit - 1] = { sr, sc, score };
          top.sort((a, b) => b.score - a.score);
        }
      }
    }
    if (top.length > 1 && top.length < limit) top.sort((a, b) => b.score - a.score);
    return top;
  }

  const TRAY_PERMS_3 = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ];

  // Bounded sequence solver: checks whether all 3 candidate shapes can be placed in at least 1 valid order
  // Enforces strict node + time budget so tray refills ALWAYS finish under ~3.5ms on mobile WebViews.
  function evaluateTraySolvability(baseFlat, entries, rows, cols, runDeepSeq, budget) {
    let immediateFits = 0;
    let rotFits = 0;
    let hugeCount = 0;
    const canRot = state.rotateTokens > 0;

    for (let i = 0; i < entries.length; i++) {
      const sh = entries[i].cells;
      if (entries[i].isHuge) hugeCount++;
      if (canShapeFitFlat(baseFlat, sh, rows, cols)) {
        immediateFits++;
        rotFits++;
      } else if (canRot && canShapeFitAnyRotationFlat(baseFlat, sh, rows, cols)) {
        rotFits++;
      }
    }

    if (immediateFits === 0) {
      return { immediateFits: 0, rotFits, solvable3: false, maxSolved: 0, clearPotential: 0, hugeCount };
    }

    if (!runDeepSeq && immediateFits === 3) {
      return { immediateFits: 3, rotFits: 3, solvable3: true, maxSolved: 3, clearPotential: 0, hugeCount };
    }

    let solvable3 = false;
    let maxSolved = 1;
    let bestClears = 0;

    // Try all 6 piece orderings with strict branching & node/time budget caps
    for (let p = 0; p < TRAY_PERMS_3.length; p++) {
      if (budget && (budget.nodes >= budget.maxNodes || (!budget.deterministic && performance.now() >= budget.deadline))) {
        break;
      }
      const perm = TRAY_PERMS_3[p];
      const s0 = entries[perm[0]].cells;
      const s1 = entries[perm[1]].cells;
      const s2 = entries[perm[2]].cells;

      const moves0 = findTopPlacementsFast(baseFlat, s0, rows, cols, 3);
      if (moves0.length === 0) continue;

      for (let m0 = 0; m0 < moves0.length; m0++) {
        if (budget) {
          budget.nodes++;
          if (budget.nodes >= budget.maxNodes || (!budget.deterministic && performance.now() >= budget.deadline)) break;
        }
        const res0 = simulatePlaceAndClearFast(baseFlat, s0, moves0[m0].sr, moves0[m0].sc, rows, cols, true);
        const c0 = res0.linesCleared + res0.circuitCleared * 2;
        if (c0 > bestClears) bestClears = c0;

        const moves1 = findTopPlacementsFast(res0.next, s1, rows, cols, 2);
        if (moves1.length === 0) continue;
        if (maxSolved < 2) maxSolved = 2;

        for (let m1 = 0; m1 < moves1.length; m1++) {
          if (budget) {
            budget.nodes++;
            if (budget.nodes >= budget.maxNodes || (!budget.deterministic && performance.now() >= budget.deadline)) break;
          }
          const res1 = simulatePlaceAndClearFast(res0.next, s1, moves1[m1].sr, moves1[m1].sc, rows, cols, true);
          const c1 = c0 + res1.linesCleared + res1.circuitCleared * 2;
          if (c1 > bestClears) bestClears = c1;

          if (canShapeFitFlat(res1.next, s2, rows, cols)) {
            solvable3 = true;
            maxSolved = 3;
            return { immediateFits, rotFits, solvable3: true, maxSolved: 3, clearPotential: bestClears, hugeCount };
          }
        }
      }
    }

    return { immediateFits, rotFits, solvable3, maxSolved, clearPotential: bestClears, hugeCount };
  }

  function getScaledEntryWeight(entry, progressFactor, crowdedLevel, prevSet, prev2Set, rescueMode) {
    let w = entry.weight;

    // Smooth category scaling with Stage / Score + crowding fairness
    if (entry.category === 'foundation') {
      w *= 1.25 - 0.28 * progressFactor + 0.55 * crowdedLevel;
      if (rescueMode) w *= 2.4;
    } else if (entry.category === 'connector') {
      w *= 0.95 + 0.25 * progressFactor;
    } else {
      // Challenge pieces ramp gradually as player advances, and ease slightly when board is tight
      w *= (0.52 + 0.72 * progressFactor) * (1 - 0.45 * crowdedLevel);
      if (rescueMode) w *= 0.25;
    }

    // Strong anti-repeat cooldown across the previous 2 trays
    if (prevSet.has(entry.key)) {
      w *= 0.12;
    } else if (prev2Set.has(entry.key)) {
      w *= 0.36;
    }

    return Math.max(0.05, w);
  }

  function pickWeightedEntryFromPool(entries, weights) {
    let total = 0;
    for (let i = 0; i < weights.length; i++) total += weights[i];
    if (total <= 0) return entries[0];
    let roll = getActiveRand() * total;
    for (let i = 0; i < entries.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return entries[i];
    }
    return entries[entries.length - 1];
  }

  function sampleDistinctTrayEntries(pool, progressFactor, crowdedLevel, prevSet, prev2Set, forbidHugeAll, rescueMode, fittingSet) {
    const chosen = [];
    const usedKeys = new Set();
    let hugeUsed = 0;

    for (let slot = 0; slot < TRAY_SLOTS; slot++) {
      const eligible = [];
      const weights = [];

      for (let i = 0; i < pool.length; i++) {
        const entry = pool[i];
        if (usedKeys.has(entry.key)) continue;
        if ((forbidHugeAll || hugeUsed >= 1) && entry.isHuge) continue;
        if (rescueMode && fittingSet && fittingSet.size >= 2 && !fittingSet.has(entry.key) && slot < 2) continue;
        eligible.push(entry);
        weights.push(getScaledEntryWeight(entry, progressFactor, crowdedLevel, prevSet, prev2Set, rescueMode));
      }

      // Extreme near-full board fallback: allow distinct fitting piece or tiny 1x1/1x2 repeat only if nothing else exists
      if (eligible.length === 0) {
        for (let i = 0; i < pool.length; i++) {
          const entry = pool[i];
          if (entry.cellCount <= 2 || (fittingSet && fittingSet.has(entry.key))) {
            eligible.push(entry);
            weights.push(entry.cellCount === 1 ? 10 : entry.weight);
          }
        }
      }

      const pick = eligible.length > 0 ? pickWeightedEntryFromPool(eligible, weights) : pool[0];
      chosen.push(pick);
      usedKeys.add(pick.key);
      if (pick.isHuge) hugeUsed++;
    }

    return chosen;
  }

  function spawnTray(guaranteeAllFit = false) {
    state.trayRefillCount++;
    const rows = state.gridRows;
    const cols = state.gridCols;
    const totalCells = rows * cols;
    const occupied = countOccupiedCells(state.grid);
    const emptyCells = totalCells - occupied;
    const fillRatio = occupied / totalCells;
    const isCrowded = fillRatio >= 0.55 || emptyCells <= 24;
    const crowdedLevel = Math.max(0, Math.min(1, (fillRatio - 0.45) / 0.4));

    const pool = getActiveShapePool();
    const isMini = getActiveGridPreset().miniPoolOnly;
    const progressFactor = Math.min(
      1,
      Math.max(
        (state.stage - 1) * 0.16 + state.score / 18000,
        state.mode === 'daily' || state.mode === 'levels' ? state.trayRefillCount / 14 : 0
      )
    );

    const prevSet = new Set(state.prevTrayKeys || []);
    const prev2Set = new Set(state.prev2TrayKeys || []);
    const baseFlat = encodeBoardFast(state.grid);

    // Pre-identify shapes that physically fit on the current board (fast O(pool) scan)
    const fittingPool = [];
    const fittingKeySet = new Set();
    for (let i = 0; i < pool.length; i++) {
      if (canShapeFitFlat(baseFlat, pool[i].cells, rows, cols)) {
        fittingPool.push(pool[i]);
        fittingKeySet.add(pool[i].key);
      }
    }

    const forbidHugeAll = isMini || guaranteeAllFit || fillRatio >= 0.72;
    const maxTrials = guaranteeAllFit ? 24 : isCrowded ? 32 : 12;
    const desiredImmFits = guaranteeAllFit ? 3 : fillRatio < 0.75 ? 2 : 1;

    let bestEntries = null;
    let bestRank = -1e9;
    let bestEval = null;

    const scoreCandidate = (entries, ev) => {
      let rank = 0;
      if (ev.solvable3) rank += 1200;
      else rank += ev.maxSolved * 260;

      rank += ev.immediateFits * 140;
      if (ev.immediateFits === 0) rank -= 2000;
      if (ev.immediateFits >= desiredImmFits) rank += 180;
      rank += ev.rotFits * 20;
      rank += Math.min(6, ev.clearPotential) * 45;
      if (ev.hugeCount > 1) rank -= 400;
      if (isCrowded && ev.hugeCount >= 1) rank -= 120;

      // Extra tiny reward for shape variety (different categories in same tray)
      const cats = new Set([entries[0].category, entries[1].category, entries[2].category]);
      rank += cats.size * 14;
      return rank;
    };

    const isDailyMode = state.mode === 'daily';
    const isDeterministicMode = state.mode === 'daily' || Boolean(state.challenge);
    const budget = {
      nodes: 0,
      maxNodes: SPAWN_NODE_BUDGET,
      deterministic: isDeterministicMode,
      deadline: isDeterministicMode ? Infinity : performance.now() + SPAWN_TIME_BUDGET_MS,
    };

    for (let t = 0; t < maxTrials; t++) {
      if (t > 0 && (budget.nodes >= budget.maxNodes || (!isDeterministicMode && performance.now() >= budget.deadline))) {
        break;
      }
      const candEntries = sampleDistinctTrayEntries(
        pool,
        progressFactor,
        crowdedLevel,
        prevSet,
        prev2Set,
        forbidHugeAll,
        false,
        fittingKeySet
      );
      const ev = evaluateTraySolvability(baseFlat, candEntries, rows, cols, isCrowded || guaranteeAllFit, budget);
      const rank = scoreCandidate(candEntries, ev);

      if (rank > bestRank) {
        bestRank = rank;
        bestEntries = candEntries;
        bestEval = ev;
      }

      // Fast early exit as soon as we hit a clean, fair, solvable tray
      if (guaranteeAllFit) {
        if (ev.immediateFits === 3 && ev.solvable3) break;
      } else if (!isCrowded) {
        if (ev.immediateFits === 3 && ev.hugeCount <= 1) break;
      } else if (ev.solvable3 && ev.immediateFits >= desiredImmFits) {
        break;
      }
    }

    // Safe Rescue Pass: if the board is very jammed and normal trials couldn't find a strong solvable tray,
    // search flexible foundation / fitting shapes within a tight bounded reserve budget!
    if (
      fittingPool.length > 0 &&
      (!bestEval || bestEval.immediateFits === 0 || (isCrowded && !bestEval.solvable3) || (guaranteeAllFit && bestEval.immediateFits < 3))
    ) {
      const rescuePool = guaranteeAllFit
        ? fittingPool
        : fittingPool.filter((e) => !e.isHuge).length >= 3
          ? fittingPool.filter((e) => !e.isHuge)
          : fittingPool;

      const rescueBudget = {
        nodes: 0,
        maxNodes: 140,
        deterministic: isDailyMode,
        deadline: isDailyMode ? Infinity : performance.now() + 1.5,
      };

      for (let t = 0; t < 12; t++) {
        if (t > 0 && (rescueBudget.nodes >= rescueBudget.maxNodes || (!isDailyMode && performance.now() >= rescueBudget.deadline))) {
          break;
        }
        const candEntries = sampleDistinctTrayEntries(
          rescuePool,
          progressFactor,
          1,
          prevSet,
          prev2Set,
          true,
          true,
          fittingKeySet
        );
        const ev = evaluateTraySolvability(baseFlat, candEntries, rows, cols, true, rescueBudget);
        const rank = scoreCandidate(candEntries, ev) + (ev.solvable3 ? 150 : 0);
        if (rank > bestRank) {
          bestRank = rank;
          bestEntries = candEntries;
          bestEval = ev;
        }
        if (ev.solvable3 && ev.immediateFits >= desiredImmFits) break;
      }
    }

    const chosenEntries = bestEntries || [pool[0], pool[1] || pool[0], pool[2] || pool[0]];

    // Update 2-tray anti-repeat history
    state.prev2TrayKeys = (state.prevTrayKeys || []).slice();
    state.prevTrayKeys = chosenEntries.map((e) => e.key);

    // Instantiate pieces with clean color variety (avoid 3 identical colors in the same tray)
    const candidates = [];
    const usedColorNames = [];
    for (let i = 0; i < TRAY_SLOTS; i++) {
      const piece = makePieceFromShape(chosenEntries[i].cells, false);
      if (
        i === 2 &&
        usedColorNames[0] === usedColorNames[1] &&
        piece.color.name === usedColorNames[0]
      ) {
        const alt = JEWEL_PALETTE.filter((c) => c.name !== usedColorNames[0]);
        piece.color = alt[Math.floor(getActiveRand() * alt.length)];
      }
      usedColorNames.push(piece.color.name);
      candidates.push(piece);
    }

    const goldThreshold = Math.max(6, Math.round(totalCells * 0.19));
    const levelNeedsGold =
      state.mode === 'levels' &&
      state.levelConfig &&
      state.levelConfig.objectives.some((o) => o.type === 'goldenChips') &&
      !hasGoldenChipOnBoardOrTray();
    const shouldEmbedGolden =
      state.mode !== 'daily' &&
      !hasGoldenChipOnBoardOrTray() &&
      (levelNeedsGold ||
        (state.trayRefillCount > 1 && state.trayRefillCount % 4 === 0) ||
        (occupied >= goldThreshold && getActiveRand() < 0.28));

    if (shouldEmbedGolden) {
      const targetSlot = Math.floor(getActiveRand() * TRAY_SLOTS);
      const chosen = candidates[targetSlot];
      const coords = [];
      for (let r = 0; r < chosen.rows; r++) {
        for (let c = 0; c < chosen.cols; c++) {
          if (chosen.shape[r][c]) coords.push({ r, c });
        }
      }
      if (coords.length > 0) chosen.goldenChip = coords[Math.floor(getActiveRand() * coords.length)];
    }

    // Diode / Line Blaster tray embed (Levels 26+ when objective needs diodes, or rare in Classic Stage 3+)
    const levelNeedsDiode =
      state.mode === 'levels' &&
      state.levelConfig &&
      state.levelConfig.objectives.some((o) => o.type === 'diodes') &&
      countDiodesOnBoardOrTray() === 0;
    const classicDiodeChance =
      state.mode === 'classic' && state.stage >= 3 && countDiodesOnBoardOrTray() === 0 && getActiveRand() < 0.16;

    if (levelNeedsDiode || classicDiodeChance) {
      const eligibleSlots = candidates.filter((p) => !p.goldenChip);
      const chosen = eligibleSlots[Math.floor(getActiveRand() * eligibleSlots.length)] || candidates[0];
      const coords = [];
      for (let r = 0; r < chosen.rows; r++) {
        for (let c = 0; c < chosen.cols; c++) {
          if (chosen.shape[r][c] && (!chosen.goldenChip || chosen.goldenChip.r !== r || chosen.goldenChip.c !== c)) {
            coords.push({ r, c });
          }
        }
      }
      if (coords.length > 0) {
        const pt = coords[Math.floor(getActiveRand() * coords.length)];
        chosen.diode = { r: pt.r, c: pt.c, dir: getActiveRand() < 0.5 ? 'h' : 'v' };
      }
    }

    // Charged Core Block: roughly 1 in 6 tray refills when >=1 Locked/Fuse tile exists on board
    const hasLockedFuse = countLockedFuseTilesOnBoard() > 0;
    const shouldEmbedCharged =
      state.mode !== 'daily' &&
      hasLockedFuse &&
      ((state.trayRefillCount > 1 && state.trayRefillCount % 6 === 0) ||
        (state.mode === 'levels' && state.trayRefillCount === 2 && state.levelNum >= 14));

    if (shouldEmbedCharged) {
      const eligibleSlots = candidates.filter((p) => !p.goldenChip && !p.diode);
      const chosen = eligibleSlots[Math.floor(getActiveRand() * eligibleSlots.length)];
      if (chosen) {
        const coords = [];
        for (let r = 0; r < chosen.rows; r++) {
          for (let c = 0; c < chosen.cols; c++) {
            if (chosen.shape[r][c]) coords.push({ r, c });
          }
        }
        if (coords.length > 0) {
          chosen.chargedCore = coords[Math.floor(getActiveRand() * coords.length)];
          if (state.mode === 'levels') showFirstTimeHint('charged');
        }
      }
    }

    for (let i = 0; i < TRAY_SLOTS; i++) {
      candidates[i].spawnProgress = 0;
      state.tray[i] = candidates[i];
    }

    // Progressive Classic obstacle spawns (Stage 3+: Fuse, Stage 4+: Overheat, Stage 5+: Insulator)
    if (state.mode === 'classic' && !guaranteeAllFit && state.trayRefillCount > 1) {
      maybeSpawnClassicObstacles();
    }

    // In Levels 46+ with overheat objective, ensure at least 1 countdown tile exists if player hasn't met objective yet
    if (
      state.mode === 'levels' &&
      state.levelConfig &&
      !guaranteeAllFit &&
      state.trayRefillCount > 1
    ) {
      maybeReplenishLevelObstacles();
    }

    refreshTrayFitStates();
    scanForFirstSeenTips();
  }

  function countFuseTilesOnBoard() {
    let n = 0;
    for (let r = 0; r < state.gridRows; r++) {
      for (let c = 0; c < state.gridCols; c++) {
        if (state.grid[r][c] && state.grid[r][c].fuseHp > 0) n++;
      }
    }
    return n;
  }

  function countLockedFuseTilesOnBoard() {
    let n = 0;
    for (let r = 0; r < state.gridRows; r++) {
      for (let c = 0; c < state.gridCols; c++) {
        if (state.grid[r][c] && state.grid[r][c].fuseHp === 2) n++;
      }
    }
    return n;
  }

  function countInsulatorsOnBoard() {
    let n = 0;
    for (let r = 0; r < state.gridRows; r++) {
      for (let c = 0; c < state.gridCols; c++) {
        if (state.grid[r][c] && state.grid[r][c].isInsulator) n++;
      }
    }
    return n;
  }

  function countOverheatsOnBoard() {
    let n = 0;
    for (let r = 0; r < state.gridRows; r++) {
      for (let c = 0; c < state.gridCols; c++) {
        if (state.grid[r][c] && state.grid[r][c].overheatTurns > 0) n++;
      }
    }
    return n;
  }

  function countDiodesOnBoardOrTray() {
    let n = 0;
    for (let r = 0; r < state.gridRows; r++) {
      for (let c = 0; c < state.gridCols; c++) {
        if (state.grid[r][c] && state.grid[r][c].diodeDir) n++;
      }
    }
    for (let i = 0; i < TRAY_SLOTS; i++) {
      if (state.tray[i] && state.tray[i].diode) n++;
    }
    if (state.holdPiece && state.holdPiece.diode) n++;
    return n;
  }

  function findSafeInteriorEmptyCell() {
    const candidates = [];
    for (let r = 1; r < state.gridRows - 1; r++) {
      for (let c = 1; c < state.gridCols - 1; c++) {
        if (!state.grid[r][c] && !isTerminalEntryCoord(r, c)) {
          candidates.push({ r, c });
        }
      }
    }
    for (let attempt = 0; attempt < 16 && candidates.length > 0; attempt++) {
      const idx = Math.floor(Math.random() * candidates.length);
      const pos = candidates.splice(idx, 1)[0];
      if (!wouldCreateLineOrCircuit(pos.r, pos.c)) return pos;
    }
    return null;
  }

  // Verifies at least one unobstructed corridor (empty or conductive cells) exists between ⚡ Source and an Output
  function hasPotentialCircuitPath(board = state.grid) {
    const rows = state.gridRows;
    const cols = state.gridCols;
    const start = terminalEntryCell(state.inputTerm);
    if (board[start.r][start.c] && board[start.r][start.c].isInsulator) return false;

    const targets = new Set();
    for (let i = 0; i < state.outputTerms.length; i++) {
      const e = terminalEntryCell(state.outputTerms[i]);
      if (!board[e.r][e.c] || !board[e.r][e.c].isInsulator) {
        targets.add(e.r * cols + e.c);
      }
    }
    if (targets.size === 0) return false;

    const visited = new Uint8Array(rows * cols);
    const startIdx = start.r * cols + start.c;
    const queue = [startIdx];
    visited[startIdx] = 1;
    let head = 0;
    while (head < queue.length) {
      const curr = queue[head++];
      if (targets.has(curr)) return true;
      const r = (curr / cols) | 0;
      const c = curr % cols;
      for (let i = 0; i < 4; i++) {
        const nr = r + DIRS[i][0];
        const nc = c + DIRS[i][1];
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
          const nIdx = nr * cols + nc;
          const cell = board[nr][nc];
          if (!visited[nIdx] && (!cell || !cell.isInsulator)) {
            visited[nIdx] = 1;
            queue.push(nIdx);
          }
        }
      }
    }
    return false;
  }

  function maybeSpawnClassicObstacles() {
    // Stage 1-2 stay 100% pure fundamentals; obstacles introduce smoothly one-by-one from Stage 3+
    if (state.stage < 3) return;
    const totalCells = state.gridRows * state.gridCols;
    const fillRatio = countOccupiedCells(state.grid) / totalCells;
    if (fillRatio > 0.54) return;

    // Stage 5+: Rare Insulator Wall (max 1 in Stage 5-6, max 2 in Stage 7+; never walls off terminals)
    const maxInsulators = state.stage >= 7 ? 2 : 1;
    if (state.stage >= 5 && countInsulatorsOnBoard() < maxInsulators && fillRatio < 0.46 && Math.random() < 0.15) {
      const pos = findSafeInteriorEmptyCell();
      if (pos) {
        const wall = {
          color: JEWEL_PALETTE[1],
          scale: 0.55,
          energized: false,
          isGoldenChip: false,
          fuseHp: 0,
          isInsulator: true,
          overheatTurns: 0,
          diodeDir: null,
        };
        state.grid[pos.r][pos.c] = wall;
        if (!hasPotentialCircuitPath(state.grid)) {
          state.grid[pos.r][pos.c] = null;
        } else {
          AudioFX.fuseCrack();
          return;
        }
      }
    }

    // Stage 4+: Occasional Overheating Countdown Block (gentle 6-turn fuse in Stage 4-5, 5 turns at Stage 6+)
    if (state.stage >= 4 && countOverheatsOnBoard() < 1 && Math.random() < 0.18) {
      const pos = findSafeInteriorEmptyCell();
      if (pos) {
        state.grid[pos.r][pos.c] = {
          color: JEWEL_PALETTE[0],
          scale: 0.55,
          energized: false,
          isGoldenChip: false,
          fuseHp: 0,
          isInsulator: false,
          overheatTurns: state.stage >= 6 ? 5 : 6,
          diodeDir: null,
        };
        AudioFX.fuseCrack();
        return;
      }
    }

    // Stage 3+: Rare Fuse / Locked Tile (max 1 in Stage 3, max 2 in Stage 4+)
    const maxFuses = state.stage >= 4 ? 2 : 1;
    if (state.stage >= 3 && countFuseTilesOnBoard() < maxFuses && Math.random() < 0.24) {
      const pos = findSafeInteriorEmptyCell();
      if (pos) {
        state.grid[pos.r][pos.c] = {
          color: JEWEL_PALETTE[4],
          scale: 0.55,
          energized: false,
          isGoldenChip: false,
          fuseHp: 2,
          isInsulator: false,
          overheatTurns: 0,
          diodeDir: null,
        };
        AudioFX.fuseCrack();
      }
    }
  }

  function maybeReplenishLevelObstacles() {
    const cfg = state.levelConfig;
    if (!cfg) return;
    const totalCells = state.gridRows * state.gridCols;
    if (countOccupiedCells(state.grid) / totalCells > 0.62) return;

    let goldenOnBoard = 0;
    let diodesOnBoard = 0;
    for (let r = 0; r < state.gridRows; r++) {
      for (let c = 0; c < state.gridCols; c++) {
        const cell = state.grid[r][c];
        if (!cell) continue;
        if (cell.isGoldenChip) goldenOnBoard++;
        if (cell.diodeDir) diodesOnBoard++;
      }
    }

    for (let i = 0; i < cfg.objectives.length; i++) {
      const obj = cfg.objectives[i];
      const cur = state.levelProgress[obj.type] || 0;
      if (cur >= obj.target) continue;

      if (obj.type === 'overheatsDefused' && countOverheatsOnBoard() === 0) {
        const pos = findSafeInteriorEmptyCell();
        if (pos) {
          state.grid[pos.r][pos.c] = {
            color: JEWEL_PALETTE[0],
            scale: 0.55,
            energized: false,
            isGoldenChip: false,
            fuseHp: 0,
            isInsulator: false,
            overheatTurns: 5,
            diodeDir: null,
          };
          return;
        }
      }
      if (obj.type === 'fusesBroken' && countFuseTilesOnBoard() === 0) {
        const pos = findSafeInteriorEmptyCell();
        if (pos) {
          state.grid[pos.r][pos.c] = {
            color: JEWEL_PALETTE[4],
            scale: 0.55,
            energized: false,
            isGoldenChip: false,
            fuseHp: 2,
            isInsulator: false,
            overheatTurns: 0,
            diodeDir: null,
          };
          return;
        }
      }
      if (obj.type === 'goldenChips' && goldenOnBoard === 0) {
        const pos = findSafeInteriorEmptyCell();
        if (pos) {
          state.grid[pos.r][pos.c] = {
            color: JEWEL_PALETTE[3],
            scale: 0.55,
            energized: false,
            isGoldenChip: true,
            fuseHp: 0,
            isInsulator: false,
            overheatTurns: 0,
            diodeDir: null,
          };
          return;
        }
      }
      if (obj.type === 'diodes' && diodesOnBoard === 0) {
        const pos = findSafeInteriorEmptyCell();
        if (pos) {
          state.grid[pos.r][pos.c] = {
            color: JEWEL_PALETTE[2],
            scale: 0.55,
            energized: false,
            isGoldenChip: false,
            fuseHp: 0,
            isInsulator: false,
            overheatTurns: 0,
            diodeDir: (pos.r + pos.c) % 2 === 0 ? 'h' : 'v',
          };
          return;
        }
      }
    }
  }

  // =========================================================================
  // Deep 100-Level Adventure Mode Generator (14 Architectural Templates + Boss Stages)
  // =========================================================================
  const ADVENTURE_CHAPTERS = [
    { id: 0, label: '1–10', start: 1, end: 10, descKey: 'chapter1' },
    { id: 1, label: '11–25', start: 11, end: 25, descKey: 'chapter2' },
    { id: 2, label: '26–45', start: 26, end: 45, descKey: 'chapter3' },
    { id: 3, label: '46–70', start: 46, end: 70, descKey: 'chapter4' },
    { id: 4, label: '71–100', start: 71, end: 100, descKey: 'chapter5' },
  ];

  function getChapterIndexForLevel(levelNum) {
    for (let i = 0; i < ADVENTURE_CHAPTERS.length; i++) {
      if (levelNum >= ADVENTURE_CHAPTERS[i].start && levelNum <= ADVENTURE_CHAPTERS[i].end) return i;
    }
    return 0;
  }

  function getLevelConfig(levelNum) {
    const n = Math.max(1, Math.min(TOTAL_ADVENTURE_LEVELS, levelNum));
    const rng = createSeededRng(hashStringToSeed(`circuit-line-adventure-v2-lvl-${n}`));
    const r = () => rng.next();

    const isBoss = n % 5 === 0;
    let gridPreset = '8x8';
    let templateId = 'warmup_clean';
    let moveLimit = 18;
    let objectives = [];
    let spawnFuses = 0;
    let spawnInsulators = 0;
    let spawnOverheats = 0;
    let spawnDiodes = 0;
    let spawnGolden = 0;
    let spawnObstacles = 0;
    let shiftingSockets = false;
    let dualGoldenOutput = false;
    let hintKey = null;

    // Handcrafted Flagship First 10 Levels: 2 clean warmup stages -> instant architectural variety from Level 3!
    if (n === 1) {
      gridPreset = '6x6';
      templateId = 'warmup_clean';
      moveLimit = 14;
      objectives = [{ type: 'circuits', target: 1 }];
      spawnObstacles = 2;
    } else if (n === 2) {
      gridPreset = '7x7';
      templateId = 'warmup_clean';
      moveLimit = 16;
      objectives = [{ type: 'circuits', target: 1 }, { type: 'lines', target: 2 }];
      spawnObstacles = 2;
    } else if (n === 3) {
      gridPreset = '7x7';
      templateId = 'golden_core';
      moveLimit = 18;
      objectives = [{ type: 'circuits', target: 1 }, { type: 'goldenChips', target: 1 }];
      spawnGolden = 1;
      spawnObstacles = 2;
      hintKey = 'golden';
    } else if (n === 4) {
      gridPreset = '8x8';
      templateId = 'fuse_gate';
      moveLimit = 20;
      objectives = [{ type: 'circuits', target: 2 }, { type: 'fusesBroken', target: 2 }];
      spawnFuses = 3;
      hintKey = 'fuse';
    } else if (n === 5) {
      gridPreset = '8x8';
      templateId = 'insulator_labyrinth';
      moveLimit = 21;
      objectives = [{ type: 'circuits', target: 2 }, { type: 'lines', target: 3 }];
      spawnInsulators = 4;
      hintKey = 'insulator';
    } else if (n === 6) {
      gridPreset = '6x8';
      templateId = 'diode_crossroad';
      moveLimit = 20;
      objectives = [{ type: 'circuits', target: 2 }, { type: 'diodes', target: 1 }];
      spawnDiodes = 2;
      hintKey = 'diode';
    } else if (n === 7) {
      gridPreset = '8x8';
      templateId = 'heat_chamber';
      moveLimit = 20;
      objectives = [{ type: 'circuits', target: 2 }, { type: 'overheatsDefused', target: 1 }];
      spawnOverheats = 1;
      spawnObstacles = 4;
      hintKey = 'overheat';
    } else if (n === 8) {
      gridPreset = '8x8';
      templateId = 'cross_forge';
      moveLimit = 20;
      objectives = [{ type: 'circuits', target: 2 }, { type: 'crossClears', target: 1 }];
      spawnObstacles = 4;
    } else if (n === 9) {
      gridPreset = '8x8';
      templateId = 'diamond_arena';
      moveLimit = 22;
      objectives = [{ type: 'circuits', target: 2 }, { type: 'goldenChips', target: 1 }];
      spawnInsulators = 4;
      spawnGolden = 1;
      dualGoldenOutput = true;
    } else if (n === 10) {
      gridPreset = '8x8';
      templateId = 'shifting_reactor';
      moveLimit = 24;
      objectives = [{ type: 'circuits', target: 3 }, { type: 'fusesBroken', target: 2 }];
      spawnFuses = 4;
      spawnGolden = 1;
      shiftingSockets = true;
      dualGoldenOutput = true;
      hintKey = 'shift';
    } else if (n <= 25) {
      // Chapter 2 (11-25): Fuse Gates, Twin Pillars, Central Vaults & Golden Cores
      const step = n - 10; // 1..15
      const tpls = ['central_vault', 'twin_pillars', 'bridge_gap', 'cross_forge', 'diamond_arena', 'diode_crossroad', 'fuse_gate', 'golden_core'];
      templateId = isBoss ? (step % 2 === 0 ? 'central_vault' : 'insulator_labyrinth') : tpls[(step - 1) % tpls.length];
      gridPreset = step % 4 === 0 ? '6x8' : step % 3 === 0 ? '7x7' : '8x8';
      spawnFuses = (templateId === 'central_vault' || templateId === 'fuse_gate' || isBoss) ? Math.min(4, 2 + Math.floor(step / 5)) : (step % 2 === 0 ? 2 : 0);
      spawnGolden = (templateId === 'golden_core' || templateId === 'central_vault' || step % 3 === 0) ? 1 : 0;
      spawnInsulators = (templateId === 'insulator_labyrinth' || templateId === 'diamond_arena') ? 4 : (templateId === 'twin_pillars' ? 2 : 0);
      spawnDiodes = templateId === 'diode_crossroad' ? 2 : 0;
      dualGoldenOutput = isBoss || step % 5 === 3;
      const circuits = isBoss ? 3 : 2;
      moveLimit = 20 + Math.floor(step * 0.32) + (isBoss ? 2 : 0);
      objectives.push({ type: 'circuits', target: circuits });
      if (spawnFuses >= 2) objectives.push({ type: 'fusesBroken', target: Math.min(spawnFuses, isBoss ? 3 : 2) });
      else if (templateId === 'cross_forge') objectives.push({ type: 'crossClears', target: 1 });
      else if (spawnDiodes > 0) objectives.push({ type: 'diodes', target: 1 });
      else objectives.push({ type: 'lines', target: 3 + (step % 3) });
      if (spawnGolden > 0 && (step % 2 === 1 || isBoss)) objectives.push({ type: 'goldenChips', target: 1 });
      spawnObstacles = 2 + (step % 3);
    } else if (n <= 45) {
      // Chapter 3 (26-45): Insulator Mazes, H-Corridors, Diagonal Canyons & Diode Chains
      const step = n - 25; // 1..20
      const tpls = ['insulator_labyrinth', 'diode_crossroad', 'h_corridor', 'diagonal_canyon', 'cross_forge', 'diamond_arena', 'bridge_gap', 'twin_pillars'];
      templateId = isBoss ? (step % 2 === 0 ? 'h_corridor' : 'diagonal_canyon') : tpls[(step - 1) % tpls.length];
      gridPreset = step % 5 === 0 ? '9x9' : step % 3 === 0 ? '6x8' : '8x8';
      spawnInsulators = (templateId === 'h_corridor' || templateId === 'diamond_arena' || templateId === 'insulator_labyrinth' || templateId === 'diagonal_canyon') ? 4 : 2;
      spawnDiodes = (templateId === 'diode_crossroad' || step % 2 === 0 || isBoss) ? (step >= 12 ? 2 : 1) : 0;
      spawnFuses = (step % 3 === 0 || isBoss) ? 2 : 0;
      spawnGolden = step % 4 === 0 ? 1 : 0;
      dualGoldenOutput = isBoss || step % 4 === 2;
      const circuits = (isBoss || step >= 12) ? 3 : 2;
      moveLimit = 20 + Math.floor(step * 0.25) + (isBoss ? 2 : 0);
      objectives.push({ type: 'circuits', target: circuits });
      if (spawnDiodes > 0) objectives.push({ type: 'diodes', target: 1 });
      else if (templateId === 'cross_forge') objectives.push({ type: 'crossClears', target: 1 });
      else objectives.push({ type: 'lines', target: 4 + (step % 3) });
      if (spawnFuses >= 2) objectives.push({ type: 'fusesBroken', target: 2 });
      else if (step >= 6 && step % 2 === 0) objectives.push({ type: 'score', target: 1100 + Math.floor(step / 2) * 180 });
      spawnObstacles = 2;
    } else if (n <= 70) {
      // Chapter 4 (46-70): Heat Chambers, Shifting Reactors & Tactical 9x9 Arenas
      const step = n - 45; // 1..25
      const tpls = ['heat_chamber', 'shifting_reactor', 'central_vault', 'diagonal_canyon', 'h_corridor', 'bridge_gap', 'cross_forge', 'diamond_arena'];
      templateId = isBoss ? 'shifting_reactor' : tpls[(step - 1) % tpls.length];
      gridPreset = step % 3 === 0 ? '9x9' : step % 4 === 0 ? '6x8' : '8x8';
      shiftingSockets = isBoss || step % 2 === 0;
      dualGoldenOutput = isBoss || step % 3 === 1;
      spawnOverheats = (isBoss || step >= 12) ? 2 : 1;
      spawnFuses = (templateId === 'central_vault' || step % 2 === 1) ? 2 : 0;
      spawnInsulators = (templateId === 'h_corridor' || templateId === 'diamond_arena' || templateId === 'diagonal_canyon') ? 4 : 2;
      spawnDiodes = step % 3 === 0 ? 1 : 0;
      spawnGolden = (templateId === 'central_vault' || isBoss) ? 1 : 0;
      const circuits = (isBoss || step >= 10) ? 3 : 2;
      moveLimit = Math.min(28, 21 + Math.floor(step * 0.22));
      objectives.push({ type: 'circuits', target: circuits });
      objectives.push({ type: 'overheatsDefused', target: spawnOverheats });
      if (spawnFuses >= 2) objectives.push({ type: 'fusesBroken', target: 2 });
      else if (templateId === 'cross_forge') objectives.push({ type: 'crossClears', target: 1 });
      else objectives.push({ type: 'lines', target: 5 + (step % 3) });
    } else {
      // Chapter 5 (71-100): Master Arenas & Grand Bosses (Zero consecutive repeats, full mechanics mix)
      const step = n - 70; // 1..30
      const tpls = ['shifting_reactor', 'central_vault', 'h_corridor', 'diagonal_canyon', 'diamond_arena', 'diode_crossroad', 'heat_chamber', 'cross_forge', 'twin_pillars', 'bridge_gap'];
      templateId = isBoss ? (step % 2 === 0 ? 'shifting_reactor' : 'central_vault') : tpls[(step - 1) % tpls.length];
      const grids = ['8x8', '6x8', '9x9'];
      gridPreset = isBoss ? '9x9' : grids[step % grids.length];
      shiftingSockets = true;
      dualGoldenOutput = isBoss || step % 2 === 0;
      spawnFuses = 2 + (step % 3);
      spawnInsulators = (templateId === 'h_corridor' || templateId === 'diamond_arena' || templateId === 'diagonal_canyon') ? 4 : 2;
      spawnOverheats = (isBoss || step % 2 === 1) ? 2 : 1;
      spawnDiodes = 1 + (step % 4 === 0 ? 1 : 0);
      spawnGolden = (isBoss || step % 3 === 1) ? 1 : 0;
      moveLimit = Math.max(18, Math.min(27, 25 - Math.floor(step / 9) + (isBoss ? 2 : 0)));
      objectives.push({ type: 'circuits', target: (isBoss || step >= 18) ? 4 : 3 });
      if (step % 4 === 0) {
        objectives.push({ type: 'fusesBroken', target: Math.min(4, spawnFuses) });
        objectives.push({ type: 'diodes', target: 1 });
      } else if (step % 4 === 1) {
        objectives.push({ type: 'overheatsDefused', target: spawnOverheats });
        objectives.push({ type: 'goldenChips', target: 1 });
      } else if (step % 4 === 2) {
        objectives.push({ type: 'crossClears', target: isBoss ? 2 : 1 });
        objectives.push({ type: 'lines', target: 5 + (step % 3) });
      } else {
        objectives.push({ type: 'lines', target: 6 + (step % 3) });
        objectives.push({ type: 'score', target: 1800 + Math.floor(step / 3) * 220 });
      }
    }

    return {
      levelNum: n,
      isBoss,
      templateId,
      gridPreset,
      moveLimit,
      objectives,
      spawnFuses,
      spawnInsulators,
      spawnOverheats,
      spawnDiodes,
      spawnGolden,
      spawnObstacles,
      shiftingSockets,
      dualGoldenOutput,
      hintKey,
      seed: Math.floor(r() * 0xffffffff),
    };
  }

  // =========================================================================
  // Just-in-Time First-Encounter Mini Tip Cards (All Modes, Once Per Mechanic)
  // Persisted safely in localStorage; non-blocking & queued cleanly.
  // =========================================================================
  const FIRST_SEEN_TIP_ICONS = {
    golden: '✨',
    fuse: '🔒',
    diode: '↔',
    insulator: '🧱',
    overheat: '🔥',
    shift: '⇅',
    charged: '🔋',
  };

  let firstSeenTipTimerId = null;
  let firstSeenTipActiveKey = null;
  const firstSeenTipQueue = [];

  function readSeenTipsMap() {
    const merged = Object.assign({}, profile.adventure && profile.adventure.seenHints ? profile.adventure.seenHints : {});
    try {
      const raw = localStorage.getItem(SEEN_TIPS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') Object.assign(merged, parsed);
      }
    } catch {}
    return merged;
  }

  function persistSeenTip(hintKey) {
    if (!hintKey) return;
    if (!profile.adventure.seenHints) profile.adventure.seenHints = {};
    profile.adventure.seenHints[hintKey] = true;
    try {
      const map = readSeenTipsMap();
      map[hintKey] = true;
      localStorage.setItem(SEEN_TIPS_STORAGE_KEY, JSON.stringify(map));
    } catch {}
    saveProfile();
  }

  function hideFirstSeenTip(clearQueue = true) {
    if (firstSeenTipTimerId !== null) {
      clearTimeout(firstSeenTipTimerId);
      firstSeenTipTimerId = null;
    }
    firstSeenTipActiveKey = null;
    if (clearQueue) firstSeenTipQueue.length = 0;
    if (firstSeenTipEl) firstSeenTipEl.classList.add('hidden');
  }

  function showNextFirstSeenTip() {
    if (!firstSeenTipEl || tutorial.active || state.screen !== 'playing' || state.isGameOver) {
      hideFirstSeenTip(true);
      return;
    }
    if (firstSeenTipActiveKey || firstSeenTipQueue.length === 0) return;

    const key = firstSeenTipQueue.shift();
    firstSeenTipActiveKey = key;
    if (firstSeenTipIcon) firstSeenTipIcon.textContent = FIRST_SEEN_TIP_ICONS[key] || '⚡';
    if (firstSeenTipTitle) firstSeenTipTitle.textContent = tr(`tipTitle_${key}`);
    if (firstSeenTipBody) firstSeenTipBody.textContent = tr(`hint_${key}`);
    firstSeenTipEl.classList.remove('hidden');

    if (firstSeenTipTimerId !== null) clearTimeout(firstSeenTipTimerId);
    firstSeenTipTimerId = setTimeout(() => {
      firstSeenTipTimerId = null;
      firstSeenTipActiveKey = null;
      if (firstSeenTipEl) firstSeenTipEl.classList.add('hidden');
      if (firstSeenTipQueue.length > 0 && state.screen === 'playing' && !tutorial.active && !state.isGameOver) {
        showNextFirstSeenTip();
      }
    }, 5800);
  }

  function dismissFirstSeenTip() {
    if (firstSeenTipTimerId !== null) {
      clearTimeout(firstSeenTipTimerId);
      firstSeenTipTimerId = null;
    }
    firstSeenTipActiveKey = null;
    if (firstSeenTipEl) firstSeenTipEl.classList.add('hidden');
    if (firstSeenTipQueue.length > 0 && state.screen === 'playing' && !tutorial.active && !state.isGameOver) {
      showNextFirstSeenTip();
    }
  }

  function showFirstTimeHint(hintKey) {
    if (!hintKey || tutorial.active || state.screen !== 'playing' || state.isGameOver) return;
    const seen = readSeenTipsMap();
    if (seen[hintKey]) return;
    persistSeenTip(hintKey);
    if (firstSeenTipActiveKey === hintKey || firstSeenTipQueue.includes(hintKey)) return;
    firstSeenTipQueue.push(hintKey);
    showNextFirstSeenTip();
  }

  function scanForFirstSeenTips() {
    if (tutorial.active || state.screen !== 'playing' || state.isGameOver) return;
    const seen = readSeenTipsMap();
    const found = {
      golden: false,
      fuse: false,
      diode: false,
      insulator: false,
      overheat: false,
      charged: false,
      shift: false,
    };

    for (let i = 0; i < TRAY_SLOTS; i++) {
      const p = state.tray[i];
      if (!p) continue;
      if (p.goldenChip) found.golden = true;
      if (p.diode) found.diode = true;
      if (p.chargedCore) found.charged = true;
    }
    if (state.holdPiece) {
      if (state.holdPiece.goldenChip) found.golden = true;
      if (state.holdPiece.diode) found.diode = true;
      if (state.holdPiece.chargedCore) found.charged = true;
    }

    for (let r = 0; r < state.gridRows; r++) {
      for (let c = 0; c < state.gridCols; c++) {
        const cell = state.grid[r][c];
        if (!cell) continue;
        if (cell.isGoldenChip) found.golden = true;
        if (cell.fuseHp > 0) found.fuse = true;
        if (cell.diodeDir) found.diode = true;
        if (cell.isInsulator) found.insulator = true;
        if (cell.overheatTurns > 0) found.overheat = true;
      }
    }

    if (isShiftingSocketActive()) found.shift = true;

    const order = ['golden', 'fuse', 'diode', 'insulator', 'overheat', 'charged', 'shift'];
    for (let i = 0; i < order.length; i++) {
      const k = order[i];
      if (found[k] && !seen[k]) showFirstTimeHint(k);
    }
  }

  function setupAdventureLevelBoard(cfg) {
    const rng = createSeededRng(cfg.seed);
    const rand = () => rng.next();
    const R = state.gridRows;
    const C = state.gridCols;
    const midR = Math.floor(R / 2);
    const midC = Math.floor(C / 2);
    const tpl = cfg.templateId || 'warmup_clean';

    // Template-aligned terminal placement so each architectural layout has a purposeful path
    if (tpl === 'diagonal_canyon' || tpl === 'insulator_labyrinth') {
      const lRow = 1;
      const rRow = Math.max(1, R - 2);
      state.inputTerm = { side: 'left', index: lRow, visualIndex: lRow, role: 'input', isGolden: false };
      state.outputTerms = [{ side: 'right', index: rRow, visualIndex: rRow, role: 'output', isGolden: false }];
      if (cfg.dualGoldenOutput) {
        state.outputTerms.push({ side: 'top', index: Math.max(1, C - 2), visualIndex: Math.max(1, C - 2), role: 'output', isGolden: true });
      }
    } else if (tpl === 'h_corridor' || tpl === 'twin_pillars' || tpl === 'diode_crossroad') {
      const tCol = midC;
      const bCol = Math.max(0, midC - (C % 2 === 0 ? 1 : 0));
      if (cfg.levelNum % 2 === 0) {
        state.inputTerm = { side: 'left', index: midR, visualIndex: midR, role: 'input', isGolden: false };
        state.outputTerms = [{ side: 'right', index: Math.max(0, midR - 1), visualIndex: Math.max(0, midR - 1), role: 'output', isGolden: false }];
        if (cfg.dualGoldenOutput) {
          state.outputTerms.push({ side: 'top', index: midC, visualIndex: midC, role: 'output', isGolden: true });
        }
      } else {
        state.inputTerm = { side: 'top', index: tCol, visualIndex: tCol, role: 'input', isGolden: false };
        state.outputTerms = [{ side: 'bottom', index: bCol, visualIndex: bCol, role: 'output', isGolden: false }];
        if (cfg.dualGoldenOutput) {
          state.outputTerms.push({ side: 'right', index: midR, visualIndex: midR, role: 'output', isGolden: true });
        }
      }
    } else {
      const lRow = tpl === 'warmup_clean' ? midR : (1 + Math.floor(rand() * Math.max(1, R - 2)));
      const rRow = tpl === 'warmup_clean' ? Math.max(0, midR - (R % 2 === 0 ? 1 : 0)) : (1 + Math.floor(rand() * Math.max(1, R - 2)));
      state.inputTerm = { side: 'left', index: lRow, visualIndex: lRow, role: 'input', isGolden: false };
      state.outputTerms = [{ side: 'right', index: rRow, visualIndex: rRow, role: 'output', isGolden: false }];
      if (cfg.dualGoldenOutput) {
        const gSide = cfg.levelNum % 2 === 0 ? 'top' : 'bottom';
        state.outputTerms.push({ side: gSide, index: midC, visualIndex: midC, role: 'output', isGolden: true });
      }
    }

    const makeBlock = (colorIdx) => ({
      color: JEWEL_PALETTE[(colorIdx + cfg.levelNum) % JEWEL_PALETTE.length],
      scale: 1,
      energized: false,
      isGoldenChip: false,
      fuseHp: 0,
      isInsulator: false,
      overheatTurns: 0,
      diodeDir: null,
    });
    const makeFuse = () => ({
      color: JEWEL_PALETTE[4],
      scale: 1,
      energized: false,
      isGoldenChip: false,
      fuseHp: 2,
      isInsulator: false,
      overheatTurns: 0,
      diodeDir: null,
    });
    const makeInsulator = () => ({
      color: JEWEL_PALETTE[1],
      scale: 1,
      energized: false,
      isGoldenChip: false,
      fuseHp: 0,
      isInsulator: true,
      overheatTurns: 0,
      diodeDir: null,
    });
    const makeGolden = () => ({
      color: JEWEL_PALETTE[3],
      scale: 1,
      energized: false,
      isGoldenChip: true,
      fuseHp: 0,
      isInsulator: false,
      overheatTurns: 0,
      diodeDir: null,
    });
    const makeDiode = (dir) => ({
      color: JEWEL_PALETTE[2],
      scale: 1,
      energized: false,
      isGoldenChip: false,
      fuseHp: 0,
      isInsulator: false,
      overheatTurns: 0,
      diodeDir: dir || 'h',
    });
    const makeOverheat = (turns = 5) => ({
      color: JEWEL_PALETTE[0],
      scale: 1,
      energized: false,
      isGoldenChip: false,
      fuseHp: 0,
      isInsulator: false,
      overheatTurns: turns,
      diodeDir: null,
    });

    const placedCounts = { insulators: 0, fuses: 0, overheats: 0, diodes: 0, golden: 0 };

    const tryPlaceAt = (rr, cc, cellObj, kind = 'block') => {
      if (rr < 0 || rr >= R || cc < 0 || cc >= C) return false;
      if (state.grid[rr][cc]) return false;
      if (isTerminalEntryCoord(rr, cc)) return false;
      if (wouldCreateLineOrCircuit(rr, cc)) return false;
      state.grid[rr][cc] = cellObj;
      if (cellObj.isInsulator && !hasPotentialCircuitPath(state.grid)) {
        state.grid[rr][cc] = null;
        return false;
      }
      if (placedCounts[kind] !== undefined) placedCounts[kind]++;
      return true;
    };

    // 14 Handcrafted Symmetrical Architectural Board Templates
    if (tpl === 'warmup_clean') {
      tryPlaceAt(midR, Math.max(1, midC - 1), makeBlock(0));
      tryPlaceAt(Math.max(1, midR - 1), Math.min(C - 2, midC), makeBlock(2));
    } else if (tpl === 'golden_core') {
      tryPlaceAt(midR, midC, makeGolden(), 'golden');
      tryPlaceAt(Math.max(1, midR - 1), Math.max(1, midC - 1), makeBlock(0));
      tryPlaceAt(Math.min(R - 2, midR + 1), Math.min(C - 2, midC + 1), makeBlock(0));
    } else if (tpl === 'fuse_gate') {
      const gateC = midC;
      tryPlaceAt(Math.max(1, midR - 1), gateC, makeFuse(), 'fuses');
      tryPlaceAt(midR, gateC, makeFuse(), 'fuses');
      tryPlaceAt(Math.min(R - 2, midR + 1), gateC, makeFuse(), 'fuses');
      tryPlaceAt(1, Math.max(1, gateC - 2), makeBlock(1));
      tryPlaceAt(R - 2, Math.min(C - 2, gateC + 1), makeBlock(1));
    } else if (tpl === 'insulator_labyrinth') {
      const c1 = Math.max(1, Math.floor(C * 0.34));
      const c2 = Math.min(C - 2, Math.floor(C * 0.66));
      tryPlaceAt(1, c1, makeInsulator(), 'insulators');
      tryPlaceAt(2, c1, makeInsulator(), 'insulators');
      tryPlaceAt(R - 2, c2, makeInsulator(), 'insulators');
      tryPlaceAt(R - 3, c2, makeInsulator(), 'insulators');
      if (cfg.spawnGolden > 0) tryPlaceAt(midR, midC, makeGolden(), 'golden');
    } else if (tpl === 'diode_crossroad') {
      tryPlaceAt(midR, Math.max(1, midC - 1), makeDiode('h'), 'diodes');
      if (cfg.spawnDiodes >= 2) tryPlaceAt(Math.max(1, midR - 1), Math.min(C - 2, midC + 1), makeDiode('v'), 'diodes');
      tryPlaceAt(1, 1, makeBlock(2));
      tryPlaceAt(R - 2, C - 2, makeBlock(2));
    } else if (tpl === 'twin_pillars') {
      const cL = Math.max(1, Math.floor(C * 0.28));
      const cR = Math.min(C - 2, C - 1 - cL);
      tryPlaceAt(Math.max(1, midR - 1), cL, cfg.spawnInsulators > 0 ? makeInsulator() : makeBlock(3), cfg.spawnInsulators > 0 ? 'insulators' : 'block');
      tryPlaceAt(Math.min(R - 2, midR + 1), cR, cfg.spawnInsulators > 0 ? makeInsulator() : makeBlock(3), cfg.spawnInsulators > 0 ? 'insulators' : 'block');
      tryPlaceAt(Math.min(R - 2, midR + 1), cL, cfg.spawnFuses > 0 ? makeFuse() : makeBlock(5), cfg.spawnFuses > 0 ? 'fuses' : 'block');
      tryPlaceAt(Math.max(1, midR - 1), cR, cfg.spawnFuses > 0 ? makeFuse() : makeBlock(5), cfg.spawnFuses > 0 ? 'fuses' : 'block');
    } else if (tpl === 'heat_chamber') {
      tryPlaceAt(midR, midC, makeOverheat(6), 'overheats');
      if (cfg.spawnOverheats >= 2) tryPlaceAt(Math.max(1, midR - 2), Math.max(1, midC - 1), makeOverheat(6), 'overheats');
      tryPlaceAt(1, 1, makeBlock(0));
      tryPlaceAt(1, C - 2, makeBlock(0));
      tryPlaceAt(R - 2, 1, makeBlock(0));
      tryPlaceAt(R - 2, C - 2, makeBlock(0));
    } else if (tpl === 'diamond_arena') {
      // Corner Insulators sculpt the board into a sleek symmetrical diamond chamber
      tryPlaceAt(0, 0, makeInsulator(), 'insulators');
      tryPlaceAt(0, C - 1, makeInsulator(), 'insulators');
      tryPlaceAt(R - 1, 0, makeInsulator(), 'insulators');
      tryPlaceAt(R - 1, C - 1, makeInsulator(), 'insulators');
      if (cfg.spawnGolden > 0) tryPlaceAt(midR, midC, makeGolden(), 'golden');
    } else if (tpl === 'bridge_gap') {
      const topR = 1;
      const botR = R - 2;
      for (let cc = Math.max(1, midC - 1); cc <= Math.min(C - 2, midC + 1); cc++) {
        if (cc === midC && cfg.spawnFuses > 0 && placedCounts.fuses < cfg.spawnFuses) {
          tryPlaceAt(topR, cc, makeFuse(), 'fuses');
          tryPlaceAt(botR, cc, makeFuse(), 'fuses');
        } else {
          tryPlaceAt(topR, cc, makeBlock(4));
          tryPlaceAt(botR, cc, makeBlock(4));
        }
      }
    } else if (tpl === 'central_vault') {
      if (cfg.spawnGolden > 0) tryPlaceAt(midR, midC, makeGolden(), 'golden');
      else if (cfg.spawnDiodes > 0) tryPlaceAt(midR, midC, makeDiode('h'), 'diodes');
      tryPlaceAt(Math.max(1, midR - 1), midC, makeFuse(), 'fuses');
      tryPlaceAt(Math.min(R - 2, midR + 1), midC, makeFuse(), 'fuses');
      if (cfg.spawnFuses >= 3) tryPlaceAt(midR, Math.max(1, midC - 1), makeFuse(), 'fuses');
      if (cfg.spawnFuses >= 4) tryPlaceAt(midR, Math.min(C - 2, midC + 1), makeFuse(), 'fuses');
    } else if (tpl === 'diagonal_canyon') {
      const steps = Math.min(4, Math.min(R, C) - 3);
      for (let k = 0; k < steps; k++) {
        const rr = 1 + k;
        const cc = Math.min(C - 2, 2 + k);
        if (k === 1 && cfg.spawnDiodes > 0) tryPlaceAt(rr, cc, makeDiode('v'), 'diodes');
        else tryPlaceAt(rr, cc, makeInsulator(), 'insulators');
      }
    } else if (tpl === 'h_corridor') {
      const cL = Math.max(1, midC - 2);
      const cR = Math.min(C - 2, midC + 2);
      tryPlaceAt(Math.max(1, midR - 1), cL, makeInsulator(), 'insulators');
      tryPlaceAt(Math.min(R - 2, midR + 1), cL, makeInsulator(), 'insulators');
      tryPlaceAt(Math.max(1, midR - 1), cR, makeInsulator(), 'insulators');
      tryPlaceAt(Math.min(R - 2, midR + 1), cR, makeInsulator(), 'insulators');
      if (cfg.spawnDiodes > 0) tryPlaceAt(midR, midC, makeDiode('h'), 'diodes');
    } else if (tpl === 'cross_forge') {
      // Clean symmetrical partial row + column frame inviting juicy simultaneous Cross Clears!
      tryPlaceAt(midR, 1, makeBlock(2));
      tryPlaceAt(midR, C - 2, makeBlock(2));
      tryPlaceAt(1, midC, makeBlock(5));
      tryPlaceAt(R - 2, midC, makeBlock(5));
      if (cfg.spawnGolden > 0) tryPlaceAt(midR, midC, makeGolden(), 'golden');
    } else if (tpl === 'shifting_reactor') {
      tryPlaceAt(Math.max(1, midR - 1), Math.max(1, midC - 1), makeFuse(), 'fuses');
      tryPlaceAt(Math.max(1, midR - 1), Math.min(C - 2, midC + 1), makeFuse(), 'fuses');
      tryPlaceAt(Math.min(R - 2, midR + 1), Math.max(1, midC - 1), cfg.spawnOverheats > 0 ? makeOverheat(6) : makeFuse(), cfg.spawnOverheats > 0 ? 'overheats' : 'fuses');
      tryPlaceAt(Math.min(R - 2, midR + 1), Math.min(C - 2, midC + 1), cfg.spawnDiodes > 0 ? makeDiode('h') : makeFuse(), cfg.spawnDiodes > 0 ? 'diodes' : 'fuses');
      if (cfg.spawnGolden > 0) tryPlaceAt(midR, midC, makeGolden(), 'golden');
    }

    // Top-up any remaining required level specials safely in interior cells
    const interior = [];
    for (let r = 1; r < R - 1; r++) {
      for (let c = 1; c < C - 1; c++) {
        if (!state.grid[r][c] && !isTerminalEntryCoord(r, c)) interior.push({ r, c });
      }
    }
    for (let i = interior.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = interior[i];
      interior[i] = interior[j];
      interior[j] = tmp;
    }

    let cursor = 0;
    const placeRemaining = (neededCount, currentCount, makeFn, kind) => {
      let count = currentCount;
      while (count < neededCount && cursor < interior.length) {
        const { r, c } = interior[cursor++];
        if (tryPlaceAt(r, c, makeFn(), kind)) count++;
      }
    };

    placeRemaining(cfg.spawnGolden || 0, placedCounts.golden, makeGolden, 'golden');
    placeRemaining(cfg.spawnOverheats || 0, placedCounts.overheats, () => makeOverheat(5), 'overheats');
    placeRemaining(cfg.spawnFuses || 0, placedCounts.fuses, makeFuse, 'fuses');
    placeRemaining(cfg.spawnDiodes || 0, placedCounts.diodes, () => makeDiode(rand() < 0.5 ? 'h' : 'v'), 'diodes');
  }

  function getObjectiveIcon(type) {
    if (type === 'circuits') return '⚡';
    if (type === 'lines') return '▤';
    if (type === 'fusesBroken') return '🔒';
    if (type === 'goldenChips') return '★';
    if (type === 'diodes') return '↔';
    if (type === 'overheatsDefused') return '🔥';
    if (type === 'crossClears') return '✦';
    return '◎';
  }

  function getObjectiveLabel(type) {
    return tr(`obj_${type}`);
  }

  const prevObjDoneMap = new Map();

  function buildObjectiveChipEl(o, animateJustDone = false) {
    const cur = Math.min(o.target, state.levelProgress[o.type] || 0);
    const done = cur >= o.target;
    const key = `${state.levelNum}:${o.type}`;
    const wasDone = prevObjDoneMap.get(key) === true;
    if (animateJustDone) prevObjDoneMap.set(key, done);

    const chip = document.createElement('span');
    chip.className = `obj-chip${done ? ' done' : ''}${animateJustDone && done && !wasDone ? ' just-done' : ''}`;

    const iconSpan = document.createElement('span');
    iconSpan.className = 'obj-chip-icon';
    iconSpan.textContent = getObjectiveIcon(o.type);

    const labelSpan = document.createElement('span');
    labelSpan.className = 'obj-chip-label';
    labelSpan.textContent = getObjectiveLabel(o.type);

    const valSpan = document.createElement('span');
    valSpan.className = 'obj-chip-val';
    valSpan.textContent = done ? '✓' : (o.type === 'score' ? `${cur}/${o.target}` : `${cur}/${o.target}`);

    chip.appendChild(iconSpan);
    chip.appendChild(labelSpan);
    chip.appendChild(valSpan);
    return chip;
  }

  function syncLevelObjectivesUI() {
    const isLevels = state.mode === 'levels' && Boolean(state.levelConfig);
    if (levelObjStrip) levelObjStrip.classList.toggle('hidden', !isLevels);
    if (levelMovesPill) levelMovesPill.classList.toggle('hidden', !isLevels);
    if (!isLevels) return;

    if (levelMovesValue) levelMovesValue.textContent = String(Math.max(0, state.levelMovesLeft));
    if (levelMovesPill) levelMovesPill.classList.toggle('low-time', state.levelMovesLeft <= 4);
    if (levelTitleHeader) {
      const baseTitle = tr('levelHeader').replace('{n}', String(state.levelNum));
      const tplName = state.levelConfig.templateId ? tr(`tpl_${state.levelConfig.templateId}`) : '';
      const bossMark = state.levelConfig.isBoss ? ` ★` : '';
      levelTitleHeader.textContent = tplName ? `${baseTitle}${bossMark} · ${tplName}` : `${baseTitle}${bossMark}`;
      levelTitleHeader.classList.toggle('is-boss', Boolean(state.levelConfig.isBoss));
    }

    if (levelObjChips) {
      levelObjChips.innerHTML = '';
      const objs = state.levelConfig.objectives;
      for (let i = 0; i < objs.length; i++) {
        levelObjChips.appendChild(buildObjectiveChipEl(objs[i], true));
      }
    }
  }

  function areAllLevelObjectivesMet() {
    if (state.mode !== 'levels' || !state.levelConfig) return false;
    const objs = state.levelConfig.objectives;
    for (let i = 0; i < objs.length; i++) {
      const o = objs[i];
      if ((state.levelProgress[o.type] || 0) < o.target) return false;
    }
    return true;
  }

  function calculateLevelStars() {
    if (!state.levelConfig) return 1;
    const limit = state.levelConfig.moveLimit;
    if (state.levelMovesLeft >= Math.ceil(limit * 0.35)) return 3;
    if (state.levelMovesLeft >= Math.ceil(limit * 0.15)) return 2;
    return 1;
  }

  function getTotalAdventureStars() {
    let sum = 0;
    const map = profile.adventure.stars || {};
    for (const key in map) {
      sum += Number(map[key]) || 0;
    }
    return sum;
  }

  function hideLevelModals() {
    if (levelCompleteOverlay) levelCompleteOverlay.classList.add('hidden');
    if (levelFailedOverlay) levelFailedOverlay.classList.add('hidden');
  }

  function openLevelCompleteOverlay() {
    if (state.levelOutcome) return;
    state.levelOutcome = 'complete';
    state.isGameOver = true;
    clearActiveRunSave();
    state.drag = null;
    state.empTargeting = false;
    state.empHoverCell = null;
    state.rotateMode = false;
    state.activeHint = null;
    state.queuedHintTap = false;
    state.isLowSpace = false;
    state.musicTension = false;
    AudioFX.setTension(false);
    syncComboBadgeUI(false);
    syncVoltageAndStageUI(false);
    AudioFX.setMusicDucked(true);
    AudioFX.newBest();
    Haptics.celebrate();

    const earnedStars = calculateLevelStars();
    const prevStars = Number(profile.adventure.stars[state.levelNum]) || 0;
    if (earnedStars > prevStars) profile.adventure.stars[state.levelNum] = earnedStars;
    if (state.levelConfig && state.levelConfig.isBoss && (prevStars === 0 || (profile.hintBalance || 0) < 5)) {
      grantBonusHints(1, 'hintBossBonusToast');
    }
    if (state.levelNum >= profile.adventure.unlockedLevel && state.levelNum < TOTAL_ADVENTURE_LEVELS) {
      profile.adventure.unlockedLevel = state.levelNum + 1;
    }
    profile.adventure.selectedLevel = Math.min(TOTAL_ADVENTURE_LEVELS, state.levelNum + 1);
    if (!state.runUsedEmp && !state.undoUsed) {
      profile.pureLevelWins = (profile.pureLevelWins || 0) + 1;
    }
    checkAndUnlockBadges();
    saveProfile();
    syncStartScreenUI();

    levelCompleteBadge.textContent = `${tr('levelWord')} ${state.levelNum}`;
    levelRemainingMovesValue.textContent = String(Math.max(0, state.levelMovesLeft));
    levelCompleteStars.innerHTML = '';
    for (let s = 1; s <= 3; s++) {
      const span = document.createElement('span');
      span.className = `star-big${s <= earnedStars ? ' earned' : ''}`;
      span.textContent = '★';
      levelCompleteStars.appendChild(span);
    }
    nextLevelBtn.classList.toggle('hidden', state.levelNum >= TOTAL_ADVENTURE_LEVELS);

    const lvlCircuitPts = Math.min(state.score, Math.max(0, state.runCircuitScore || 0));
    const lvlBasePts = Math.max(0, state.score - lvlCircuitPts);
    const lvlMaxCombo = Math.max(1, state.maxComboThisRun || 1);
    if (levelWinBreakdown) levelWinBreakdown.classList.remove('hidden');

    scheduleOverlayReveal(() => {
      if (state.isGameOver && state.levelOutcome === 'complete') {
        levelCompleteOverlay.classList.remove('hidden');
        animateResultBreakdown({
          totalEl: levelFinalScoreValue,
          totalVal: state.score,
          baseEl: lvlBreakBase,
          baseVal: lvlBasePts,
          circuitEl: lvlBreakCircuit,
          circuitVal: lvlCircuitPts,
          comboEl: lvlBreakCombo,
          comboVal: lvlMaxCombo,
        });
        if (state.levelNum >= 5) {
          hintDelayTimerId = setTimeout(() => {
            hintDelayTimerId = null;
            if (!levelCompleteOverlay.classList.contains('hidden')) {
              maybeShowRatingPrompt('level5plus');
            }
          }, 950);
        }
      }
    }, 360);
  }

  function openLevelFailedOverlay(reason = 'moves') {
    if (state.levelOutcome) return;
    state.levelOutcome = 'failed';
    state.isGameOver = true;
    clearActiveRunSave();
    state.drag = null;
    state.empTargeting = false;
    state.empHoverCell = null;
    state.rotateMode = false;
    state.activeHint = null;
    state.queuedHintTap = false;
    state.isLowSpace = false;
    state.musicTension = false;
    AudioFX.setTension(false);
    syncComboBadgeUI(false);
    syncVoltageAndStageUI(false);
    AudioFX.setMusicDucked(true);
    AudioFX.gameOver();
    Haptics.gameOver();

    levelFailedBadge.textContent = `${tr('levelWord')} ${state.levelNum}`;
    levelFailedSubtitle.textContent = reason === 'outOfMoves' ? tr('outOfMoves') : tr('noMoves');

    levelFailedObjs.innerHTML = '';
    if (state.levelConfig) {
      const objs = state.levelConfig.objectives;
      for (let i = 0; i < objs.length; i++) {
        levelFailedObjs.appendChild(buildObjectiveChipEl(objs[i], false));
      }
    }

    scheduleOverlayReveal(() => {
      if (state.isGameOver && state.levelOutcome === 'failed') {
        levelFailedOverlay.classList.remove('hidden');
      }
    }, 340);
  }

  let activeLevelChapter = getChapterIndexForLevel(profile.adventure.unlockedLevel || 1);

  function renderLevelSelectModal() {
    if (!levelGridEl) return;
    totalStarsBadge.textContent = `★ ${getTotalAdventureStars()} / ${TOTAL_ADVENTURE_LEVELS * 3}`;

    chapterTabsRow.innerHTML = '';
    for (let i = 0; i < ADVENTURE_CHAPTERS.length; i++) {
      const ch = ADVENTURE_CHAPTERS[i];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chapter-tab-btn${activeLevelChapter === i ? ' active' : ''}`;
      btn.textContent = ch.label;
      btn.addEventListener('click', () => {
        AudioFX.buttonClick();
        activeLevelChapter = i;
        renderLevelSelectModal();
      });
      chapterTabsRow.appendChild(btn);
    }

    const activeCh = ADVENTURE_CHAPTERS[activeLevelChapter] || ADVENTURE_CHAPTERS[0];
    chapterDescBar.textContent = tr(activeCh.descKey);

    levelGridEl.innerHTML = '';
    const unlockedMax = profile.adventure.unlockedLevel || 1;
    const starsMap = profile.adventure.stars || {};

    for (let lvl = activeCh.start; lvl <= activeCh.end; lvl++) {
      const unlocked = lvl <= unlockedMax;
      const earned = Number(starsMap[lvl]) || 0;
      const isCurrent = lvl === unlockedMax;
      const isBoss = lvl % 5 === 0;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `level-card${isBoss ? ' is-boss' : ''}${!unlocked ? ' locked' : isCurrent ? ' current' : earned > 0 ? ' cleared' : ''}`;
      card.disabled = !unlocked;

      if (unlocked) {
        let starsHtml = '';
        for (let s = 1; s <= 3; s++) {
          starsHtml += `<span class="${s <= earned ? 'star-on' : ''}">★</span>`;
        }
        card.innerHTML = `
          ${isBoss ? '<span class="level-card-boss-tag" aria-hidden="true">👑</span>' : ''}
          <span class="level-card-num">${lvl}</span>
          <span class="level-card-stars">${starsHtml}</span>
        `;
        card.addEventListener('click', () => {
          AudioFX.unlock();
          AudioFX.buttonClick();
          Haptics.tap();
          startAdventureLevel(lvl);
        });
      } else {
        card.innerHTML = `
          <span class="level-card-num">${lvl}</span>
          <span class="level-card-lock">🔒</span>
        `;
      }
      levelGridEl.appendChild(card);
    }
  }

  function startAdventureLevel(levelNum) {
    state.mode = 'levels';
    profile.selectedMode = 'levels';
    state.levelNum = Math.max(1, Math.min(TOTAL_ADVENTURE_LEVELS, levelNum));
    profile.adventure.selectedLevel = state.levelNum;
    saveProfile();
    levelSelectOverlay.classList.add('hidden');
    resetGame(false, true);
  }

  function openLevelSelectModal(from = 'start') {
    activeSubModalReturnTo = from;
    activeLevelChapter = getChapterIndexForLevel(profile.adventure.selectedLevel || profile.adventure.unlockedLevel || 1);
    renderLevelSelectModal();
    if (from === 'start') startOverlay.classList.add('hidden');
    if (from === 'pause') pauseOverlay.classList.add('hidden');
    hideLevelModals();
    levelSelectOverlay.classList.remove('hidden');
  }

  function closeLevelSelectModal() {
    levelSelectOverlay.classList.add('hidden');
    if (activeSubModalReturnTo === 'start') startOverlay.classList.remove('hidden');
    if (activeSubModalReturnTo === 'pause') pauseOverlay.classList.remove('hidden');
    activeSubModalReturnTo = null;
  }

  function isTerminalEntryCoord(r, c) {
    const allTerms = [state.inputTerm, ...state.outputTerms];
    for (let i = 0; i < allTerms.length; i++) {
      const e = terminalEntryCell(allTerms[i]);
      if (e.r === r && e.c === c) return true;
    }
    return false;
  }

  function wouldCreateLineOrCircuit(r, c) {
    const rows = state.gridRows;
    const cols = state.gridCols;
    let rowFull = true;
    for (let cc = 0; cc < cols; cc++) {
      if (cc !== c && !state.grid[r][cc]) { rowFull = false; break; }
    }
    if (rowFull) return true;

    let colFull = true;
    for (let rr = 0; rr < rows; rr++) {
      if (rr !== r && !state.grid[rr][c]) { colFull = false; break; }
    }
    if (colFull) return true;

    const sim = cloneGrid(state.grid);
    sim[r][c] = { color: JEWEL_PALETTE[4], fuseHp: 2 };
    return findActiveCircuitMatch(sim) !== null;
  }

  function setupDailyPuzzleBoard() {
    const today = getTodayLocalDateKey();
    state.dailyDateKey = today;
    state.dailyRng = createSeededRng(hashStringToSeed(`circuit-line-daily-${today}`));
    const rng = () => state.dailyRng.next();

    // Deterministic 8x8 terminals (varied layouts with comfortable distance)
    const layoutRoll = Math.floor(rng() * 3);
    if (layoutRoll === 0) {
      const lRow = 1 + Math.floor(rng() * 6);
      const rRow = 1 + Math.floor(rng() * 6);
      state.inputTerm = { side: 'left', index: lRow, visualIndex: lRow, role: 'input', isGolden: false };
      state.outputTerms = [{ side: 'right', index: rRow, visualIndex: rRow, role: 'output', isGolden: false }];
    } else if (layoutRoll === 1) {
      const tCol = 1 + Math.floor(rng() * 6);
      const bCol = 1 + Math.floor(rng() * 6);
      state.inputTerm = { side: 'top', index: tCol, visualIndex: tCol, role: 'input', isGolden: false };
      state.outputTerms = [{ side: 'bottom', index: bCol, visualIndex: bCol, role: 'output', isGolden: false }];
    } else {
      const lRow = Math.floor(rng() * 3);
      const rRow = 5 + Math.floor(rng() * 3);
      state.inputTerm = { side: 'left', index: lRow, visualIndex: lRow, role: 'input', isGolden: false };
      state.outputTerms = [{ side: 'right', index: rRow, visualIndex: rRow, role: 'output', isGolden: false }];
    }

    // Spawn 2-4 Fuse/Locked tiles + 4-6 normal obstacle tiles deterministically
    const fuseTarget = 2 + Math.floor(rng() * 3);     // 2..4 Fuse tiles
    const obstacleTarget = 4 + Math.floor(rng() * 3); // 4..6 normal starting tiles

    const interiorCoords = [];
    for (let r = 1; r < state.gridRows - 1; r++) {
      for (let c = 1; c < state.gridCols - 1; c++) {
        if (!isTerminalEntryCoord(r, c)) interiorCoords.push({ r, c });
      }
    }

    // Fisher-Yates shuffle using seeded RNG
    for (let i = interiorCoords.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = interiorCoords[i];
      interiorCoords[i] = interiorCoords[j];
      interiorCoords[j] = tmp;
    }

    let placedFuses = 0;
    let placedObstacles = 0;
    for (let i = 0; i < interiorCoords.length; i++) {
      if (placedFuses >= fuseTarget && placedObstacles >= obstacleTarget) break;
      const { r, c } = interiorCoords[i];
      if (wouldCreateLineOrCircuit(r, c)) continue;

      const isFuse = placedFuses < fuseTarget;
      const color = isFuse
        ? JEWEL_PALETTE[4]
        : JEWEL_PALETTE[Math.floor(rng() * JEWEL_PALETTE.length)];
      state.grid[r][c] = {
        color,
        scale: 1,
        energized: false,
        isGoldenChip: false,
        fuseHp: isFuse ? 2 : 0,
      };
      if (isFuse) placedFuses++;
      else placedObstacles++;
    }
  }

  function rotateShape90CW(shape) {
    const rows = shape.length;
    const cols = shape[0].length;
    const out = Array.from({ length: cols }, () => Array(rows).fill(0));
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        out[c][rows - 1 - r] = shape[r][c];
      }
    }
    return out;
  }

  function rotateShapeByTurns(shape, turns) {
    const steps = ((turns % 4) + 4) % 4;
    let cur = shape;
    for (let i = 0; i < steps; i++) cur = rotateShape90CW(cur);
    return cur;
  }

  function buildRotatedPreviewPiece(piece, turns) {
    if (!piece) return null;
    const steps = ((turns % 4) + 4) % 4;
    const clone = clonePieceDeep(piece);
    for (let i = 0; i < steps; i++) {
      const oldRows = clone.rows;
      clone.shape = rotateShape90CW(clone.shape);
      clone.rows = clone.shape.length;
      clone.cols = clone.shape[0].length;
      if (clone.goldenChip) {
        clone.goldenChip = { r: clone.goldenChip.c, c: oldRows - 1 - clone.goldenChip.r };
      }
      if (clone.diode) {
        clone.diode = {
          r: clone.diode.c,
          c: oldRows - 1 - clone.diode.r,
          dir: clone.diode.dir === 'h' ? 'v' : 'h',
        };
      }
      if (clone.chargedCore) {
        clone.chargedCore = { r: clone.chargedCore.c, c: oldRows - 1 - clone.chargedCore.r };
      }
    }
    clone.canFit = canPieceFitAnywhere(clone, state.grid);
    return clone;
  }

  function formatRotateAngleLabel(turns) {
    const t = ((turns % 4) + 4) % 4;
    if (t === 1) return '+90°';
    if (t === 2) return '180°';
    if (t === 3) return '-90°';
    return '0°';
  }

  function syncRotatePickerUI() {
    if (!rotatePickerBar) return;
    const show = Boolean(
      state.rotateMode &&
      state.rotateSelectedSlot !== null &&
      state.screen === 'playing' &&
      !state.isPaused &&
      !state.isGameOver
    );
    rotatePickerBar.classList.toggle('hidden', !show);
    if (!show) return;

    const topPx = layout.isSideTray
      ? Math.max(8, Math.round(layout.boardY + layout.boardH - 44))
      : Math.max(8, Math.round((layout.trayY || 200) - 48));
    rotatePickerBar.style.top = `${topPx}px`;
    if (layout.isSideTray) {
      const centerX = Math.round(layout.boardX + layout.boardW * 0.5);
      rotatePickerBar.style.left = `${centerX}px`;
    } else {
      rotatePickerBar.style.left = '50%';
    }

    const t = ((state.rotatePreviewTurns % 4) + 4) % 4;
    if (rotAngleLabel) rotAngleLabel.textContent = formatRotateAngleLabel(t);
    if (rotConfirmBtn) rotConfirmBtn.disabled = t === 0;
  }

  function cacheRotateModeGhosts() {
    for (let i = 0; i < TRAY_SLOTS; i++) {
      const p = state.tray[i];
      if (p) p._rotGhostShape = isShapeSymmetric(p.shape) ? null : rotateShape90CW(p.shape);
    }
    if (state.holdPiece) {
      state.holdPiece._rotGhostShape = isShapeSymmetric(state.holdPiece.shape)
        ? null
        : rotateShape90CW(state.holdPiece.shape);
    }
  }

  function enterRotateMode() {
    if (state.rotateTokens <= 0) return;
    state.empTargeting = false;
    state.empHoverCell = null;
    state.rotateMode = true;
    state.rotateSelectedSlot = null;
    state.rotatePreviewTurns = 1;
    state.rotatePreviewPiece = null;
    cacheRotateModeGhosts();

    // Smart convenience: if only ONE rotatable piece exists across tray + hold, auto-select it immediately!
    const rotatableSlots = [];
    for (let i = 0; i < TRAY_SLOTS; i++) {
      if (state.tray[i] && !isShapeSymmetric(state.tray[i].shape)) rotatableSlots.push(i);
    }
    if (state.holdPiece && !isShapeSymmetric(state.holdPiece.shape)) rotatableSlots.push('hold');
    if (rotatableSlots.length === 1) {
      selectRotateSlot(rotatableSlots[0], true);
    } else {
      syncRotatePickerUI();
      syncVoltageAndStageUI(false);
      if (tutorial.active) syncTutorialBannerUI();
    }
  }

  function exitRotateMode() {
    state.rotateMode = false;
    state.rotateSelectedSlot = null;
    state.rotatePreviewTurns = 1;
    state.rotatePreviewPiece = null;
    state.activeHint = null;
    syncRotatePickerUI();
    syncVoltageAndStageUI(false);
    if (tutorial.active) syncTutorialBannerUI();
  }

  function selectRotateSlot(slotRef, silent = false) {
    if (!state.rotateMode || state.rotateTokens <= 0) return false;
    const piece = slotRef === 'hold' ? state.holdPiece : state.tray[slotRef];
    if (!piece) return false;

    const slot = slotRef === 'hold' ? layout.holdRect : layout.slotRects[slotRef];
    if (isShapeSymmetric(piece.shape)) {
      AudioFX.invalid();
      if (slot) spawnFloatingText(slot.cx, slot.cy - 22, tr('symmetricHint'), '#fde68a', 13, false, false);
      return false;
    }

    if (state.rotateSelectedSlot === slotRef) {
      // Tapping the same selected piece cycles +90° -> 180° -> -90° -> +90° for super-fast 1-hand play
      const next = (state.rotatePreviewTurns + 1) % 4;
      state.rotatePreviewTurns = next === 0 ? 1 : next;
    } else {
      state.rotateSelectedSlot = slotRef;
      state.rotatePreviewTurns = 1;
    }

    state.rotatePreviewPiece = buildRotatedPreviewPiece(piece, state.rotatePreviewTurns);
    if (!silent) {
      AudioFX.buttonClick();
      Haptics.selection();
    }
    syncRotatePickerUI();
    syncVoltageAndStageUI(false);
    if (tutorial.active) syncTutorialBannerUI();
    return true;
  }

  function stepRotatePreview(delta) {
    if (!state.rotateMode || state.rotateSelectedSlot === null) return;
    const piece =
      state.rotateSelectedSlot === 'hold' ? state.holdPiece : state.tray[state.rotateSelectedSlot];
    if (!piece) {
      exitRotateMode();
      return;
    }
    state.rotatePreviewTurns = (state.rotatePreviewTurns + delta + 4) % 4;
    state.rotatePreviewPiece = buildRotatedPreviewPiece(piece, state.rotatePreviewTurns);
    AudioFX.buttonClick();
    Haptics.selection();
    syncRotatePickerUI();
    if (tutorial.active) syncTutorialBannerUI();
  }

  function confirmRotateSelection() {
    if (!state.rotateMode || state.rotateSelectedSlot === null) return false;
    const slotRef = state.rotateSelectedSlot;
    const turns = ((state.rotatePreviewTurns % 4) + 4) % 4;
    if (turns === 0) {
      exitRotateMode();
      return false;
    }
    return rotatePieceInSlot(slotRef, turns);
  }

  function isShapeSymmetric(shape) {
    const rot = rotateShape90CW(shape);
    if (rot.length !== shape.length || rot[0].length !== shape[0].length) return false;
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[0].length; c++) {
        if (rot[r][c] !== shape[r][c]) return false;
      }
    }
    return true;
  }

  function clonePieceDeep(p) {
    if (!p) return null;
    return {
      ...p,
      shape: p.shape.map((row) => row.slice()),
      goldenChip: p.goldenChip ? { ...p.goldenChip } : null,
      diode: p.diode ? { ...p.diode } : null,
      chargedCore: p.chargedCore ? { ...p.chargedCore } : null,
      spawnProgress: 1,
      rotateAnim: 0,
    };
  }

  function countPiecePlacementsUpToTwo(piece, board = state.grid) {
    if (!piece) return 0;
    let count = 0;
    const maxR = state.gridRows - piece.rows;
    const maxC = state.gridCols - piece.cols;
    for (let r = 0; r <= maxR; r++) {
      for (let c = 0; c <= maxC; c++) {
        if (canPlace(piece.shape, r, c, board)) {
          count++;
          if (count >= 2) return count;
        }
      }
    }
    return count;
  }

  function refreshTrayFitStates() {
    let anyCanFit = false;
    let remaining = 0;
    let totalLegalMoves = 0;

    for (let i = 0; i < TRAY_SLOTS; i++) {
      const p = state.tray[i];
      if (p) {
        remaining++;
        if (totalLegalMoves < 2) {
          const moves = countPiecePlacementsUpToTwo(p, state.grid);
          p.canFit = moves > 0;
          totalLegalMoves += moves;
        } else {
          p.canFit = canPieceFitAnywhere(p, state.grid);
        }
        if (p.canFit) anyCanFit = true;
      }
    }

    if (state.holdPiece) {
      remaining++;
      if (totalLegalMoves < 2) {
        const moves = countPiecePlacementsUpToTwo(state.holdPiece, state.grid);
        state.holdPiece.canFit = moves > 0;
        totalLegalMoves += moves;
      } else {
        state.holdPiece.canFit = canPieceFitAnywhere(state.holdPiece, state.grid);
      }
      if (state.holdPiece.canFit) anyCanFit = true;
    }

    // Event-driven Low-Space Danger & Dynamic Ambient Music Tension (NEVER per-frame!)
    const totalCells = state.gridRows * state.gridCols;
    const occupancy = totalCells > 0 ? countOccupiedCells(state.grid) / totalCells : 0;
    state.isLowSpace = occupancy >= 0.75 || totalLegalMoves === 1;

    if (occupancy >= 0.75) {
      state.musicTension = true;
    } else if (occupancy < 0.7) {
      state.musicTension = false;
    }
    AudioFX.setTension(state.musicTension);

    return { anyCanFit, remaining };
  }

  function rotatePieceInSlot(slotRef, turns = 1) {
    if (state.rotateTokens <= 0) return false;
    const piece = slotRef === 'hold' ? state.holdPiece : state.tray[slotRef];
    if (!piece) return false;

    const slot = slotRef === 'hold' ? layout.holdRect : layout.slotRects[slotRef];
    if (isShapeSymmetric(piece.shape)) {
      AudioFX.invalid();
      if (slot) spawnFloatingText(slot.cx, slot.cy - 22, tr('symmetricHint'), '#fde68a', 13, false, false);
      return false;
    }

    const steps = ((turns % 4) + 4) % 4;
    if (steps === 0) {
      exitRotateMode();
      return false;
    }

    for (let i = 0; i < steps; i++) {
      const oldRows = piece.rows;
      piece.shape = rotateShape90CW(piece.shape);
      piece.rows = piece.shape.length;
      piece.cols = piece.shape[0].length;
      if (piece.goldenChip) {
        piece.goldenChip = {
          r: piece.goldenChip.c,
          c: oldRows - 1 - piece.goldenChip.r,
        };
      }
      if (piece.diode) {
        piece.diode = {
          r: piece.diode.c,
          c: oldRows - 1 - piece.diode.r,
          dir: piece.diode.dir === 'h' ? 'v' : 'h',
        };
      }
      if (piece.chargedCore) {
        piece.chargedCore = {
          r: piece.chargedCore.c,
          c: oldRows - 1 - piece.chargedCore.r,
        };
      }
    }
    piece.rotateAnim = 1;

    state.rotateTokens = Math.max(0, state.rotateTokens - 1);
    state.rotateMode = false;
    state.rotateSelectedSlot = null;
    state.rotatePreviewTurns = 1;
    state.rotatePreviewPiece = null;
    state.activeHint = null;
    syncRotatePickerUI();

    AudioFX.rotate();
    Haptics.tap();
    refreshTrayFitStates();
    syncVoltageAndStageUI(false);
    if (tutorial.active) syncTutorialBannerUI();
    saveActiveRun();
    return true;
  }

  function getCircuitsNeededForStage(stage = state.stage) {
    return Math.min(3 + (stage - 1), 7);
  }

  // =========================================================================
  // Single-Use Undo Snapshot (1 per run — includes Hold, Rotate tokens & shapes)
  // =========================================================================
  function captureUndoSnapshot() {
    if (state.undoUsed) return;
    state.undoSnapshot = {
      grid: state.grid.map((row) =>
        row.map((cell) =>
          cell
            ? {
                color: cell.color,
                scale: 1,
                energized: cell.energized,
                isGoldenChip: cell.isGoldenChip,
                fuseHp: cell.fuseHp || 0,
                isInsulator: Boolean(cell.isInsulator),
                overheatTurns: cell.overheatTurns || 0,
                diodeDir: cell.diodeDir || null,
              }
            : null
        )
      ),
      tray: state.tray.map((p) => clonePieceDeep(p)),
      prevTrayKeys: (state.prevTrayKeys || []).slice(),
      prev2TrayKeys: (state.prev2TrayKeys || []).slice(),
      holdPiece: clonePieceDeep(state.holdPiece),
      holdSwappedThisTurn: state.holdSwappedThisTurn,
      rotateTokens: state.rotateTokens,
      trayRefillCount: state.trayRefillCount,
      score: state.score,
      combo: state.combo,
      maxComboThisRun: state.maxComboThisRun,
      movesThisRun: state.movesThisRun,
      movesSinceLastCircuit: state.movesSinceLastCircuit,
      overloadMoves: state.overloadMoves,
      shiftCountdown: state.shiftCountdown,
      shiftDir: state.shiftDir,
      levelMovesLeft: state.levelMovesLeft,
      levelProgress: { ...state.levelProgress },
      dailyRngState: state.dailyRng ? state.dailyRng.getState() : null,
      runCircuits: state.runCircuits,
      stage: state.stage,
      stageProgress: state.stageProgress,
      empCharges: state.empCharges,
      inputTerm: { ...state.inputTerm },
      outputTerms: state.outputTerms.map((t) => ({ ...t })),
    };
  }

  function clearActiveHint() {
    state.queuedHintTap = false;
    state.hintFocusBoost = 0;
    if (state.activeHint) {
      state.activeHint = null;
      syncVoltageAndStageUI(false);
    }
  }

  function isHintStillValid(hint) {
    if (!hint || !hint.piece || !hint.piece.shape) return false;
    const livePiece = hint.slotRef === 'hold' ? state.holdPiece : state.tray[hint.slotRef];
    if (!livePiece || livePiece !== hint.piece) return false;
    return canPlace(livePiece.shape, hint.r, hint.c, state.grid);
  }

  function canRotateUnlockAnyMove() {
    const pieces = [];
    for (let i = 0; i < TRAY_SLOTS; i++) {
      if (state.tray[i]) pieces.push(state.tray[i]);
    }
    if (state.holdPiece) pieces.push(state.holdPiece);
    for (let i = 0; i < pieces.length; i++) {
      let sh = pieces[i].shape;
      for (let t = 0; t < 3; t++) {
        sh = rotateShape90CW(sh);
        if (canShapeFitAnywhere(sh, state.grid)) return true;
      }
    }
    return false;
  }

  function grantBonusHints(amount, toastKey = null) {
    if (amount <= 0) return;
    const cur = Math.max(0, Math.floor(Number(profile.hintBalance) || 0));
    profile.hintBalance = Math.min(MAX_HINT_BALANCE, cur + amount);
    saveProfile();
    syncVoltageAndStageUI(false);
    if (toastKey) {
      showToast(tr(toastKey).replace('{n}', String(amount)));
    }
  }

  // =========================================================================
  // Smart Hint AI (Strictly Event-Driven on Tap, < 5ms Worst-Case, Zero Per-Frame Cost)
  // Scores EVERY legal placement across 3 tray slots + Hold slot (bestScore = -Infinity):
  //   1) Circuit Clears (prioritizing Golden Chips, 2x Golden Targets, Diodes)
  //   2) Level Objectives (Fuses, Overheats, Cross/Multi-Clears, Lines)
  //   3) Terminal Bridge Progress + Lookahead Survival (canShapeFitAnywhere)
  // =========================================================================
  function computeSmartHint() {
    const candidates = [];
    for (let i = 0; i < TRAY_SLOTS; i++) {
      if (state.tray[i] && state.tray[i].shape) candidates.push({ slotRef: i, piece: state.tray[i] });
    }
    if (state.holdPiece && state.holdPiece.shape) {
      candidates.push({ slotRef: 'hold', piece: state.holdPiece });
    }
    if (candidates.length === 0) return null;

    const R = state.gridRows;
    const C = state.gridCols;
    const isLevels = state.mode === 'levels' && Boolean(state.levelConfig);
    const needObj = (type) => {
      if (!isLevels) return false;
      const objs = state.levelConfig.objectives;
      for (let i = 0; i < objs.length; i++) {
        if (objs[i].type === type && (state.levelProgress[type] || 0) < objs[i].target) return true;
      }
      return false;
    };

    const needCircuit = needObj('circuits');
    const needLines = needObj('lines');
    const needCross = needObj('crossClears');
    const needFuses = needObj('fusesBroken');
    const needGolden = needObj('goldenChips');
    const needDiodes = needObj('diodes');
    const needOverheat = needObj('overheatsDefused');

    const inEntry = terminalEntryCell(state.inputTerm);
    const outEntries = state.outputTerms.map((t) => terminalEntryCell(t));

    let bestMove = null;
    let bestScore = -Infinity;

    for (let ci = 0; ci < candidates.length; ci++) {
      const { slotRef, piece } = candidates[ci];
      const shape = piece.shape;
      const pRows = shape.length;
      const pCols = shape[0].length;
      const maxR = R - pRows;
      const maxC = C - pCols;

      for (let r = 0; r <= maxR; r++) {
        for (let c = 0; c <= maxC; c++) {
          if (!canPlace(shape, r, c, state.grid)) continue;

          // Build lightweight dry-run board
          const simBoard = cloneGrid(state.grid);
          let touchesEnergized = 0;
          let touchesTerminalEntry = 0;
          let neighborContacts = 0;
          let minDistToOut = 99;
          let cellCount = 0;

          for (let pr = 0; pr < pRows; pr++) {
            for (let pc = 0; pc < pCols; pc++) {
              if (!shape[pr][pc]) continue;
              const gr = r + pr;
              const gc = c + pc;
              cellCount++;
              const isGoldenChip = Boolean(piece.goldenChip && piece.goldenChip.r === pr && piece.goldenChip.c === pc);
              const diodeDir = piece.diode && piece.diode.r === pr && piece.diode.c === pc ? piece.diode.dir : null;
              simBoard[gr][gc] = {
                color: piece.color,
                isGoldenChip,
                fuseHp: 0,
                isInsulator: false,
                overheatTurns: 0,
                diodeDir,
              };

              if (gr === inEntry.r && gc === inEntry.c) touchesTerminalEntry += 2;
              for (let oi = 0; oi < outEntries.length; oi++) {
                const d = Math.abs(gr - outEntries[oi].r) + Math.abs(gc - outEntries[oi].c);
                if (d === 0) touchesTerminalEntry += 2;
                if (d < minDistToOut) minDistToOut = d;
              }

              for (let di = 0; di < 4; di++) {
                const nr = gr + DIRS[di][0];
                const nc = gc + DIRS[di][1];
                if (nr < 0 || nr >= R || nc < 0 || nc >= C) {
                  neighborContacts += 0.35;
                } else {
                  const nb = state.grid[nr][nc];
                  if (nb) {
                    neighborContacts += 1;
                    if (nb.energized) touchesEnergized++;
                  }
                }
              }
            }
          }

          const ev = evaluateClears(simBoard, true);
          const totalLines = ev.fullRows.length + ev.fullCols.length;
          let score = 0;
          let reason = 'smart';

          // 1. Circuit Clear priority (Golden Chip + 2x Target + Diodes)
          if (ev.circuitMatch) {
            score += 5000;
            reason = 'circuit';
            if (needCircuit) score += 1600;
            if (ev.circuitMatch.outputTerm && ev.circuitMatch.outputTerm.isGolden) score += 1800;
            let hitsGold = Boolean(ev.circuitMatch.outputTerm && ev.circuitMatch.outputTerm.isGolden);
            let hitsDiode = false;
            let hitsOverheat = false;
            let hitsFuse = false;
            for (let pi = 0; pi < ev.circuitMatch.path.length; pi++) {
              const nd = ev.circuitMatch.path[pi];
              const cell = simBoard[nd.r][nd.c];
              if (!cell) continue;
              if (cell.isGoldenChip) hitsGold = true;
              if (cell.diodeDir) hitsDiode = true;
              if (cell.overheatTurns > 0) hitsOverheat = true;
              if (cell.fuseHp > 0) hitsFuse = true;
            }
            if (hitsGold) score += needGolden ? 3200 : 2200;
            if (hitsDiode) score += needDiodes ? 2200 : 1200;
            if (hitsOverheat) score += needOverheat ? 2200 : 1400;
            if (hitsFuse) score += needFuses ? 1500 : 500;
          }

          // 2. Simultaneous Multi-Clear / Cross Clear & Line Clears + Special Tile Synergy
          if (totalLines > 0) {
            score += totalLines * 950;
            if (totalLines >= 2) {
              score += 1250 + (needCross ? 1800 : 0);
              if (reason !== 'circuit') reason = 'cross';
            }
            if (needLines) score += totalLines * 550;

            const rowSet = new Set(ev.fullRows);
            const colSet = new Set(ev.fullCols);
            for (let rr = 0; rr < R; rr++) {
              for (let cc = 0; cc < C; cc++) {
                if (!rowSet.has(rr) && !colSet.has(cc)) continue;
                const cell = simBoard[rr][cc];
                if (!cell) continue;
                if (cell.overheatTurns > 0) score += needOverheat ? 2000 : 1400;
                if (cell.fuseHp > 0) score += needFuses ? 1150 : 450;
                if (cell.diodeDir) score += needDiodes ? 1200 : 600;
                if (!cell.isInsulator && cell.fuseHp <= 1) simBoard[rr][cc] = null;
              }
            }
          }

          // Clear circuit path on simBoard for accurate survival lookahead
          if (ev.circuitMatch) {
            for (let pi = 0; pi < ev.circuitMatch.path.length; pi++) {
              const nd = ev.circuitMatch.path[pi];
              const cell = simBoard[nd.r][nd.c];
              if (cell && !cell.isInsulator && cell.fuseHp <= 1) simBoard[nd.r][nd.c] = null;
            }
          }

          // 3. Survival lookahead: ensure remaining pieces still fit cleanly (avoid trap moves!)
          let otherCount = 0;
          let otherCanFit = 0;
          for (let oi = 0; oi < candidates.length; oi++) {
            if (candidates[oi].slotRef === slotRef) continue;
            otherCount++;
            if (canShapeFitAnywhere(candidates[oi].piece.shape, simBoard)) otherCanFit++;
          }
          if (otherCount > 0) {
            if (otherCanFit === 0) score -= 2800;
            else score += otherCanFit * 550;
          }

          // 4. Bridge building & compact geometry heuristics
          score += touchesEnergized * 210 + touchesTerminalEntry * 185;
          if (touchesEnergized > 0 && minDistToOut < 99) {
            score += Math.max(0, (R + C - minDistToOut)) * 22;
          }
          score += neighborContacts * 24 + cellCount * 14;
          // Prefer using tray pieces slightly over emptying Hold unless Hold is clearly superior
          if (slotRef === 'hold') score -= 35;

          if (score > bestScore) {
            bestScore = score;
            bestMove = { slotRef, r, c, piece, reason };
          }
        }
      }
    }

    return bestMove;
  }

  function triggerSmartHint() {
    if (
      state.screen !== 'playing' ||
      state.isGameOver ||
      state.isPaused ||
      tutorial.active ||
      state.hintRefilling
    ) {
      return;
    }

    // If a brief 350ms electric arc clear is mid-flight, queue the tap so it fires right as the board settles!
    if (state.pendingCircuitClear) {
      state.queuedHintTap = true;
      AudioFX.buttonClick();
      Haptics.tap();
      return;
    }
    state.queuedHintTap = false;

    // Re-tap behavior: verify activeHint is still valid; if valid -> re-pulse without spending; if stale -> discard & recompute!
    if (state.activeHint) {
      if (isHintStillValid(state.activeHint)) {
        state.hintFocusBoost = 1;
        AudioFX.buttonClick();
        Haptics.tap();
        return;
      }
      state.activeHint = null;
    }

    if (state.rotateMode) exitRotateMode();
    if (state.empTargeting) {
      state.empTargeting = false;
      state.empHoverCell = null;
      canvas.style.cursor = 'default';
    }

    const balance = Math.max(0, Math.floor(Number(profile.hintBalance) || 0));
    if (balance <= 0) {
      if (!AdManager.isRewardedReady('hint')) return;
      state.hintRefilling = true;
      syncVoltageAndStageUI(false);
      AudioFX.buttonClick();
      Haptics.tap();
      AdManager.showRewardedAd('hint')
        .then((res) => {
          state.hintRefilling = false;
          if (res && res.rewarded) {
            grantBonusHints(HINT_AD_REWARD_AMT, 'hintAddedToast');
            AudioFX.stageUp();
            Haptics.celebrate();
          } else {
            syncVoltageAndStageUI(false);
          }
        })
        .catch(() => {
          state.hintRefilling = false;
          syncVoltageAndStageUI(false);
        });
      return;
    }

    let best = null;
    try {
      best = computeSmartHint();
    } catch {
      best = null;
    }

    if (!best) {
      AudioFX.buttonClick();
      Haptics.tap();
      const canRescue = (state.rotateTokens > 0 && canRotateUnlockAnyMove()) || state.empCharges > 0;
      showToast(tr(canRescue ? 'hintRotateOrEmpToast' : 'hintNoMoveToast'));
      syncVoltageAndStageUI(false);
      return;
    }

    profile.hintBalance = Math.max(0, balance - 1);
    saveProfile();
    state.activeHint = best;
    state.hintFocusBoost = 1;
    AudioFX.buttonClick();
    Haptics.tap();
    syncVoltageAndStageUI(false);

    if (best.reason === 'circuit') {
      queueEventBanner(tr('hintCircuitCallout'), GOLD_BRIGHT, 2);
    } else if (best.reason === 'cross') {
      queueEventBanner(tr('hintCrossCallout'), getActiveTheme().accentBright, 2);
    }
  }

  function performUndo() {
    if (
      state.undoUsed ||
      !state.undoSnapshot ||
      state.screen !== 'playing' ||
      state.isGameOver ||
      state.isPaused ||
      state.pendingCircuitClear
    ) {
      return;
    }

    state.activeHint = null;
    const snap = state.undoSnapshot;
    state.undoSnapshot = null;
    if (state.mode !== 'zen') state.undoUsed = true;
    state.rotateMode = false;
    state.rotateSelectedSlot = null;
    state.rotatePreviewPiece = null;
    syncRotatePickerUI();

    if (state.empTargeting) {
      state.empTargeting = false;
      state.empHoverCell = null;
    }

    state.grid = snap.grid;
    state.tray = snap.tray;
    state.prevTrayKeys = Array.isArray(snap.prevTrayKeys) ? snap.prevTrayKeys.slice() : [];
    state.prev2TrayKeys = Array.isArray(snap.prev2TrayKeys) ? snap.prev2TrayKeys.slice() : [];
    state.holdPiece = snap.holdPiece;
    state.holdSwappedThisTurn = snap.holdSwappedThisTurn;
    state.rotateTokens = snap.rotateTokens;
    state.trayRefillCount = snap.trayRefillCount;
    state.score = snap.score;
    state.displayScore = snap.score;
    state.combo = snap.combo;
    state.maxComboThisRun = snap.maxComboThisRun;
    state.movesThisRun = snap.movesThisRun;
    state.movesSinceLastCircuit = snap.movesSinceLastCircuit;
    state.overloadMoves = snap.overloadMoves;
    state.shiftCountdown = snap.shiftCountdown;
    state.shiftDir = snap.shiftDir;
    state.levelMovesLeft = snap.levelMovesLeft;
    state.levelProgress = { ...snap.levelProgress };
    if (state.dailyRng && snap.dailyRngState !== null) {
      state.dailyRng.setState(snap.dailyRngState);
    }
    state.runCircuits = snap.runCircuits;
    state.stage = snap.stage;
    state.stageProgress = snap.stageProgress;
    state.empCharges = snap.empCharges;
    state.inputTerm = snap.inputTerm;
    state.outputTerms = snap.outputTerms;

    computeEnergizedState();
    refreshTrayFitStates();
    updateHud(false);
    syncComboBadgeUI(false);
    syncDailyMovesUI();
    syncLevelObjectivesUI();
    syncChallengeHudUI();
    syncVoltageAndStageUI(false);

    AudioFX.undo();
    Haptics.undo();
    saveActiveRun();

    const cx = layout.boardX + layout.boardW * 0.5;
    const cy = layout.boardY + layout.boardH * 0.5;
    spawnFloatingText(cx, cy, tr('undoDone'), getActiveTheme().accentBright, 20, true, false);
  }

  // =========================================================================
  // Progression, UI Sync, Grid Picker, Customize, Settings & Stats/Badges Modal
  // =========================================================================
  function checkAndUnlockBadges(notifyUnlocks = true) {
    let changed = false;
    const newlyUnlockedBadges = [];
    for (let i = 0; i < BADGE_DEFS.length; i++) {
      const def = BADGE_DEFS[i];
      if (!profile.badges[def.id] && def.getCurrent() >= def.target) {
        profile.badges[def.id] = true;
        changed = true;
        newlyUnlockedBadges.push(def.id);
      }
    }
    if (changed) {
      saveProfile();
      if (notifyUnlocks && state.screen === 'playing' && !tutorial.active) {
        for (let i = 0; i < SKIN_ORDER.length; i++) {
          const sk = SKINS[SKIN_ORDER[i]];
          if (sk && sk.unlockBadgeId && newlyUnlockedBadges.includes(sk.unlockBadgeId)) {
            showToast(tr('skinUnlockedToast').replace('{name}', tr(sk.nameKey)));
            break;
          }
        }
      }
    }
  }

  function formatTimer(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  }

  let toastTimerId = null;
  let overlayDelayTimerId = null;
  let hintDelayTimerId = null;
  let newBestFlashTimerId = null;
  let voltageFlashTimerId = null;
  let lastTransitionActionAt = 0;
  let isReviving = false;
  let isExportingCard = false;

  function canRunTransitionAction(cooldownMs = 280) {
    const now = performance.now();
    if (now - lastTransitionActionAt < cooldownMs) return false;
    lastTransitionActionAt = now;
    return true;
  }

  function clearPendingUiTimers() {
    if (overlayDelayTimerId !== null) { clearTimeout(overlayDelayTimerId); overlayDelayTimerId = null; }
    if (hintDelayTimerId !== null) { clearTimeout(hintDelayTimerId); hintDelayTimerId = null; }
    if (newBestFlashTimerId !== null) { clearTimeout(newBestFlashTimerId); newBestFlashTimerId = null; }
    if (voltageFlashTimerId !== null) { clearTimeout(voltageFlashTimerId); voltageFlashTimerId = null; }
    hideFirstSeenTip(true);
  }

  function scheduleOverlayReveal(fn, delayMs) {
    if (overlayDelayTimerId !== null) clearTimeout(overlayDelayTimerId);
    overlayDelayTimerId = setTimeout(() => {
      overlayDelayTimerId = null;
      fn();
    }, delayMs);
  }

  function showToast(message) {
    if (!toastBanner) return;
    toastBanner.textContent = message;
    toastBanner.classList.add('visible');
    if (toastTimerId) clearTimeout(toastTimerId);
    toastTimerId = setTimeout(() => {
      toastBanner.classList.remove('visible');
      toastTimerId = null;
    }, 2200);
  }

  function syncDailyMovesUI() {
    const isDaily = state.mode === 'daily';
    if (dailyMovesPill) dailyMovesPill.classList.toggle('hidden', !isDaily);
    if (dailyMovesValue && isDaily) dailyMovesValue.textContent = String(state.movesThisRun);
  }

  function formatRushBonusSec(sec) {
    return Number.isInteger(sec) ? String(sec) : sec.toFixed(1);
  }

  function addRushTime(deltaSec) {
    if (state.mode !== 'rush') return 0;
    const maxSec = normalizeRushDuration(state.rushDuration);
    const prev = state.rushTimeLeft;
    state.rushTimeLeft = Math.max(0, Math.min(maxSec, prev + deltaSec));
    const secInt = Math.ceil(state.rushTimeLeft);
    if (secInt > 20) state.lastRushTickSec = 21;
    else if (deltaSec > 0) state.lastRushTickSec = secInt + 1;
    syncRushTimerUI();
    return state.rushTimeLeft - prev;
  }

  function syncRushTimerUI() {
    const isRush = state.mode === 'rush';
    rushTimerPill.classList.toggle('hidden', !isRush);
    if (!isRush) return;

    const secInt = Math.max(0, Math.ceil(state.rushTimeLeft));
    if (secInt !== state.lastTimerDisplaySec || rushTimerValue.textContent === '') {
      state.lastTimerDisplaySec = secInt;
      rushTimerValue.textContent = formatTimer(secInt);
    }
    rushTimerPill.classList.toggle('warn-time', secInt <= 20 && secInt > 10);
    rushTimerPill.classList.toggle('low-time', secInt <= 10);
  }

  function isAllAudioMuted() {
    return !profile.settings.musicEnabled && !profile.settings.sfxEnabled;
  }

  function syncMuteButtonUI() {
    const isMuted = isAllAudioMuted();

    muteBtn.setAttribute('aria-pressed', String(isMuted));
    muteBtn.classList.toggle('is-muted', isMuted);
    iconSoundOn.classList.toggle('hidden', isMuted);
    iconSoundOff.classList.toggle('hidden', !isMuted);

    startSoundBtn.setAttribute('aria-pressed', String(isMuted));
    startSoundBtn.classList.toggle('is-muted', isMuted);
    startSoundOn.classList.toggle('hidden', isMuted);
    startSoundOff.classList.toggle('hidden', !isMuted);
    if (startSoundLabel) startSoundLabel.textContent = isMuted ? tr('muted') : tr('sound');

    syncSettingsUI();
  }

  function syncComboBadgeUI(animate = false) {
    if (!comboHudBadge || !comboHudValue) return;
    const c = state.combo || 0;
    const show = c >= 2 && state.screen === 'playing' && !state.isGameOver;
    comboHudBadge.classList.toggle('hidden', !show);
    if (!show) return;

    comboHudValue.textContent = c >= 5 ? `x${c}` : `x${c}`;
    comboHudBadge.classList.remove('combo-x2', 'combo-x3', 'combo-x4', 'combo-x5');
    if (c >= 5) comboHudBadge.classList.add('combo-x5');
    else if (c === 4) comboHudBadge.classList.add('combo-x4');
    else if (c === 3) comboHudBadge.classList.add('combo-x3');
    else comboHudBadge.classList.add('combo-x2');

    if (animate) {
      comboHudBadge.classList.remove('pop');
      void comboHudBadge.offsetWidth;
      comboHudBadge.classList.add('pop');
    }
  }

  function applyReducedMotion() {
    document.documentElement.dataset.reducedMotion = profile.settings.reducedMotion ? 'true' : 'false';
  }

  function syncSettingsUI() {
    const s = profile.settings;
    langTrBtn.classList.toggle('active', s.lang === 'tr');
    langEnBtn.classList.toggle('active', s.lang !== 'tr');

    setMusicToggle.setAttribute('aria-checked', String(s.musicEnabled));
    musicVolSlider.value = String(s.musicVolume);
    musicVolVal.textContent = s.musicEnabled ? `${s.musicVolume}%` : '0%';

    const ms = s.musicStyle || 'calm';
    if (musicStyleCalmBtn) {
      musicStyleCalmBtn.classList.toggle('active', ms === 'calm');
      musicStyleCalmBtn.setAttribute('aria-checked', String(ms === 'calm'));
    }
    if (musicStyleCyberBtn) {
      musicStyleCyberBtn.classList.toggle('active', ms === 'cyber');
      musicStyleCyberBtn.setAttribute('aria-checked', String(ms === 'cyber'));
    }
    if (musicStyleFocusBtn) {
      musicStyleFocusBtn.classList.toggle('active', ms === 'focus');
      musicStyleFocusBtn.setAttribute('aria-checked', String(ms === 'focus'));
    }

    setSfxToggle.setAttribute('aria-checked', String(s.sfxEnabled));
    sfxVolSlider.value = String(s.sfxVolume);
    sfxVolVal.textContent = s.sfxEnabled ? `${s.sfxVolume}%` : '0%';

    touchOffsetSlider.value = String(s.touchOffset);
    touchOffsetVal.textContent = `${s.touchOffset}px`;
    setHapticsToggle.setAttribute('aria-checked', String(s.haptics));
    setShakeToggle.setAttribute('aria-checked', String(s.shake));
    if (setBgAnimToggle) {
      setBgAnimToggle.setAttribute('aria-checked', String(Boolean(s.bgAnimation)));
    }
    const isPerf = s.graphicsQuality === 'perf';
    if (gfxHighBtn) {
      gfxHighBtn.classList.toggle('active', !isPerf);
      gfxHighBtn.setAttribute('aria-checked', String(!isPerf));
    }
    if (gfxPerfBtn) {
      gfxPerfBtn.classList.toggle('active', isPerf);
      gfxPerfBtn.setAttribute('aria-checked', String(isPerf));
    }
    setColorblindToggle.setAttribute('aria-checked', String(s.colorblind));
    if (setReducedMotionToggle) {
      setReducedMotionToggle.setAttribute('aria-checked', String(Boolean(s.reducedMotion)));
    }
    applyReducedMotion();
  }

  let lastRenderedTickCount = -1;
  let lastLitEnergyCount = -1;

  function syncVoltageTicks(needed) {
    if (needed === lastRenderedTickCount) return;
    lastRenderedTickCount = needed;
    if (voltageCellsEl) {
      voltageCellsEl.innerHTML = '';
      for (let i = 0; i < needed; i++) {
        const seg = document.createElement('span');
        seg.className = 'voltage-seg';
        voltageCellsEl.appendChild(seg);
      }
      voltageCellsEl.setAttribute('aria-valuemax', String(needed));
    }
    if (voltageTicksEl) {
      voltageTicksEl.innerHTML = '';
      for (let i = 1; i < needed; i++) {
        const tick = document.createElement('span');
        tick.className = 'voltage-tick';
        tick.style.left = `${(i / needed) * 100}%`;
        voltageTicksEl.appendChild(tick);
      }
    }
  }

  function syncVoltageAndStageUI(levelUpAnim = false) {
    const needed = getCircuitsNeededForStage(state.stage);
    syncVoltageTicks(needed);

    stageBadgeEl.textContent = `${tr('lvl')} ${state.stage}`;
    if (levelUpAnim) {
      stageBadgeEl.classList.remove('level-up');
      void stageBadgeEl.offsetWidth;
      stageBadgeEl.classList.add('level-up');

      if (voltageTrackEl) {
        voltageTrackEl.classList.add('charge-flash');
        if (voltageFlashTimerId !== null) clearTimeout(voltageFlashTimerId);
        voltageFlashTimerId = setTimeout(() => {
          voltageFlashTimerId = null;
          voltageTrackEl.classList.remove('charge-flash');
        }, 460);
      }
    }

    const isOverload = state.overloadMoves > 0;
    const litCount = isOverload ? needed : Math.min(needed, Math.max(0, state.stageProgress));
    if (voltageTrackEl) {
      voltageTrackEl.classList.toggle('is-overload', isOverload);
      voltageTrackEl.classList.toggle('is-charged', litCount > 0);
    }
    if (voltageCellsEl) {
      const segs = voltageCellsEl.children;
      const gained = litCount > lastLitEnergyCount && lastLitEnergyCount >= 0;
      for (let i = 0; i < segs.length; i++) {
        const seg = segs[i];
        const lit = i < litCount;
        seg.classList.toggle('lit', lit);
        if (gained && lit && i === litCount - 1) {
          seg.classList.remove('pop');
          void seg.offsetWidth;
          seg.classList.add('pop');
        }
      }
      voltageCellsEl.setAttribute('aria-valuenow', String(litCount));
    }
    lastLitEnergyCount = litCount;

    const ratio = Math.min(1, Math.max(0, state.stageProgress / needed));
    const pct = Math.round(ratio * 100);
    if (voltagePctEl) voltagePctEl.textContent = `${state.stageProgress}/${needed} · ${pct}%`;
    if (voltageFillEl) voltageFillEl.style.transform = `scaleX(${ratio})`;

    undoBtn.disabled =
      state.undoUsed || !state.undoSnapshot || state.isGameOver || Boolean(state.pendingCircuitClear);

    if (hintBtn && hintCountBadge) {
      const hintBal = Math.max(0, Math.floor(Number(profile.hintBalance) || 0));
      const needsRefill = hintBal <= 0 && !state.activeHint;
      const canRefill = AdManager.isRewardedReady('hint');
      // Never lock hintBtn disabled during the brief 350ms pendingCircuitClear (tap queues cleanly!)
      hintBtn.disabled =
        state.isGameOver ||
        tutorial.active ||
        state.hintRefilling ||
        (needsRefill && !canRefill);
      hintBtn.classList.toggle('is-active-hint', Boolean(state.activeHint));
      hintBtn.classList.toggle('needs-refill', needsRefill);
      hintBtn.title = needsRefill ? tr('hintRefillTitle') : tr('hintLabel');
      hintCountBadge.textContent = needsRefill ? `+${HINT_AD_REWARD_AMT}` : String(hintBal);
      hintCountBadge.classList.remove('hidden');
    }

    const hasRotate = state.rotateTokens > 0;
    rotateBtn.disabled = (!hasRotate && !state.rotateMode) || state.isGameOver || Boolean(state.pendingCircuitClear);
    rotateBtn.classList.toggle('active', state.rotateMode);
    rotateBtn.title = `${tr('rotate')} (90°)`;
    rotateCountBadge.textContent = String(state.rotateTokens);
    rotateCountBadge.classList.toggle('hidden', state.rotateTokens <= 0 && !state.rotateMode);
    if (!state.rotateMode || state.isGameOver) {
      state.rotateSelectedSlot = null;
      state.rotatePreviewPiece = null;
    }
    syncRotatePickerUI();

    const hasEmp = state.empCharges > 0;
    empBtn.classList.toggle('ready', hasEmp && !state.empTargeting);
    empBtn.classList.toggle('targeting', state.empTargeting);
    empBtn.disabled = !hasEmp && !state.empTargeting;
    empBtnLabel.textContent = state.empTargeting ? tr('cancel') : tr('emp');

    if (hasEmp && !state.empTargeting) {
      empCountBadge.textContent = String(state.empCharges);
      empCountBadge.classList.remove('hidden');
    } else {
      empCountBadge.classList.add('hidden');
    }

    if (overloadBadgeEl) {
      const hasOverload = state.overloadMoves > 0;
      overloadBadgeEl.classList.toggle('hidden', !hasOverload);
      if (hasOverload) overloadBadgeEl.textContent = `⚡2x (${state.overloadMoves})`;
    }
  }

  function renderGridPresetPicker() {
    const isDaily = state.mode === 'daily';
    const isLevels = state.mode === 'levels';
    const isRush = state.mode === 'rush';
    const showGridPicker = state.mode === 'classic' || state.mode === 'zen';

    if (rushDurationSection) rushDurationSection.classList.toggle('hidden', !isRush);
    if (gridSizeSection) gridSizeSection.classList.toggle('hidden', !showGridPicker);
    if (levelsContextPill) levelsContextPill.classList.toggle('hidden', !isLevels);
    if (dailyContextPill) dailyContextPill.classList.toggle('hidden', !isDaily);

    if (isRush && rushPresetRow) {
      const allRuns = readAllActiveRuns();
      rushPresetRow.innerHTML = '';
      for (let i = 0; i < RUSH_PRESET_ORDER.length; i++) {
        const sec = RUSH_PRESET_ORDER[i];
        const rp = RUSH_PRESETS[sec];
        const isActive = state.rushDuration === sec;
        const hasSave = Boolean(allRuns[rp.key]);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `strip-pill-btn${isActive ? ' active' : ''}${hasSave ? ' has-save' : ''}`;
        btn.setAttribute('role', 'radio');
        btn.setAttribute('aria-checked', String(isActive));
        btn.innerHTML = `
          <span class="strip-pill-main">${tr(rp.timeKey)}</span>
          <span class="strip-pill-sub">${tr(rp.diffKey)}</span>
        `;
        btn.addEventListener('click', () => {
          AudioFX.unlock();
          AudioFX.buttonClick();
          Haptics.tap();
          selectRushDuration(sec);
        });
        rushPresetRow.appendChild(btn);
      }
      return;
    }

    if (isLevels) {
      const selLvl = profile.adventure.selectedLevel || profile.adventure.unlockedLevel || 1;
      if (levelsContextText) {
        levelsContextText.textContent = tr('continueLevelPill').replace('{n}', String(selLvl));
      }
      return;
    }

    if (isDaily) {
      const solved = isDailySolvedToday();
      if (dailyContextPill) dailyContextPill.classList.toggle('solved', solved);
      if (dailyContextText) {
        dailyContextText.textContent = solved ? tr('dailySolvedPill') : tr('dailySolvePill');
      }
      if (dailyContextDay) {
        dailyContextDay.textContent = solved ? `#${getDailyDayNumber()} ✓` : `#${getDailyDayNumber()}`;
      }
      return;
    }

    if (!gridPresetRow) return;
    gridPresetRow.innerHTML = '';
    for (let i = 0; i < GRID_PRESET_ORDER.length; i++) {
      const id = GRID_PRESET_ORDER[i];
      const p = GRID_PRESETS[id];
      const isActive = state.gridPreset === id;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `strip-pill-btn${isActive ? ' active' : ''}`;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(isActive));
      btn.innerHTML = `
        <span class="strip-pill-main">${p.dimLabel}</span>
        <span class="strip-pill-sub">${tr(p.diffKey)}</span>
      `;
      btn.addEventListener('click', () => {
        AudioFX.unlock();
        AudioFX.buttonClick();
        Haptics.tap();
        selectGridPreset(id);
      });
      gridPresetRow.appendChild(btn);
    }
  }

  function closeHomeConfigPopover() {
    if (homeConfigPopover) homeConfigPopover.classList.add('hidden');
  }

  function syncStartScreenUI() {
    modeClassicBtn.classList.toggle('active', state.mode === 'classic');
    modeClassicBtn.setAttribute('aria-selected', String(state.mode === 'classic'));
    modeRushBtn.classList.toggle('active', state.mode === 'rush');
    modeRushBtn.setAttribute('aria-selected', String(state.mode === 'rush'));
    modeDailyBtn.classList.toggle('active', state.mode === 'daily');
    modeDailyBtn.setAttribute('aria-selected', String(state.mode === 'daily'));
    modeLevelsBtn.classList.toggle('active', state.mode === 'levels');
    modeLevelsBtn.setAttribute('aria-selected', String(state.mode === 'levels'));
    if (modeZenBtn) {
      modeZenBtn.classList.toggle('active', state.mode === 'zen');
      modeZenBtn.setAttribute('aria-selected', String(state.mode === 'zen'));
    }

    const solvedToday = isDailySolvedToday();
    if (modeDailyBtn) modeDailyBtn.classList.toggle('daily-solved', solvedToday);
    if (dailySolvedBadge) dailySolvedBadge.classList.toggle('hidden', !solvedToday);
    if (levelsProgressBadge) {
      const lvlNum = profile.adventure.unlockedLevel || 1;
      const prefix = profile.settings.lang === 'tr' ? 'B' : 'L';
      levelsProgressBadge.textContent = `${prefix}${lvlNum}`;
    }

    if (state.mode === 'daily') {
      startBestValue.textContent = solvedToday && profile.dailyBestMoves > 0
        ? `${profile.dailyBestMoves}`
        : '—';
    } else if (state.mode === 'levels') {
      startBestValue.textContent = `★ ${getTotalAdventureStars()}`;
    } else if (state.mode === 'zen') {
      startBestValue.textContent = '∞';
    } else {
      const locale = profile.settings.lang === 'tr' ? 'tr-TR' : 'en-US';
      startBestValue.textContent = getCurrentModeBest().toLocaleString(locale);
    }
    startStreakValue.textContent = `${profile.dailyStreak}${tr('daySuffix')}`;
  }

  function syncPauseModeLabel() {
    const p = getActiveGridPreset();
    if (state.mode === 'daily') {
      pauseModeLabel.textContent = `${tr('dailyTag')} #${getDailyDayNumber()} · 8×8`;
      return;
    }
    if (state.mode === 'levels') {
      pauseModeLabel.textContent = `${tr('levelWord')} ${state.levelNum} · ${p.dimLabel}`;
      return;
    }
    if (state.mode === 'zen') {
      pauseModeLabel.textContent = `${p.dimLabel} ${tr(p.nameKey)} · ∞ ${tr('modeZen')}`;
      return;
    }
    const rp = RUSH_PRESETS[normalizeRushDuration(state.rushDuration)];
    const modeLabel = state.mode === 'rush' ? `${tr('modeRush')} ${tr(rp.timeKey)}` : tr('modeClassic');
    pauseModeLabel.textContent = `${p.dimLabel} ${tr(p.nameKey)} · ${modeLabel}`;
  }

  // =========================================================================
  // Visual "How to Play / Tile Glossary" Modal (Theme & Skin-Matched Icons)
  // =========================================================================
  const GLOSSARY_ITEMS = [
    { id: 'terminals', nameKey: 'gl_terminals_n', descKey: 'gl_terminals_d' },
    { id: 'golden', nameKey: 'gl_golden_n', descKey: 'gl_golden_d' },
    { id: 'emp', nameKey: 'gl_emp_n', descKey: 'gl_emp_d' },
    { id: 'fuse', nameKey: 'gl_fuse_n', descKey: 'gl_fuse_d' },
    { id: 'insulator', nameKey: 'gl_insulator_n', descKey: 'gl_insulator_d' },
    { id: 'overheat', nameKey: 'gl_overheat_n', descKey: 'gl_overheat_d' },
    { id: 'shift', nameKey: 'gl_shift_n', descKey: 'gl_shift_d' },
    { id: 'diode', nameKey: 'gl_diode_n', descKey: 'gl_diode_d' },
    { id: 'charged', nameKey: 'gl_charged_n', descKey: 'gl_charged_d' },
  ];

  function drawGlossaryIcon(g, itemId, theme) {
    const size = 38;
    const skin = getActiveSkinId();
    const cb = profile.settings.colorblind;

    if (itemId === 'terminals') {
      const sPal = getSourcePalette(theme);
      const tPal = getTargetPalette(theme, false);
      const inSock = buildSocketSprite(7.2, sPal.primary, sPal.bright, sPal.core, sPal.rgb, false, theme.isLight, 'input', false);
      const outSock = buildSocketSprite(7.2, tPal.primary, tPal.bright, tPal.core, tPal.rgb, false, theme.isLight, 'output', false);
      g.strokeStyle = sPal.primary;
      g.lineWidth = 2.2;
      g.setLineDash([3, 3]);
      g.beginPath();
      g.moveTo(11, size * 0.5);
      g.lineTo(size - 11, size * 0.5);
      g.stroke();
      g.setLineDash([]);
      g.drawImage(inSock.canvas, 10 - inSock.size * 0.5, size * 0.5 - inSock.size * 0.5, inSock.size, inSock.size);
      g.drawImage(outSock.canvas, size - 10 - outSock.size * 0.5, size * 0.5 - outSock.size * 0.5, outSock.size, outSock.size);
    } else if (itemId === 'golden') {
      const spr = buildGoldenChipSprite(size);
      g.drawImage(spr, 0, 0, size, size);
    } else if (itemId === 'emp') {
      roundRectPath(g, 3, 3, size - 6, size - 6, 10);
      const grad = g.createLinearGradient(3, 3, size - 3, size - 3);
      grad.addColorStop(0, theme.accent);
      grad.addColorStop(1, theme.accentBright);
      g.fillStyle = grad;
      g.fill();
      g.fillStyle = theme.isLight ? '#ffffff' : '#082f49';
      g.beginPath();
      g.moveTo(21, 7);
      g.lineTo(11, 20.5);
      g.lineTo(18.5, 20.5);
      g.lineTo(17, 31);
      g.lineTo(27.5, 17.5);
      g.lineTo(20, 17.5);
      g.closePath();
      g.fill();
    } else if (itemId === 'fuse') {
      renderTileSkin(g, size, JEWEL_PALETTE[4], skin, cb);
      const ov = buildFuseLockedOverlaySprite(size);
      g.drawImage(ov, 0, 0, size, size);
    } else if (itemId === 'insulator') {
      const spr = buildInsulatorTileSprite(size);
      g.drawImage(spr, 0, 0, size, size);
    } else if (itemId === 'overheat') {
      renderTileSkin(g, size, JEWEL_PALETTE[0], skin, cb);
      const ov = buildOverheatOverlaySprite(size);
      g.drawImage(ov, 0, 0, size, size);
      g.font = '900 15px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#fef08a';
      g.fillText('3', size * 0.5, size * 0.52);
    } else if (itemId === 'shift') {
      const tPal = getTargetPalette(theme, false);
      const sock = buildSocketSprite(10, tPal.primary, tPal.bright, tPal.core, tPal.rgb, false, theme.isLight, 'output', false);
      g.drawImage(sock.canvas, size * 0.5 - sock.size * 0.5 - 2, size * 0.5 - sock.size * 0.5 + 2, sock.size, sock.size);
      g.beginPath();
      g.arc(28, 10, 7, 0, Math.PI * 2);
      g.fillStyle = '#0f172a';
      g.fill();
      g.strokeStyle = theme.accentBright;
      g.lineWidth = 1.5;
      g.stroke();
      g.font = '900 9px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#ffffff';
      g.fillText('6', 28, 10.5);
    } else if (itemId === 'diode') {
      renderTileSkin(g, size, JEWEL_PALETTE[2], skin, cb);
      const ov = buildDiodeOverlaySprite(size, 'h', theme);
      g.drawImage(ov, 0, 0, size, size);
    } else if (itemId === 'charged') {
      renderTileSkin(g, size, JEWEL_PALETTE[1], skin, cb);
      const ov = buildChargedCoreOverlaySprite(size);
      g.drawImage(ov, 0, 0, size, size);
    }
  }

  function renderGuideModal() {
    if (!guideBasicsList || !glossaryGrid) return;
    const theme = getActiveTheme();

    const steps = [tr('guideStep1'), tr('guideStep2'), tr('guideStep3')];
    guideBasicsList.innerHTML = '';
    for (let i = 0; i < steps.length; i++) {
      const row = document.createElement('div');
      row.className = 'guide-step-card';
      row.innerHTML = `
        <span class="guide-step-num">${i + 1}</span>
        <span class="guide-step-text">${steps[i]}</span>
      `;
      guideBasicsList.appendChild(row);
    }

    glossaryGrid.innerHTML = '';
    for (let i = 0; i < GLOSSARY_ITEMS.length; i++) {
      const item = GLOSSARY_ITEMS[i];
      const card = document.createElement('div');
      card.className = 'glossary-card';

      const iconCv = document.createElement('canvas');
      iconCv.className = 'glossary-icon-canvas';
      iconCv.width = 57;
      iconCv.height = 57;
      const ig = iconCv.getContext('2d');
      ig.setTransform(1.5, 0, 0, 1.5, 0, 0);
      drawGlossaryIcon(ig, item.id, theme);

      const body = document.createElement('div');
      body.className = 'glossary-body';
      body.innerHTML = `
        <div class="glossary-name">${tr(item.nameKey)}</div>
        <div class="glossary-desc">${tr(item.descKey)}</div>
      `;

      card.appendChild(iconCv);
      card.appendChild(body);
      glossaryGrid.appendChild(card);
    }
  }

  function openGuideModal(from) {
    activeSubModalReturnTo = from;
    renderGuideModal();
    if (from === 'start') startOverlay.classList.add('hidden');
    if (from === 'pause') pauseOverlay.classList.add('hidden');
    guideOverlay.classList.remove('hidden');
  }

  function closeGuideModal() {
    guideOverlay.classList.add('hidden');
    if (activeSubModalReturnTo === 'start') startOverlay.classList.remove('hidden');
    if (activeSubModalReturnTo === 'pause') pauseOverlay.classList.remove('hidden');
    activeSubModalReturnTo = null;
  }

  // =========================================================================
  // Zero-Idle-Cost Dynamic Skin Engine (Jelly Gel & Liquid Pulse)
  // Active ONLY on touched/dragged/settling cells; evicted once amplitude < 0.002.
  // Automatically bypassed when Reduced Motion is enabled; ZERO ctx.shadowBlur.
  // =========================================================================
  const activeCellSprings = new Map();

  function clearDynamicSkinFX() {
    activeCellSprings.clear();
  }

  function triggerCellJellyPoke(r, c, strength = 0.16, nudgeX = 0, nudgeY = 0) {
    if (profile.settings.reducedMotion || getActiveSkinId() !== 'jelly') return;
    if (r < 0 || r >= state.gridRows || c < 0 || c >= state.gridCols) return;
    const key = r * 16 + c;
    const prev = activeCellSprings.get(key);
    activeCellSprings.set(key, {
      kind: 'jelly',
      squish: Math.max(-0.22, Math.min(0.24, (prev ? prev.squish * 0.4 : 0) + strength)),
      vel: prev ? prev.vel * 0.35 : 0,
      nudgeX: Math.max(-2.4, Math.min(2.4, nudgeX)),
      nudgeY: Math.max(-2.4, Math.min(2.4, nudgeY)),
    });
  }

  function triggerCellPlasmaSurge(r, c, delaySec = 0) {
    if (profile.settings.reducedMotion || getActiveSkinId() !== 'plasma') return;
    if (r < 0 || r >= state.gridRows || c < 0 || c >= state.gridCols) return;
    const key = r * 16 + c;
    activeCellSprings.set(key, {
      kind: 'plasma',
      life: -delaySec,
      duration: 0.44,
    });
  }

  function triggerDynamicDropEffects(placedCells) {
    if (profile.settings.reducedMotion || !placedCells || placedCells.length === 0) return;
    const skin = getActiveSkinId();
    if (skin === 'jelly') {
      const placedSet = new Set();
      for (let i = 0; i < placedCells.length; i++) {
        const pt = placedCells[i];
        placedSet.add(pt.r * 16 + pt.c);
        triggerCellJellyPoke(pt.r, pt.c, 0.19, 0, 0);
      }
      // Subtle sympathetic 1.6px micro-nudge on immediately adjacent 4-dir existing blocks
      for (let i = 0; i < placedCells.length; i++) {
        const pt = placedCells[i];
        for (let d = 0; d < 4; d++) {
          const nr = pt.r + DIRS[d][0];
          const nc = pt.c + DIRS[d][1];
          const nKey = nr * 16 + nc;
          if (
            nr >= 0 && nr < state.gridRows &&
            nc >= 0 && nc < state.gridCols &&
            !placedSet.has(nKey) &&
            state.grid[nr][nc]
          ) {
            triggerCellJellyPoke(nr, nc, 0.08, DIRS[d][1] * 1.65, DIRS[d][0] * 1.65);
          }
        }
      }
    } else if (skin === 'plasma') {
      for (let i = 0; i < placedCells.length; i++) {
        triggerCellPlasmaSurge(placedCells[i].r, placedCells[i].c, i * 0.045);
      }
    }
  }

  function updateDynamicSkinFX(dt) {
    if (activeCellSprings.size === 0) return;
    if (profile.settings.reducedMotion) {
      activeCellSprings.clear();
      return;
    }
    const stiffness = 265;
    const damping = 13.5;
    const nudgeDecay = Math.exp(-16 * dt);

    activeCellSprings.forEach((s, key) => {
      if (s.kind === 'jelly') {
        const acc = -stiffness * s.squish - damping * s.vel;
        s.vel += acc * dt;
        s.squish += s.vel * dt;
        s.nudgeX *= nudgeDecay;
        s.nudgeY *= nudgeDecay;
        if (
          Math.abs(s.squish) < 0.002 &&
          Math.abs(s.vel) < 0.002 &&
          Math.abs(s.nudgeX) < 0.06 &&
          Math.abs(s.nudgeY) < 0.06
        ) {
          activeCellSprings.delete(key);
        }
      } else if (s.kind === 'plasma') {
        s.life += dt;
        if (s.life >= s.duration) activeCellSprings.delete(key);
      }
    });
  }

  function drawPlasmaCellSurgeOverlay(x, y, size, progress) {
    if (progress <= 0 || progress >= 1) return;
    const fade = Math.sin(progress * Math.PI);
    const pad = Math.max(2, size * 0.14);
    const r = Math.max(2.5, size * 0.16);
    ctx.save();
    roundRectPath(ctx, x + pad, y + pad, size - pad * 2, size - pad * 2, r);
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.34 * fade).toFixed(3)})`;
    ctx.fill();
    roundRectPath(ctx, x + 1, y + 1, size - 2, size - 2, Math.max(3, size * 0.18));
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.62 * fade).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  function pokeCustomizePreviewCanvas(canvasEl, skinId, previewColor) {
    if (!canvasEl) return;
    const pg = canvasEl.getContext('2d');
    if (!pg) return;
    const cb = profile.settings.colorblind;
    const reduced = Boolean(profile.settings.reducedMotion);

    const drawFrame = (sx, sy, plasmaAlpha) => {
      pg.setTransform(1.5, 0, 0, 1.5, 0, 0);
      pg.clearRect(0, 0, 38, 38);
      pg.save();
      pg.translate(19, 19);
      pg.scale(sx, sy);
      pg.translate(-16, -16);
      renderTileSkin(pg, 32, previewColor, skinId, cb);
      if (plasmaAlpha > 0) {
        roundRectPath(pg, 4.5, 4.5, 23, 23, 5);
        pg.fillStyle = `rgba(255, 255, 255, ${(plasmaAlpha * 0.42).toFixed(3)})`;
        pg.fill();
        roundRectPath(pg, 1.5, 1.5, 29, 29, 6);
        pg.strokeStyle = `rgba(255, 255, 255, ${(plasmaAlpha * 0.72).toFixed(3)})`;
        pg.lineWidth = 1.5;
        pg.stroke();
      }
      pg.restore();
    };

    if (reduced) {
      drawFrame(1, 1, 0);
      return;
    }

    if (canvasEl._pokeRaf) cancelAnimationFrame(canvasEl._pokeRaf);
    const startAt = performance.now();
    const duration = 500;
    const step = (now) => {
      const elapsed = (now - startAt) / 1000;
      const t = Math.min(1, (now - startAt) / duration);
      if (skinId === 'jelly') {
        const wobble = 0.22 * Math.exp(-6.2 * elapsed) * Math.cos(24 * elapsed);
        drawFrame(1 + wobble, 1 - wobble * 0.92, 0);
      } else if (skinId === 'plasma') {
        const surge = Math.sin(t * Math.PI);
        const pulseScale = 1 + surge * 0.06;
        drawFrame(pulseScale, pulseScale, surge);
      } else {
        const pop = Math.sin(t * Math.PI) * 0.09;
        drawFrame(1 + pop, 1 + pop, 0);
      }
      if (t < 1 && !themesOverlay.classList.contains('hidden')) {
        canvasEl._pokeRaf = requestAnimationFrame(step);
      } else {
        canvasEl._pokeRaf = null;
        drawFrame(1, 1, 0);
      }
    };
    canvasEl._pokeRaf = requestAnimationFrame(step);
  }

  function renderCustomizeModal() {
    const showThemes = activeCustomizeTab === 'themes';
    tabThemesBtn.classList.toggle('active', showThemes);
    tabThemesBtn.setAttribute('aria-selected', String(showThemes));
    tabSkinsBtn.classList.toggle('active', !showThemes);
    tabSkinsBtn.setAttribute('aria-selected', String(!showThemes));
    themeGrid.classList.toggle('hidden', !showThemes);
    skinGrid.classList.toggle('hidden', showThemes);

    const locale = profile.settings.lang === 'tr' ? 'tr-TR' : 'en-US';
    const peakScore = getPeakBestScore();

    if (showThemes) {
      themeGrid.innerHTML = '';
      for (let i = 0; i < THEME_ORDER.length; i++) {
        const id = THEME_ORDER[i];
        const t = THEMES[id];
        const unlocked = isThemeUnlocked(id);
        const isSelected = profile.selectedTheme === id;

        const card = document.createElement('button');
        card.type = 'button';
        card.className = `theme-card${t.prestige ? ' prestige-card' : ''}${isSelected ? ' active' : ''}${unlocked ? '' : ' locked'}`;
        card.disabled = !unlocked;

        const progressPct = unlocked
          ? 100
          : Math.max(
              0,
              Math.min(
                99,
                Math.round(
                  Math.max(
                    t.unlockScore > 0 ? peakScore / t.unlockScore : 0,
                    t.unlockStage > 1 ? (profile.maxStageReached || 1) / t.unlockStage : 0
                  ) * 100
                )
              )
            );

        card.innerHTML = `
          <div class="theme-swatch-row">
            <span class="theme-swatch-rich" style="background: ${t.swatchBg || t.metaTheme};">
              <span class="theme-swatch-dot" style="background: ${t.swatchDotA || t.accent};"></span>
              <span class="theme-swatch-dot" style="background: ${t.swatchDotB || t.accentBright};"></span>
            </span>
            <span class="theme-tag">${isSelected ? tr('active') : unlocked ? tr('select') : tr('locked')}</span>
          </div>
          <div class="theme-name">${tr(t.nameKey)}${t.prestige ? `<span class="prestige-pill">${tr('prestigeTag')}</span>` : ''}</div>
          <div class="theme-req">${unlocked ? tr('unlocked') : tr(t.reqKey)}</div>
          ${unlocked ? '' : `<div class="skin-progress-track"><div class="skin-progress-fill" style="width:${progressPct}%"></div></div>`}
        `;
        if (unlocked) {
          card.addEventListener('click', () => {
            AudioFX.buttonClick();
            Haptics.tap();
            applyTheme(id, true);
            renderCustomizeModal();
          });
        }
        themeGrid.appendChild(card);
      }
    } else {
      skinGrid.innerHTML = '';
      const previewPaletteMap = {
        jelly: JEWEL_PALETTE[5],    // Glossy berry-rose gummy
        plasma: JEWEL_PALETTE[1],   // Luminous sapphire plasma
        keycap3d: JEWEL_PALETTE[2], // Crisp emerald 3D keycap
        crystal3d: JEWEL_PALETTE[3],// Faceted amethyst crystal
        carbon: JEWEL_PALETTE[1],   // Crisp frosted ice-blue glass
        holo: JEWEL_PALETTE[2],     // High-craft emerald microchip
        sovereign: JEWEL_PALETTE[0],// Ruby-in-gold sovereign
      };

      for (let i = 0; i < SKIN_ORDER.length; i++) {
        const id = SKIN_ORDER[i];
        const s = SKINS[id];
        const unlocked = isSkinUnlocked(id);
        const isSelected = profile.selectedSkin === id;
        const previewColor = previewPaletteMap[id] || JEWEL_PALETTE[1];
        const isDynamic = Boolean(s.dynamic);

        const card = document.createElement('div');
        card.className = `theme-card${s.prestige ? ' prestige-card' : ''}${isSelected ? ' active' : ''}${unlocked ? '' : ' locked'}${isDynamic ? ' has-poke' : ''}`;
        if (unlocked) {
          card.setAttribute('role', 'button');
          card.setAttribute('tabindex', '0');
        }

        const swatchRow = document.createElement('div');
        swatchRow.className = 'theme-swatch-row';

        const previewBtn = document.createElement('button');
        previewBtn.type = 'button';
        previewBtn.className = `skin-preview-btn${isDynamic ? ' pokeable' : ''}`;
        previewBtn.setAttribute('aria-label', `${tr(s.nameKey)} preview`);

        const pv = document.createElement('canvas');
        pv.className = 'skin-preview-canvas';
        pv.width = 57;
        pv.height = 57;
        const pg = pv.getContext('2d');
        pg.setTransform(1.5, 0, 0, 1.5, 0, 0);
        pg.save();
        pg.translate(3, 3);
        renderTileSkin(pg, 32, previewColor, id, profile.settings.colorblind);
        pg.restore();

        previewBtn.appendChild(pv);
        previewBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          AudioFX.pickup();
          Haptics.tap();
          pokeCustomizePreviewCanvas(pv, id, previewColor);
          if (unlocked && !isSelected && !isDynamic) {
            applySkin(id);
            renderCustomizeModal();
          }
        });
        swatchRow.appendChild(previewBtn);

        const tag = document.createElement('span');
        tag.className = 'theme-tag';
        tag.textContent = isSelected ? tr('active') : unlocked ? tr('select') : tr('locked');
        swatchRow.appendChild(tag);

        const nameEl = document.createElement('div');
        nameEl.className = 'theme-name';
        nameEl.textContent = tr(s.nameKey);
        if (isDynamic) {
          const dPill = document.createElement('span');
          dPill.className = 'dynamic-pill';
          dPill.textContent = tr('dynamicTag');
          nameEl.appendChild(dPill);
        } else if (s.prestige) {
          const pill = document.createElement('span');
          pill.className = 'prestige-pill';
          pill.textContent = tr('prestigeTag');
          nameEl.appendChild(pill);
        }

        const reqEl = document.createElement('div');
        reqEl.className = 'theme-req';
        let progressPct = -1;
        if (unlocked) {
          reqEl.textContent = tr('unlocked');
        } else if (s.unlockBadgeId) {
          const bDef = getBadgeDefById(s.unlockBadgeId);
          if (bDef) {
            const curVal = Math.min(bDef.target, bDef.getCurrent());
            progressPct = Math.max(0, Math.min(100, Math.round((curVal / bDef.target) * 100)));
            reqEl.textContent = `${tr(bDef.nameKey)} (${curVal.toLocaleString(locale)}/${bDef.target.toLocaleString(locale)})`;
          } else {
            reqEl.textContent = tr('locked');
          }
        } else {
          reqEl.textContent = tr(s.reqKey);
          progressPct = Math.max(
            0,
            Math.min(
              99,
              Math.round(
                Math.max(
                  s.unlockScore > 0 ? peakScore / s.unlockScore : 0,
                  s.unlockStage > 1 ? (profile.maxStageReached || 1) / s.unlockStage : 0
                ) * 100
              )
            )
          );
        }

        card.appendChild(swatchRow);
        card.appendChild(nameEl);
        card.appendChild(reqEl);

        if (isDynamic) {
          const hint = document.createElement('div');
          hint.className = 'skin-poke-hint';
          hint.textContent = tr('pokeToTry');
          card.appendChild(hint);
        }

        if (!unlocked && progressPct >= 0) {
          const track = document.createElement('div');
          track.className = 'skin-progress-track';
          const fill = document.createElement('div');
          fill.className = 'skin-progress-fill';
          fill.style.width = `${progressPct}%`;
          track.appendChild(fill);
          card.appendChild(track);
        }

        if (unlocked) {
          card.addEventListener('click', () => {
            AudioFX.buttonClick();
            Haptics.tap();
            applySkin(id);
            renderCustomizeModal();
          });
        }
        skinGrid.appendChild(card);
      }
    }
  }

  /**
   * Redesigned Statistics & Badges Modal:
   * - Statistics Tab: 6 crisp 2-column cards with custom SVG icons
   * - Badges Tab: 8 emblem cards with SVG icons, locked/unlocked states, and progress bars
   */
  function renderStatsBadgesModal() {
    checkAndUnlockBadges();

    const showStats = activeStatsTab === 'stats';
    tabStatsBtn.classList.toggle('active', showStats);
    tabStatsBtn.setAttribute('aria-selected', String(showStats));
    tabBadgesBtn.classList.toggle('active', !showStats);
    tabBadgesBtn.setAttribute('aria-selected', String(!showStats));
    statsCardsGrid.classList.toggle('hidden', !showStats);
    badgesList.classList.toggle('hidden', showStats);

    if (showStats) {
      const favId = getFavoriteGridId();
      const favPreset = GRID_PRESETS[favId] || GRID_PRESETS['8x8'];
      const classicPeak = getPeakClassicBestScore();
      const rushPeak = getPeakRushBestScore();

      const cards = [
        {
          icon: ICONS.crown,
          tone: 'gold',
          label: tr('statBestScore'),
          val: String(classicPeak),
          sub: `${tr('statRushPrefix')}: ${rushPeak}`,
        },
        {
          icon: ICONS.gamepad,
          tone: '',
          label: tr('statGamesPlayed'),
          val: String(profile.gamesPlayed || 0),
          sub: '',
        },
        {
          icon: ICONS.bolt,
          tone: '',
          label: tr('statTotalCircuits'),
          val: String(profile.totalCircuits || 0),
          sub: '',
        },
        {
          icon: ICONS.trophy,
          tone: 'gold',
          label: tr('statBestRun'),
          val: `${profile.bestRunCircuits || 0}`,
          sub: tr('statCircuitsSuffix'),
        },
        {
          icon: ICONS.flame,
          tone: 'flame',
          label: tr('statDailyStreak'),
          val: `${profile.dailyStreak}${tr('daySuffix')}`,
          sub: '',
        },
        {
          icon: ICONS.grid,
          tone: '',
          label: tr('statFavoriteGrid'),
          val: favPreset.dimLabel,
          sub: tr(favPreset.nameKey),
        },
      ];

      statsCardsGrid.innerHTML = '';
      for (let i = 0; i < cards.length; i++) {
        const c = cards[i];
        const el = document.createElement('div');
        el.className = 'stat-tile';
        el.innerHTML = `
          <div class="stat-icon-box ${c.tone}">${c.icon}</div>
          <div class="stat-tile-body">
            <span class="stat-tile-label">${c.label}</span>
            <strong class="stat-tile-val">${c.val}</strong>
            ${c.sub ? `<span class="stat-tile-sub">${c.sub}</span>` : ''}
          </div>
        `;
        statsCardsGrid.appendChild(el);
      }
    } else {
      const locale = profile.settings.lang === 'tr' ? 'tr-TR' : 'en-US';
      badgesList.innerHTML = '';
      for (let i = 0; i < BADGE_DEFS.length; i++) {
        const def = BADGE_DEFS[i];
        const unlocked = Boolean(profile.badges[def.id]);
        const curr = Math.min(def.target, Math.max(0, def.getCurrent()));
        const ratio = unlocked ? 1 : Math.min(1, curr / def.target);
        const currFmt = curr.toLocaleString(locale);
        const targetFmt = def.target.toLocaleString(locale);

        const row = document.createElement('div');
        row.className = `badge-row ${unlocked ? 'unlocked' : 'locked'}`;
        row.innerHTML = `
          <div class="badge-emblem">${ICONS[def.icon] || ICONS.spark}</div>
          <div class="badge-body">
            <div class="badge-head">
              <span class="badge-name">${tr(def.nameKey)}</span>
              <span class="badge-status">${unlocked ? '✓' : `${currFmt} / ${targetFmt}`}</span>
            </div>
            <div class="badge-desc">${tr(def.descKey)}</div>
            ${
              unlocked
                ? ''
                : `<div class="badge-progress-track"><div class="badge-progress-fill" style="transform: scaleX(${ratio.toFixed(3)})"></div></div>`
            }
          </div>
        `;
        badgesList.appendChild(row);
      }
    }
  }

  function updateHud(bumpScore = false, bigPop = false) {
    const rounded = Math.round(state.displayScore);
    state.lastDisplayedInt = rounded;
    scoreEl.textContent = String(rounded);

    const isZen = state.mode === 'zen';
    if (bestPillEl) bestPillEl.classList.toggle('hidden', isZen);
    if (zenModePill) zenModePill.classList.toggle('hidden', !isZen);

    if (!isZen) {
      if (state.mode === 'daily') {
        bestScoreEl.textContent = isDailySolvedToday() && profile.dailyBestMoves > 0
          ? String(profile.dailyBestMoves)
          : '—';
      } else if (state.mode === 'levels') {
        const earned = Number(profile.adventure.stars[state.levelNum]) || 0;
        bestScoreEl.textContent = earned > 0 ? `${'★'.repeat(earned)}` : '—';
      } else {
        bestScoreEl.textContent = String(getCurrentModeBest());
      }
    }

    if (bumpScore) {
      scoreEl.classList.remove('bump', 'big-bump');
      void scoreEl.offsetWidth;
      scoreEl.classList.add(bigPop ? 'big-bump' : 'bump');
    }

    const nearBest =
      (state.mode === 'classic' || state.mode === 'rush') &&
      state.initialBestScore > 0 &&
      !state.surpassedBestThisRun &&
      state.score >= state.initialBestScore * 0.85 &&
      state.score <= state.initialBestScore;
    bestPillEl.classList.toggle('near-best', nearBest);

    if (heroNewBestBadge) {
      const showNewBest =
        !tutorial.active &&
        (state.mode === 'classic' || state.mode === 'rush') &&
        state.surpassedBestThisRun &&
        state.score > 0;
      const prevHidden = heroNewBestBadge.classList.contains('hidden');
      heroNewBestBadge.classList.toggle('hidden', !showNewBest);
      if (bestPillEl) bestPillEl.classList.toggle('is-new-best', showNewBest);
      if (prevHidden !== !showNewBest) {
        fitHudRow1(true);
      }
    }
    fitHudRow1(false);
  }

  function triggerScoreDelta(earned, isGold = false) {
    if (!scoreDeltaBadge || earned <= 0) return;
    scoreDeltaBadge.textContent = `+${earned}`;
    scoreDeltaBadge.classList.toggle('is-gold', isGold);
    if (profile.settings.reducedMotion) return;
    scoreDeltaBadge.classList.remove('pop');
    void scoreDeltaBadge.offsetWidth;
    scoreDeltaBadge.classList.add('pop');
  }

  function addScore(points) {
    if (points <= 0) return;
    const mult = state.overloadMoves > 0 ? 2 : 1;
    const earned = points * mult;
    state.scoreAnimFrom = state.displayScore;
    state.scoreAnimTime = 0;
    state.scoreAnimDuration = earned >= 250 ? 0.28 : 0.22;
    state.score += earned;
    triggerScoreDelta(earned, mult > 1 || earned >= 250 || state.combo >= 3);

    if (state.mode === 'levels') {
      state.levelProgress.score = state.score;
      syncLevelObjectivesUI();
    }

    if (state.challenge && !state.challenge.beaten && state.challenge.target > 0 && state.score > state.challenge.target) {
      state.challenge.beaten = true;
      syncChallengeHudUI();
      AudioFX.newBest();
      Haptics.celebrate();
      queueEventBanner(tr('challengeBeaten'), '#34d399', 3);
    }

    if (!tutorial.active && (state.mode === 'classic' || state.mode === 'rush')) {
      // Short-term personal best nudge when within 500 pts (once per run)
      if (state.initialBestScore > 0 && !state.surpassedBestThisRun && !state.recordNudgeShown) {
        const rem = state.initialBestScore - state.score;
        if (rem > 0 && rem <= 500) {
          state.recordNudgeShown = true;
          showToast(tr('nudgePtsLeft').replace('{n}', String(rem)));
        }
      }

      const currentBest = getCurrentModeBest();
      if (state.score > currentBest) {
        setCurrentModeBest(state.score);
        if (state.initialBestScore > 0 && !state.surpassedBestThisRun) {
          state.surpassedBestThisRun = true;
          bestPillEl.classList.remove('near-best');
          bestPillEl.classList.add('new-best-flash');
          if (newBestFlashTimerId !== null) clearTimeout(newBestFlashTimerId);
          newBestFlashTimerId = setTimeout(() => {
            newBestFlashTimerId = null;
            bestPillEl.classList.remove('new-best-flash');
          }, 1200);

          AudioFX.newBest();
          Haptics.celebrate();
          const cx = layout.boardX + layout.boardW * 0.5;
          const cy = layout.boardY + layout.cellSize * 1.1;
          spawnFloatingText(cx, cy, tr('newBest'), GOLD_BRIGHT, 23, true, true);
          spawnGoldenSparkBurst(cx, cy, 10);
        }
        checkAndUnlockBadges();
        saveProfile();
      }
    }

    const isBigPop = state.combo >= 2 || earned >= 250;
    updateHud(true, isBigPop);
  }

  function resetGame(keepOnStartScreen = false, countAsNewGame = false) {
    if (tutorial.active) {
      tutorial.active = false;
      tutorial.stepCleared = false;
      tutorial.advanceTimer = 0;
      syncTutorialBannerUI();
    }
    if (state.mode === 'levels') {
      state.levelNum = Math.max(1, Math.min(TOTAL_ADVENTURE_LEVELS, state.levelNum || profile.adventure.selectedLevel || 1));
      state.levelConfig = getLevelConfig(state.levelNum);
    } else {
      state.levelConfig = null;
    }

    const preset = getActiveGridPreset();
    const dimsChanged =
      state.gridRows !== preset.rows ||
      state.gridCols !== preset.cols ||
      layout.cachedRows !== preset.rows ||
      layout.cachedCols !== preset.cols;
    state.gridRows = preset.rows;
    state.gridCols = preset.cols;

    if (levelObjStrip) levelObjStrip.classList.toggle('hidden', state.mode !== 'levels');
    if (!keepOnStartScreen && (dimsChanged || state.mode === 'levels') && layout.width > 0) {
      computeLayout(true);
    }

    if (countAsNewGame) {
      clearActiveRunSave();
      profile.gamesPlayed = (profile.gamesPlayed || 0) + 1;
      profile.gridPlayCounts[preset.id] = (profile.gridPlayCounts[preset.id] || 0) + 1;
      checkAndUnlockBadges();
      saveProfile();
    }

    state.grid = createEmptyGrid(state.gridRows, state.gridCols);
    state.tray = [null, null, null];
    state.prevTrayKeys = [];
    state.prev2TrayKeys = [];
    state.holdPiece = null;
    state.holdSwappedThisTurn = false;
    state.trayRefillCount = 0;
    state.dailyRng = null;
    state.dailyDateKey = '';

    // Deterministic 5-digit run seed for Classic & Rush (enables serverless Friend Challenge codes!)
    if (state.challenge && !keepOnStartScreen) {
      state.runSeed = state.challenge.seed;
      state.runRng = createSeededRng(hashStringToSeed(`circuit-line-challenge-${state.runSeed}`));
    } else {
      state.challenge = null;
      if (state.mode === 'classic' || state.mode === 'rush') {
        state.runSeed = 10000 + Math.floor(Math.random() * 90000);
        state.runRng = createSeededRng(hashStringToSeed(`circuit-line-challenge-${state.runSeed}`));
      } else {
        state.runSeed = 0;
        state.runRng = null;
      }
    }

    state.rushDuration = state.challenge && state.challenge.mode === 'rush'
      ? normalizeRushDuration(state.challenge.rushDuration)
      : normalizeRushDuration(profile.selectedRushDuration);
    state.rushTimeLeft = state.rushDuration;
    state.rushElapsed = 0;
    state.lastRushTickSec = 21;
    state.lastTimerDisplaySec = -1;
    state.gameOverReason = 'moves';
    state.levelOutcome = null;
    state.levelMovesLeft = state.levelConfig ? state.levelConfig.moveLimit : 20;
    state.levelProgress = {
      circuits: 0,
      lines: 0,
      fusesBroken: 0,
      goldenChips: 0,
      diodes: 0,
      overheatsDefused: 0,
      crossClears: 0,
      score: 0,
    };
    prevObjDoneMap.clear();

    if (state.mode === 'daily') {
      setupDailyPuzzleBoard();
    } else if (state.mode === 'levels' && state.levelConfig) {
      setupAdventureLevelBoard(state.levelConfig);
    } else {
      const leftStartRow = Math.floor((state.gridRows - 1) / 2);
      const rightStartRow = Math.min(state.gridRows - 1, leftStartRow + (state.gridRows % 2 === 0 ? 1 : 0));
      state.inputTerm = { side: 'left', index: leftStartRow, visualIndex: leftStartRow, role: 'input', isGolden: false };
      state.outputTerms = [{ side: 'right', index: rightStartRow, visualIndex: rightStartRow, role: 'output', isGolden: false }];
    }
    state.energizedEdges = [];
    state.energizedTermIds.clear();

    state.score = 0;
    state.displayScore = 0;
    state.scoreAnimFrom = 0;
    state.scoreAnimTime = 0.25;
    state.lastDisplayedInt = 0;
    state.initialBestScore = (state.mode === 'classic' || state.mode === 'rush') ? getCurrentModeBest() : 0;
    state.surpassedBestThisRun = false;
    state.recordNudgeShown = false;
    state.runCircuits = 0;
    state.runCircuitScore = 0;
    state.runOverloads = 0;
    state.runGoldenChips = 0;
    state.runUsedEmp = false;
    state.stage = 1;
    state.stageProgress = 0;
    state.empCharges = 0;
    state.empTargeting = false;
    state.empHoverCell = null;
    state.rotateTokens = START_ROTATE_TOKENS;
    state.rotateMode = false;
    state.rotateSelectedSlot = null;
    state.rotatePreviewTurns = 1;
    state.rotatePreviewPiece = null;
    state.activeHint = null;
    syncRotatePickerUI();
    state.isLowSpace = false;
    state.musicTension = false;
    AudioFX.setTension(false);
    state.reviveUsed = false;
    state.undoUsed = false;
    state.undoSnapshot = null;
    state.combo = 0;
    state.maxComboThisRun = 0;
    state.movesThisRun = 0;
    state.movesSinceLastCircuit = 99;
    state.overloadMoves = 0;
    state.overloadJustTriggered = false;
    state.shiftCountdown = SHIFT_SOCKET_MOVES;
    state.shiftDir = 1;

    clearPendingUiTimers();
    cancelActiveDrag(false);
    state.isPaused = false;
    state.isGameOver = false;
    isReviving = false;
    state.returning = [];
    clearAllEffectPools();
    state.lightningBolts = [];
    state.laserBeams = [];
    state.eventBanner = null;
    state.eventQueue = [];
    state.pendingCircuitClear = null;
    state.hitStopTimer = 0;
    state.shakeTime = 0;
    state.shakeDirX = 0;
    state.shakeDirY = 0;
    state.boardPulseAccent = 0;
    state.boardPulseGold = 0;

    bestPillEl.classList.remove('near-best', 'new-best-flash');
    spawnTray(false);
    computeEnergizedState();
    updateHud(false);
    syncComboBadgeUI(false);
    syncRushTimerUI();
    syncDailyMovesUI();
    syncLevelObjectivesUI();
    syncChallengeHudUI();
    syncVoltageAndStageUI(false);
    syncStartScreenUI();
    scanForFirstSeenTips();
    syncPauseModeLabel();
    hidePauseMenu();
    hideGameOver();
    hideDailyComplete();
    hideLevelModals();

    if (!keepOnStartScreen && state.mode === 'levels' && state.levelConfig && state.levelConfig.hintKey) {
      const targetHintKey = state.levelConfig.hintKey;
      hintDelayTimerId = setTimeout(() => {
        hintDelayTimerId = null;
        if (state.screen === 'playing' && state.mode === 'levels') {
          showFirstTimeHint(targetHintKey);
        }
      }, 450);
    }

    if (keepOnStartScreen) {
      state.screen = 'start';
      if (appEl) appEl.classList.add('on-start-screen');
      if (layout.width > 0 && layout.height > 0) {
        ctx.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0);
        ctx.clearRect(0, 0, layout.width, layout.height);
      }
      startOverlay.classList.remove('hidden');
      AudioFX.setMusicDucked(true);
      syncResumeButtonUI();
      renderGridPresetPicker();
      startMenuDemo();
    } else {
      stopMenuDemo();
      state.screen = 'playing';
      if (appEl) appEl.classList.remove('on-start-screen');
      startOverlay.classList.add('hidden');
      AudioFX.setMusicDucked(false);
      scanForFirstSeenTips();
    }
  }

  // =========================================================================
  // Rock-Solid Auto-Save & Resume System (Event-Driven ONLY — Never in rAF!)
  // =========================================================================
  function serializeCell(cell) {
    if (!cell) return null;
    const out = { c: cell.color ? cell.color.name : 'ruby' };
    if (cell.isGoldenChip) out.g = 1;
    if (cell.fuseHp) out.f = cell.fuseHp;
    if (cell.isInsulator) out.i = 1;
    if (cell.overheatTurns > 0) out.o = cell.overheatTurns;
    if (cell.diodeDir) out.d = cell.diodeDir;
    return out;
  }

  function deserializeCell(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const color = PALETTE_BY_NAME.get(raw.c) || JEWEL_PALETTE[0];
    return {
      color,
      scale: 1,
      energized: false,
      isGoldenChip: Boolean(raw.g),
      fuseHp: raw.f === 2 ? 2 : raw.f === 1 ? 1 : 0,
      isInsulator: Boolean(raw.i),
      overheatTurns: Number(raw.o) > 0 ? Math.min(9, Math.floor(Number(raw.o))) : 0,
      diodeDir: raw.d === 'h' || raw.d === 'v' ? raw.d : null,
    };
  }

  function serializePiece(p) {
    if (!p) return null;
    const out = {
      s: p.shape.map((row) => row.slice()),
      c: p.color ? p.color.name : 'ruby',
    };
    if (p.goldenChip) out.g = { r: p.goldenChip.r, c: p.goldenChip.c };
    if (p.diode) out.d = { r: p.diode.r, c: p.diode.c, dir: p.diode.dir };
    if (p.chargedCore) out.k = { r: p.chargedCore.r, c: p.chargedCore.c };
    return out;
  }

  function deserializePiece(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.s) || raw.s.length === 0) return null;
    const cols = Array.isArray(raw.s[0]) ? raw.s[0].length : 0;
    if (cols <= 0 || raw.s.length > 6 || cols > 6) return null;
    const shape = raw.s.map((row) => (Array.isArray(row) ? row.slice(0, cols).map((v) => (v ? 1 : 0)) : Array(cols).fill(0)));
    const cellCount = countShapeCells(shape);
    if (cellCount <= 0) return null;
    const color = PALETTE_BY_NAME.get(raw.c) || JEWEL_PALETTE[0];
    return {
      id: pieceIdCounter++,
      shape,
      rows: shape.length,
      cols,
      cellCount,
      color,
      goldenChip: raw.g && Number.isInteger(raw.g.r) && Number.isInteger(raw.g.c) ? { r: raw.g.r, c: raw.g.c } : null,
      diode: raw.d && (raw.d.dir === 'h' || raw.d.dir === 'v') ? { r: raw.d.r, c: raw.d.c, dir: raw.d.dir } : null,
      chargedCore: raw.k && Number.isInteger(raw.k.r) && Number.isInteger(raw.k.c) ? { r: raw.k.r, c: raw.k.c } : null,
      canFit: true,
      spawnProgress: 1,
      rotateAnim: 0,
    };
  }

  function serializeTerm(t) {
    return { side: t.side, index: t.index, role: t.role, isGolden: Boolean(t.isGolden) };
  }

  function deserializeTerm(raw, rows, cols) {
    if (!raw || !['left', 'right', 'top', 'bottom'].includes(raw.side)) return null;
    const maxIdx = raw.side === 'left' || raw.side === 'right' ? rows - 1 : cols - 1;
    const idx = Math.max(0, Math.min(maxIdx, Number(raw.index) || 0));
    return {
      side: raw.side,
      index: idx,
      visualIndex: idx,
      role: raw.role === 'input' ? 'input' : 'output',
      isGolden: Boolean(raw.isGolden),
    };
  }

  function serializeUndoSnap(snap) {
    if (!snap) return null;
    return {
      grid: snap.grid.map((row) => row.map(serializeCell)),
      tray: snap.tray.map(serializePiece),
      holdPiece: serializePiece(snap.holdPiece),
      holdSwappedThisTurn: Boolean(snap.holdSwappedThisTurn),
      rotateTokens: snap.rotateTokens,
      trayRefillCount: snap.trayRefillCount,
      score: snap.score,
      combo: snap.combo,
      maxComboThisRun: snap.maxComboThisRun,
      movesThisRun: snap.movesThisRun,
      movesSinceLastCircuit: snap.movesSinceLastCircuit,
      overloadMoves: snap.overloadMoves,
      shiftCountdown: snap.shiftCountdown,
      shiftDir: snap.shiftDir,
      levelMovesLeft: snap.levelMovesLeft,
      levelProgress: { ...snap.levelProgress },
      dailyRngState: snap.dailyRngState,
      runCircuits: snap.runCircuits,
      stage: snap.stage,
      stageProgress: snap.stageProgress,
      empCharges: snap.empCharges,
      inputTerm: serializeTerm(snap.inputTerm),
      outputTerms: snap.outputTerms.map(serializeTerm),
    };
  }

  function deserializeUndoSnap(raw, rows, cols) {
    if (!raw || !Array.isArray(raw.grid) || raw.grid.length !== rows) return null;
    const grid = raw.grid.map((row) =>
      Array.isArray(row) && row.length === cols ? row.map(deserializeCell) : Array(cols).fill(null)
    );
    const tray = Array.isArray(raw.tray) && raw.tray.length === TRAY_SLOTS
      ? raw.tray.map(deserializePiece)
      : [null, null, null];
    const inT = deserializeTerm(raw.inputTerm, rows, cols);
    const outTs = Array.isArray(raw.outputTerms)
      ? raw.outputTerms.map((t) => deserializeTerm(t, rows, cols)).filter(Boolean)
      : [];
    if (!inT || outTs.length === 0) return null;

    return {
      grid,
      tray,
      holdPiece: deserializePiece(raw.holdPiece),
      holdSwappedThisTurn: Boolean(raw.holdSwappedThisTurn),
      rotateTokens: Math.max(0, Math.min(MAX_ROTATE_TOKENS, Number(raw.rotateTokens) || 0)),
      trayRefillCount: Math.max(0, Number(raw.trayRefillCount) || 0),
      score: Math.max(0, Number(raw.score) || 0),
      combo: Math.max(0, Number(raw.combo) || 0),
      maxComboThisRun: Math.max(0, Number(raw.maxComboThisRun) || 0),
      movesThisRun: Math.max(0, Number(raw.movesThisRun) || 0),
      movesSinceLastCircuit: Math.max(0, Number(raw.movesSinceLastCircuit) || 99),
      overloadMoves: Math.max(0, Number(raw.overloadMoves) || 0),
      shiftCountdown: Math.max(1, Number(raw.shiftCountdown) || SHIFT_SOCKET_MOVES),
      shiftDir: raw.shiftDir === -1 ? -1 : 1,
      levelMovesLeft: Math.max(0, Number(raw.levelMovesLeft) || 0),
      levelProgress: Object.assign(
        { circuits: 0, lines: 0, fusesBroken: 0, goldenChips: 0, diodes: 0, overheatsDefused: 0, crossClears: 0, score: 0 },
        raw.levelProgress || {}
      ),
      dailyRngState: raw.dailyRngState !== null && raw.dailyRngState !== undefined ? Number(raw.dailyRngState) >>> 0 : null,
      runCircuits: Math.max(0, Number(raw.runCircuits) || 0),
      stage: Math.max(1, Number(raw.stage) || 1),
      stageProgress: Math.max(0, Number(raw.stageProgress) || 0),
      empCharges: Math.max(0, Math.min(MAX_EMP, Number(raw.empCharges) || 0)),
      inputTerm: inT,
      outputTerms: outTs,
    };
  }

  function getSaveSlotKey(mode = state.mode, rushDuration = state.rushDuration) {
    if (mode === 'rush') return getRushBestKey(rushDuration); // 'rush_60' | 'rush_90' | 'rush_120'
    if (mode === 'levels') return 'level';
    if (mode === 'zen') return 'zen';
    if (mode === 'daily') return 'daily';
    return 'classic';
  }

  function validateSavedRunEntry(data) {
    if (!data || typeof data !== 'object' || data.saveVersion !== SAVE_VERSION) return false;
    const validModes = ['classic', 'rush', 'zen', 'daily', 'levels'];
    if (!validModes.includes(data.mode)) return false;
    // Discard stale Daily saves from previous calendar days
    if (data.mode === 'daily' && data.dailyDate !== getTodayLocalDateKey()) return false;
    if (data.mode === 'rush' && (Number(data.rushTimeLeft) || 0) <= 0) return false;
    if (data.mode === 'levels' && (Number(data.movesLeft) || 0) <= 0) return false;

    const rows = Number(data.gridRows);
    const cols = Number(data.gridCols);
    if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 4 || rows > 12 || cols < 4 || cols > 12) {
      return false;
    }
    if (!Array.isArray(data.board) || data.board.length !== rows || !Array.isArray(data.tray) || data.tray.length !== TRAY_SLOTS) {
      return false;
    }
    if (!data.terminals || !data.terminals.input || !Array.isArray(data.terminals.outputs) || data.terminals.outputs.length === 0) {
      return false;
    }
    // Never treat an untouched 0-move / 0-score board as a resumable saved run!
    const hasRealProgress = (Number(data.movesUsed) || 0) > 0 || (Number(data.score) || 0) > 0;
    if (!hasRealProgress) return false;
    const hasAnyPiece = data.tray.some((p) => p !== null) || data.holdSlot !== null;
    return hasAnyPiece;
  }

  let cachedActiveRuns = null;

  function writeAllActiveRuns(map) {
    cachedActiveRuns = Object.assign({}, map || {});
    try {
      const keys = Object.keys(cachedActiveRuns);
      if (keys.length === 0) {
        localStorage.removeItem(ACTIVE_RUNS_STORAGE_KEY);
      } else {
        localStorage.setItem(ACTIVE_RUNS_STORAGE_KEY, JSON.stringify(cachedActiveRuns));
      }
    } catch {
      // Ignore quota / unavailable storage errors safely
    }
  }

  let legacyRunMigrated = false;

  function migrateLegacyActiveRunIfNeeded(map) {
    if (legacyRunMigrated) return false;
    legacyRunMigrated = true;
    try {
      const legacyRaw = localStorage.getItem(LEGACY_ACTIVE_RUN_KEY);
      if (!legacyRaw) return false;
      localStorage.removeItem(LEGACY_ACTIVE_RUN_KEY);
      const parsed = JSON.parse(legacyRaw);
      if (!validateSavedRunEntry(parsed)) return false;
      const slotKey = getSaveSlotKey(parsed.mode, parsed.rushDuration);
      if (!map[slotKey]) {
        map[slotKey] = parsed;
        return true;
      }
    } catch {
      try { localStorage.removeItem(LEGACY_ACTIVE_RUN_KEY); } catch {}
    }
    return false;
  }

  function readAllActiveRuns(forceReload = false) {
    if (!forceReload && cachedActiveRuns !== null) {
      // Re-validate daily date rollover cheaply in memory without touching localStorage
      if (cachedActiveRuns.daily && cachedActiveRuns.daily.dailyDate !== getTodayLocalDateKey()) {
        delete cachedActiveRuns.daily;
        writeAllActiveRuns(cachedActiveRuns);
      }
      return cachedActiveRuns;
    }
    const clean = {};
    let dirty = false;
    try {
      const raw = localStorage.getItem(ACTIVE_RUNS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          for (const key of Object.keys(parsed)) {
            const entry = parsed[key];
            if (validateSavedRunEntry(entry)) {
              clean[key] = entry;
            } else {
              dirty = true;
            }
          }
        } else {
          dirty = true;
        }
      }
    } catch {
      dirty = true;
    }

    if (migrateLegacyActiveRunIfNeeded(clean)) dirty = true;
    cachedActiveRuns = clean;
    if (dirty) writeAllActiveRuns(clean);
    return cachedActiveRuns;
  }

  function clearActiveRunSave(slotKey = getSaveSlotKey()) {
    try {
      const all = readAllActiveRuns();
      if (Object.prototype.hasOwnProperty.call(all, slotKey)) {
        delete all[slotKey];
        writeAllActiveRuns(all);
      }
    } catch {
      // Ignore storage errors
    }
    syncResumeButtonUI();
  }

  function saveActiveRun() {
    if (tutorial.active || state.screen !== 'playing' || state.isGameOver || state.levelOutcome || state.pendingCircuitClear) {
      return;
    }
    if ((state.movesThisRun || 0) <= 0 && (state.score || 0) <= 0) {
      clearActiveRunSave();
      return;
    }
    try {
      const payload = {
        saveVersion: SAVE_VERSION,
        timestamp: Date.now(),
        mode: state.mode,
        gridPreset: state.gridPreset,
        gridRows: state.gridRows,
        gridCols: state.gridCols,
        levelIndex: state.mode === 'levels' ? state.levelNum : 0,
        dailyDate: state.mode === 'daily' ? (state.dailyDateKey || getTodayLocalDateKey()) : '',
        dailyRngState: state.mode === 'daily' && state.dailyRng ? state.dailyRng.getState() : null,
        runSeed: state.runSeed || 0,
        runRngState: state.runRng ? state.runRng.getState() : null,
        challenge: state.challenge ? { ...state.challenge } : null,
        board: state.grid.map((row) => row.map(serializeCell)),
        tray: state.tray.map(serializePiece),
        prevTrayKeys: (state.prevTrayKeys || []).slice(0, 3),
        prev2TrayKeys: (state.prev2TrayKeys || []).slice(0, 3),
        holdSlot: serializePiece(state.holdPiece),
        holdSwappedThisTurn: Boolean(state.holdSwappedThisTurn),
        trayRefillCount: state.trayRefillCount,
        terminals: {
          input: serializeTerm(state.inputTerm),
          outputs: state.outputTerms.map(serializeTerm),
          shiftCountdown: state.shiftCountdown,
          shiftDir: state.shiftDir,
        },
        score: state.score,
        runCircuits: state.runCircuits,
        runCircuitScore: state.runCircuitScore,
        runOverloads: state.runOverloads,
        runGoldenChips: state.runGoldenChips,
        runUsedEmp: Boolean(state.runUsedEmp),
        stage: state.stage,
        voltageProgress: state.stageProgress,
        empCharges: state.empCharges,
        rotateTokens: state.rotateTokens,
        combo: state.combo,
        maxComboThisRun: state.maxComboThisRun,
        overloadMovesLeft: state.overloadMoves,
        movesSinceLastCircuit: state.movesSinceLastCircuit,
        reviveUsed: Boolean(state.reviveUsed),
        movesUsed: state.movesThisRun,
        movesLeft: state.levelMovesLeft,
        rushDuration: state.mode === 'rush' ? normalizeRushDuration(state.rushDuration) : RUSH_DEFAULT_SECONDS,
        rushTimeLeft: state.mode === 'rush' ? Math.round(state.rushTimeLeft * 10) / 10 : RUSH_DEFAULT_SECONDS,
        rushElapsed: state.mode === 'rush' ? Math.round(state.rushElapsed * 10) / 10 : 0,
        levelObjectives: state.mode === 'levels' ? { ...state.levelProgress } : null,
        undoUsed: Boolean(state.undoUsed),
        undoSnapshot: serializeUndoSnap(state.undoSnapshot),
      };
      const all = readAllActiveRuns();
      all[getSaveSlotKey(state.mode, state.rushDuration)] = payload;
      writeAllActiveRuns(all);
    } catch {
      // Ignore quota / unavailable storage errors safely
    }
  }

  function loadActiveRun(slotKey = getSaveSlotKey()) {
    const all = readAllActiveRuns();
    return all[slotKey] || null;
  }

  function formatResumeSubtitle(saved) {
    const locale = profile.settings.lang === 'tr' ? 'tr-TR' : 'en-US';
    const dim = `${saved.gridCols}×${saved.gridRows}`;
    const scoreFmt = (Number(saved.score) || 0).toLocaleString(locale);

    if (saved.mode === 'levels') {
      const lvlTxt = tr('levelHeader').replace('{n}', String(saved.levelIndex || 1));
      return `${lvlTxt} · ${saved.movesLeft} ${tr('moveWord')}`;
    }
    if (saved.mode === 'daily') {
      const dayNum = getDailyDayNumber(saved.dailyDate || getTodayLocalDateKey());
      return `#${dayNum} · ${saved.movesUsed || 0} ${tr('moveWord')}`;
    }
    if (saved.mode === 'rush') {
      return `${dim} · ${formatTimer(saved.rushTimeLeft || 0)} · ${tr('scoreWord')} ${scoreFmt}`;
    }
    return `${dim} · ${tr('scoreWord')} ${scoreFmt}`;
  }

  function syncModeTabSaveIndicators(allRuns) {
    const runs = allRuns || readAllActiveRuns();
    if (modeClassicBtn) modeClassicBtn.classList.toggle('has-save', Boolean(runs.classic));
    if (modeRushBtn) {
      const hasAnyRush = Boolean(runs.rush_60 || runs.rush_90 || runs.rush_120);
      modeRushBtn.classList.toggle('has-save', hasAnyRush);
    }
    if (modeZenBtn) modeZenBtn.classList.toggle('has-save', Boolean(runs.zen));
    if (modeLevelsBtn) modeLevelsBtn.classList.toggle('has-save', Boolean(runs.level));
    if (modeDailyBtn) modeDailyBtn.classList.toggle('has-save', Boolean(runs.daily));
  }

  function syncResumeButtonUI() {
    if (!resumeRunBtn || !playBtn) return;
    const allRuns = readAllActiveRuns();
    syncModeTabSaveIndicators(allRuns);

    const activeSlot = getSaveSlotKey(state.mode, state.rushDuration);
    const saved = allRuns[activeSlot] || null;
    if (saved) {
      resumeRunBtn.classList.remove('hidden');
      if (resumeRunSub) resumeRunSub.textContent = formatResumeSubtitle(saved);
      playBtn.classList.add('as-new-game');
      if (playBtnLabel) playBtnLabel.textContent = tr('newGame');
    } else {
      resumeRunBtn.classList.add('hidden');
      playBtn.classList.remove('as-new-game');
      if (playBtnLabel) playBtnLabel.textContent = tr('play');
    }
  }

  function resumeSavedRun() {
    const activeSlot = getSaveSlotKey(state.mode, state.rushDuration);
    const saved = loadActiveRun(activeSlot);
    if (!saved) {
      resetGame(false, true);
      return;
    }

    stopMenuDemo();
    state.mode = saved.mode;
    profile.selectedMode = saved.mode;

    if (saved.mode === 'levels') {
      state.levelNum = Math.max(1, Math.min(TOTAL_ADVENTURE_LEVELS, Number(saved.levelIndex) || 1));
      state.levelConfig = getLevelConfig(state.levelNum);
      state.gridPreset = state.levelConfig.gridPreset;
    } else {
      state.levelConfig = null;
      state.gridPreset = GRID_PRESETS[saved.gridPreset] ? saved.gridPreset : '8x8';
    }

    state.gridRows = saved.gridRows;
    state.gridCols = saved.gridCols;

    if (levelObjStrip) levelObjStrip.classList.toggle('hidden', state.mode !== 'levels');
    computeLayout(true);

    state.grid = saved.board.map((row) =>
      Array.isArray(row) && row.length === state.gridCols ? row.map(deserializeCell) : Array(state.gridCols).fill(null)
    );
    state.tray = saved.tray.map(deserializePiece);
    state.prevTrayKeys = Array.isArray(saved.prevTrayKeys) ? saved.prevTrayKeys.map(String).slice(0, 3) : [];
    state.prev2TrayKeys = Array.isArray(saved.prev2TrayKeys) ? saved.prev2TrayKeys.map(String).slice(0, 3) : [];
    state.holdPiece = deserializePiece(saved.holdSlot);
    state.holdSwappedThisTurn = Boolean(saved.holdSwappedThisTurn);
    state.trayRefillCount = Math.max(0, Number(saved.trayRefillCount) || 1);

    if (state.mode === 'daily') {
      state.dailyDateKey = saved.dailyDate || getTodayLocalDateKey();
      state.dailyRng = createSeededRng(hashStringToSeed(`circuit-line-daily-${state.dailyDateKey}`));
      if (saved.dailyRngState !== null && saved.dailyRngState !== undefined) {
        state.dailyRng.setState(Number(saved.dailyRngState) >>> 0);
      }
      state.runSeed = 0;
      state.runRng = null;
      state.challenge = null;
    } else {
      state.dailyDateKey = '';
      state.dailyRng = null;
      state.runSeed = Math.max(0, Number(saved.runSeed) || 0);
      if (state.runSeed > 0) {
        state.runRng = createSeededRng(hashStringToSeed(`circuit-line-challenge-${state.runSeed}`));
        if (saved.runRngState !== null && saved.runRngState !== undefined) {
          state.runRng.setState(Number(saved.runRngState) >>> 0);
        }
      } else {
        state.runRng = null;
      }
      state.challenge = saved.challenge && typeof saved.challenge === 'object' ? { ...saved.challenge } : null;
    }

    const inT = deserializeTerm(saved.terminals.input, state.gridRows, state.gridCols);
    const outTs = saved.terminals.outputs.map((t) => deserializeTerm(t, state.gridRows, state.gridCols)).filter(Boolean);
    state.inputTerm = inT || { side: 'left', index: 0, visualIndex: 0, role: 'input', isGolden: false };
    state.outputTerms = outTs.length > 0 ? outTs : [{ side: 'right', index: state.gridRows - 1, visualIndex: state.gridRows - 1, role: 'output', isGolden: false }];
    state.shiftCountdown = Math.max(1, Number(saved.terminals.shiftCountdown) || SHIFT_SOCKET_MOVES);
    state.shiftDir = saved.terminals.shiftDir === -1 ? -1 : 1;

    state.rushDuration = normalizeRushDuration(saved.rushDuration);
    if (state.mode === 'rush') profile.selectedRushDuration = state.rushDuration;

    state.score = Math.max(0, Number(saved.score) || 0);
    state.displayScore = state.score;
    state.scoreAnimFrom = state.score;
    state.scoreAnimTime = 0.25;
    state.lastDisplayedInt = state.score;
    state.initialBestScore = (state.mode === 'classic' || state.mode === 'rush') ? getCurrentModeBest() : 0;
    state.surpassedBestThisRun = state.initialBestScore > 0 && state.score > state.initialBestScore;
    state.recordNudgeShown = state.surpassedBestThisRun;

    state.runCircuits = Math.max(0, Number(saved.runCircuits) || 0);
    state.runCircuitScore = Math.max(0, Number(saved.runCircuitScore) || 0);
    state.runOverloads = Math.max(0, Number(saved.runOverloads) || 0);
    state.runGoldenChips = Math.max(0, Number(saved.runGoldenChips) || 0);
    state.runUsedEmp = Boolean(saved.runUsedEmp);
    state.stage = Math.max(1, Number(saved.stage) || 1);
    state.stageProgress = Math.max(0, Number(saved.voltageProgress) || 0);
    state.empCharges = Math.max(0, Math.min(MAX_EMP, Number(saved.empCharges) || 0));
    state.rotateTokens = Math.max(0, Math.min(MAX_ROTATE_TOKENS, Number(saved.rotateTokens) ?? START_ROTATE_TOKENS));
    state.combo = Math.max(0, Number(saved.combo) || 0);
    state.maxComboThisRun = Math.max(state.combo, Number(saved.maxComboThisRun) || 0);
    state.overloadMoves = Math.max(0, Number(saved.overloadMovesLeft) || 0);
    state.overloadJustTriggered = false;
    state.movesSinceLastCircuit = Math.max(0, Number(saved.movesSinceLastCircuit) ?? 99);
    state.reviveUsed = Boolean(saved.reviveUsed);
    state.movesThisRun = Math.max(0, Number(saved.movesUsed) || 0);
    state.levelMovesLeft = Math.max(0, Number(saved.movesLeft) || 0);
    state.rushTimeLeft = Math.max(1, Math.min(state.rushDuration, Number(saved.rushTimeLeft) || state.rushDuration));
    state.rushElapsed = Math.max(0, Number(saved.rushElapsed) || 0);
    state.lastRushTickSec = Math.min(21, Math.ceil(state.rushTimeLeft) + 1);
    state.lastTimerDisplaySec = -1;
    state.levelProgress = Object.assign(
      { circuits: 0, lines: 0, fusesBroken: 0, goldenChips: 0, diodes: 0, overheatsDefused: 0, crossClears: 0, score: state.score },
      saved.levelObjectives || {}
    );
    prevObjDoneMap.clear();
    state.levelOutcome = null;

    state.undoUsed = Boolean(saved.undoUsed);
    state.undoSnapshot = deserializeUndoSnap(saved.undoSnapshot, state.gridRows, state.gridCols);

    clearPendingUiTimers();
    cancelActiveDrag(false);
    state.empTargeting = false;
    state.empHoverCell = null;
    state.rotateMode = false;
    state.rotateSelectedSlot = null;
    state.rotatePreviewTurns = 1;
    state.rotatePreviewPiece = null;
    state.activeHint = null;
    syncRotatePickerUI();
    state.isPaused = false;
    state.isGameOver = false;
    isReviving = false;
    state.returning = [];
    clearAllEffectPools();
    state.lightningBolts = [];
    state.laserBeams = [];
    state.eventBanner = null;
    state.eventQueue = [];
    state.pendingCircuitClear = null;
    state.hitStopTimer = 0;
    state.shakeTime = 0;
    state.shakeDirX = 0;
    state.shakeDirY = 0;
    state.boardPulseAccent = 0;
    state.boardPulseGold = 0;

    state.screen = 'playing';
    if (appEl) appEl.classList.remove('on-start-screen');
    startOverlay.classList.add('hidden');
    hidePauseMenu();
    hideGameOver();
    hideDailyComplete();
    hideLevelModals();

    computeEnergizedState();
    refreshTrayFitStates();
    updateHud(false);
    syncComboBadgeUI(false);
    syncRushTimerUI();
    syncDailyMovesUI();
    syncLevelObjectivesUI();
    syncChallengeHudUI();
    syncVoltageAndStageUI(false);
    syncStartScreenUI();
    scanForFirstSeenTips();
    syncPauseModeLabel();
    AudioFX.setMusicDucked(false);
  }

  // =========================================================================
  // Live Silent Main Menu Background Demo Circuits (Zero cost during gameplay)
  // =========================================================================
  const menuDemo = {
    active: false,
    phase: 'idle', // 'build' | 'arc' | 'cooldown'
    timer: 0,
    path: [],
    placedCount: 0,
    paletteOffset: 0,
  };

  function buildDemoCircuitPath() {
    const R = state.gridRows;
    const C = state.gridCols;
    const lRow = Math.min(R - 1, Math.max(0, Math.floor(Math.random() * R)));
    const rRow = Math.min(R - 1, Math.max(0, Math.floor(Math.random() * R)));
    state.inputTerm = { side: 'left', index: lRow, visualIndex: lRow, role: 'input', isGolden: false };
    state.outputTerms = [{ side: 'right', index: rRow, visualIndex: rRow, role: 'output', isGolden: false }];

    // Simple smooth L/Z-shaped 4-directional path across grid
    const midCol = Math.max(1, Math.min(C - 2, Math.floor(C * (0.35 + Math.random() * 0.3))));
    const path = [];
    for (let c = 0; c <= midCol; c++) path.push({ r: lRow, c });
    const step = rRow >= lRow ? 1 : -1;
    for (let r = lRow + step; step > 0 ? r <= rRow : r >= rRow; r += step) {
      path.push({ r, c: midCol });
    }
    for (let c = midCol + 1; c < C; c++) path.push({ r: rRow, c });
    return path;
  }

  function startMenuDemo() {
    menuDemo.active = true;
    menuDemo.phase = 'build';
    menuDemo.timer = 0.25;
    menuDemo.placedCount = 0;
    menuDemo.paletteOffset = (menuDemo.paletteOffset + 2) % JEWEL_PALETTE.length;
    state.grid = createEmptyGrid(state.gridRows, state.gridCols);
    state.lightningBolts = [];
    state.energizedEdges = [];
    state.energizedTermIds.clear();
    menuDemo.path = buildDemoCircuitPath();
  }

  function stopMenuDemo() {
    menuDemo.active = false;
    menuDemo.phase = 'idle';
    menuDemo.path = [];
    menuDemo.placedCount = 0;
  }

  // =========================================================================
  // Interactive 5-Step Hybrid FTUE Tutorial (~30s, Scripted 6x6 Practice Board)
  // Step 1: Line Clear | Step 2: Fire Circuit | Step 3: Rotate (90°)
  // Step 4: Hold Slot  | Step 5: EMP Blast
  // Never blocks returning players; replayable anytime from the Guide modal.
  // =========================================================================
  const FTUE_TOTAL_STEPS = 5;
  const tutorial = {
    active: false,
    step: 1, // 1=Line, 2=Circuit, 3=Rotate, 4=Hold, 5=EMP
    stepCleared: false,
    advanceTimer: 0,
    returnToStartOnExit: false,
    savedMode: 'classic',
    savedGridPreset: '8x8',
    targetRow: 3,
    targetCol: 2,
    targetSpan: 2,
  };

  function markFtueDone() {
    try { localStorage.setItem(FTUE_STORAGE_KEY, '1'); } catch {}
    if (!profile.firstCircuitDone) {
      profile.firstCircuitDone = true;
      saveProfile();
    }
  }

  function shouldAutoLaunchFtue() {
    try {
      if (localStorage.getItem(FTUE_STORAGE_KEY) === '1') return false;
      const isReturning =
        (profile.gamesPlayed || 0) > 0 ||
        getPeakBestScore() > 0 ||
        (profile.totalCircuits || 0) > 0 ||
        Boolean(profile.firstCircuitDone) ||
        Object.keys(readAllActiveRuns()).length > 0;
      if (isReturning) {
        localStorage.setItem(FTUE_STORAGE_KEY, '1');
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  function syncTutorialBannerUI() {
    if (!ftueBanner) return;
    ftueBanner.classList.toggle('hidden', !tutorial.active);
    if (!tutorial.active) {
      if (empBtn) empBtn.classList.remove('ftue-spotlight');
      if (rotateBtn) rotateBtn.classList.remove('ftue-spotlight');
      return;
    }

    for (let i = 0; i < ftueDots.length; i++) {
      const n = i + 1;
      ftueDots[i].classList.toggle('done', n < tutorial.step || (n === tutorial.step && tutorial.stepCleared));
      ftueDots[i].classList.toggle('active', n === tutorial.step && !tutorial.stepCleared);
    }

    const step3Piece = state.tray[1];
    const step3NeedsRotate = Boolean(
      tutorial.step === 3 && !tutorial.stepCleared && step3Piece && step3Piece.rows > step3Piece.cols
    );

    if (ftueText) {
      if (tutorial.step === 1) {
        ftueText.textContent = tutorial.stepCleared ? tr('ftueStep1Done') : tr('ftueStep1');
      } else if (tutorial.step === 2) {
        ftueText.textContent = tutorial.stepCleared ? tr('ftueStep2Done') : tr('ftueStep2');
      } else if (tutorial.step === 3) {
        if (tutorial.stepCleared) {
          ftueText.textContent = tr('ftueStep3Done');
        } else if (step3NeedsRotate) {
          if (state.rotateMode && state.rotateSelectedSlot !== null) {
            ftueText.textContent = tr('ftueStep3Apply');
          } else if (state.rotateMode) {
            ftueText.textContent = tr('ftueStep3Pick');
          } else {
            ftueText.textContent = tr('ftueStep3');
          }
        } else {
          ftueText.textContent = tr('ftueStep3Drop');
        }
      } else if (tutorial.step === 4) {
        ftueText.textContent = tutorial.stepCleared ? tr('ftueStep4Done') : tr('ftueStep4');
      } else {
        ftueText.textContent = tutorial.stepCleared
          ? tr('ftueReady')
          : state.empTargeting
            ? tr('ftueStep5Aim')
            : tr('ftueStep5');
      }
    }

    if (rotateBtn) {
      rotateBtn.classList.toggle('ftue-spotlight', step3NeedsRotate && !state.rotateMode);
    }
    if (empBtn) {
      empBtn.classList.toggle('ftue-spotlight', tutorial.step === 5 && !tutorial.stepCleared && !state.empTargeting);
    }
  }

  function makeTutorialCell(colorIdx) {
    return {
      color: JEWEL_PALETTE[colorIdx % JEWEL_PALETTE.length],
      scale: 1,
      settleT: 1,
      energized: false,
      isGoldenChip: false,
      fuseHp: 0,
      isInsulator: false,
      overheatTurns: 0,
      diodeDir: null,
    };
  }

  function makeTutorialPiece(shape, colorIdx) {
    const color = JEWEL_PALETTE[colorIdx % JEWEL_PALETTE.length];
    return {
      id: pieceIdCounter++,
      shape,
      rows: shape.length,
      cols: shape[0].length,
      cellCount: countShapeCells(shape),
      color,
      goldenChip: null,
      diode: null,
      chargedCore: null,
      canFit: true,
      spawnProgress: 0,
      rotateAnim: 0,
    };
  }

  function setupTutorialStep(stepNum) {
    tutorial.step = stepNum;
    tutorial.stepCleared = false;
    tutorial.advanceTimer = 0;
    cancelActiveDrag(false);
    state.empTargeting = false;
    state.empHoverCell = null;
    state.rotateMode = false;
    state.rotateSelectedSlot = null;
    state.rotatePreviewTurns = 1;
    state.rotatePreviewPiece = null;
    state.activeHint = null;
    syncRotatePickerUI();
    state.pendingCircuitClear = null;
    state.lightningBolts = [];
    state.laserBeams = [];
    state.returning = [];
    state.grid = createEmptyGrid(6, 6);
    state.tray = [null, null, null];
    state.holdPiece = null;
    state.undoSnapshot = null;
    state.undoUsed = true;
    state.rotateTokens = 0;

    if (stepNum === 1) {
      // Step 1: 1-piece horizontal Row Clear on Row 3 (gap at cols 2-3)
      tutorial.targetRow = 3;
      tutorial.targetCol = 2;
      tutorial.targetSpan = 2;
      state.inputTerm = { side: 'left', index: 1, visualIndex: 1, role: 'input', isGolden: false };
      state.outputTerms = [{ side: 'right', index: 1, visualIndex: 1, role: 'output', isGolden: false }];
      state.grid[3][0] = makeTutorialCell(1);
      state.grid[3][1] = makeTutorialCell(2);
      state.grid[3][4] = makeTutorialCell(4);
      state.grid[3][5] = makeTutorialCell(3);
      state.tray[1] = makeTutorialPiece([[1, 1]], 2);
      state.empCharges = 0;
      state.stageProgress = 0;
    } else if (stepNum === 2) {
      // Step 2: Core Hook — Bridge ⚡ Source (row 2, col 0) to Target Socket (row 2, col 5)
      tutorial.targetRow = 2;
      tutorial.targetCol = 2;
      tutorial.targetSpan = 2;
      state.inputTerm = { side: 'left', index: 2, visualIndex: 2, role: 'input', isGolden: false };
      state.outputTerms = [{ side: 'right', index: 2, visualIndex: 2, role: 'output', isGolden: false }];
      state.grid[2][0] = makeTutorialCell(1);
      state.grid[2][1] = makeTutorialCell(1);
      state.grid[2][4] = makeTutorialCell(4);
      state.grid[2][5] = makeTutorialCell(4);
      state.tray[1] = makeTutorialPiece([[1, 1]], 1);
      state.empCharges = 0;
      state.stageProgress = 0;
    } else if (stepNum === 3) {
      // Step 3: Interactive Rotate — Vertical 3x1 piece must rotate 90° to fill horizontal Row 3 (cols 2-4)
      tutorial.targetRow = 3;
      tutorial.targetCol = 2;
      tutorial.targetSpan = 3;
      state.inputTerm = { side: 'left', index: 0, visualIndex: 0, role: 'input', isGolden: false };
      state.outputTerms = [{ side: 'right', index: 5, visualIndex: 5, role: 'output', isGolden: false }];
      state.grid[3][0] = makeTutorialCell(3);
      state.grid[3][1] = makeTutorialCell(3);
      state.grid[3][5] = makeTutorialCell(3);
      state.tray[1] = makeTutorialPiece([[1], [1], [1]], 5);
      state.rotateTokens = 1;
      state.empCharges = 0;
      state.stageProgress = 1;
    } else if (stepNum === 4) {
      // Step 4: Interactive Hold Slot — Drag tricky L-block into Hold slot to park it for later
      tutorial.targetRow = 2;
      tutorial.targetCol = 2;
      tutorial.targetSpan = 2;
      state.inputTerm = { side: 'left', index: 1, visualIndex: 1, role: 'input', isGolden: false };
      state.outputTerms = [{ side: 'right', index: 4, visualIndex: 4, role: 'output', isGolden: false }];
      state.grid[1][1] = makeTutorialCell(0);
      state.grid[1][2] = makeTutorialCell(0);
      state.grid[4][3] = makeTutorialCell(2);
      state.grid[4][4] = makeTutorialCell(2);
      state.tray[1] = makeTutorialPiece([[1, 0], [1, 1]], 4);
      state.holdPiece = null;
      state.empCharges = 0;
      state.stageProgress = 2;
    } else {
      // Step 5: EMP Blast — Tap EMP and clear the center 3x3 cluster
      tutorial.targetRow = 2;
      tutorial.targetCol = 2;
      tutorial.targetSpan = 3;
      state.inputTerm = { side: 'left', index: 0, visualIndex: 0, role: 'input', isGolden: false };
      state.outputTerms = [{ side: 'right', index: 5, visualIndex: 5, role: 'output', isGolden: false }];
      for (let r = 1; r <= 3; r++) {
        for (let c = 1; c <= 3; c++) {
          state.grid[r][c] = makeTutorialCell((r + c) % 5);
        }
      }
      state.holdPiece = makeTutorialPiece([[1, 0], [1, 1]], 4);
      state.holdPiece.spawnProgress = 1;
      state.empCharges = 1;
      state.stageProgress = 2;
    }

    computeEnergizedState();
    refreshTrayFitStates();
    syncVoltageAndStageUI(false);
    syncTutorialBannerUI();
  }

  function startTutorial(returnToStart = false) {
    stopMenuDemo();
    clearPendingUiTimers();
    cancelActiveDrag(false);

    tutorial.active = true;
    tutorial.returnToStartOnExit = Boolean(returnToStart);
    tutorial.savedMode = profile.selectedMode || 'classic';
    tutorial.savedGridPreset = profile.selectedGrid || '8x8';

    state.screen = 'playing';
    state.mode = 'classic';
    state.levelConfig = null;
    state.gridRows = 6;
    state.gridCols = 6;
    state.score = 0;
    state.displayScore = 0;
    state.scoreAnimFrom = 0;
    state.scoreAnimTime = 0.25;
    state.lastDisplayedInt = 0;
    state.stage = 1;
    state.combo = 0;
    state.isPaused = false;
    state.isGameOver = false;
    state.overloadMoves = 0;
    state.eventBanner = null;
    state.eventQueue = [];
    clearAllEffectPools();

    if (appEl) appEl.classList.remove('on-start-screen');
    if (levelObjStrip) levelObjStrip.classList.add('hidden');
    startOverlay.classList.add('hidden');
    hidePauseMenu();
    hideGameOver();
    hideDailyComplete();
    hideLevelModals();
    if (guideOverlay) guideOverlay.classList.add('hidden');

    computeLayout(true);
    updateHud(false);
    syncComboBadgeUI(false);
    syncRushTimerUI();
    syncDailyMovesUI();
    syncLevelObjectivesUI();
    syncChallengeHudUI();
    AudioFX.setMusicDucked(false);
    setupTutorialStep(1);
  }

  function exitTutorial(skipped = false) {
    if (!tutorial.active) return;
    tutorial.active = false;
    tutorial.stepCleared = false;
    tutorial.advanceTimer = 0;
    markFtueDone();
    syncTutorialBannerUI();

    const restorePreset = GRID_PRESETS[tutorial.savedGridPreset] || GRID_PRESETS['8x8'];
    state.mode = skipped || tutorial.returnToStartOnExit ? tutorial.savedMode : 'classic';
    state.gridPreset = restorePreset.id;
    state.gridRows = restorePreset.rows;
    state.gridCols = restorePreset.cols;
    computeLayout(true);

    if (skipped || tutorial.returnToStartOnExit) {
      resetGame(true, false);
    } else {
      resetGame(false, true);
      const cx = layout.boardX + layout.boardW * 0.5;
      const cy = layout.boardY + layout.boardH * 0.45;
      spawnFloatingText(cx, cy, tr('ftueReady'), GOLD_BRIGHT, 23, true, true);
      AudioFX.newBest();
      Haptics.celebrate();
    }
  }

  function onTutorialStepComplete(delaySec = 0.95) {
    if (!tutorial.active || tutorial.stepCleared) return;
    tutorial.stepCleared = true;
    tutorial.advanceTimer = delaySec;
    syncTutorialBannerUI();
  }

  function updateTutorial(dt) {
    if (!tutorial.active || !tutorial.stepCleared || state.pendingCircuitClear) return;
    tutorial.advanceTimer -= dt;
    if (tutorial.advanceTimer <= 0) {
      if (tutorial.step < FTUE_TOTAL_STEPS) {
        setupTutorialStep(tutorial.step + 1);
      } else {
        exitTutorial(false);
      }
    }
  }

  function drawTutorialDragCue(sx, sy, tx, ty, theme) {
    const cycle = (state.time * 0.62) % 1;
    const moveT = cycle < 0.72 ? easeOutCubic(cycle / 0.72) : 1;
    const fade = cycle < 0.1 ? cycle / 0.1 : cycle > 0.8 ? (1 - cycle) / 0.2 : 1;
    const hx = sx + (tx - sx) * moveT;
    const hy = sy + (ty - sy) * moveT;

    ctx.globalAlpha = fade * 0.45;
    ctx.strokeStyle = theme.accentBright;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 6]);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.globalAlpha = fade * 0.94;
    ctx.beginPath();
    ctx.arc(hx, hy, 13 + (1 - moveT) * 3, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${theme.accentRgb}, 0.24)`;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(hx, hy, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  function drawTutorialOverlay(theme) {
    if (!tutorial.active || tutorial.stepCleared || state.pendingCircuitClear) return;
    const { boardX, boardY, boardW, boardH, cellSize, slotRects, holdRect } = layout;
    const pulse = 0.5 + 0.5 * Math.sin(state.time * 6.5);

    const step3Piece = state.tray[1];
    const step3NeedsRotate = Boolean(
      tutorial.step === 3 && step3Piece && step3Piece.rows > step3Piece.cols
    );

    if (tutorial.step === 1 || tutorial.step === 2 || tutorial.step === 3) {
      const gx = boardX + tutorial.targetCol * cellSize;
      const gy = boardY + tutorial.targetRow * cellSize;
      const gw = cellSize * (tutorial.targetSpan || 2);
      const gh = cellSize;

      ctx.save();
      ctx.fillStyle = theme.isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(2, 6, 23, 0.34)';
      if (gy > boardY) ctx.fillRect(boardX, boardY, boardW, gy - boardY);
      if (gy + gh < boardY + boardH) ctx.fillRect(boardX, gy + gh, boardW, boardY + boardH - (gy + gh));

      // Crisp pulsing target gap frame
      roundRectPath(ctx, gx + 2, gy + 2, gw - 4, gh - 4, Math.max(5, cellSize * 0.16));
      ctx.fillStyle = `rgba(${theme.accentRgb}, ${0.16 + pulse * 0.14})`;
      ctx.fill();
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -state.time * 28;
      ctx.strokeStyle = step3NeedsRotate ? '#fbbf24' : theme.accentBright;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.setLineDash([]);

      // Animated ghost drag cue when piece is ready to drop (Steps 1, 2, and Step 3 after rotating!)
      if (!state.drag && !step3NeedsRotate && slotRects[1]) {
        drawTutorialDragCue(slotRects[1].cx, slotRects[1].cy, gx + gw * 0.5, gy + gh * 0.5, theme);
      }
      ctx.restore();
    } else if (tutorial.step === 4) {
      // Step 4: Interactive Hold Slot — dim board lightly, spotlight Hold slot + glide hand from tray slot 1 to Hold
      ctx.save();
      ctx.fillStyle = theme.isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(2, 6, 23, 0.40)';
      ctx.fillRect(boardX, boardY, boardW, boardH);

      if (holdRect) {
        roundRectPath(ctx, holdRect.x - 2, holdRect.y - 2, holdRect.w + 4, holdRect.h + 4, 15);
        ctx.fillStyle = `rgba(251, 191, 36, ${0.10 + pulse * 0.10})`;
        ctx.fill();
        ctx.setLineDash([6, 4]);
        ctx.lineDashOffset = -state.time * 24;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.setLineDash([]);

        if (!state.drag && slotRects[1]) {
          drawTutorialDragCue(slotRects[1].cx, slotRects[1].cy, holdRect.cx, holdRect.cy, theme);
        }
      }
      ctx.restore();
    } else if (tutorial.step === 5) {
      // Step 5: Interactive EMP Blast on center 3x3 cluster
      ctx.save();
      const cx = boardX + 2.5 * cellSize;
      const cy = boardY + 2.5 * cellSize;
      const rad = cellSize * (state.empTargeting ? 0.56 + pulse * 0.16 : 0.44 + pulse * 0.1);
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.strokeStyle = state.empTargeting ? '#fda4af' : `rgba(${theme.accentRgb}, ${0.5 + pulse * 0.35})`;
      ctx.lineWidth = state.empTargeting ? 3 : 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  function updateMenuDemo(dt) {
    if (!menuDemo.active || state.screen !== 'start') return;
    if (profile.settings.reducedMotion) return;
    menuDemo.timer -= dt;
    if (menuDemo.timer > 0) return;

    if (menuDemo.phase === 'build') {
      if (menuDemo.placedCount < menuDemo.path.length) {
        const node = menuDemo.path[menuDemo.placedCount];
        const col = JEWEL_PALETTE[(menuDemo.paletteOffset + Math.floor(menuDemo.placedCount / 2)) % JEWEL_PALETTE.length];
        if (state.grid[node.r] && node.c < state.gridCols) {
          state.grid[node.r][node.c] = {
            color: col,
            scale: 0.72,
            energized: true,
            isGoldenChip: false,
            fuseHp: 0,
            isInsulator: false,
            overheatTurns: 0,
            diodeDir: null,
          };
        }
        menuDemo.placedCount++;
        computeEnergizedState();
        menuDemo.timer = 0.19;
      } else {
        // Trigger soft, silent demo lightning arc (NO SFX, NO shake, NO score popups)
        menuDemo.phase = 'arc';
        menuDemo.timer = 0.45;
        state.lightningBolts.push({
          path: menuDemo.path.slice(),
          inputTerm: { ...state.inputTerm },
          outputTerm: { ...state.outputTerms[0] },
          isGolden: false,
          surgeColor: null,
          isDemo: true,
          life: 0,
          holdDuration: 0.35,
          duration: 0.75,
          cachedJagged: null,
          jitterTimer: 0,
        });
      }
    } else if (menuDemo.phase === 'arc') {
      // Gently clear demo path with tiny low-count particle puff
      for (let i = 0; i < menuDemo.path.length; i++) {
        const node = menuDemo.path[i];
        const cell = state.grid[node.r] && state.grid[node.r][node.c];
        if (cell) {
          const cx = layout.boardX + (node.c + 0.5) * layout.cellSize;
          const cy = layout.boardY + (node.r + 0.5) * layout.cellSize;
          spawnClearingCell(node.r, node.c, cell.color, true, false, 0.28);
          spawnBlockShatterParticles(cx, cy, cell.color, 2, true, false);
          state.grid[node.r][node.c] = null;
        }
      }
      computeEnergizedState();
      menuDemo.phase = 'cooldown';
      menuDemo.timer = 1.6;
    } else {
      startMenuDemo();
    }
  }

  // =========================================================================
  // Zen Mode Helpers (No Game Over Auto-Relief + 1-Tap Clear Board)
  // =========================================================================
  function performZenAutoRelief() {
    const rows = state.gridRows;
    const cols = state.gridCols;

    // Pick up to 2 fullest rows/cols to gently clear and open space
    const lineCandidates = [];
    for (let r = 0; r < rows; r++) {
      let cnt = 0;
      for (let c = 0; c < cols; c++) if (state.grid[r][c]) cnt++;
      if (cnt > 0) lineCandidates.push({ type: 'row', idx: r, cnt });
    }
    for (let c = 0; c < cols; c++) {
      let cnt = 0;
      for (let r = 0; r < rows; r++) if (state.grid[r][c]) cnt++;
      if (cnt > 0) lineCandidates.push({ type: 'col', idx: c, cnt });
    }
    lineCandidates.sort((a, b) => b.cnt - a.cnt);

    let clearedAny = false;
    const picked = lineCandidates.slice(0, 2);
    for (let i = 0; i < picked.length; i++) {
      const item = picked[i];
      spawnLineFlash(item.type, item.idx, 0.34);
      if (item.type === 'row') {
        for (let c = 0; c < cols; c++) {
          if (state.grid[item.idx][c]) {
            hitCellForClear(item.idx, c, { isCircuit: false, isGold: false, duration: 0.26, particleCount: 2, bypassFuse: true });
            clearedAny = true;
          }
        }
      } else {
        for (let r = 0; r < rows; r++) {
          if (state.grid[r][item.idx]) {
            hitCellForClear(r, item.idx, { isCircuit: false, isGold: false, duration: 0.26, particleCount: 2, bypassFuse: true });
            clearedAny = true;
          }
        }
      }
    }

    // Fallback to center 3x3 if still no piece fits
    let fitCheck = refreshTrayFitStates();
    if (!fitCheck.anyCanFit) {
      const cr = Math.floor(rows / 2);
      const cc = Math.floor(cols / 2);
      for (let r = Math.max(0, cr - 1); r <= Math.min(rows - 1, cr + 1); r++) {
        for (let c = Math.max(0, cc - 1); c <= Math.min(cols - 1, cc + 1); c++) {
          if (state.grid[r][c]) {
            hitCellForClear(r, c, { isCircuit: true, isGold: false, duration: 0.28, particleCount: 2, bypassFuse: true });
            clearedAny = true;
          }
        }
      }
    }

    if (clearedAny) {
      AudioFX.lineClear(2, 1);
      Haptics.tap();
      queueEventBanner(tr('zenAutoRelief'), '#6ee7b7', 2);
      computeEnergizedState();
      fitCheck = refreshTrayFitStates();
      if (!fitCheck.anyCanFit) spawnTray(true);
    }
  }

  function clearZenBoard() {
    if (state.mode !== 'zen') return;
    let cleared = 0;
    for (let r = 0; r < state.gridRows; r++) {
      for (let c = 0; c < state.gridCols; c++) {
        if (state.grid[r][c]) {
          hitCellForClear(r, c, { isCircuit: false, isGold: false, duration: 0.25, particleCount: 1, bypassFuse: true });
          cleared++;
        }
      }
    }
    state.undoSnapshot = null;
    state.combo = 0;
    syncComboBadgeUI(false);
    computeEnergizedState();
    refreshTrayFitStates();
    syncVoltageAndStageUI(false);
    hidePauseMenu();
    clearActiveRunSave();
    if (cleared > 0) AudioFX.lineClear(2, 1);
    showToast(tr('zenBoardCleared'));
  }

  function openPauseMenu() {
    if (tutorial.active) {
      exitTutorial(true);
      return;
    }
    if (state.screen !== 'playing' || state.isGameOver || state.isPaused) return;
    if (state.empTargeting || state.rotateMode) {
      state.empTargeting = false;
      state.empHoverCell = null;
      exitRotateMode();
    }
    if (state.drag) {
      const slot = state.drag.slotIndex === 'hold' ? layout.holdRect : layout.slotRects[state.drag.slotIndex];
      if (slot) {
        state.returning.push({
          slotIndex: state.drag.slotIndex,
          piece: state.drag.piece,
          fromX: state.drag.currentX,
          fromY: state.drag.currentY,
          fromCellSize: state.drag.cellSize,
          toX: slot.cx,
          toY: slot.cy,
          toCellSize: layout.trayCellSize,
          life: 0,
          duration: 0.14,
        });
      }
      state.drag = null;
    }
    saveActiveRun();
    state.isPaused = true;
    canvas.style.cursor = 'default';
    syncPauseModeLabel();
    if (pauseClearBoardBtn) pauseClearBoardBtn.classList.toggle('hidden', state.mode !== 'zen');
    pauseOverlay.classList.remove('hidden');
    AudioFX.setMusicDucked(true);
  }

  function hidePauseMenu() {
    state.isPaused = false;
    pauseOverlay.classList.add('hidden');
    if (state.screen === 'playing' && !state.isGameOver) {
      AudioFX.setMusicDucked(false);
    }
  }

  let breakdownAnimRafId = null;

  function animateResultBreakdown(cfg) {
    if (breakdownAnimRafId !== null) {
      cancelAnimationFrame(breakdownAnimRafId);
      breakdownAnimRafId = null;
    }
    const locale = profile.settings.lang === 'tr' ? 'tr-TR' : 'en-US';
    const fmt = (n) => Math.round(n).toLocaleString(locale);

    const setFinal = () => {
      if (cfg.totalEl) cfg.totalEl.textContent = fmt(cfg.totalVal);
      if (cfg.baseEl) cfg.baseEl.textContent = fmt(cfg.baseVal);
      if (cfg.circuitEl) cfg.circuitEl.textContent = cfg.circuitVal > 0 ? `+${fmt(cfg.circuitVal)}` : '0';
      if (cfg.comboEl) cfg.comboEl.textContent = `x${Math.max(1, cfg.comboVal)}`;
    };

    if (profile.settings.reducedMotion || cfg.totalVal <= 0) {
      setFinal();
      return;
    }

    const startAt = performance.now();
    const duration = 360;
    const step = (now) => {
      const t = Math.min(1, (now - startAt) / duration);
      const e = easeOutCubic(t);
      if (cfg.totalEl) cfg.totalEl.textContent = fmt(cfg.totalVal * e);
      if (cfg.baseEl) cfg.baseEl.textContent = fmt(cfg.baseVal * e);
      if (cfg.circuitEl) {
        const cv = Math.round(cfg.circuitVal * e);
        cfg.circuitEl.textContent = cv > 0 ? `+${fmt(cv)}` : '0';
      }
      if (cfg.comboEl) cfg.comboEl.textContent = `x${Math.max(1, Math.round(1 + (cfg.comboVal - 1) * e))}`;
      if (t < 1) {
        breakdownAnimRafId = requestAnimationFrame(step);
      } else {
        breakdownAnimRafId = null;
        setFinal();
      }
    };
    breakdownAnimRafId = requestAnimationFrame(step);
  }

  function triggerGameOver(reason = 'moves') {
    if (state.isGameOver) return;
    state.isGameOver = true;
    state.gameOverReason = reason;
    state.drag = null;
    state.empTargeting = false;
    state.empHoverCell = null;
    state.rotateMode = false;
    state.activeHint = null;
    state.queuedHintTap = false;
    state.isLowSpace = false;
    state.musicTension = false;
    AudioFX.setTension(false);
    syncComboBadgeUI(false);
    syncVoltageAndStageUI(false);
    AudioFX.setMusicDucked(true);
    AudioFX.gameOver();
    Haptics.gameOver();

    const locale = profile.settings.lang === 'tr' ? 'tr-TR' : 'en-US';
    const baseReason = reason === 'time' ? tr('timesUp') : tr('noMoves');
    if (
      (state.mode === 'rush' || state.mode === 'classic') &&
      state.initialBestScore > 0 &&
      !state.surpassedBestThisRun &&
      state.score < state.initialBestScore
    ) {
      const gap = state.initialBestScore - state.score;
      const chaseMsg = tr('rushPtsFromBest').replace('{n}', gap.toLocaleString(locale));
      gameOverSubtitle.textContent = `${baseReason} · ${chaseMsg}`;
    } else {
      gameOverSubtitle.textContent = baseReason;
    }
    if (playAgainBtnLabel) {
      playAgainBtnLabel.textContent = state.mode === 'rush' ? tr('retry') : tr('playAgain');
    }
    reviveBtnLabel.textContent = state.mode === 'rush' ? tr('reviveRush') : tr('reviveEmp');
    finalBestEl.textContent = state.mode === 'daily'
      ? (isDailySolvedToday() && profile.dailyBestMoves > 0 ? String(profile.dailyBestMoves) : '—')
      : getCurrentModeBest().toLocaleString(locale);
    newBestBadge.classList.toggle('hidden', !(state.mode !== 'daily' && state.surpassedBestThisRun && state.score > 0));
    reviveBtn.classList.toggle('hidden', state.reviveUsed || state.mode === 'daily' || !AdManager.isRewardedReady('revive'));
    if (gameOverChallengeBtn) {
      const canChallenge = (state.mode === 'classic' || state.mode === 'rush') && state.score > 0 && state.runSeed > 0;
      gameOverChallengeBtn.classList.toggle('hidden', !canChallenge);
    }

    const circuitPts = Math.min(state.score, Math.max(0, state.runCircuitScore || 0));
    const basePts = Math.max(0, state.score - circuitPts);
    const maxCombo = Math.max(1, state.maxComboThisRun || 1);
    if (gameOverBreakdown) gameOverBreakdown.classList.toggle('hidden', state.mode === 'daily');

    if (state.reviveUsed || state.mode === 'daily') {
      clearActiveRunSave();
    }

    scheduleOverlayReveal(() => {
      if (state.isGameOver && dailyCompleteOverlay.classList.contains('hidden')) {
        gameOverOverlay.classList.remove('hidden');
        animateResultBreakdown({
          totalEl: finalScoreEl,
          totalVal: state.score,
          baseEl: goBreakBase,
          baseVal: basePts,
          circuitEl: goBreakCircuit,
          circuitVal: circuitPts,
          comboEl: goBreakCombo,
          comboVal: maxCombo,
        });
      }
    }, 340);
  }

  function hideGameOver() {
    gameOverOverlay.classList.add('hidden');
  }

  function hideDailyComplete() {
    if (dailyCompleteOverlay) dailyCompleteOverlay.classList.add('hidden');
  }

  function openDailyCompleteOverlay() {
    const today = state.dailyDateKey || getTodayLocalDateKey();
    const dayNum = getDailyDayNumber(today);

    if (profile.dailyCompletedDate !== today) {
      const diff = dayDiff(profile.dailyCompletedDate, today);
      profile.dailyPuzzleStreak = diff === 1 ? (profile.dailyPuzzleStreak || 0) + 1 : 1;
      if (profile.dailyPuzzleStreak > (profile.maxDailyPuzzleStreak || 0)) {
        profile.maxDailyPuzzleStreak = profile.dailyPuzzleStreak;
      }
      profile.dailyCompletedDate = today;
      profile.dailyBestMoves = state.movesThisRun;
      profile.dailySolvedCount = (profile.dailySolvedCount || 0) + 1;
      grantBonusHints(1, 'hintDailyBonusToast');
    } else if (!profile.dailyBestMoves || state.movesThisRun < profile.dailyBestMoves) {
      profile.dailyBestMoves = state.movesThisRun;
    }
    checkAndUnlockBadges();
    saveProfile();
    syncStartScreenUI();
    updateHud(false);

    state.isGameOver = true;
    clearActiveRunSave();
    state.drag = null;
    state.empTargeting = false;
    state.empHoverCell = null;
    state.rotateMode = false;
    state.activeHint = null;
    state.queuedHintTap = false;
    state.isLowSpace = false;
    state.musicTension = false;
    AudioFX.setTension(false);
    syncComboBadgeUI(false);
    syncVoltageAndStageUI(false);
    AudioFX.setMusicDucked(true);
    AudioFX.newBest();
    Haptics.celebrate();

    dailyCompleteBadge.textContent = `${tr('dailyTag')} #${dayNum} ⚡`;
    dailyCompleteSubtitle.textContent = `${tr('dailySolvedSub')} (${today})`;
    dailyFinalMovesValue.textContent = String(state.movesThisRun);
    dailyBestMovesValue.textContent = String(profile.dailyBestMoves || state.movesThisRun);

    scheduleOverlayReveal(() => {
      if (state.isGameOver && state.mode === 'daily') {
        dailyCompleteOverlay.classList.remove('hidden');
      }
    }, 420);
  }

  function buildDailyShareText() {
    const dayNum = getDailyDayNumber(state.dailyDateKey || getTodayLocalDateKey());
    const lang = profile.settings.lang === 'tr' ? 'tr' : 'en';
    if (lang === 'tr') {
      return `Circuit Line Günlük #${dayNum} ⚡ — ${state.movesThisRun} hamle`;
    }
    return `Circuit Line Daily #${dayNum} ⚡ — ${state.movesThisRun} moves`;
  }

  async function shareDailyResultText() {
    const text = buildDailyShareText();
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        showToast(tr('copiedToast'));
        return;
      }
    } catch {
      // Fall through to legacy textarea copy
    }

    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(tr('copiedToast'));
    } catch {
      showToast(text);
    }
  }

  // =========================================================================
  // Shareable Score Card (600x800 Offscreen Canvas PNG Export — Theme-Styled)
  // =========================================================================
  function renderScoreCardCanvas() {
    const W = 600;
    const H = 800;
    const card = document.createElement('canvas');
    card.width = W;
    card.height = H;
    const g = card.getContext('2d');
    const theme = getActiveTheme();
    const isLight = theme.isLight;
    const isDaily = state.mode === 'daily';

    // 1. Background gradient styled with active theme
    const bgGrad = g.createLinearGradient(0, 0, W, H);
    if (isLight) {
      bgGrad.addColorStop(0, '#f4f8fc');
      bgGrad.addColorStop(0.55, '#e6f0f8');
      bgGrad.addColorStop(1, '#d6e5f3');
    } else {
      bgGrad.addColorStop(0, theme.metaTheme);
      bgGrad.addColorStop(0.5, theme.boardBg);
      bgGrad.addColorStop(1, theme.metaTheme);
    }
    g.fillStyle = bgGrad;
    g.fillRect(0, 0, W, H);

    // Subtle radial top accent glow
    const rad = g.createRadialGradient(W * 0.5, 110, 10, W * 0.5, 110, 340);
    rad.addColorStop(0, `rgba(${theme.accentRgb}, ${isLight ? 0.22 : 0.26})`);
    rad.addColorStop(1, `rgba(${theme.accentRgb}, 0)`);
    g.fillStyle = rad;
    g.fillRect(0, 0, W, H);

    // 2. Decorative PCB traces in corners
    g.save();
    g.strokeStyle = `rgba(${theme.accentRgb}, ${isLight ? 0.2 : 0.16})`;
    g.fillStyle = `rgba(${theme.accentRgb}, ${isLight ? 0.35 : 0.28})`;
    g.lineWidth = 2.5;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const traces = [
      [[0, 130], [72, 130], [104, 162], [150, 162]],
      [[W, 130], [W - 72, 130], [W - 104, 162], [W - 150, 162]],
      [[0, 670], [80, 670], [116, 634], [170, 634]],
      [[W, 670], [W - 80, 670], [W - 116, 634], [W - 170, 634]],
    ];
    for (let i = 0; i < traces.length; i++) {
      const pts = traces[i];
      g.beginPath();
      g.moveTo(pts[0][0], pts[0][1]);
      for (let j = 1; j < pts.length; j++) g.lineTo(pts[j][0], pts[j][1]);
      g.stroke();
      const last = pts[pts.length - 1];
      g.beginPath();
      g.arc(last[0], last[1], 5, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();

    // Outer card border frame
    roundRectPath(g, 24, 24, W - 48, H - 48, 32);
    g.strokeStyle = `rgba(${theme.accentRgb}, ${isLight ? 0.4 : 0.34})`;
    g.lineWidth = 2.5;
    g.stroke();

    // 3. Stylized Logo Mark (Node — Line — Gold Chip — Line — Node)
    const logoY = 96;
    g.strokeStyle = theme.accent;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(W * 0.5 - 92, logoY);
    g.lineTo(W * 0.5 + 92, logoY);
    g.stroke();

    for (const nx of [W * 0.5 - 92, W * 0.5 + 92]) {
      g.beginPath();
      g.arc(nx, logoY, 12, 0, Math.PI * 2);
      g.fillStyle = theme.accent;
      g.fill();
      g.strokeStyle = theme.accentBright;
      g.lineWidth = 3;
      g.stroke();
    }

    roundRectPath(g, W * 0.5 - 20, logoY - 20, 40, 40, 11);
    const chipGrad = g.createLinearGradient(W * 0.5 - 20, logoY - 20, W * 0.5 + 20, logoY + 20);
    chipGrad.addColorStop(0, '#fde68a');
    chipGrad.addColorStop(0.55, '#f59e0b');
    chipGrad.addColorStop(1, '#b45309');
    g.fillStyle = chipGrad;
    g.fill();
    g.strokeStyle = '#fef3c7';
    g.lineWidth = 2.5;
    g.stroke();

    // 4. CIRCUIT LINE Title
    const textPrimary = isLight ? '#0f172a' : '#f8fafc';
    const textMuted = isLight ? '#475569' : '#94a3b8';
    const surfaceFill = isLight ? 'rgba(255, 255, 255, 0.88)' : 'rgba(10, 16, 30, 0.78)';

    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = textPrimary;
    g.font = '900 44px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    g.fillText('CIRCUIT LINE', W * 0.5, 166);

    // 5. Mode & Grid Size Badge Pill
    const preset = getActiveGridPreset();
    let modeBadgeText = '';
    if (isDaily) {
      modeBadgeText = `${tr('dailyTag')} #${getDailyDayNumber(state.dailyDateKey || getTodayLocalDateKey())} · 8×8`;
    } else if (state.mode === 'rush') {
      const rp = RUSH_PRESETS[normalizeRushDuration(state.rushDuration)];
      modeBadgeText = `${tr('modeRush').toUpperCase()} ${tr(rp.timeKey).toUpperCase()} · ${preset.dimLabel}`;
    } else {
      modeBadgeText = `${tr('modeClassic').toUpperCase()} · ${preset.dimLabel}`;
    }

    g.font = '800 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const badgeW = Math.max(240, g.measureText(modeBadgeText).width + 54);
    roundRectPath(g, W * 0.5 - badgeW * 0.5, 206, badgeW, 44, 22);
    g.fillStyle = `rgba(${theme.accentRgb}, ${isLight ? 0.16 : 0.2})`;
    g.fill();
    g.strokeStyle = theme.accent;
    g.lineWidth = 2;
    g.stroke();

    g.fillStyle = isLight ? theme.accent : theme.accentBright;
    g.fillText(modeBadgeText, W * 0.5, 229);

    // 6. Hero Metric Panel (Score or Daily Moves + Best)
    roundRectPath(g, 56, 282, W - 112, 234, 26);
    g.fillStyle = surfaceFill;
    g.fill();
    g.strokeStyle = `rgba(${theme.accentRgb}, 0.35)`;
    g.lineWidth = 2;
    g.stroke();

    g.fillStyle = textMuted;
    g.font = '800 18px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    g.fillText(isDaily ? tr('moves') : tr('cardFinalScore'), W * 0.5, 326);

    g.fillStyle = isLight ? theme.accent : theme.accentBright;
    g.font = '900 84px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const heroNum = isDaily ? String(state.movesThisRun) : String(state.score);
    g.fillText(heroNum, W * 0.5, 404);

    // Best Score / Best Moves Pill inside Hero Panel
    const bestVal = isDaily
      ? `${profile.dailyBestMoves || state.movesThisRun} ${tr('moveWord')}`
      : String(getCurrentModeBest());
    const bestLine = `${tr('best')}: ${bestVal}`;
    g.font = '800 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const bestPillW = Math.max(210, g.measureText(bestLine).width + 44);
    roundRectPath(g, W * 0.5 - bestPillW * 0.5, 456, bestPillW, 38, 19);
    g.fillStyle = 'rgba(245, 158, 11, 0.18)';
    g.fill();
    g.strokeStyle = 'rgba(251, 191, 36, 0.6)';
    g.lineWidth = 1.6;
    g.stroke();

    g.fillStyle = isLight ? '#b45309' : '#fde68a';
    g.fillText(bestLine, W * 0.5, 476);

    // 7. Bottom 3-Column Stats Cards (Circuits, Max Combo, Stage)
    const metrics = [
      { label: tr('cardCircuits'), val: String(state.runCircuits) },
      { label: tr('cardMaxCombo'), val: `${Math.max(1, state.maxComboThisRun)}x` },
      { label: tr('cardStage'), val: `${tr('lvl')} ${state.stage}` },
    ];
    const cardGap = 16;
    const cardW = (W - 112 - cardGap * 2) / 3;
    const cardY = 542;
    const cardH = 128;

    for (let i = 0; i < metrics.length; i++) {
      const mx = 56 + i * (cardW + cardGap);
      roundRectPath(g, mx, cardY, cardW, cardH, 20);
      g.fillStyle = surfaceFill;
      g.fill();
      g.strokeStyle = `rgba(${theme.accentRgb}, 0.24)`;
      g.lineWidth = 1.6;
      g.stroke();

      g.fillStyle = textMuted;
      g.font = '800 14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      g.fillText(metrics[i].label, mx + cardW * 0.5, cardY + 36);

      g.fillStyle = textPrimary;
      g.font = '900 34px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      g.fillText(metrics[i].val, mx + cardW * 0.5, cardY + 84);
    }

    // 8. Footer Strip (Active Theme + Date)
    g.fillStyle = textMuted;
    g.font = '700 16px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    g.fillText(`${tr(theme.nameKey)}  •  ${getTodayLocalDateKey()}`, W * 0.5, 728);

    return card;
  }

  function exportScoreCard() {
    if (isExportingCard) return;
    isExportingCard = true;
    const cardCanvas = renderScoreCardCanvas();
    const isDaily = state.mode === 'daily';
    const dayNum = getDailyDayNumber(state.dailyDateKey || getTodayLocalDateKey());
    const fileName = isDaily ? `circuit-line-daily-${dayNum}.png` : `circuit-line-score-${state.score}.png`;
    const shareCaption = isDaily
      ? buildDailyShareText()
      : `Circuit Line ⚡ — ${state.score} (${getActiveGridPreset().dimLabel})`;

    cardCanvas.toBlob(async (blob) => {
      try {
        if (!blob) return;

        // Try native Web Share API with PNG file on mobile / Android
        try {
          if (typeof File !== 'undefined' && typeof navigator.share === 'function') {
            const file = new File([blob], fileName, { type: 'image/png' });
            if (!navigator.canShare || navigator.canShare({ files: [file] })) {
              await navigator.share({
                files: [file],
                title: 'Circuit Line',
                text: shareCaption,
              });
              showToast(tr('cardSharedToast'));
              return;
            }
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return;
        }

        // Smooth fallback: download PNG file directly
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        showToast(tr('cardSavedToast'));
      } finally {
        isExportingCard = false;
      }
    }, 'image/png');
  }

  // =========================================================================
  // Serverless Friend Challenge Seed Codes (100% Offline Deterministic PRNG)
  // Format: CL-C8-49281-18450 (Classic) | CL-R90-8-49281-12400 (Rush)
  // =========================================================================
  const GRID_TO_CODE = { '5x5': '5', '6x8': '6', '8x8': '8', '9x9': '9', '10x10': '10' };
  const CODE_TO_GRID = { '5': '5x5', '6': '6x8', '8': '8x8', '9': '9x9', '10': '10x10', '0': '10x10' };

  function encodeChallengeCode(opts) {
    const mode = opts.mode === 'rush' ? 'rush' : 'classic';
    const gridCode = GRID_TO_CODE[opts.gridPreset] || '8';
    const seed = Math.max(10000, Math.min(99999, Math.floor(Number(opts.seed) || 49281)));
    const target = Math.max(0, Math.floor(Number(opts.target) || 0));
    if (mode === 'rush') {
      const dur = normalizeRushDuration(opts.rushDuration);
      return `CL-R${dur}-${gridCode}-${seed}-${target}`;
    }
    return `CL-C${gridCode}-${seed}-${target}`;
  }

  function parseChallengeCode(raw) {
    const clean = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
    if (!clean) return null;

    const cMatch = clean.match(/^CL-C(5|6|8|9|10|0)-(\d{4,6})-(\d{1,7})$/);
    if (cMatch) {
      const gridPreset = CODE_TO_GRID[cMatch[1]];
      if (!gridPreset) return null;
      return {
        code: encodeChallengeCode({ mode: 'classic', gridPreset, seed: Number(cMatch[2]), target: Number(cMatch[3]) }),
        mode: 'classic',
        gridPreset,
        rushDuration: 90,
        seed: Number(cMatch[2]),
        target: Number(cMatch[3]),
        beaten: false,
      };
    }

    const rMatch = clean.match(/^CL-R(60|90|120)(?:-(5|6|8|9|10|0))?-(\d{4,6})-(\d{1,7})$/);
    if (rMatch) {
      const gridPreset = CODE_TO_GRID[rMatch[2] || '8'] || '8x8';
      const rushDuration = normalizeRushDuration(Number(rMatch[1]));
      return {
        code: encodeChallengeCode({ mode: 'rush', gridPreset, rushDuration, seed: Number(rMatch[3]), target: Number(rMatch[4]) }),
        mode: 'rush',
        gridPreset,
        rushDuration,
        seed: Number(rMatch[3]),
        target: Number(rMatch[4]),
        beaten: false,
      };
    }
    return null;
  }

  function syncChallengeHudUI() {
    if (!challengeTargetPill || !challengeTargetValue) return;
    const ch = state.challenge;
    const show = Boolean(ch && ch.target > 0 && state.screen === 'playing' && !tutorial.active);
    challengeTargetPill.classList.toggle('hidden', !show);
    if (!show) return;
    const locale = profile.settings.lang === 'tr' ? 'tr-TR' : 'en-US';
    challengeTargetPill.classList.toggle('beaten', Boolean(ch.beaten));
    challengeTargetValue.textContent = ch.beaten ? `${ch.target.toLocaleString(locale)} ✓` : ch.target.toLocaleString(locale);
  }

  function shareChallengeCode(code, target) {
    const locale = profile.settings.lang === 'tr' ? 'tr-TR' : 'en-US';
    const msg = target > 0
      ? tr('challengeShareText').replace('{target}', target.toLocaleString(locale)).replace('{code}', code)
      : tr('challengeShareOpenText').replace('{code}', code);

    const fallbackCopy = () => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(msg).then(() => showToast(tr('challengeCopied'))).catch(() => showToast(code));
          return;
        }
      } catch {}
      showToast(code);
    };

    try {
      if (typeof navigator.share === 'function') {
        navigator.share({ title: 'Circuit Line Challenge', text: msg })
          .then(() => showToast(tr('challengeShared')))
          .catch((err) => { if (!err || err.name !== 'AbortError') fallbackCopy(); });
        return;
      }
    } catch {}
    fallbackCopy();
  }

  let pendingGeneratedChallenge = null;

  function refreshChallengeModalPreview() {
    if (!challengeCodeInput || !challengePreviewPill || !startChallengeBtn) return;
    const raw = challengeCodeInput.value.trim();
    if (!raw) {
      challengePreviewPill.classList.add('hidden');
      startChallengeBtn.disabled = true;
      return;
    }
    const parsed = parseChallengeCode(raw);
    challengePreviewPill.classList.remove('hidden');
    if (!parsed) {
      challengePreviewPill.classList.add('invalid');
      challengePreviewPill.textContent = tr('challengeInvalid');
      startChallengeBtn.disabled = true;
      return;
    }
    const locale = profile.settings.lang === 'tr' ? 'tr-TR' : 'en-US';
    const gridDim = (GRID_PRESETS[parsed.gridPreset] || GRID_PRESETS['8x8']).dimLabel;
    challengePreviewPill.classList.remove('invalid');
    challengePreviewPill.textContent = parsed.mode === 'rush'
      ? tr('challengePreviewRush')
          .replace('{sec}', String(parsed.rushDuration))
          .replace('{grid}', gridDim)
          .replace('{target}', parsed.target.toLocaleString(locale))
      : tr('challengePreviewClassic')
          .replace('{grid}', gridDim)
          .replace('{target}', parsed.target.toLocaleString(locale));
    startChallengeBtn.disabled = false;
  }

  function openChallengeModal() {
    if (!challengeOverlay) return;
    const mode = state.mode === 'rush' ? 'rush' : 'classic';
    const gridPreset = profile.selectedGrid || '8x8';
    const rushDuration = normalizeRushDuration(profile.selectedRushDuration);
    const seed = 10000 + Math.floor(Math.random() * 90000);
    const target = getCurrentModeBest();
    const code = encodeChallengeCode({ mode, gridPreset, rushDuration, seed, target });
    pendingGeneratedChallenge = { code, mode, gridPreset, rushDuration, seed, target };

    if (generatedChallengeCode) generatedChallengeCode.textContent = code;
    if (challengeCodeInput) challengeCodeInput.value = '';
    refreshChallengeModalPreview();
    startOverlay.classList.add('hidden');
    challengeOverlay.classList.remove('hidden');
  }

  function closeChallengeModal(returnToStart = true) {
    if (!challengeOverlay) return;
    challengeOverlay.classList.add('hidden');
    if (returnToStart && state.screen === 'start') startOverlay.classList.remove('hidden');
  }

  function launchChallengeRun(cfg) {
    if (!cfg) return;
    closeChallengeModal(false);
    state.mode = cfg.mode;
    profile.selectedMode = cfg.mode;
    state.gridPreset = cfg.gridPreset;
    profile.selectedGrid = cfg.gridPreset;
    if (cfg.mode === 'rush') {
      state.rushDuration = normalizeRushDuration(cfg.rushDuration);
      profile.selectedRushDuration = state.rushDuration;
    }
    saveProfile();
    state.challenge = { ...cfg, beaten: false };
    resetGame(false, true);
    syncChallengeHudUI();
  }

  // =========================================================================
  // Clean Modular AdManager Abstraction (Offline Free Mode -> Drop-In AdMob Ready)
  // =========================================================================
  const AdManager = (() => {
    // Future Play Store monetization: set provider = 'admob' once @capacitor-community/admob is installed
    let provider = 'offline';

    function getNativeAdMob() {
      try {
        return (typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) || null;
      } catch {
        return null;
      }
    }

    function isRewardedReady(placement = 'revive') {
      if (provider === 'offline') return true;
      const native = getNativeAdMob();
      return Boolean(native && typeof native.showRewardVideoAd === 'function' && placement);
    }

    async function showRewardedAd(placement = 'revive') {
      if (provider === 'offline') {
        return { rewarded: true, provider: 'offline', placement };
      }
      const native = getNativeAdMob();
      if (!native || typeof native.showRewardVideoAd !== 'function') {
        return { rewarded: true, provider: 'fallback', placement };
      }
      try {
        const res = await native.showRewardVideoAd();
        return { rewarded: Boolean(res), provider: 'admob', placement };
      } catch {
        return { rewarded: false, provider: 'admob', placement };
      }
    }

    return {
      isRewardedReady,
      showRewardedAd,
      getProvider: () => provider,
    };
  })();

  // =========================================================================
  // Respectful One-Time Local Rating Milestone Hook (Joyful Moments Only!)
  // Triggered ONLY when gamesPlayed >= 5 AND (Level 5+ win OR New High Score).
  // Never interrupts frustrating Game Over; never shown twice once dismissed.
  // =========================================================================
  function hasRatingBeenPrompted() {
    try { return localStorage.getItem(RATING_STORAGE_KEY) === '1'; } catch { return true; }
  }

  function markRatingPrompted() {
    try { localStorage.setItem(RATING_STORAGE_KEY, '1'); } catch {}
  }

  function maybeShowRatingPrompt(joyfulContext) {
    if (!rateOverlay || tutorial.active || hasRatingBeenPrompted()) return false;
    if ((profile.gamesPlayed || 0) < 5) return false;
    if (joyfulContext !== 'level5plus' && joyfulContext !== 'newBest') return false;

    markRatingPrompted();
    rateOverlay.classList.remove('hidden');
    return true;
  }

  function closeRateOverlay() {
    if (!rateOverlay) return;
    markRatingPrompted();
    rateOverlay.classList.add('hidden');
  }

  function triggerReviveAdHook(onRewarded) {
    AdManager.showRewardedAd('revive')
      .then((res) => {
        if (res && res.rewarded) onRewarded();
      })
      .catch(() => {});
  }

  function performRevive() {
    if (state.reviveUsed || !state.isGameOver) return;
    clearPendingUiTimers();
    state.reviveUsed = true;
    state.isGameOver = false;
    state.undoSnapshot = null; // Prevent Undo from reverting back to the dead pre-revive board
    hideGameOver();
    AudioFX.setMusicDucked(false);

    if (state.mode === 'rush') {
      addRushTime(RUSH_REVIVE_SECONDS);
    }

    detonateEmpAt(Math.floor(state.gridRows / 2), Math.floor(state.gridCols / 2), true);
    spawnTray(true);
    computeEnergizedState();
    refreshTrayFitStates();
    syncVoltageAndStageUI(false);
    saveActiveRun();

    const cx = layout.boardX + layout.boardW * 0.5;
    const cy = layout.boardY + layout.boardH * 0.5;
    spawnFloatingText(cx, cy - 16, tr('revived'), GOLD_BRIGHT, 24, true, true);
  }

  // =========================================================================
  // Fuse / Locked Tile 2-Hit Clear Helper
  // =========================================================================
  function spawnFuseCrackParticles(x, y) {
    for (let i = 0; i < 6; i++) {
      const p = acquireParticle();
      const angle = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.45;
      const speed = 90 + Math.random() * 145;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 35;
      p.size = 3.5 + Math.random() * 2.5;
      p.color = i % 2 === 0 ? '#fde68a' : '#cbd5e1';
      p.sparkType = i < 2 ? 'gold' : 'shard';
      p.rot = Math.random() * Math.PI * 2;
      p.vrot = (Math.random() - 0.5) * 14;
      p.life = 0;
      p.duration = 0.34 + Math.random() * 0.2;
      p.gravity = 340;
    }
  }

  function hitCellForClear(r, c, opts) {
    const cell = state.grid[r][c];
    if (!cell) return { cleared: false, cracked: false, fuseBonus: 0, fuseBroken: false, overheatDefused: false, overheatBonus: 0 };

    const cx = layout.boardX + (c + 0.5) * layout.cellSize;
    const cy = layout.boardY + (r + 0.5) * layout.cellSize;

    // 1st hit on a locked Fuse tile cracks/unlocks it into a normal occupied block
    if (!opts.bypassFuse && cell.fuseHp === 2) {
      cell.fuseHp = 1;
      cell.scale = 0.78;
      spawnFuseCrackParticles(cx, cy);
      return { cleared: false, cracked: true, fuseBonus: 0, fuseBroken: false, overheatDefused: false, overheatBonus: 0 };
    }

    // 2nd hit on a cracked Fuse tile clears it normally + awards +50 pts bonus
    const wasCrackedFuse = !opts.bypassFuse && cell.fuseHp === 1;
    const wasOverheat = !opts.bypassFuse && cell.overheatTurns > 0;
    const isGold = opts.isGold || Boolean(cell.isGoldenChip) || wasCrackedFuse || wasOverheat;

    spawnClearingCell(r, c, cell.color, Boolean(opts.isCircuit), isGold, opts.duration || (opts.isCircuit ? 0.32 : 0.25));

    spawnBlockShatterParticles(cx, cy, cell.color, opts.particleCount || 4, Boolean(opts.isCircuit), isGold);
    state.grid[r][c] = null;

    return {
      cleared: true,
      cracked: false,
      fuseBonus: wasCrackedFuse ? FUSE_CLEAR_BONUS : 0,
      fuseBroken: wasCrackedFuse,
      overheatDefused: wasOverheat,
      overheatBonus: wasOverheat ? OVERHEAT_DEFUSE_BONUS : 0,
    };
  }

  function isShiftingSocketActive() {
    if (tutorial.active) return false;
    if (state.mode === 'levels' && state.levelConfig && state.levelConfig.shiftingSockets) return true;
    if (state.mode === 'classic' && state.stage >= 6) return true;
    return false;
  }

  function shiftOutputTerminalByOne() {
    const out = state.outputTerms[0];
    if (!out) return false;
    const maxIdx = out.side === 'left' || out.side === 'right' ? state.gridRows - 1 : state.gridCols - 1;
    if (maxIdx <= 0) return false;

    let dir = state.shiftDir || 1;
    let nextIdx = out.index + dir;
    if (nextIdx > maxIdx || nextIdx < 0) {
      dir = -dir;
      nextIdx = out.index + dir;
    }
    if (nextIdx < 0 || nextIdx > maxIdx) return false;

    const cand = { ...out, index: nextIdx };
    const candCell = terminalEntryCell(cand);
    const inCell = terminalEntryCell(state.inputTerm);
    if (candCell.r === inCell.r && candCell.c === inCell.c) {
      dir = -dir;
      nextIdx = out.index + dir;
      if (nextIdx < 0 || nextIdx > maxIdx) return false;
    }

    state.shiftDir = dir;
    out.index = nextIdx;
    AudioFX.socketShift();
    const anchor = terminalAnchor(out, false);
    spawnFloatingText(anchor.x, anchor.y - 16, tr('socketShiftCallout'), getActiveTheme().accentBright, 13, false, false);
    return true;
  }

  function triggerOverheatExplosion(r, c) {
    const cx = layout.boardX + (c + 0.5) * layout.cellSize;
    const cy = layout.boardY + (r + 0.5) * layout.cellSize;
    state.grid[r][c] = null;
    spawnFuseCrackParticles(cx, cy);
    AudioFX.overheatBuzz();
    triggerShake(0.28, 5.2);
    spawnFloatingText(cx, cy, tr('overheatWarn'), '#fb7185', 17, true, false);

    // Convert 1-2 nearby empty or normal tiles into Locked/Fuse Tiles (fuseHp = 2)
    const nearby = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= state.gridRows || nc < 0 || nc >= state.gridCols) continue;
        if (isTerminalEntryCoord(nr, nc)) continue;
        const t = state.grid[nr][nc];
        if (!t || (!t.isGoldenChip && !t.isInsulator && !t.fuseHp && !t.overheatTurns && !t.diodeDir)) {
          nearby.push({ r: nr, c: nc });
        }
      }
    }
    const count = Math.min(2, nearby.length);
    for (let i = 0; i < count; i++) {
      const idx = Math.floor(Math.random() * nearby.length);
      const pos = nearby.splice(idx, 1)[0];
      const existing = state.grid[pos.r][pos.c];
      if (!existing && wouldCreateLineOrCircuit(pos.r, pos.c)) continue;
      state.grid[pos.r][pos.c] = {
        color: existing ? existing.color : JEWEL_PALETTE[4],
        scale: 0.72,
        energized: false,
        isGoldenChip: false,
        fuseHp: 2,
        isInsulator: false,
        overheatTurns: 0,
        diodeDir: null,
      };
    }
  }

  function tickPostMoveObstacles() {
    // 1. Overload x2 move countdown
    if (state.overloadJustTriggered) {
      state.overloadJustTriggered = false;
    } else if (state.overloadMoves > 0) {
      state.overloadMoves = Math.max(0, state.overloadMoves - 1);
    }

    // 2. Overheating Countdown blocks tick down by 1 after every placed block
    const exploding = [];
    for (let r = 0; r < state.gridRows; r++) {
      for (let c = 0; c < state.gridCols; c++) {
        const cell = state.grid[r][c];
        if (cell && cell.overheatTurns > 0) {
          cell.overheatTurns--;
          if (cell.overheatTurns <= 0) exploding.push({ r, c });
        }
      }
    }
    for (let i = 0; i < exploding.length; i++) {
      triggerOverheatExplosion(exploding[i].r, exploding[i].c);
    }

    // 3. Shifting Socket countdown (every 6 placed blocks)
    let didShift = false;
    if (isShiftingSocketActive()) {
      state.shiftCountdown--;
      if (state.shiftCountdown <= 0) {
        state.shiftCountdown = SHIFT_SOCKET_MOVES;
        didShift = Boolean(shiftOutputTerminalByOne());
      }
    }
    return didShift;
  }

  function getMultiClearCallout(rowCount, colCount) {
    const total = rowCount + colCount;
    const isCross = rowCount >= 1 && colCount >= 1;
    if (isCross) {
      if (total >= 4) return `${tr('megaCross')} x${total}`;
      if (total === 3) return `${tr('tripleCross')} x3`;
      return `${tr('crossClear')} x2`;
    }
    if (total >= 4) return `${tr('megaClear')} x${total}`;
    if (total === 3) return `${tr('tripleClear')} x3`;
    if (total === 2) return `${tr('doubleClear')} x2`;
    return '';
  }

  // =========================================================================
  // EMP 3x3 Bomb Detonation (Dynamic gridRows x gridCols)
  // =========================================================================
  function detonateEmpAt(centerR, centerC, isRevive = false) {
    const cx = layout.boardX + (centerC + 0.5) * layout.cellSize;
    const cy = layout.boardY + (centerR + 0.5) * layout.cellSize;

    let cleared = 0;
    let crackedAny = false;
    let fuseBonusTotal = 0;
    let overheatBonusTotal = 0;

    for (let r = Math.max(0, centerR - 1); r <= Math.min(state.gridRows - 1, centerR + 1); r++) {
      for (let c = Math.max(0, centerC - 1); c <= Math.min(state.gridCols - 1, centerC + 1); c++) {
        if (state.grid[r][c]) {
          const res = hitCellForClear(r, c, {
            isCircuit: true,
            isGold: isRevive,
            duration: 0.3,
            particleCount: 4,
            bypassFuse: isRevive,
          });
          if (res.cleared) cleared++;
          if (res.cracked) crackedAny = true;
          fuseBonusTotal += res.fuseBonus;
          overheatBonusTotal += res.overheatBonus;
          if (state.mode === 'levels') {
            if (res.fuseBroken) state.levelProgress.fusesBroken++;
            if (res.overheatDefused) state.levelProgress.overheatsDefused++;
          }
        }
      }
    }

    spawnShockwave(cx, cy, layout.cellSize * 2.35, isRevive, 0.44);

    AudioFX.empDetonate();
    firePcbEmpRadialWave(isRevive);
    if (crackedAny) AudioFX.fuseCrack();
    Haptics.empBlast();
    triggerHitStop(0.042);
    triggerShake(0.28, 4.8, 0, 0);
    if (isRevive) state.boardPulseGold = 1;
    else state.boardPulseAccent = 1;

    if (!isRevive) {
      state.runUsedEmp = true;
      state.undoSnapshot = null; // Prevent Undo from reverting/desyncing after EMP detonation
      state.empCharges = Math.max(0, state.empCharges - 1);
      state.empTargeting = false;
      state.empHoverCell = null;
      syncVoltageAndStageUI(false);

      if (tutorial.active) {
        state.empCharges = 0;
        state.empTargeting = false;
        state.empHoverCell = null;
        syncVoltageAndStageUI(false);
        spawnFloatingText(cx, cy, tr('empBlast'), getActiveTheme().accentBright, 20, true, false);
        computeEnergizedState();
        onTutorialStepComplete(0.95);
        return;
      }

      profile.empUsedCount = (profile.empUsedCount || 0) + 1;
      checkAndUnlockBadges();
      saveProfile();

      const totalPts = cleared * POINTS_PER_EMP_CELL + fuseBonusTotal + overheatBonusTotal;
      if (totalPts > 0) {
        addScore(totalPts);
        spawnFloatingText(cx, cy, `${tr('empBlast')} +${totalPts}`, getActiveTheme().accentBright, 20, true, false);
      } else {
        spawnFloatingText(cx, cy, tr('empBlast'), getActiveTheme().accentBright, 20, true, false);
      }
      if (overheatBonusTotal > 0) {
        spawnFloatingText(cx, cy - 28, tr('defusedBonus'), '#6ee7b7', 16, true, false);
      } else if (crackedAny) {
        spawnFloatingText(cx, cy - 26, tr('fuseCracked'), GOLD_BRIGHT, 15, false, false);
      }

      computeEnergizedState();
      refreshTrayFitStates();
      syncLevelObjectivesUI();
      if (state.mode === 'levels' && areAllLevelObjectivesMet()) {
        openLevelCompleteOverlay();
      } else {
        saveActiveRun();
      }
    }
  }

  // =========================================================================
  // Block Placement, Classic Line Clear & 350ms Electric Arc Circuit Clear
  // =========================================================================
  function evaluateClears(board, checkCircuit = true) {
    const fullRows = [];
    const fullCols = [];

    for (let r = 0; r < state.gridRows; r++) {
      let full = true;
      for (let c = 0; c < state.gridCols; c++) {
        if (!board[r][c]) { full = false; break; }
      }
      if (full) fullRows.push(r);
    }

    for (let c = 0; c < state.gridCols; c++) {
      let full = true;
      for (let r = 0; r < state.gridRows; r++) {
        if (!board[r][c]) { full = false; break; }
      }
      if (full) fullCols.push(c);
    }

    const circuitMatch = checkCircuit ? findActiveCircuitMatch(board) : null;
    return { fullRows, fullCols, circuitMatch };
  }

  function igniteCircuitClear(circuitMatch, fullRows = [], fullCols = [], comboMult = 1, fromPostShift = false) {
    const rows = state.gridRows;
    const cols = state.gridCols;
    const boardCenterX = layout.boardX + layout.boardW * 0.5;
    const boardCenterY = layout.boardY + layout.boardH * 0.5;
    const { path: circuitPath, outputTerm } = circuitMatch;
    const clearFlags = new Uint8Array(rows * cols);

    for (let i = 0; i < fullRows.length; i++) {
      const r = fullRows[i];
      for (let c = 0; c < cols; c++) clearFlags[r * cols + c] = 1;
    }
    for (let i = 0; i < fullCols.length; i++) {
      const c = fullCols[i];
      for (let r = 0; r < rows; r++) clearFlags[r * cols + c] = 1;
    }

    let hitGoldenChip = false;
    let diodesTriggered = 0;
    for (let i = 0; i < circuitPath.length; i++) {
      const node = circuitPath[i];
      const cell = state.grid[node.r][node.c];
      clearFlags[node.r * cols + node.c] = 2;

      // Diode / Line Blaster sweep along entire horizontal row or vertical column!
      if (cell && cell.diodeDir) {
        diodesTriggered++;
        if (cell.diodeDir === 'h') {
          for (let cc = 0; cc < cols; cc++) {
            if (state.grid[node.r][cc] && clearFlags[node.r * cols + cc] < 2) {
              clearFlags[node.r * cols + cc] = 2;
            }
          }
          state.laserBeams.push({ type: 'h', index: node.r, life: 0, duration: 0.45 });
        } else {
          for (let rr = 0; rr < rows; rr++) {
            if (state.grid[rr][node.c] && clearFlags[rr * cols + node.c] < 2) {
              clearFlags[rr * cols + node.c] = 2;
            }
          }
          state.laserBeams.push({ type: 'v', index: node.c, life: 0, duration: 0.45 });
        }
        AudioFX.laserSweep();
      }

      if (cell && cell.isGoldenChip) {
        hitGoldenChip = true;
        clearFlags[node.r * cols + node.c] = 3;
        for (let d = 0; d < 4; d++) {
          const nr = node.r + DIRS[d][0];
          const nc = node.c + DIRS[d][1];
          if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && state.grid[nr][nc]) {
            if (clearFlags[nr * cols + nc] < 3) clearFlags[nr * cols + nc] = 3;
          }
        }
        spawnShockwave(
          layout.boardX + (node.c + 0.5) * layout.cellSize,
          layout.boardY + (node.r + 0.5) * layout.cellSize,
          layout.cellSize * 1.9,
          true,
          0.48
        );
      }
    }

    const hitGoldenTerminal = Boolean(outputTerm.isGolden);
    const isGoldenArc = hitGoldenChip || hitGoldenTerminal;

    // Color Surge check: >= 70% of blocks along the path share the same base color (min path length 3)
    let hitColorSurge = false;
    let surgeColor = null;
    if (circuitPath.length >= 3) {
      const colorCounts = new Map();
      let topName = '';
      let topCount = 0;
      let topColorObj = null;
      for (let i = 0; i < circuitPath.length; i++) {
        const cell = state.grid[circuitPath[i].r][circuitPath[i].c];
        if (cell && cell.color) {
          const nextCount = (colorCounts.get(cell.color.name) || 0) + 1;
          colorCounts.set(cell.color.name, nextCount);
          if (nextCount > topCount) {
            topCount = nextCount;
            topName = cell.color.name;
            topColorObj = cell.color;
          }
        }
      }
      if (topName && topCount / circuitPath.length >= 0.7) {
        hitColorSurge = true;
        surgeColor = topColorObj;
      }
    }

    computeEnergizedState(true);
    AudioFX.circuitZap();
    firePcbCircuitWave(state.inputTerm, circuitMatch.outputTerm, isGoldenArc);
    Haptics.circuitZap();
    if (isGoldenArc) state.boardPulseGold = 1;
    else state.boardPulseAccent = 1;
    triggerHitStop(isGoldenArc ? 0.04 : 0.032);
    triggerShake(0.28, isGoldenArc || hitColorSurge ? 4.2 : 3.2, 1, 0);

    state.lightningBolts.push({
      path: circuitPath.slice(),
      inputTerm: { ...state.inputTerm },
      outputTerm: { ...outputTerm },
      isGolden: isGoldenArc,
      surgeColor: hitColorSurge ? surgeColor : null,
      life: 0,
      holdDuration: CIRCUIT_ARC_DELAY,
      duration: CIRCUIT_ARC_DELAY + 0.38,
      cachedJagged: null,
      jitterTimer: 0,
    });

    // Crisp expanding ring on Circuit Clear (cheap stroke ring, ZERO shadowBlur)
    const midNode = circuitPath[Math.floor(circuitPath.length * 0.5)];
    spawnShockwave(
      midNode ? layout.boardX + (midNode.c + 0.5) * layout.cellSize : boardCenterX,
      midNode ? layout.boardY + (midNode.r + 0.5) * layout.cellSize : boardCenterY,
      layout.cellSize * (isGoldenArc ? 2.6 : 2.15),
      isGoldenArc,
      0.44
    );

    let expectedBonus = CIRCUIT_BONUS;
    if (hitGoldenChip) expectedBonus *= 2;
    if (hitGoldenTerminal) expectedBonus *= 2;

    const bannerText =
      hitGoldenChip && hitGoldenTerminal
        ? `+${expectedBonus} ${tr('superGolden')}`
        : hitGoldenChip
          ? `+${expectedBonus} ${tr('goldenChip')}`
          : hitGoldenTerminal
            ? `+${expectedBonus} ${tr('goldenTerminal')}`
            : `+${expectedBonus} ${tr('circuitClear')}`;

    spawnFloatingText(
      boardCenterX,
      boardCenterY,
      bannerText,
      isGoldenArc ? GOLD_BRIGHT : getActiveTheme().accent,
      21,
      true,
      isGoldenArc
    );

    state.pendingCircuitClear = {
      timer: 0,
      duration: CIRCUIT_ARC_DELAY,
      fullRows,
      fullCols,
      circuitPath,
      clearFlags,
      comboMult,
      hitGoldenChip,
      hitGoldenTerminal,
      hitColorSurge,
      surgeColor,
      diodesTriggered,
      fromPostShift,
    };
    syncVoltageAndStageUI(false);
  }

  function finalizeTurnAfterClear(skipPostTick = false) {
    syncLevelObjectivesUI();
    if (state.mode === 'levels' && areAllLevelObjectivesMet()) {
      computeEnergizedState();
      openLevelCompleteOverlay();
      return;
    }

    // Tick Overheating countdowns, Overload x2, and Shifting Sockets once per turn (skip on chained post-shift clear!)
    let didShift = false;
    if (!skipPostTick) {
      didShift = tickPostMoveObstacles();
    }
    computeEnergizedState(true);
    syncLevelObjectivesUI();

    // If Shifting Socket slid onto an already-energized block, immediately ignite the completed Circuit BEFORE Lose/Move-Limit checks!
    if (didShift && !state.pendingCircuitClear && !tutorial.active) {
      const postShiftMatch = findActiveCircuitMatch(state.grid);
      if (postShiftMatch) {
        state.combo = Math.max(1, state.combo + 1);
        if (state.combo > state.maxComboThisRun) state.maxComboThisRun = state.combo;
        if (state.combo > (profile.maxComboEver || 0)) profile.maxComboEver = state.combo;
        const shiftComboMult = Math.max(1, state.combo);
        if (shiftComboMult >= 2) spawnComboBadge(shiftComboMult, 'STREAK');
        igniteCircuitClear(postShiftMatch, [], [], shiftComboMult, true);
        return;
      }
    }

    if (state.mode === 'levels' && areAllLevelObjectivesMet()) {
      openLevelCompleteOverlay();
      return;
    }

    if (state.tray[0] === null && state.tray[1] === null && state.tray[2] === null) {
      spawnTray(false);
    }

    const { anyCanFit, remaining } = refreshTrayFitStates();
    syncVoltageAndStageUI(false);

    if (state.mode === 'levels') {
      if (state.levelMovesLeft <= 0) {
        state.queuedHintTap = false;
        openLevelFailedOverlay('outOfMoves');
      } else if (remaining > 0 && !anyCanFit) {
        state.queuedHintTap = false;
        openLevelFailedOverlay('moves');
      } else {
        saveActiveRun();
        if (state.queuedHintTap) {
          state.queuedHintTap = false;
          triggerSmartHint();
        }
      }
      return;
    }

    if (remaining > 0 && !anyCanFit) {
      state.queuedHintTap = false;
      if (state.mode === 'zen') {
        performZenAutoRelief();
        saveActiveRun();
      } else {
        triggerGameOver('moves');
      }
      return;
    }

    saveActiveRun();
    if (state.queuedHintTap) {
      state.queuedHintTap = false;
      triggerSmartHint();
    }
  }

  function resolvePendingCircuitClear() {
    const pending = state.pendingCircuitClear;
    if (!pending) return;
    state.pendingCircuitClear = null;

    const rows = state.gridRows;
    const cols = state.gridCols;
    const {
      fullRows,
      fullCols,
      circuitPath,
      clearFlags,
      comboMult,
      hitGoldenChip,
      hitGoldenTerminal,
      hitColorSurge,
      surgeColor,
      diodesTriggered,
    } = pending;
    const totalLines = fullRows.length + fullCols.length;
    const boardCenterX = layout.boardX + layout.boardW * 0.5;
    const boardCenterY = layout.boardY + layout.boardH * 0.5;

    for (let i = 0; i < fullRows.length; i++) {
      spawnLineFlash('row', fullRows[i], 0.34);
    }
    for (let i = 0; i < fullCols.length; i++) {
      spawnLineFlash('col', fullCols[i], 0.34);
    }
    if (fullRows.length > 0 || fullCols.length > 0) {
      firePcbLineSignals(fullRows, fullCols, comboMult);
    }

    let crackedAnyFuse = false;
    let fuseBonusTotal = 0;
    let overheatBonusTotal = 0;

    for (let idx = 0; idx < rows * cols; idx++) {
      const flag = clearFlags[idx];
      if (!flag) continue;
      const r = (idx / cols) | 0;
      const c = idx % cols;
      if (state.grid[r][c]) {
        const isCircuit = flag >= 2;
        const isGold = flag === 3 || hitGoldenChip || hitGoldenTerminal;
        const res = hitCellForClear(r, c, {
          isCircuit,
          isGold,
          duration: isCircuit ? 0.32 : 0.24,
          particleCount: isCircuit ? 4 : 3,
          bypassFuse: false,
        });
        if (res.cracked) crackedAnyFuse = true;
        fuseBonusTotal += res.fuseBonus;
        overheatBonusTotal += res.overheatBonus;
        if (state.mode === 'levels') {
          if (res.fuseBroken) state.levelProgress.fusesBroken++;
          if (res.overheatDefused) state.levelProgress.overheatsDefused++;
        }
      }
    }

    let circuitBonus = CIRCUIT_BONUS;
    if (hitGoldenChip) circuitBonus *= 2;
    if (hitGoldenTerminal) circuitBonus *= 2;

    const diodeBonus = (diodesTriggered || 0) * DIODE_BLAST_BONUS;
    let clearScore = circuitBonus + circuitPath.length * POINTS_PER_CELL + fuseBonusTotal + overheatBonusTotal + diodeBonus;

    if (overheatBonusTotal > 0) {
      spawnFloatingText(boardCenterX, boardCenterY - layout.cellSize * 1.5, tr('defusedBonus'), '#6ee7b7', 16, true, false);
    } else if (crackedAnyFuse) {
      AudioFX.fuseCrack();
      spawnFloatingText(boardCenterX, boardCenterY - layout.cellSize * 0.75, tr('fuseCracked'), GOLD_BRIGHT, 16, false, false);
    } else if (fuseBonusTotal > 0) {
      spawnFloatingText(boardCenterX, boardCenterY - layout.cellSize * 0.75, `${tr('fuseBonus')}`, GOLD_BRIGHT, 16, true, true);
    }

    if (diodesTriggered > 0) {
      spawnFloatingText(
        boardCenterX,
        boardCenterY + layout.cellSize * 0.3,
        `${tr('diodeBlast')} +${diodeBonus}`,
        getActiveTheme().accentBright,
        18,
        true,
        false
      );
    }

    if (hitColorSurge) {
      clearScore += COLOR_SURGE_BONUS;
      spawnFloatingText(
        boardCenterX,
        boardCenterY + layout.cellSize * 0.65,
        tr('colorSurge'),
        surgeColor ? surgeColor.light : GOLD_BRIGHT,
        19,
        true,
        false
      );
    }
    if (totalLines > 0) {
      if (totalLines >= 3) {
        profile.tripleClearsCount = (profile.tripleClearsCount || 0) + 1;
      }
      const extraMulti = totalLines >= 2 ? (totalLines - 1) * MULTI_CLEAR_BONUS : 0;
      const lineBonus = totalLines * POINTS_PER_LINE * comboMult + extraMulti;
      clearScore += lineBonus;
      const callout = getMultiClearCallout(fullRows.length, fullCols.length);
      spawnFloatingText(
        boardCenterX,
        boardCenterY - layout.cellSize * 1.25,
        callout ? `${callout} +${lineBonus}` : `${tr('lineClear')} +${lineBonus}`,
        '#fde68a',
        18,
        totalLines >= 2,
        false
      );
    }

    if (state.mode === 'rush') {
      const circuitSec = RUSH_CIRCUIT_BONUS_SEC + (hitGoldenChip ? RUSH_GOLD_CIRCUIT_EXTRA_SEC : 0);
      const lineSec = totalLines === 0 ? 0 : totalLines === 1 ? RUSH_LINE_SINGLE_BONUS : 3 + (totalLines - 2);
      const bonusSec = circuitSec + lineSec;
      const gained = addRushTime(bonusSec);
      if (gained > 0.05) {
        spawnScorePopup(
          boardCenterX,
          layout.boardY + layout.cellSize * 0.9,
          `+${formatRushBonusSec(bonusSec)}s`,
          hitGoldenChip ? GOLD_BRIGHT : '#6ee7b7'
        );
      }
    }

    // Overload Frenzy x2 check: 2 consecutive Circuit Clears within 4 moves!
    if (state.runCircuits >= 1 && state.movesSinceLastCircuit <= 4) {
      state.overloadMoves = OVERLOAD_DURATION;
      state.overloadJustTriggered = true;
      state.runOverloads++;
      if (state.runOverloads > (profile.bestRunOverloads || 0)) {
        profile.bestRunOverloads = state.runOverloads;
      }
      AudioFX.overloadStart();
      Haptics.overload();
      triggerHitStop(0.036);
      triggerShake(0.24, 3.6, 0, 1);
      spawnFloatingText(
        boardCenterX,
        layout.boardY + layout.cellSize * 0.75,
        tr('overloadBanner'),
        GOLD_BRIGHT,
        22,
        true,
        true
      );
    }
    state.movesSinceLastCircuit = 0;

    if (tutorial.active) {
      state.stageProgress = Math.min(getCircuitsNeededForStage(state.stage), state.stageProgress + 1);
      AudioFX.circuitBurst(1);
      Haptics.circuitBurst();
      triggerHitStop(0.038);
      triggerShake(0.24, 3.6, 0, 0);
      const scoreBeforeCircuit = state.score;
    addScore(clearScore);
    state.runCircuitScore += Math.max(0, state.score - scoreBeforeCircuit);
      syncVoltageAndStageUI(false);
      computeEnergizedState();
      onTutorialStepComplete(1.1);
      return;
    }

    state.runCircuits++;
    profile.totalCircuits++;
    if (state.runCircuits > profile.bestRunCircuits) profile.bestRunCircuits = state.runCircuits;
    if (!profile.firstCircuitDone) profile.firstCircuitDone = true;
    if (hitGoldenChip) {
      state.runGoldenChips++;
      profile.goldenChipsCleared = (profile.goldenChipsCleared || 0) + 1;
      if (state.runGoldenChips > (profile.bestRunGoldenChips || 0)) {
        profile.bestRunGoldenChips = state.runGoldenChips;
      }
    }

    if (state.mode === 'levels') {
      state.levelProgress.circuits++;
      state.levelProgress.lines += totalLines;
      if (totalLines >= 2) state.levelProgress.crossClears++;
      if (hitGoldenChip) state.levelProgress.goldenChips++;
      if (diodesTriggered > 0) state.levelProgress.diodes += diodesTriggered;
    }

    // Decoupled progressive Voltage bar -> Stage Up & Stackable EMP (+1 up to MAX_EMP=3)
    state.stageProgress++;
    const needed = getCircuitsNeededForStage(state.stage);
    let leveledUp = false;

    if (state.stageProgress >= needed) {
      state.stageProgress = 0;
      state.stage++;
      leveledUp = true;
      if (state.stage > profile.maxStageReached) profile.maxStageReached = state.stage;

      AudioFX.stageUp();
      spawnFloatingText(
        boardCenterX,
        boardCenterY + layout.cellSize * 1.15,
        `${tr('stageUp')} ${tr('lvl')} ${state.stage}`,
        GOLD_BRIGHT,
        19,
        true,
        true
      );

      if (state.empCharges < MAX_EMP) {
        state.empCharges++;
        spawnFloatingText(
          boardCenterX,
          layout.boardY + layout.cellSize * 0.45,
          tr('empEarned'),
          getActiveTheme().accentBright,
          17,
          true,
          false
        );
      } else {
        clearScore += MAX_EMP_BONUS;
        spawnFloatingText(
          boardCenterX,
          layout.boardY + layout.cellSize * 0.45,
          tr('maxEmpBonus'),
          GOLD_BRIGHT,
          18,
          true,
          true
        );
      }

      // Award +1 Rotate Token every 2 Stage-Ups (Stages 3, 5, 7...), capped at MAX_ROTATE_TOKENS=3
      if (state.stage % 2 === 1 && state.rotateTokens < MAX_ROTATE_TOKENS) {
        state.rotateTokens++;
        spawnFloatingText(
          boardCenterX,
          layout.boardY + layout.cellSize * 0.95,
          tr('rotateEarned'),
          getActiveTheme().accentBright,
          16,
          true,
          false
        );
      }
    }

    checkAndUnlockBadges();
    saveProfile();
    syncVoltageAndStageUI(leveledUp);

    if (hitGoldenChip || hitGoldenTerminal) {
      AudioFX.goldenSpark(state.combo);
      state.boardPulseGold = 1;
    } else if (hitColorSurge) {
      AudioFX.colorSurge(state.combo);
      state.boardPulseAccent = 1;
    } else {
      AudioFX.circuitBurst(state.combo);
      state.boardPulseAccent = 1;
    }
    Haptics.circuitBurst();
    triggerHitStop(hitGoldenChip || hitGoldenTerminal ? 0.045 : 0.036);
    triggerShake(0.26, hitGoldenChip || hitGoldenTerminal ? 4.8 : 3.8, 0, 0);

    const scoreBeforeCircuit = state.score;
    addScore(clearScore);
    state.runCircuitScore += Math.max(0, state.score - scoreBeforeCircuit);

    // Daily Circuit Mode goal: Complete 1 Circuit Clear!
    if (state.mode === 'daily') {
      computeEnergizedState();
      openDailyCompleteOverlay();
      return;
    }

    // Adventure / Levels Mode: Immediately celebrate win if all level objectives are met!
    if (state.mode === 'levels' && areAllLevelObjectivesMet()) {
      computeEnergizedState();
      syncLevelObjectivesUI();
      openLevelCompleteOverlay();
      return;
    }

    spawnDynamicTerminals();
    finalizeTurnAfterClear(Boolean(pending.fromPostShift));
  }

  function placePiece(slotIndex, startRow, startCol) {
    const piece = slotIndex === 'hold' ? state.holdPiece : state.tray[slotIndex];
    if (!piece || !canPlace(piece.shape, startRow, startCol, state.grid)) return false;

    // During FTUE Steps 1, 2, 3, guide placement cleanly into the highlighted target gap; Step 4 uses Hold only
    if (tutorial.active) {
      if (tutorial.step === 4 || tutorial.step === 5) return false;
      if (tutorial.step === 1 || tutorial.step === 2 || tutorial.step === 3) {
        if (startRow !== tutorial.targetRow || startCol !== tutorial.targetCol) {
          return false;
        }
      }
    }

    captureUndoSnapshot();
    state.activeHint = null;
    state.movesThisRun++;
    state.movesSinceLastCircuit++;
    if (state.mode === 'levels') {
      state.levelMovesLeft = Math.max(0, state.levelMovesLeft - 1);
      syncLevelObjectivesUI();
    }
    syncDailyMovesUI();

    let placedCorePos = null;
    const placedDynamicCells = [];
    for (let r = 0; r < piece.rows; r++) {
      for (let c = 0; c < piece.cols; c++) {
        if (piece.shape[r][c]) {
          const isGoldenChip = Boolean(
            piece.goldenChip && piece.goldenChip.r === r && piece.goldenChip.c === c
          );
          const diodeDir =
            piece.diode && piece.diode.r === r && piece.diode.c === c ? piece.diode.dir : null;
          if (piece.chargedCore && piece.chargedCore.r === r && piece.chargedCore.c === c) {
            placedCorePos = { r: startRow + r, c: startCol + c };
          }
          placedDynamicCells.push({ r: startRow + r, c: startCol + c });
          state.grid[startRow + r][startCol + c] = {
            color: piece.color,
            scale: 1,
            settleT: 0, // 120ms tactile squash-and-stretch settle bounce
            energized: false,
            isGoldenChip,
            fuseHp: 0,
            isInsulator: false,
            overheatTurns: 0,
            diodeDir,
          };
        }
      }
    }
    triggerDynamicDropEffects(placedDynamicCells);

    if (slotIndex === 'hold') {
      state.holdPiece = null;
    } else {
      state.tray[slotIndex] = null;
    }
    state.holdSwappedThisTurn = false;
    AudioFX.place();
    Haptics.place();

    addScore(piece.cellCount * POINTS_PER_CELL);

    // Charged Core placement effect: immediately cracks/damages all 4 orthogonally adjacent Locked/Fuse tiles!
    if (placedCorePos) {
      let zappedAny = false;
      let coreBonus = 0;
      for (let d = 0; d < 4; d++) {
        const nr = placedCorePos.r + DIRS[d][0];
        const nc = placedCorePos.c + DIRS[d][1];
        if (nr >= 0 && nr < state.gridRows && nc >= 0 && nc < state.gridCols) {
          const neighbor = state.grid[nr][nc];
          if (neighbor && neighbor.fuseHp > 0) {
            const res = hitCellForClear(nr, nc, {
              isCircuit: true,
              isGold: false,
              duration: 0.28,
              particleCount: 4,
              bypassFuse: false,
            });
            zappedAny = true;
            coreBonus += res.fuseBonus;
            if (state.mode === 'levels' && res.fuseBroken) {
              state.levelProgress.fusesBroken++;
            }
          }
        }
      }
      if (zappedAny) {
        AudioFX.chargedZap();
        Haptics.tap();
        const cx = layout.boardX + (placedCorePos.c + 0.5) * layout.cellSize;
        const cy = layout.boardY + (placedCorePos.r + 0.5) * layout.cellSize;
        if (coreBonus > 0) addScore(coreBonus);
        spawnFloatingText(cx, cy - 16, tr('coreZap'), '#38bdf8', 17, true, false);
        spawnShockwave(cx, cy, layout.cellSize * 1.45, false, 0.34);
      }
    }

    const rows = state.gridRows;
    const cols = state.gridCols;
    const { fullRows, fullCols, circuitMatch } = evaluateClears(state.grid, true);

    const totalLines = fullRows.length + fullCols.length;
    const hasCircuit = circuitMatch !== null;

    if (totalLines > 0 || hasCircuit) {
      state.combo++;
      if (state.combo > state.maxComboThisRun) state.maxComboThisRun = state.combo;
      if (state.combo > (profile.maxComboEver || 0)) {
        profile.maxComboEver = state.combo;
        checkAndUnlockBadges();
        saveProfile();
      }
      syncComboBadgeUI(true);
    } else {
      state.combo = 0;
      syncComboBadgeUI(false);
    }

    const clearsThisTurn = totalLines + (hasCircuit ? 1 : 0);
    const comboMult = Math.max(1, state.combo, clearsThisTurn);

    const boardCenterX = layout.boardX + layout.boardW * 0.5;
    const boardCenterY = layout.boardY + layout.boardH * 0.5;

    if (comboMult >= 2) {
      spawnComboBadge(comboMult, state.combo >= 2 ? 'STREAK' : 'MULTI');
    }

    if (hasCircuit) {
      igniteCircuitClear(circuitMatch, fullRows, fullCols, comboMult, false);
      return true;
    }

    if (totalLines > 0) {
      const clearFlags = new Uint8Array(rows * cols);
      for (let i = 0; i < fullRows.length; i++) {
        const r = fullRows[i];
        for (let c = 0; c < cols; c++) clearFlags[r * cols + c] = 1;
        spawnLineFlash('row', r, 0.32);
      }
      for (let i = 0; i < fullCols.length; i++) {
        const c = fullCols[i];
        for (let r = 0; r < rows; r++) clearFlags[r * cols + c] = 1;
        spawnLineFlash('col', c, 0.32);
      }
      firePcbLineSignals(fullRows, fullCols, comboMult);

      let sumX = 0;
      let sumY = 0;
      let clearedCount = 0;
      let crackedAnyFuse = false;
      let fuseBonusTotal = 0;
      let overheatBonusTotal = 0;

      for (let idx = 0; idx < rows * cols; idx++) {
        if (!clearFlags[idx]) continue;
        const r = (idx / cols) | 0;
        const c = idx % cols;
        if (state.grid[r][c]) {
          const cx = layout.boardX + (c + 0.5) * layout.cellSize;
          const cy = layout.boardY + (r + 0.5) * layout.cellSize;
          sumX += cx;
          sumY += cy;
          clearedCount++;

          const res = hitCellForClear(r, c, {
            isCircuit: false,
            isGold: false,
            duration: 0.25,
            particleCount: totalLines > 1 ? 3 : 4,
            bypassFuse: false,
          });
          if (res.cracked) crackedAnyFuse = true;
          fuseBonusTotal += res.fuseBonus;
          overheatBonusTotal += res.overheatBonus;
          if (state.mode === 'levels') {
            if (res.fuseBroken) state.levelProgress.fusesBroken++;
            if (res.overheatDefused) state.levelProgress.overheatsDefused++;
          }
        }
      }

      if (state.mode === 'levels') {
        state.levelProgress.lines += totalLines;
        if (totalLines >= 2) state.levelProgress.crossClears++;
      }

      if (totalLines >= 3) {
        profile.tripleClearsCount = (profile.tripleClearsCount || 0) + 1;
        checkAndUnlockBadges();
        saveProfile();
      }

      // Simultaneous Multi-Clear / Cross Clear bonus (+100 per extra simultaneous line)
      const extraMultiBonus = totalLines >= 2 ? (totalLines - 1) * MULTI_CLEAR_BONUS : 0;
      const lineScore = totalLines * POINTS_PER_LINE * comboMult + extraMultiBonus + fuseBonusTotal + overheatBonusTotal;
      addScore(lineScore);
      AudioFX.lineClear(state.combo, totalLines);
      if (crackedAnyFuse) AudioFX.fuseCrack();
      Haptics.lineClear(Math.max(comboMult, totalLines));
      // Hit-stop & directional micro-shake ONLY on major clears (Cross/Multi-Clear 2+ lines)
      if (totalLines >= 2) {
        const dirX = fullRows.length >= fullCols.length ? 1 : 0.3;
        const dirY = fullCols.length >= fullRows.length ? 1 : 0.3;
        triggerHitStop(totalLines >= 3 ? 0.04 : 0.032);
        triggerShake(0.24, Math.min(4.6, 2.2 + totalLines * 0.8), dirX, dirY);
      }

      const popX = clearedCount > 0 ? sumX / clearedCount : boardCenterX;
      const popY = clearedCount > 0 ? sumY / clearedCount : boardCenterY;
      const multiCallout = getMultiClearCallout(fullRows.length, fullCols.length);
      if (multiCallout) {
        queueEventBanner(multiCallout, getActiveTheme().accentBright, 2);
        spawnScorePopup(popX, popY, `+${lineScore}`, '#fde68a');
      } else {
        spawnScorePopup(popX, popY, `+${lineScore}`, comboMult >= 2 ? '#fde68a' : '#ffffff');
      }

      // Rush fair time bonus on line clears (+1.5s single, +3s double, +4s triple..., capped at selected start duration)
      if (state.mode === 'rush') {
        const lineSec = totalLines === 1 ? RUSH_LINE_SINGLE_BONUS : 3 + (totalLines - 2);
        const gained = addRushTime(lineSec);
        if (gained > 0.05) {
          spawnScorePopup(popX, popY - 22, `+${formatRushBonusSec(lineSec)}s`, '#6ee7b7');
        }
      }

      if (overheatBonusTotal > 0) {
        queueEventBanner(tr('defusedBonus'), '#6ee7b7', 1);
      } else if (crackedAnyFuse) {
        queueEventBanner(tr('fuseCracked'), GOLD_BRIGHT, 1);
      } else if (fuseBonusTotal > 0) {
        spawnScorePopup(popX, popY - 18, `+${fuseBonusTotal}`, GOLD_BRIGHT);
      }
      if (tutorial.active) {
        computeEnergizedState(true);
        onTutorialStepComplete(0.85);
        return true;
      }
    }

    finalizeTurnAfterClear();
    return true;
  }

  // =========================================================================
  // Visual Effects Helpers (Upgraded Particles & 2-Tier Anti-Overlap Notices)
  // =========================================================================
  function triggerHitStop(durationSec = 0.036) {
    if (profile.settings.reducedMotion) return;
    state.hitStopTimer = Math.max(state.hitStopTimer, Math.min(0.048, durationSec));
  }

  function triggerShake(duration, magnitude, dirX = 0, dirY = 0) {
    if (!profile.settings.shake || profile.settings.reducedMotion || isPerfGraphics()) return;
    const clampedMag = Math.min(5.0, Math.max(0, magnitude));
    if (clampedMag >= state.shakeMagnitude || state.shakeTime <= 0) {
      state.shakeDuration = duration;
      state.shakeTime = duration;
      state.shakeMagnitude = clampedMag;
      state.shakeDirX = dirX;
      state.shakeDirY = dirY;
    }
  }

  function spawnBlockShatterParticles(x, y, jewelColor, count, includeAccentSpark = false, isGold = false) {
    const perf = isPerfGraphics();
    const actualCount = perf ? Math.max(1, Math.round(count * 0.25)) : count;
    for (let i = 0; i < actualCount; i++) {
      const p = acquireParticle();
      const angle = (Math.PI * 2 * i) / actualCount + (Math.random() - 0.5) * 0.65;
      const isStreak = !perf && i % 2 === 1;
      const speed = isStreak ? 135 + Math.random() * 190 : 75 + Math.random() * 155;
      const sparkType = perf
        ? 'perf'
        : includeAccentSpark && i === 0
          ? (isGold ? 'gold' : 'accent')
          : isStreak
            ? 'streak'
            : 'rounded';
      const color = isGold
        ? i % 2 === 0 ? GOLD_BRIGHT : GOLD_PRIMARY
        : i % 3 === 0 ? jewelColor.light : jewelColor.base;

      p.x = x + (Math.random() - 0.5) * layout.cellSize * 0.32;
      p.y = y + (Math.random() - 0.5) * layout.cellSize * 0.32;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - (isStreak ? 25 : 42);
      p.size = perf ? 4.4 + Math.random() * 2.4 : sparkType === 'streak' ? 9 + Math.random() * 6 : sparkType === 'rounded' ? 4.8 + Math.random() * 4.2 : 3.6 + Math.random() * 2.4;
      p.color = color;
      p.sparkType = sparkType;
      p.rot = perf ? 0 : Math.random() * Math.PI * 2;
      p.vrot = perf ? 0 : (Math.random() - 0.5) * 11;
      p.life = 0;
      p.duration = perf ? 0.26 + Math.random() * 0.12 : isStreak ? 0.28 + Math.random() * 0.16 : 0.36 + Math.random() * 0.22;
      p.gravity = isStreak ? 220 : 340;
    }
  }

  function spawnGoldenSparkBurst(x, y, count) {
    const perf = isPerfGraphics();
    const actualCount = perf ? Math.max(2, Math.round(count * 0.25)) : count;
    for (let i = 0; i < actualCount; i++) {
      const p = acquireParticle();
      const angle = (Math.PI * 2 * i) / actualCount + (Math.random() - 0.5) * 0.4;
      const speed = 75 + Math.random() * 140;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed - 40;
      p.size = perf ? 4.8 + Math.random() * 2.2 : i % 2 === 0 ? 3.5 + Math.random() * 2.5 : 10 + Math.random() * 5;
      p.color = GOLD_BRIGHT;
      p.sparkType = perf ? 'perf' : i % 2 === 0 ? 'gold' : 'streak';
      p.rot = 0;
      p.vrot = 0;
      p.life = 0;
      p.duration = perf ? 0.28 + Math.random() * 0.12 : 0.4 + Math.random() * 0.22;
      p.gravity = 210;
    }
  }

  // Tier 1: Minimal Crisp Floating Score Numbers (+100, +250, +4s) using pre-allocated zero-GC pool
  function spawnScorePopup(x, y, text, color = '#ffffff') {
    let px = Math.max(54, Math.min(layout.width - 54, x));
    let py = y;
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      const existing = floatingTextPool[i];
      if (!existing.active) continue;
      if (existing.life < 0.28 && Math.abs(existing.x - px) < 38 && Math.abs(existing.y - py) < 24) {
        const dir = i % 2 === 0 ? 1 : -1;
        px = Math.max(54, Math.min(layout.width - 54, px + dir * (28 + (i % 3) * 12)));
        py -= 10;
      }
    }
    const slot = acquireFloatingText();
    slot.x = px;
    slot.y = py;
    slot.text = text;
    slot.color = color;
    slot.fontSize = 17;
    slot.life = 0;
    slot.duration = 0.68;
  }

  // Tier 2: Single Queued / Priority-Merged Event Banner Pill (Top-Center of Board)
  function queueEventBanner(text, accentColor, priority = 1) {
    const clean = String(text || '').trim();
    if (!clean) return;
    const accent = accentColor || getActiveTheme().accentBright;

    // Merge concise simultaneous events into one sleek pill instead of overlapping!
    if (state.eventBanner && state.eventBanner.life < 0.26) {
      if (state.eventBanner.text === clean || state.eventBanner.text.includes(clean)) return;
      const merged = `${state.eventBanner.text} · ${clean}`;
      if (merged.length <= 36) {
        state.eventBanner.text = merged;
        if (priority >= state.eventBanner.priority) {
          state.eventBanner.accentColor = accent;
          state.eventBanner.priority = priority;
        }
        state.eventBanner.duration = Math.max(state.eventBanner.duration, 0.95);
        return;
      }
    }

    if (!state.eventBanner) {
      state.eventBanner = {
        text: clean,
        accentColor: accent,
        priority,
        life: 0,
        duration: 0.88,
      };
      return;
    }

    // Dedupe and cap queue length at 3 so callouts stay snappy
    for (let i = 0; i < state.eventQueue.length; i++) {
      if (state.eventQueue[i].text === clean) return;
    }
    if (state.eventQueue.length >= 3) {
      if (priority > state.eventQueue[state.eventQueue.length - 1].priority) {
        state.eventQueue[state.eventQueue.length - 1] = { text: clean, accentColor: accent, priority, duration: 0.85 };
      }
      return;
    }
    state.eventQueue.push({ text: clean, accentColor: accent, priority, duration: 0.85 });
    state.eventQueue.sort((a, b) => b.priority - a.priority);
  }

  // Smart 2-tier router for all existing callouts: numeric popups -> Tier 1, titles -> Tier 2 Pill
  function spawnFloatingText(x, y, text, color, fontSize = 18, glow = false, isGoldGlow = false) {
    const str = String(text || '').trim();
    if (!str) return;
    // Pure numeric / timer popup (e.g., "+100", "+250", "+10s") -> Tier 1
    if (/^\+\d+[a-z]?$/i.test(str)) {
      spawnScorePopup(x, y, str, color || '#ffffff');
      return;
    }
    // Leading "+250 CIRCUIT CLEAR!" or trailing "EMP BLAST! +150" -> split cleanly into Tier 1 + Tier 2!
    const leadNum = str.match(/^(\+\d+)\s+(.+)$/);
    if (leadNum) {
      spawnScorePopup(x, y, leadNum[1], isGoldGlow ? GOLD_BRIGHT : (color || '#ffffff'));
      queueEventBanner(leadNum[2], isGoldGlow ? GOLD_PRIMARY : (color || getActiveTheme().accentBright), glow ? 2 : 1);
      return;
    }
    const trailNum = str.match(/^(.+?)\s+(\+\d+)$/);
    if (trailNum) {
      spawnScorePopup(x, y, trailNum[2], isGoldGlow ? GOLD_BRIGHT : '#fde68a');
      queueEventBanner(trailNum[1], isGoldGlow ? GOLD_PRIMARY : (color || getActiveTheme().accentBright), glow ? 2 : 1);
      return;
    }
    queueEventBanner(str, isGoldGlow ? GOLD_PRIMARY : (color || getActiveTheme().accentBright), glow ? 2 : 1);
  }

  function spawnComboBadge() {
    // Combo streak is now cleanly shown in the dedicated dynamic-heat HUD badge (#comboHudBadge)
    syncComboBadgeUI(true);
  }

  // =========================================================================
  // Responsive Dynamic Layout (Square Cells Centered for Any gridRows x gridCols)
  // =========================================================================
  function computeLayout(forceRebuild = false) {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, rect.width);
    const h = Math.max(240, rect.height);
    const dpr = getEffectiveDpr();

    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);
    const sizeChanged =
      forceRebuild ||
      canvas.width !== targetW ||
      canvas.height !== targetH ||
      layout.width !== w ||
      layout.height !== h ||
      layout.dpr !== dpr ||
      layout.cachedRows !== state.gridRows ||
      layout.cachedCols !== state.gridCols;

    if (!sizeChanged && cache.staticScene) return;

    // Gracefully cancel any in-flight drag if the viewport/orientation changes mid-drag
    if (state.drag) cancelActiveDrag(false);

    canvas.width = targetW;
    canvas.height = targetH;

    layout.width = w;
    layout.height = h;
    layout.dpr = dpr;
    layout.cachedRows = state.gridRows;
    layout.cachedCols = state.gridCols;

    const isTabletLandscape = w >= 740 && w > h * 1.18;
    const isTabletPortrait = !isTabletLandscape && w >= 600 && h >= 740;
    const isMiniPool = state.gridCols <= 5 && state.gridRows <= 5;
    const previewDiv = isMiniPool ? 3.15 : 3.55;
    layout.isSideTray = isTabletLandscape;

    if (isTabletLandscape) {
      // Tablet / Wide Landscape (e.g., Samsung Galaxy Tab S9 FE+): Balanced large board + generous right-side 4-card tray
      const vPad = Math.max(12, Math.min(24, h * 0.028));
      const hPad = Math.max(18, Math.min(36, w * 0.03));
      const sideGap = Math.max(20, Math.min(38, w * 0.03));
      const sideTrayW = Math.max(164, Math.min(248, Math.floor(w * 0.235)));

      const availBoardW = w - hPad * 2 - sideGap - sideTrayW;
      const availBoardH = h - vPad * 2;
      const maxCellByW = availBoardW / (state.gridCols + 1.8);
      const maxCellByH = availBoardH / (state.gridRows + 1.65);
      const cellSize = Math.max(20, Math.min(76, Math.floor(Math.min(maxCellByW, maxCellByH))));

      const boardW = cellSize * state.gridCols;
      const boardH = cellSize * state.gridRows;
      const boardPad = Math.max(7, Math.round(cellSize * 0.18));
      const termRadius = Math.max(8, Math.min(17, cellSize * 0.26));
      const termClearance = Math.ceil(boardPad + termRadius * 1.45);

      const groupW = boardW + termClearance * 2 + sideGap + sideTrayW;
      const groupStartX = Math.max(hPad, Math.floor((w - groupW) * 0.5));

      layout.cellSize = cellSize;
      layout.boardW = boardW;
      layout.boardH = boardH;
      layout.boardPad = boardPad;
      layout.termRadius = termRadius;
      layout.boardX = groupStartX + termClearance;
      layout.boardY = Math.max(vPad + termClearance, Math.floor((h - boardH) * 0.5));

      layout.trayW = sideTrayW;
      layout.trayH = Math.min(h - vPad * 2, Math.max(boardH + boardPad * 2 + 12, Math.floor(h * 0.78)));
      layout.trayX = layout.boardX + boardW + termClearance + sideGap;
      layout.trayY = Math.max(vPad, Math.floor((h - layout.trayH) * 0.5));

      // Split vertical side tray cleanly: top 3 piece slots (75%) + bottom Hold buffer slot (25%)
      const holdPad = 6;
      const holdH = Math.max(88, Math.floor(layout.trayH * 0.25));
      const slotsAreaH = layout.trayH - holdH - holdPad;
      const slotH = slotsAreaH / TRAY_SLOTS;

      layout.slotRects = [];
      for (let i = 0; i < TRAY_SLOTS; i++) {
        layout.slotRects.push({
          x: layout.trayX,
          y: layout.trayY + i * slotH,
          w: layout.trayW,
          h: slotH,
          cx: layout.trayX + layout.trayW * 0.5,
          cy: layout.trayY + (i + 0.5) * slotH,
        });
      }

      layout.holdRect = {
        x: layout.trayX + holdPad,
        y: layout.trayY + slotsAreaH + 2,
        w: layout.trayW - holdPad * 2,
        h: holdH - holdPad + 2,
        cx: layout.trayX + layout.trayW * 0.5,
        cy: layout.trayY + slotsAreaH + 2 + (holdH - holdPad + 2) * 0.5 + 5,
      };

      const maxPreviewCellW = (layout.trayW - 26) / previewDiv;
      const maxPreviewCellH = (Math.min(slotH, layout.holdRect.h) - 22) / previewDiv;
      layout.trayCellSize = Math.max(14, Math.min(cellSize * 0.56, Math.min(maxPreviewCellW, maxPreviewCellH)));
    } else {
      const isMobileDocked = Boolean(mobileToolDockEl && mobileToolDockEl.classList.contains('is-active'));
      const topGap = isTabletPortrait
        ? Math.max(12, Math.min(26, h * 0.024))
        : Math.max(6, Math.min(18, h * 0.022));
      const bottomGap = isMobileDocked
        ? Math.max(4, Math.min(12, h * 0.014))
        : isTabletPortrait
          ? Math.max(14, Math.min(28, h * 0.026))
          : Math.max(8, Math.min(18, h * 0.022));
      const midGap = isTabletPortrait
        ? Math.max(18, Math.min(34, h * 0.032))
        : Math.max(9, Math.min(22, h * 0.026));

      const trayRatio = isTabletPortrait ? 0.175 : h < 420 ? 0.25 : h < 530 ? 0.22 : 0.21;
      const trayH = isTabletPortrait
        ? Math.max(150, Math.min(198, Math.floor(h * trayRatio)))
        : Math.max(66, Math.min(148, Math.floor(h * trayRatio)));

      const availBoardH = h - topGap - bottomGap - midGap - trayH;
      const sidePad = Math.max(12, Math.min(28, w * 0.035));
      const availBoardW = w - sidePad * 2;

      // Square cells sized cleanly for ANY gridCols x gridRows with 4-edge terminal clearance
      const maxCellByW = availBoardW / (state.gridCols + 1.75);
      const maxCellByH = availBoardH / (state.gridRows + 1.55);
      const cellSize = Math.max(16, Math.min(isTabletPortrait ? 78 : 72, Math.floor(Math.min(maxCellByW, maxCellByH))));

      const boardW = cellSize * state.gridCols;
      const boardH = cellSize * state.gridRows;
      const boardPad = Math.max(6, Math.round(cellSize * 0.18));
      const termRadius = Math.max(7, Math.min(17, cellSize * 0.26));
      const termClearance = Math.ceil(boardPad + termRadius * 1.45);

      const totalContentH = boardH + termClearance * 2 + midGap + trayH;
      const startY = Math.max(topGap, Math.floor((h - totalContentH) * (isTabletPortrait ? 0.46 : 0.45)));

      layout.cellSize = cellSize;
      layout.boardW = boardW;
      layout.boardH = boardH;
      layout.boardPad = boardPad;
      layout.termRadius = termRadius;
      layout.boardX = Math.floor((w - boardW) * 0.5);
      layout.boardY = startY + termClearance;

      const desiredTrayW = isTabletPortrait
        ? Math.min(w - 40, Math.max(boardW + boardPad * 2 + 48, Math.min(700, w * 0.88)))
        : Math.min(w - 16, Math.max(Math.max(boardW, 280) + boardPad * 2 + 24, Math.min(540, w * 0.94)));
      layout.trayW = Math.floor(desiredTrayW);
      layout.trayH = trayH;
      layout.trayX = Math.floor((w - layout.trayW) * 0.5);
      layout.trayY = layout.boardY + boardH + termClearance + midGap;

      if (layout.trayY + layout.trayH > h - 6) {
        layout.trayY = Math.max(layout.boardY + boardH + termClearance + 4, h - layout.trayH - 6);
      }

      // Split tray cleanly into 3 piece slots (left 76%) + 1 Hold buffer slot (right 24%)
      const holdPad = 6;
      const holdW = Math.max(68, Math.floor(layout.trayW * 0.24));
      const slotsAreaW = layout.trayW - holdW - holdPad;
      const slotW = slotsAreaW / TRAY_SLOTS;

      layout.slotRects = [];
      for (let i = 0; i < TRAY_SLOTS; i++) {
        layout.slotRects.push({
          x: layout.trayX + i * slotW,
          y: layout.trayY,
          w: slotW,
          h: layout.trayH,
          cx: layout.trayX + (i + 0.5) * slotW,
          cy: layout.trayY + layout.trayH * 0.5,
        });
      }

      layout.holdRect = {
        x: layout.trayX + slotsAreaW + 2,
        y: layout.trayY + holdPad,
        w: holdW - holdPad + 2,
        h: layout.trayH - holdPad * 2,
        cx: layout.trayX + slotsAreaW + 2 + (holdW - holdPad + 2) * 0.5,
        cy: layout.trayY + layout.trayH * 0.5 + 6,
      };

      const minSlotDimW = Math.min(slotW, layout.holdRect.w);
      const maxPreviewCellW = (minSlotDimW - 14) / previewDiv;
      const maxPreviewCellH = (layout.trayH - 22) / previewDiv;
      const cellCap = isTabletPortrait ? 0.58 : 0.64;
      layout.trayCellSize = Math.max(12, Math.min(cellSize * cellCap, Math.min(maxPreviewCellW, maxPreviewCellH)));
    }

    rebuildAllCaches();
    if (state.rotateMode && state.rotateSelectedSlot !== null) syncRotatePickerUI();
  }

  // =========================================================================
  // Pointer Input + Customizable Touch Offset + EMP Targeting
  // =========================================================================
  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function pointToBoardCell(x, y) {
    const col = Math.floor((x - layout.boardX) / layout.cellSize);
    const row = Math.floor((y - layout.boardY) / layout.cellSize);
    if (row >= 0 && row < state.gridRows && col >= 0 && col < state.gridCols) return { r: row, c: col };
    return null;
  }

  function getTouchLiftOffset(piece, pointerType) {
    if (pointerType !== 'touch') return 0;
    // Dynamically scale fingertip offset for phone vs tablet screen density so thumb never obscures placement
    const minDim = Math.min(layout.width || 390, layout.height || 844);
    const tabletScale = minDim >= 600 ? 1.18 : 1.0;
    const baseOffset = profile.settings.touchOffset * tabletScale;
    return baseOffset + piece.rows * layout.cellSize * 0.28;
  }

  function updateDragSnap(drag) {
    const pieceW = drag.piece.cols * layout.cellSize;
    const pieceH = drag.piece.rows * layout.cellSize;
    const topLeftX = drag.targetX - pieceW * 0.5;
    const topLeftY = drag.targetY - pieceH * 0.5;

    const candidateCol = Math.round((topLeftX - layout.boardX) / layout.cellSize);
    const candidateRow = Math.round((topLeftY - layout.boardY) / layout.cellSize);

    if (canPlace(drag.piece.shape, candidateRow, candidateCol, state.grid)) {
      // Strictly event-driven: recompute clear & live circuit path ONLY when hovered (row, col) changes!
      if (drag.snapRow !== candidateRow || drag.snapCol !== candidateCol || !drag.isValidSnap) {
        drag.snapRow = candidateRow;
        drag.snapCol = candidateCol;
        drag.isValidSnap = true;
        Haptics.hoverTick();

        const simBoard = cloneGrid(state.grid);
        for (let r = 0; r < drag.piece.rows; r++) {
          for (let c = 0; c < drag.piece.cols; c++) {
            if (drag.piece.shape[r][c]) {
              const isGoldenChip = Boolean(
                drag.piece.goldenChip && drag.piece.goldenChip.r === r && drag.piece.goldenChip.c === c
              );
              simBoard[candidateRow + r][candidateCol + c] = {
                color: drag.piece.color,
                isGoldenChip,
                isInsulator: false,
              };
            }
          }
        }
        const preview = evaluateClears(simBoard, true);
        drag.previewRows = preview.fullRows;
        drag.previewCols = preview.fullCols;
        if (preview.circuitMatch) {
          const path = preview.circuitMatch.path;
          let hasGold = Boolean(preview.circuitMatch.outputTerm.isGolden);
          if (!hasGold) {
            for (let i = 0; i < path.length; i++) {
              const cObj = simBoard[path[i].r][path[i].c];
              if (cObj && cObj.isGoldenChip) { hasGold = true; break; }
            }
          }
          drag.previewCircuit = {
            path,
            outputTerm: preview.circuitMatch.outputTerm,
            isGolden: hasGold,
          };
        } else {
          drag.previewCircuit = null;
        }
      }
    } else {
      drag.isValidSnap = false;
      drag.snapRow = -1;
      drag.snapCol = -1;
      drag.previewRows = [];
      drag.previewCols = [];
      drag.previewCircuit = null;
    }
  }

  function isPointInHoldRect(x, y) {
    const h = layout.holdRect;
    if (!h) return false;
    return x >= h.x - 6 && x <= h.x + h.w + 8 && y >= h.y - 16 && y <= h.y + h.h + 24;
  }

  // Strict inner drop zone for arming Hold during drag (inward margin prevents accidental edge brushing)
  function isVisualCenterInHoldDropZone(vx, vy) {
    const h = layout.holdRect;
    if (!h) return false;
    const padX = Math.min(6, h.w * 0.08);
    const padY = Math.min(6, h.h * 0.08);
    return vx >= h.x + padX && vx <= h.x + h.w - padX && vy >= h.y + padY && vy <= h.y + h.h - padY;
  }

  function isVisualCenterOverBoard(vx, vy) {
    const margin = layout.cellSize * 0.25;
    return (
      vx >= layout.boardX - margin &&
      vx <= layout.boardX + layout.boardW + margin &&
      vy >= layout.boardY - margin &&
      vy <= layout.boardY + layout.boardH + margin
    );
  }

  function updateHoldArmState(drag) {
    // Rules 1-3: Use piece's VISUAL center (targetX, targetY) ONLY — never raw finger coords;
    // strict board-first priority (never arm Hold if valid snap exists or visual center is over board).
    const prevArmed = drag.hoveringHold;
    drag.hoveringHold =
      drag.slotIndex !== 'hold' &&
      !drag.isValidSnap &&
      !isVisualCenterOverBoard(drag.targetX, drag.targetY) &&
      isVisualCenterInHoldDropZone(drag.targetX, drag.targetY);
    if (!prevArmed && drag.hoveringHold) {
      Haptics.selection();
    }
  }

  function hitTestTrayOrHoldSlot(x, y) {
    for (let i = 0; i < layout.slotRects.length; i++) {
      const slot = layout.slotRects[i];
      if (
        state.tray[i] &&
        x >= slot.x - 4 &&
        x <= slot.x + slot.w + 4 &&
        y >= slot.y - 14 &&
        y <= slot.y + slot.h + 24
      ) {
        return i;
      }
    }
    if (state.holdPiece && isPointInHoldRect(x, y)) {
      return 'hold';
    }
    return -1;
  }

  function onPointerDown(e) {
    AudioFX.unlock();
    if (state.screen !== 'playing' || state.isGameOver || state.isPaused || state.pendingCircuitClear) return;
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;

    const pt = getCanvasCoords(e);

    if (state.empTargeting) {
      e.preventDefault();
      const cell = pointToBoardCell(pt.x, pt.y);
      if (cell) detonateEmpAt(cell.r, cell.c, false);
      return;
    }

    if (state.rotateMode) {
      e.preventDefault();
      const tappedSlot = hitTestTrayOrHoldSlot(pt.x, pt.y);
      if (tappedSlot !== -1) {
        selectRotateSlot(tappedSlot);
      } else {
        exitRotateMode();
      }
      return;
    }

    if (state.drag) return;
    if (tutorial.active && tutorial.step === 5) return; // Step 5 focuses on tapping EMP & blasting the center
    if (tutorial.active && tutorial.step === 3 && state.tray[1] && state.tray[1].rows > state.tray[1].cols) {
      // Gently nudge player to tap Rotate first so they experience turning the piece
      AudioFX.invalid();
      Haptics.selection();
      if (layout.slotRects[1]) {
        spawnFloatingText(layout.slotRects[1].cx, layout.slotRects[1].cy - 26, `${tr('rotate')} ↻`, '#fde68a', 13, false, false);
      }
      return;
    }

    const slotIndex = hitTestTrayOrHoldSlot(pt.x, pt.y);
    if (slotIndex === -1) {
      // Interactive Poke for Dynamic Skins (Jelly Gel squish / Liquid Pulse core surge) on placed board blocks!
      const skin = getActiveSkinId();
      if (!profile.settings.reducedMotion && (skin === 'jelly' || skin === 'plasma')) {
        const hitCell = pointToBoardCell(pt.x, pt.y);
        if (hitCell && state.grid[hitCell.r] && state.grid[hitCell.r][hitCell.c]) {
          if (skin === 'jelly') {
            triggerCellJellyPoke(hitCell.r, hitCell.c, 0.17, 0, 0);
            for (let d = 0; d < 4; d++) {
              const nr = hitCell.r + DIRS[d][0];
              const nc = hitCell.c + DIRS[d][1];
              if (nr >= 0 && nr < state.gridRows && nc >= 0 && nc < state.gridCols && state.grid[nr][nc]) {
                triggerCellJellyPoke(nr, nc, 0.06, DIRS[d][1] * 1.2, DIRS[d][0] * 1.2);
              }
            }
          } else {
            triggerCellPlasmaSurge(hitCell.r, hitCell.c, 0);
          }
          AudioFX.pickup();
          Haptics.tap();
        }
      }
      return;
    }

    const piece = slotIndex === 'hold' ? state.holdPiece : state.tray[slotIndex];
    if (!piece) return;

    state.returning = state.returning.filter((item) => item.slotIndex !== slotIndex);

    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch {}

    const slot = slotIndex === 'hold' ? layout.holdRect : layout.slotRects[slotIndex];
    const liftY = getTouchLiftOffset(piece, e.pointerType);

    state.drag = {
      slotIndex,
      piece,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      pointerX: pt.x,
      pointerY: pt.y,
      currentX: slot.cx,
      currentY: slot.cy,
      targetX: pt.x,
      targetY: pt.y - liftY,
      velX: 0,
      velY: 0,
      jellySquish: !profile.settings.reducedMotion && getActiveSkinId() === 'jelly' ? 0.16 : 0,
      jellyVel: 0,
      plasmaAge: 0,
      cellSize: getSlotPieceCellSize(piece, slot, slotIndex === 'hold'),
      snapRow: -1,
      snapCol: -1,
      isValidSnap: false,
      hoveringHold: false,
      previewRows: [],
      previewCols: [],
      previewCircuit: null,
    };

    AudioFX.pickup();
    Haptics.pickup();
    updateDragSnap(state.drag);
  }

  function onPointerMove(e) {
    const pt = getCanvasCoords(e);

    if (state.empTargeting) {
      state.empHoverCell = pointToBoardCell(pt.x, pt.y);
      if (e.pointerType === 'mouse') canvas.style.cursor = state.empHoverCell ? 'crosshair' : 'default';
      return;
    }

    const drag = state.drag;
    if (!drag || e.pointerId !== drag.pointerId) return;
    e.preventDefault();

    const liftY = getTouchLiftOffset(drag.piece, drag.pointerType);
    drag.pointerX = pt.x;
    drag.pointerY = pt.y;
    drag.targetX = pt.x;
    drag.targetY = pt.y - liftY;
    // Strict Board-First Priority: evaluate board snap FIRST, then check Hold armed state via visual center ONLY
    updateDragSnap(drag);
    updateHoldArmState(drag);
  }

  function finishDrag(e, cancelled = false) {
    const drag = state.drag;
    if (!drag || e.pointerId !== drag.pointerId) return;
    e.preventDefault();

    try { canvas.releasePointerCapture(e.pointerId); } catch {}

    state.drag = null;

    // 1. STRICT BOARD-FIRST PRIORITY: If a valid board placement exists, ALWAYS place on the board!
    if (!cancelled && drag.isValidSnap) {
      const placed = placePiece(drag.slotIndex, drag.snapRow, drag.snapCol);
      if (placed) return;
    }

    // 2. Drop into Hold / Buffer ONLY when explicitly armed (piece visual center inside Hold inner zone & not over board)
    if (!cancelled && drag.slotIndex !== 'hold' && drag.hoveringHold) {
      if (state.holdPiece === null) {
        state.holdPiece = drag.piece;
        state.holdPiece.spawnProgress = 1;
        state.tray[drag.slotIndex] = null;
        state.holdSwappedThisTurn = true;
        state.activeHint = null;
        AudioFX.holdSwap();
        Haptics.tap();

        if (tutorial.active && tutorial.step === 4) {
          if (layout.holdRect) {
            spawnBlockShatterParticles(layout.holdRect.cx, layout.holdRect.cy, state.holdPiece.color, 10, false, true);
          }
          refreshTrayFitStates();
          syncVoltageAndStageUI(false);
          onTutorialStepComplete(0.95);
          return;
        }

        if (state.tray[0] === null && state.tray[1] === null && state.tray[2] === null) {
          spawnTray(false);
        }
        const { anyCanFit, remaining } = refreshTrayFitStates();
        syncVoltageAndStageUI(false);
        if (remaining > 0 && !anyCanFit) {
          if (state.mode === 'zen') {
            performZenAutoRelief();
            saveActiveRun();
          } else {
            triggerGameOver('moves');
          }
        } else {
          saveActiveRun();
        }
        return;
      } else if (!state.holdSwappedThisTurn) {
        const prevHeld = state.holdPiece;
        state.holdPiece = drag.piece;
        state.holdPiece.spawnProgress = 1;
        state.tray[drag.slotIndex] = prevHeld;
        state.tray[drag.slotIndex].spawnProgress = 1;
        state.holdSwappedThisTurn = true;
        state.activeHint = null;
        AudioFX.holdSwap();
        Haptics.tap();
        refreshTrayFitStates();
        syncVoltageAndStageUI(false);
        saveActiveRun();
        return;
      } else if (layout.holdRect) {
        spawnFloatingText(layout.holdRect.cx, layout.holdRect.y - 10, tr('holdUsedTurn'), '#fde68a', 12, false, false);
      }
    }

    // 3. Return smoothly to original slot (tray or Hold)
    const slot = drag.slotIndex === 'hold' ? layout.holdRect : layout.slotRects[drag.slotIndex];
    if (slot) {
      AudioFX.invalid();
      if (!cancelled) Haptics.invalid();
      state.returning.push({
        slotIndex: drag.slotIndex,
        piece: drag.piece,
        fromX: drag.currentX,
        fromY: drag.currentY,
        fromCellSize: drag.cellSize,
        toX: slot.cx,
        toY: slot.cy,
        toCellSize: getSlotPieceCellSize(drag.piece, slot, drag.slotIndex === 'hold'),
        life: 0,
        duration: 0.18,
      });
    }
  }

  function onPointerHover(e) {
    if (e.pointerType !== 'mouse' || state.screen !== 'playing' || state.isGameOver || state.isPaused || state.pendingCircuitClear) return;
    if (state.empTargeting) return;
    if (state.drag) {
      canvas.style.cursor = 'grabbing';
      return;
    }
    const pt = getCanvasCoords(e);
    canvas.style.cursor = hitTestTrayOrHoldSlot(pt.x, pt.y) !== -1 ? (state.rotateMode ? 'pointer' : 'grab') : 'default';
  }

  function cancelActiveDrag(animateReturn = false) {
    const drag = state.drag;
    if (!drag) return;
    try { canvas.releasePointerCapture(drag.pointerId); } catch {}
    state.drag = null;
    if (!state.empTargeting) canvas.style.cursor = 'default';
    if (animateReturn) {
      const slot = drag.slotIndex === 'hold' ? layout.holdRect : layout.slotRects[drag.slotIndex];
      if (slot) {
        state.returning.push({
          slotIndex: drag.slotIndex,
          piece: drag.piece,
          fromX: drag.currentX,
          fromY: drag.currentY,
          fromCellSize: drag.cellSize,
          toX: slot.cx,
          toY: slot.cy,
          toCellSize: getSlotPieceCellSize(drag.piece, slot, drag.slotIndex === 'hold'),
          life: 0,
          duration: 0.16,
        });
      }
    }
  }

  // Persistent ultra-cheap gesture recovery listener (revives AudioContext after Android screen lock / calls)
  window.addEventListener('pointerdown', () => AudioFX.ensureAlive(), { passive: true });
  window.addEventListener('blur', () => cancelActiveDrag(true));

  canvas.addEventListener('pointerdown', (e) => {
    onPointerDown(e);
    if (state.drag && e.pointerType === 'mouse') canvas.style.cursor = 'grabbing';
  }, { passive: false });
  canvas.addEventListener('pointermove', (e) => {
    onPointerMove(e);
    onPointerHover(e);
  }, { passive: false });
  canvas.addEventListener('pointerup', (e) => {
    finishDrag(e, false);
    if (e.pointerType === 'mouse' && !state.empTargeting) canvas.style.cursor = 'default';
  }, { passive: false });
  canvas.addEventListener('pointercancel', (e) => {
    finishDrag(e, true);
    if (e.pointerType === 'mouse') canvas.style.cursor = 'default';
  }, { passive: false });
  canvas.addEventListener('lostpointercapture', () => {
    if (state.drag) cancelActiveDrag(true);
  });
  canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });

  // Mode Toggle (Classic | Rush 90s | Daily)
  function switchGameMode(nextMode) {
    AudioFX.unlock();
    AudioFX.buttonClick();
    Haptics.tap();
    if (state.mode === nextMode) return;
    state.mode = nextMode;
    profile.selectedMode = nextMode;
    saveProfile();
    // Instant lightweight UI-only switch on Start Screen (zero board/sprite/background rebuild!)
    syncStartScreenUI();
    renderGridPresetPicker();
    syncResumeButtonUI();
  }

  function handleHomeModeCardClick(modeId) {
    const wasAlreadyActive = state.mode === modeId;
    if (modeId === 'levels' && wasAlreadyActive) {
      AudioFX.unlock();
      AudioFX.buttonClick();
      Haptics.tap();
      openLevelSelectModal('start');
      return;
    }
    switchGameMode(modeId);
  }

  modeClassicBtn.addEventListener('click', () => handleHomeModeCardClick('classic'));
  modeRushBtn.addEventListener('click', () => handleHomeModeCardClick('rush'));
  modeDailyBtn.addEventListener('click', () => handleHomeModeCardClick('daily'));
  modeLevelsBtn.addEventListener('click', () => handleHomeModeCardClick('levels'));
  if (modeZenBtn) modeZenBtn.addEventListener('click', () => handleHomeModeCardClick('zen'));
  if (levelsContextPill) {
    levelsContextPill.addEventListener('click', () => {
      AudioFX.unlock();
      AudioFX.buttonClick();
      Haptics.tap();
      openLevelSelectModal('start');
    });
  }

  // Visual Guide / Tile Glossary & Zen Clear Board Controls
  if (startGuideBtn) startGuideBtn.addEventListener('click', () => { AudioFX.unlock(); AudioFX.buttonClick(); openGuideModal('start'); });
  if (pauseGuideBtn) pauseGuideBtn.addEventListener('click', () => { AudioFX.buttonClick(); openGuideModal('pause'); });
  if (closeGuideBtn) closeGuideBtn.addEventListener('click', () => { AudioFX.buttonClick(); closeGuideModal(); });
  if (replayTutorialBtn) {
    replayTutorialBtn.addEventListener('click', () => {
      if (!canRunTransitionAction()) return;
      AudioFX.unlock();
      AudioFX.buttonClick();
      Haptics.tap();
      const startedFromStart = activeSubModalReturnTo === 'start';
      activeSubModalReturnTo = null;
      if (guideOverlay) guideOverlay.classList.add('hidden');
      startTutorial(startedFromStart);
    });
  }
  if (ftueSkipBtn) {
    ftueSkipBtn.addEventListener('click', () => {
      if (!canRunTransitionAction()) return;
      AudioFX.buttonClick();
      Haptics.tap();
      exitTutorial(true);
    });
  }
  if (guideOverlay) guideOverlay.addEventListener('click', (e) => { if (e.target === guideOverlay) closeGuideModal(); });
  if (pauseClearBoardBtn) pauseClearBoardBtn.addEventListener('click', () => { AudioFX.buttonClick(); clearZenBoard(); });

  // Adventure / Level Select & Result Modal Controls
  closeLevelSelectBtn.addEventListener('click', () => { AudioFX.buttonClick(); closeLevelSelectModal(); });
  levelSelectOverlay.addEventListener('click', (e) => { if (e.target === levelSelectOverlay) closeLevelSelectModal(); });

  nextLevelBtn.addEventListener('click', () => {
    if (!canRunTransitionAction()) return;
    AudioFX.buttonClick();
    Haptics.tap();
    startAdventureLevel(Math.min(TOTAL_ADVENTURE_LEVELS, state.levelNum + 1));
  });
  levelCompleteReplayBtn.addEventListener('click', () => {
    if (!canRunTransitionAction()) return;
    AudioFX.buttonClick();
    startAdventureLevel(state.levelNum);
  });
  levelCompleteMapBtn.addEventListener('click', () => {
    AudioFX.buttonClick();
    openLevelSelectModal('start');
  });
  levelRetryBtn.addEventListener('click', () => {
    if (!canRunTransitionAction()) return;
    AudioFX.buttonClick();
    startAdventureLevel(state.levelNum);
  });
  levelFailedMapBtn.addEventListener('click', () => {
    AudioFX.buttonClick();
    openLevelSelectModal('start');
  });
  levelFailedHomeBtn.addEventListener('click', () => {
    if (!canRunTransitionAction()) return;
    AudioFX.buttonClick();
    resetGame(true, false);
  });

  if (resumeRunBtn) {
    resumeRunBtn.addEventListener('click', () => {
      if (!canRunTransitionAction()) return;
      AudioFX.unlock();
      AudioFX.buttonClick();
      Haptics.tap();
      resumeSavedRun();
    });
  }

  playBtn.addEventListener('click', () => {
    if (!canRunTransitionAction()) return;
    AudioFX.unlock();
    AudioFX.buttonClick();
    Haptics.tap();
    resetGame(false, true);
  });

  if (hintBtn) {
    hintBtn.addEventListener('click', () => {
      AudioFX.unlock();
      triggerSmartHint();
    });
  }

  rotateBtn.addEventListener('click', () => {
    if (state.screen !== 'playing' || state.isGameOver || state.isPaused || state.pendingCircuitClear) return;
    state.activeHint = null;
    if (state.rotateMode) {
      AudioFX.buttonClick();
      exitRotateMode();
    } else if (state.rotateTokens > 0) {
      AudioFX.buttonClick();
      Haptics.tap();
      enterRotateMode();
    }
  });

  if (rotCcwBtn) rotCcwBtn.addEventListener('click', () => stepRotatePreview(-1));
  if (rotCwBtn) rotCwBtn.addEventListener('click', () => stepRotatePreview(1));
  if (rotConfirmBtn) rotConfirmBtn.addEventListener('click', () => confirmRotateSelection());
  if (rotCancelBtn) rotCancelBtn.addEventListener('click', () => { AudioFX.buttonClick(); exitRotateMode(); });

  if (firstSeenTipEl) {
    firstSeenTipEl.addEventListener('click', () => {
      AudioFX.buttonClick();
      dismissFirstSeenTip();
    });
  }
  if (firstSeenTipClose) {
    firstSeenTipClose.addEventListener('click', (e) => {
      e.stopPropagation();
      AudioFX.buttonClick();
      dismissFirstSeenTip();
    });
  }

  undoBtn.addEventListener('click', () => performUndo());

  empBtn.addEventListener('click', () => {
    if (state.screen !== 'playing' || state.isGameOver || state.isPaused || state.pendingCircuitClear) return;
    if (state.empTargeting) {
      state.empTargeting = false;
      state.empHoverCell = null;
      canvas.style.cursor = 'default';
      AudioFX.buttonClick();
      syncVoltageAndStageUI(false);
      if (tutorial.active) syncTutorialBannerUI();
    } else if (state.empCharges > 0) {
      state.activeHint = null;
      if (state.rotateMode) exitRotateMode();
      state.empTargeting = true;
      state.empHoverCell = { r: Math.floor(state.gridRows / 2), c: Math.floor(state.gridCols / 2) };
      AudioFX.empTarget();
      Haptics.tap();
      syncVoltageAndStageUI(false);
      if (tutorial.active) syncTutorialBannerUI();
    }
  });

  // Customize Modal (Themes & Skins)
  function openCustomizeModal(from) {
    activeSubModalReturnTo = from;
    renderCustomizeModal();
    if (from === 'start') startOverlay.classList.add('hidden');
    if (from === 'pause') pauseOverlay.classList.add('hidden');
    themesOverlay.classList.remove('hidden');
  }

  function closeCustomizeModal() {
    themesOverlay.classList.add('hidden');
    if (activeSubModalReturnTo === 'start') startOverlay.classList.remove('hidden');
    if (activeSubModalReturnTo === 'pause') pauseOverlay.classList.remove('hidden');
    activeSubModalReturnTo = null;
  }

  startThemesBtn.addEventListener('click', () => { AudioFX.unlock(); AudioFX.buttonClick(); openCustomizeModal('start'); });
  pauseThemesBtn.addEventListener('click', () => { AudioFX.buttonClick(); openCustomizeModal('pause'); });
  closeThemesBtn.addEventListener('click', () => { AudioFX.buttonClick(); closeCustomizeModal(); });
  themesOverlay.addEventListener('click', (e) => { if (e.target === themesOverlay) closeCustomizeModal(); });

  tabThemesBtn.addEventListener('click', () => {
    AudioFX.buttonClick();
    activeCustomizeTab = 'themes';
    renderCustomizeModal();
  });

  tabSkinsBtn.addEventListener('click', () => {
    AudioFX.buttonClick();
    activeCustomizeTab = 'skins';
    renderCustomizeModal();
  });

  // Settings Modal (Independent Music + SFX Controls)
  function openSettingsModal(from) {
    activeSubModalReturnTo = from;
    syncSettingsUI();
    if (from === 'start') startOverlay.classList.add('hidden');
    if (from === 'pause') pauseOverlay.classList.add('hidden');
    settingsOverlay.classList.remove('hidden');
  }

  function closeSettingsModal() {
    settingsOverlay.classList.add('hidden');
    if (activeSubModalReturnTo === 'start') startOverlay.classList.remove('hidden');
    if (activeSubModalReturnTo === 'pause') pauseOverlay.classList.remove('hidden');
    activeSubModalReturnTo = null;
  }

  startSettingsBtn.addEventListener('click', () => { AudioFX.unlock(); AudioFX.buttonClick(); openSettingsModal('start'); });
  pauseSettingsBtn.addEventListener('click', () => { AudioFX.buttonClick(); openSettingsModal('pause'); });
  closeSettingsBtn.addEventListener('click', () => { AudioFX.buttonClick(); closeSettingsModal(); });
  settingsOverlay.addEventListener('click', (e) => { if (e.target === settingsOverlay) closeSettingsModal(); });

  langTrBtn.addEventListener('click', () => {
    profile.settings.lang = 'tr';
    saveProfile();
    AudioFX.buttonClick();
    applyTranslations();
  });

  langEnBtn.addEventListener('click', () => {
    profile.settings.lang = 'en';
    saveProfile();
    AudioFX.buttonClick();
    applyTranslations();
  });

  // Independent Music Toggle & Volume Slider
  setMusicToggle.addEventListener('click', () => {
    AudioFX.unlock();
    profile.settings.musicEnabled = !profile.settings.musicEnabled;
    if (profile.settings.musicEnabled && profile.settings.musicVolume === 0) {
      profile.settings.musicVolume = 50;
    }
    saveProfile();
    AudioFX.syncGains();
    AudioFX.buttonClick();
    syncMuteButtonUI();
  });

  musicVolSlider.addEventListener('input', () => {
    AudioFX.unlock();
    const val = Math.max(0, Math.min(100, parseInt(musicVolSlider.value, 10) || 0));
    profile.settings.musicVolume = val;
    profile.settings.musicEnabled = val > 0;
    saveProfile();
    AudioFX.syncGains();
    syncMuteButtonUI();
  });

  // 3 Selectable Real-Time Background Music Styles
  function selectMusicStyle(styleId) {
    AudioFX.unlock();
    profile.settings.musicStyle = styleId;
    saveProfile();
    AudioFX.setMusicStyle(styleId);
    AudioFX.buttonClick();
    syncSettingsUI();
  }
  if (musicStyleCalmBtn) musicStyleCalmBtn.addEventListener('click', () => selectMusicStyle('calm'));
  if (musicStyleCyberBtn) musicStyleCyberBtn.addEventListener('click', () => selectMusicStyle('cyber'));
  if (musicStyleFocusBtn) musicStyleFocusBtn.addEventListener('click', () => selectMusicStyle('focus'));

  // Independent SFX Toggle & Volume Slider
  setSfxToggle.addEventListener('click', () => {
    AudioFX.unlock();
    profile.settings.sfxEnabled = !profile.settings.sfxEnabled;
    if (profile.settings.sfxEnabled && profile.settings.sfxVolume === 0) {
      profile.settings.sfxVolume = 75;
    }
    saveProfile();
    AudioFX.syncGains();
    if (profile.settings.sfxEnabled) AudioFX.buttonClick();
    syncMuteButtonUI();
  });

  sfxVolSlider.addEventListener('input', () => {
    AudioFX.unlock();
    const val = Math.max(0, Math.min(100, parseInt(sfxVolSlider.value, 10) || 0));
    profile.settings.sfxVolume = val;
    profile.settings.sfxEnabled = val > 0;
    saveProfile();
    AudioFX.syncGains();
    syncMuteButtonUI();
  });

  // Master quick-mute toggle (top bar & Start screen) without breaking volume sliders
  function handleMasterQuickMute() {
    AudioFX.unlock();
    if (!isAllAudioMuted()) {
      priorQuickMuteState = {
        music: profile.settings.musicEnabled,
        sfx: profile.settings.sfxEnabled,
      };
      profile.settings.musicEnabled = false;
      profile.settings.sfxEnabled = false;
    } else {
      profile.settings.musicEnabled = priorQuickMuteState.music || (!priorQuickMuteState.music && !priorQuickMuteState.sfx);
      profile.settings.sfxEnabled = priorQuickMuteState.sfx || (!priorQuickMuteState.music && !priorQuickMuteState.sfx);
    }
    saveProfile();
    AudioFX.syncGains();
    if (profile.settings.sfxEnabled) AudioFX.buttonClick();
    syncMuteButtonUI();
  }

  muteBtn.addEventListener('click', handleMasterQuickMute);
  startSoundBtn.addEventListener('click', handleMasterQuickMute);

  touchOffsetSlider.addEventListener('input', () => {
    const val = Math.max(20, Math.min(110, parseInt(touchOffsetSlider.value, 10) || 60));
    profile.settings.touchOffset = val;
    touchOffsetVal.textContent = `${val}px`;
    saveProfile();
  });

  setHapticsToggle.addEventListener('click', () => {
    profile.settings.haptics = !profile.settings.haptics;
    saveProfile();
    syncSettingsUI();
    AudioFX.buttonClick();
    if (profile.settings.haptics) Haptics.testTap();
  });

  setShakeToggle.addEventListener('click', () => {
    profile.settings.shake = !profile.settings.shake;
    saveProfile();
    syncSettingsUI();
    AudioFX.buttonClick();
  });

  if (setBgAnimToggle) {
    setBgAnimToggle.addEventListener('click', () => {
      profile.settings.bgAnimation = !profile.settings.bgAnimation;
      if (!isBgAnimationActive()) clearReactivePcbWaves();
      saveProfile();
      syncSettingsUI();
      AudioFX.buttonClick();
    });
  }

  function setGraphicsQuality(mode) {
    const next = mode === 'perf' ? 'perf' : 'high';
    if (profile.settings.graphicsQuality === next) return;
    profile.settings.graphicsQuality = next;
    if (next === 'perf') {
      clearReactivePcbWaves();
      for (let i = 16; i < MAX_PARTICLES; i++) particlePool[i].active = false;
    }
    saveProfile();
    syncSettingsUI();
    AudioFX.buttonClick();
    computeLayout(true);
    MenuCircuitBg.rebuild(getActiveTheme(), true);
  }

  if (gfxHighBtn) gfxHighBtn.addEventListener('click', () => setGraphicsQuality('high'));
  if (gfxPerfBtn) gfxPerfBtn.addEventListener('click', () => setGraphicsQuality('perf'));

  setColorblindToggle.addEventListener('click', () => {
    profile.settings.colorblind = !profile.settings.colorblind;
    saveProfile();
    syncSettingsUI();
    AudioFX.buttonClick();
    rebuildBlockSpritesOnly();
  });

  if (setReducedMotionToggle) {
    setReducedMotionToggle.addEventListener('click', () => {
      profile.settings.reducedMotion = !profile.settings.reducedMotion;
      if (!isBgAnimationActive()) clearReactivePcbWaves();
      saveProfile();
      syncSettingsUI();
      AudioFX.buttonClick();
    });
  }

  // Redesigned Stats & Badges Modal
  startBadgesBtn.addEventListener('click', () => {
    AudioFX.unlock();
    AudioFX.buttonClick();
    activeSubModalReturnTo = 'start';
    renderStatsBadgesModal();
    startOverlay.classList.add('hidden');
    badgesOverlay.classList.remove('hidden');
  });

  function closeBadgesModal() {
    badgesOverlay.classList.add('hidden');
    if (activeSubModalReturnTo === 'start') startOverlay.classList.remove('hidden');
    activeSubModalReturnTo = null;
  }

  closeBadgesBtn.addEventListener('click', () => { AudioFX.buttonClick(); closeBadgesModal(); });
  badgesOverlay.addEventListener('click', (e) => { if (e.target === badgesOverlay) closeBadgesModal(); });

  tabStatsBtn.addEventListener('click', () => {
    AudioFX.buttonClick();
    activeStatsTab = 'stats';
    renderStatsBadgesModal();
  });

  tabBadgesBtn.addEventListener('click', () => {
    AudioFX.buttonClick();
    activeStatsTab = 'badges';
    renderStatsBadgesModal();
  });

  // Pause & Game Over Controls
  pauseBtn.addEventListener('click', () => { AudioFX.buttonClick(); openPauseMenu(); });
  resumeBtn.addEventListener('click', () => { AudioFX.buttonClick(); hidePauseMenu(); });
  pauseRestartBtn.addEventListener('click', () => {
    if (!canRunTransitionAction()) return;
    AudioFX.buttonClick();
    resetGame(false, true);
  });
  pauseHomeBtn.addEventListener('click', () => {
    if (!canRunTransitionAction()) return;
    AudioFX.buttonClick();
    resetGame(true, false);
  });
  pauseOverlay.addEventListener('click', (e) => { if (e.target === pauseOverlay) hidePauseMenu(); });

  reviveBtn.addEventListener('click', () => {
    if (isReviving || state.reviveUsed || !state.isGameOver) return;
    isReviving = true;
    AudioFX.buttonClick();
    triggerReviveAdHook(() => {
      try { performRevive(); } finally { isReviving = false; }
    });
  });
  playAgainBtn.addEventListener('click', () => {
    if (!canRunTransitionAction()) return;
    AudioFX.buttonClick();
    clearActiveRunSave();
    resetGame(false, true);
  });
  if (gameOverChallengeBtn) {
    gameOverChallengeBtn.addEventListener('click', () => {
      AudioFX.buttonClick();
      Haptics.tap();
      const code = encodeChallengeCode({
        mode: state.mode,
        gridPreset: state.gridPreset,
        rushDuration: state.rushDuration,
        seed: state.runSeed,
        target: state.score,
      });
      shareChallengeCode(code, state.score);
    });
  }
  gameOverShareCardBtn.addEventListener('click', () => { AudioFX.buttonClick(); Haptics.tap(); exportScoreCard(); });
  gameOverHomeBtn.addEventListener('click', () => {
    if (!canRunTransitionAction()) return;
    AudioFX.buttonClick();
    const beatRecord = Boolean(state.surpassedBestThisRun && state.score > 0 && state.mode !== 'daily');
    clearActiveRunSave();
    resetGame(true, false);
    if (beatRecord) maybeShowRatingPrompt('newBest');
  });

  // Serverless Friend Challenge Modal Controls
  if (openChallengeBtn) {
    openChallengeBtn.addEventListener('click', () => {
      AudioFX.unlock();
      AudioFX.buttonClick();
      openChallengeModal();
    });
  }
  if (closeChallengeBtn) {
    closeChallengeBtn.addEventListener('click', () => {
      AudioFX.buttonClick();
      closeChallengeModal(true);
    });
  }
  if (challengeOverlay) {
    challengeOverlay.addEventListener('click', (e) => {
      if (e.target === challengeOverlay) closeChallengeModal(true);
    });
  }
  if (challengeCodeInput) {
    challengeCodeInput.addEventListener('input', () => refreshChallengeModalPreview());
    challengeCodeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && startChallengeBtn && !startChallengeBtn.disabled) {
        const parsed = parseChallengeCode(challengeCodeInput.value);
        if (parsed) {
          AudioFX.buttonClick();
          Haptics.tap();
          launchChallengeRun(parsed);
        }
      }
    });
  }
  if (startChallengeBtn) {
    startChallengeBtn.addEventListener('click', () => {
      if (!challengeCodeInput) return;
      const parsed = parseChallengeCode(challengeCodeInput.value);
      if (!parsed) return;
      AudioFX.unlock();
      AudioFX.buttonClick();
      Haptics.tap();
      launchChallengeRun(parsed);
    });
  }
  if (copyCreatedChallengeBtn) {
    copyCreatedChallengeBtn.addEventListener('click', () => {
      if (!pendingGeneratedChallenge) return;
      AudioFX.buttonClick();
      Haptics.tap();
      shareChallengeCode(pendingGeneratedChallenge.code, pendingGeneratedChallenge.target);
    });
  }

  // Respectful One-Time Rating Modal Controls
  if (rateNowBtn) {
    rateNowBtn.addEventListener('click', () => {
      AudioFX.buttonClick();
      Haptics.celebrate();
      closeRateOverlay();
      try {
        if (typeof window !== 'undefined' && window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
          window.open('https://play.google.com/store/apps/details?id=com.circuitline.game', '_blank');
        }
      } catch {}
      showToast(tr('rateThanksToast'));
    });
  }
  if (rateDismissBtn) {
    rateDismissBtn.addEventListener('click', () => {
      AudioFX.buttonClick();
      closeRateOverlay();
    });
  }
  if (rateOverlay) {
    rateOverlay.addEventListener('click', (e) => {
      if (e.target === rateOverlay) closeRateOverlay();
    });
  }

  dailyShareTextBtn.addEventListener('click', () => { AudioFX.buttonClick(); Haptics.tap(); shareDailyResultText(); });
  dailyShareCardBtn.addEventListener('click', () => { AudioFX.buttonClick(); Haptics.tap(); exportScoreCard(); });
  dailyReplayBtn.addEventListener('click', () => {
    if (!canRunTransitionAction()) return;
    AudioFX.buttonClick();
    resetGame(false, true);
  });
  dailyHomeBtn.addEventListener('click', () => {
    if (!canRunTransitionAction()) return;
    AudioFX.buttonClick();
    resetGame(true, false);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (rateOverlay && !rateOverlay.classList.contains('hidden')) closeRateOverlay();
      else if (challengeOverlay && !challengeOverlay.classList.contains('hidden')) closeChallengeModal(true);
      else if (homeConfigPopover && !homeConfigPopover.classList.contains('hidden')) closeHomeConfigPopover();
      else if (!themesOverlay.classList.contains('hidden')) closeCustomizeModal();
      else if (!settingsOverlay.classList.contains('hidden')) closeSettingsModal();
      else if (!badgesOverlay.classList.contains('hidden')) closeBadgesModal();
      else if (!levelSelectOverlay.classList.contains('hidden')) closeLevelSelectModal();
      else if (guideOverlay && !guideOverlay.classList.contains('hidden')) closeGuideModal();
      else if (state.rotateMode) {
        exitRotateMode();
      } else if (state.empTargeting) {
        state.empTargeting = false;
        state.empHoverCell = null;
        syncVoltageAndStageUI(false);
        if (tutorial.active) syncTutorialBannerUI();
      } else if (tutorial.active) {
        exitTutorial(true);
      } else if (state.screen === 'playing' && !state.isGameOver) {
        if (state.isPaused) hidePauseMenu();
        else openPauseMenu();
      }
    }
  });

  function handleAppForegroundRefresh() {
    AudioFX.setBackgrounded(false);
    // Prune expired Daily saves & refresh Start Screen indicators if midnight rolled over while backgrounded
    if (state.screen === 'start') {
      syncStartScreenUI();
      syncResumeButtonUI();
      renderGridPresetPicker();
    }
  }

  // Global first-gesture iOS Safari / Mobile Browser Web Audio unlock
  (function bindFirstGestureAudioUnlock() {
    const onFirstGesture = () => {
      AudioFX.unlock();
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('touchstart', onFirstGesture, true);
    };
    window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });
  })();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelActiveDrag(false);
      saveActiveRun();
      AudioFX.setBackgrounded(true);
    } else {
      handleAppForegroundRefresh();
    }
  });

  window.addEventListener('pagehide', () => {
    cancelActiveDrag(false);
    AudioFX.setBackgrounded(true);
    saveActiveRun();
  });

  // =========================================================================
  // Native Android Hardware Back Button & App Lifecycle (@capacitor/app)
  // Safely guarded so desktop/mobile web browsers continue working seamlessly
  // =========================================================================
  let lastBackExitTime = 0;

  function setupCapacitorNativeHooks() {
    try {
      const cap = typeof window !== 'undefined' ? window.Capacitor : null;
      const capApp = cap && cap.Plugins && cap.Plugins.App ? cap.Plugins.App : null;
      if (!capApp || typeof capApp.addListener !== 'function') return;

      capApp.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) {
          cancelActiveDrag(false);
          saveActiveRun();
          AudioFX.setBackgrounded(true);
        } else {
          handleAppForegroundRefresh();
        }
      });

      capApp.addListener('backButton', () => {
        // 1. Close any open sub-modal first
        if (rateOverlay && !rateOverlay.classList.contains('hidden')) {
          closeRateOverlay();
          return;
        }
        if (challengeOverlay && !challengeOverlay.classList.contains('hidden')) {
          closeChallengeModal(true);
          return;
        }
        if (homeConfigPopover && !homeConfigPopover.classList.contains('hidden')) {
          closeHomeConfigPopover();
          return;
        }
        if (!themesOverlay.classList.contains('hidden')) {
          closeCustomizeModal();
          return;
        }
        if (!settingsOverlay.classList.contains('hidden')) {
          closeSettingsModal();
          return;
        }
        if (!badgesOverlay.classList.contains('hidden')) {
          closeBadgesModal();
          return;
        }
        if (!levelSelectOverlay.classList.contains('hidden')) {
          closeLevelSelectModal();
          return;
        }
        if (guideOverlay && !guideOverlay.classList.contains('hidden')) {
          closeGuideModal();
          return;
        }

        // End-of-run overlays -> return cleanly to Start Screen
        if (!gameOverOverlay.classList.contains('hidden')) {
          clearActiveRunSave();
          resetGame(true, false);
          return;
        }
        if (
          !dailyCompleteOverlay.classList.contains('hidden') ||
          !levelCompleteOverlay.classList.contains('hidden') ||
          !levelFailedOverlay.classList.contains('hidden')
        ) {
          resetGame(true, false);
          return;
        }

        // Cancel active Rotate or EMP targeting before pausing
        if (state.rotateMode) {
          exitRotateMode();
          return;
        }
        if (state.empTargeting) {
          state.empTargeting = false;
          state.empHoverCell = null;
          syncVoltageAndStageUI(false);
          if (tutorial.active) syncTutorialBannerUI();
          return;
        }
        if (tutorial.active) {
          exitTutorial(true);
          return;
        }

        // 2. Active gameplay: Auto-Save + open Pause (or return to Start Screen if already paused)
        if (state.screen === 'playing' && !state.isGameOver) {
          saveActiveRun();
          if (state.isPaused) {
            hidePauseMenu();
            resetGame(true, false);
          } else {
            openPauseMenu();
          }
          return;
        }

        // 3. Start Screen: Double-tap back within 2 seconds to exit app
        const now = performance.now();
        if (now - lastBackExitTime < 2000) {
          capApp.exitApp();
        } else {
          lastBackExitTime = now;
          showToast(tr('pressBackAgain'));
        }
      });
    } catch {
      // Ignore if running outside native Capacitor shell
    }
  }
  setupCapacitorNativeHooks();

  // =========================================================================
  // Update Loop (Zero BFS/DFS, Zero DOM Thrashing)
  // =========================================================================
  function update(dt) {
    if (state.isPaused) return;
    state.time += dt;

    if (state.screen === 'start') {
      updateMenuDemo(dt);
    }
    if (tutorial.active) {
      updateTutorial(dt);
    }

    // Update calm ambient dots + reactive motherboard waves (gated by Background Animation toggle & Reduced Motion override)
    if (isBgAnimationActive() && state.screen === 'playing') {
      const pcbTraces = layout.pcbTraces || [];
      for (let i = 0; i < MAX_BG_PULSES; i++) {
        const p = bgPulsePool[i];
        if (!p.active) continue;
        p.progress += p.speed * dt * p.dir;
        if (p.progress > 1) p.progress -= 1;
        else if (p.progress < 0) p.progress += 1;
      }

      for (let i = 0; i < MAX_PCB_WAVES; i++) {
        const w = pcbWavePool[i];
        if (!w.active) continue;
        w.progress += w.speed * dt;
        if (w.progress >= 1 + w.tailLen) {
          w.active = false;
        } else if (w.progress >= 0.96 && w.progress - w.speed * dt < 0.96) {
          const trObj = pcbTraces[w.traceIdx];
          if (trObj) trObj.nodeGlow = 1;
        }
      }

      for (let i = 0; i < pcbTraces.length; i++) {
        if (pcbTraces[i].nodeGlow > 0) {
          pcbTraces[i].nodeGlow = Math.max(0, pcbTraces[i].nodeGlow - dt * 1.9);
        }
      }

      // Overload Frenzy: gentle rhythmic outward motherboard waves (smoothly calms when Overload ends)
      if (state.overloadMoves > 0 && !state.isGameOver && pcbTraces.length > 0) {
        overloadWaveTimer -= dt;
        if (overloadWaveTimer <= 0) {
          overloadWaveTimer = 1.15;
          let count = 0;
          for (let i = 0; i < pcbTraces.length && count < 6; i++) {
            const idx = (i * 2 + Math.floor(state.time)) % pcbTraces.length;
            if (pcbTraces[idx].isPrimary) {
              launchPcbWave(idx, count % 2 === 0 ? 'gold' : 'primary', 1.25, 0.25, 2.0, 0.68);
              count++;
            }
          }
        }
      } else {
        overloadWaveTimer = 0;
      }
    }

    if (
      state.screen === 'playing' &&
      state.mode === 'rush' &&
      !state.isGameOver &&
      !state.pendingCircuitClear
    ) {
      state.rushElapsed += dt;
      state.rushTimeLeft = Math.max(0, state.rushTimeLeft - dt);
      const secInt = Math.ceil(state.rushTimeLeft);
      if (secInt <= 20 && secInt > 0 && secInt < state.lastRushTickSec) {
        state.lastRushTickSec = secInt;
        AudioFX.rushTick(secInt <= 10);
      } else if (secInt > 20) {
        state.lastRushTickSec = 21;
      }
      syncRushTimerUI();
      if (state.rushTimeLeft <= 0) triggerGameOver('time');
    }

    if (state.hitStopTimer > 0) {
      state.hitStopTimer = Math.max(0, state.hitStopTimer - dt);
      if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
    if (state.hintFocusBoost > 0) state.hintFocusBoost = Math.max(0, state.hintFocusBoost - dt * 1.85);

    // Update pooled ~220ms "Power Snap" surge waves on newly linked blocks
    for (let i = 0; i < MAX_POWER_SNAPS; i++) {
      const ps = powerSnapPool[i];
      if (!ps.active) continue;
      ps.life += dt;
      if (ps.life >= ps.delay + ps.duration) {
        ps.active = false;
      }
    }
      return;
    }

    if (state.pendingCircuitClear) {
      state.pendingCircuitClear.timer += dt;
      if (state.pendingCircuitClear.timer >= state.pendingCircuitClear.duration) {
        resolvePendingCircuitClear();
      }
    }

    // Smooth ~250ms ease-out numeric score roll-up (instant under Reduced Motion)
    if (state.displayScore !== state.score) {
      if (profile.settings.reducedMotion) {
        state.displayScore = state.score;
        state.scoreAnimTime = state.scoreAnimDuration;
      } else {
        state.scoreAnimTime = Math.min(state.scoreAnimDuration, state.scoreAnimTime + dt);
        const t = state.scoreAnimDuration > 0 ? state.scoreAnimTime / state.scoreAnimDuration : 1;
        const eased = easeOutCubic(Math.min(1, t));
        state.displayScore = state.scoreAnimFrom + (state.score - state.scoreAnimFrom) * eased;
        if (t >= 1) state.displayScore = state.score;
      }
      const rounded = Math.round(state.displayScore);
      if (rounded !== state.lastDisplayedInt) {
        state.lastDisplayedInt = rounded;
        scoreEl.textContent = String(rounded);
      }
    }

    const termLerp = 1 - Math.exp(-11 * dt);
    state.inputTerm.visualIndex += (state.inputTerm.index - state.inputTerm.visualIndex) * termLerp;
    for (let i = 0; i < state.outputTerms.length; i++) {
      const t = state.outputTerms[i];
      t.visualIndex += (t.index - t.visualIndex) * termLerp;
    }

    if (state.boardPulseAccent > 0 && !state.pendingCircuitClear) {
      state.boardPulseAccent = Math.max(0, state.boardPulseAccent - dt * 1.9);
    }
    if (state.boardPulseGold > 0 && !state.pendingCircuitClear) {
      state.boardPulseGold = Math.max(0, state.boardPulseGold - dt * 1.7);
    }
    if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
    if (state.hintFocusBoost > 0) state.hintFocusBoost = Math.max(0, state.hintFocusBoost - dt * 1.85);

    // Update pooled ~220ms "Power Snap" surge waves on newly linked blocks
    for (let i = 0; i < MAX_POWER_SNAPS; i++) {
      const ps = powerSnapPool[i];
      if (!ps.active) continue;
      ps.life += dt;
      if (ps.life >= ps.delay + ps.duration) {
        ps.active = false;
      }
    }

    for (let r = 0; r < state.gridRows; r++) {
      const row = state.grid[r];
      for (let c = 0; c < state.gridCols; c++) {
        const cell = row[c];
        if (!cell) continue;
        if (cell.scale < 1) cell.scale = Math.min(1, cell.scale + dt * 5.2);
        if (cell.settleT !== undefined && cell.settleT < 1) {
          cell.settleT = Math.min(1, cell.settleT + dt / 0.12); // crisp 120ms settle bounce
        }
      }
    }

    for (let i = 0; i < TRAY_SLOTS; i++) {
      const p = state.tray[i];
      if (p) {
        if (p.spawnProgress < 1) p.spawnProgress = Math.min(1, p.spawnProgress + dt * 4.5);
        if (p.rotateAnim > 0) p.rotateAnim = Math.max(0, p.rotateAnim - dt * 5.6);
      }
    }
    if (state.holdPiece) {
      if (state.holdPiece.spawnProgress < 1) state.holdPiece.spawnProgress = Math.min(1, state.holdPiece.spawnProgress + dt * 4.5);
      if (state.holdPiece.rotateAnim > 0) state.holdPiece.rotateAnim = Math.max(0, state.holdPiece.rotateAnim - dt * 5.6);
    }

    if (state.drag) {
      const dragLerp = 1 - Math.exp(-32 * dt);
      const prevDragX = state.drag.currentX;
      const prevDragY = state.drag.currentY;
      state.drag.currentX += (state.drag.targetX - state.drag.currentX) * dragLerp;
      state.drag.currentY += (state.drag.targetY - state.drag.currentY) * dragLerp;
      const invDt = dt > 0.001 ? 1 / dt : 60;
      const instVx = (state.drag.currentX - prevDragX) * invDt;
      const instVy = (state.drag.currentY - prevDragY) * invDt;
      const velLerp = 1 - Math.exp(-18 * dt);
      state.drag.velX += (instVx - state.drag.velX) * velLerp;
      state.drag.velY += (instVy - state.drag.velY) * velLerp;
      if (state.drag.jellySquish !== 0 || state.drag.jellyVel !== 0) {
        const jAcc = -250 * state.drag.jellySquish - 13 * state.drag.jellyVel;
        state.drag.jellyVel += jAcc * dt;
        state.drag.jellySquish += state.drag.jellyVel * dt;
        if (Math.abs(state.drag.jellySquish) < 0.002 && Math.abs(state.drag.jellyVel) < 0.002) {
          state.drag.jellySquish = 0;
          state.drag.jellyVel = 0;
        }
      }
      state.drag.plasmaAge = (state.drag.plasmaAge || 0) + dt;
      // Scale smoothly to exact 1:1 board cellSize for razor-sharp grid alignment
      state.drag.cellSize += (layout.cellSize - state.drag.cellSize) * (1 - Math.exp(-26 * dt));
    }

    updateDynamicSkinFX(dt);

    for (let i = state.returning.length - 1; i >= 0; i--) {
      state.returning[i].life += dt;
      if (state.returning[i].life >= state.returning[i].duration) state.returning.splice(i, 1);
    }
    for (let i = 0; i < MAX_CLEARING_CELLS; i++) {
      const cc = clearingCellPool[i];
      if (!cc.active) continue;
      cc.life += dt;
      if (cc.life >= cc.duration) cc.active = false;
    }
    for (let i = 0; i < MAX_LINE_FLASHES; i++) {
      const lf = lineFlashPool[i];
      if (!lf.active) continue;
      lf.life += dt;
      if (lf.life >= lf.duration) lf.active = false;
    }
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const sw = shockwavePool[i];
      if (!sw.active) continue;
      sw.life += dt;
      if (sw.life >= sw.duration) sw.active = false;
    }
    for (let i = state.lightningBolts.length - 1; i >= 0; i--) {
      const bolt = state.lightningBolts[i];
      bolt.life += dt;
      bolt.jitterTimer -= dt;
      if (bolt.life >= bolt.duration) state.lightningBolts.splice(i, 1);
    }
    for (let i = state.laserBeams.length - 1; i >= 0; i--) {
      state.laserBeams[i].life += dt;
      if (state.laserBeams[i].life >= state.laserBeams[i].duration) state.laserBeams.splice(i, 1);
    }
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = particlePool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.duration) {
        p.active = false;
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
    }
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      const ft = floatingTextPool[i];
      if (!ft.active) continue;
      ft.life += dt;
      if (ft.life >= ft.duration) ft.active = false;
    }
    if (state.eventBanner) {
      state.eventBanner.life += dt;
      if (state.eventBanner.life >= state.eventBanner.duration) {
        if (state.eventQueue.length > 0) {
          const next = state.eventQueue.shift();
          state.eventBanner = {
            text: next.text,
            accentColor: next.accentColor,
            priority: next.priority,
            life: 0,
            duration: next.duration || 0.85,
          };
        } else {
          state.eventBanner = null;
        }
      }
    } else if (state.eventQueue.length > 0) {
      const next = state.eventQueue.shift();
      state.eventBanner = {
        text: next.text,
        accentColor: next.accentColor,
        priority: next.priority,
        life: 0,
        duration: next.duration || 0.85,
      };
    }
  }

  // =========================================================================
  // Ultra-Fast Sprite-Based Rendering (ZERO ctx.shadowBlur calls!)
  // =========================================================================
  function samplePolyline(pts, t) {
    const segs = pts.length - 1;
    if (segs <= 0) return pts[0];
    const scaled = Math.max(0, Math.min(0.9999, t)) * segs;
    const idx = scaled | 0;
    const localT = scaled - idx;
    const a = pts[idx];
    const b = pts[idx + 1];
    return { x: a.x + (b.x - a.x) * localT, y: a.y + (b.y - a.y) * localT };
  }

  function sampleSmoothPcbAtDist(trObj, dist, outPt) {
    const pts = trObj.pts;
    const cumLen = trObj.cumLen;
    const n = pts.length;
    const total = trObj.totalLen;
    if (n < 2 || total <= 0) {
      outPt.x = pts[0].x;
      outPt.y = pts[0].y;
      return 0;
    }
    if (dist <= 0) {
      outPt.x = pts[0].x;
      outPt.y = pts[0].y;
      return 0;
    }
    if (dist >= total) {
      outPt.x = pts[n - 1].x;
      outPt.y = pts[n - 1].y;
      return n - 2;
    }

    // O(log N) binary search on precomputed cumulative arc-length table
    let lo = 0;
    let hi = n - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (cumLen[mid] <= dist) lo = mid;
      else hi = mid - 1;
    }
    const segLen = cumLen[lo + 1] - cumLen[lo];
    const frac = segLen > 1e-4 ? (dist - cumLen[lo]) / segLen : 0;
    outPt.x = pts[lo].x + (pts[lo + 1].x - pts[lo].x) * frac;
    outPt.y = pts[lo].y + (pts[lo + 1].y - pts[lo].y) * frac;
    return lo;
  }

  function samplePcbTracePoint(trObj, u, outPt) {
    return sampleSmoothPcbAtDist(trObj, Math.max(0, Math.min(1, u)) * trObj.totalLen, outPt);
  }

  const _pcbHeadPt = { x: 0, y: 0 };
  const _pcbTailPt = { x: 0, y: 0 };

  function drawPcbCometPulse(targetCtx, trObj, tailDist, headDist, rgb, width, alpha, isLight, drawHeadDot = true, headDotColor = null) {
    if (headDist <= tailDist + 0.5 || alpha <= 0.01) return;
    const startSeg = sampleSmoothPcbAtDist(trObj, tailDist, _pcbTailPt);
    const endSeg = sampleSmoothPcbAtDist(trObj, headDist, _pcbHeadPt);

    // Exact path-following polyline tracing every pre-sampled rounded bend between tailDist & headDist
    targetCtx.beginPath();
    targetCtx.moveTo(_pcbTailPt.x, _pcbTailPt.y);
    const pts = trObj.pts;
    for (let k = startSeg + 1; k <= endSeg; k++) {
      targetCtx.lineTo(pts[k].x, pts[k].y);
    }
    targetCtx.lineTo(_pcbHeadPt.x, _pcbHeadPt.y);

    const spanDist = Math.hypot(_pcbHeadPt.x - _pcbTailPt.x, _pcbHeadPt.y - _pcbTailPt.y);
    const haloAlpha = alpha * (isLight ? 0.3 : 0.38);
    const coreAlpha = alpha * (isLight ? 0.9 : 0.94);

    if (spanDist > 1.5) {
      const haloGrad = targetCtx.createLinearGradient(_pcbTailPt.x, _pcbTailPt.y, _pcbHeadPt.x, _pcbHeadPt.y);
      haloGrad.addColorStop(0, `rgba(${rgb}, 0)`);
      haloGrad.addColorStop(0.55, `rgba(${rgb}, ${(haloAlpha * 0.55).toFixed(3)})`);
      haloGrad.addColorStop(1, `rgba(${rgb}, ${haloAlpha.toFixed(3)})`);
      targetCtx.strokeStyle = haloGrad;
    } else {
      targetCtx.strokeStyle = `rgba(${rgb}, ${haloAlpha.toFixed(3)})`;
    }
    targetCtx.lineWidth = width * 2.45;
    targetCtx.stroke();

    if (spanDist > 1.5) {
      const coreGrad = targetCtx.createLinearGradient(_pcbTailPt.x, _pcbTailPt.y, _pcbHeadPt.x, _pcbHeadPt.y);
      coreGrad.addColorStop(0, `rgba(${rgb}, 0)`);
      coreGrad.addColorStop(0.5, `rgba(${rgb}, ${(coreAlpha * 0.62).toFixed(3)})`);
      coreGrad.addColorStop(1, `rgba(${rgb}, ${coreAlpha.toFixed(3)})`);
      targetCtx.strokeStyle = coreGrad;
    } else {
      targetCtx.strokeStyle = `rgba(${rgb}, ${coreAlpha.toFixed(3)})`;
    }
    targetCtx.lineWidth = width;
    targetCtx.stroke();

    if (drawHeadDot) {
      targetCtx.fillStyle = `rgba(${rgb}, ${(alpha * (isLight ? 0.22 : 0.28)).toFixed(3)})`;
      targetCtx.beginPath();
      targetCtx.arc(_pcbHeadPt.x, _pcbHeadPt.y, Math.max(4.6, width * 2.3), 0, Math.PI * 2);
      targetCtx.fill();

      targetCtx.fillStyle = headDotColor || (isLight ? `rgba(${rgb}, ${alpha.toFixed(3)})` : `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
      targetCtx.beginPath();
      targetCtx.arc(_pcbHeadPt.x, _pcbHeadPt.y, Math.max(2.1, width * 0.98), 0, Math.PI * 2);
      targetCtx.fill();
    }
  }

  function drawBackgroundDataPulses(theme) {
    // Respect both the dedicated Background Animation toggle and Reduced Motion master override.
    // Static architectural PCB traces remain visible on cache.staticScene beneath this layer.
    if (!isBgAnimationActive()) return;

    const pcbTraces = layout.pcbTraces || [];
    const voltageNodes = layout.voltageNodes || [];

    // 1. Progressive Voltage Meter Perimeter Nodes
    if (voltageNodes.length > 0 && !tutorial.active) {
      const needed = getCircuitsNeededForStage(state.stage);
      const ratio = state.overloadMoves > 0 ? 1 : Math.min(1, Math.max(0, state.stageProgress / Math.max(1, needed)));
      const litCount = Math.round(ratio * voltageNodes.length);
      const nodeRgb = state.overloadMoves > 0
        ? (theme.isLight ? '217, 119, 6' : '251, 191, 36')
        : (theme.pulseARgb || theme.accentRgb);

      for (let i = 0; i < litCount; i++) {
        const vn = voltageNodes[i];
        ctx.fillStyle = `rgba(${nodeRgb}, ${theme.isLight ? 0.24 : 0.26})`;
        ctx.beginPath();
        ctx.arc(vn.x, vn.y, 5.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${nodeRgb}, ${theme.isLight ? 0.88 : 0.85})`;
        ctx.beginPath();
        ctx.arc(vn.x, vn.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (pcbTraces.length === 0) return;

    const primaryRgb = theme.pulseARgb || theme.accentRgb;
    const secondaryRgb = theme.pulseBRgb || '251, 191, 36';
    const goldRgb = theme.isLight ? '217, 119, 6' : '251, 191, 36';

    // 2. Ultra-subtle calm ambient micro-dots (quietly alive while thinking)
    const ambOuter = theme.isLight ? 0.14 : 0.12;
    const ambCore = theme.isLight ? 0.42 : 0.34;
    for (let i = 0; i < MAX_BG_PULSES; i++) {
      const p = bgPulsePool[i];
      if (!p.active) continue;
      const trObj = pcbTraces[p.traceIdx];
      if (!trObj) continue;
      samplePcbTracePoint(trObj, p.progress, _pcbHeadPt);

      ctx.fillStyle = `rgba(${primaryRgb}, ${ambOuter})`;
      ctx.beginPath();
      ctx.arc(_pcbHeadPt.x, _pcbHeadPt.y, 3.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(${primaryRgb}, ${ambCore})`;
      ctx.beginPath();
      ctx.arc(_pcbHeadPt.x, _pcbHeadPt.y, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Reactive Gameplay Energy Waves (Circuit Clear, Row/Col Clear, EMP, Overload — ZERO shadowBlur!)
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < MAX_PCB_WAVES; i++) {
      const w = pcbWavePool[i];
      if (!w.active) continue;
      const trObj = pcbTraces[w.traceIdx];
      if (!trObj) continue;

      const uHead = Math.min(1, w.progress);
      const uTail = Math.max(0, w.progress - w.tailLen);
      if (uHead <= uTail) continue;

      const fadeOut = w.progress > 1 ? Math.max(0, 1 - (w.progress - 1) / Math.max(0.01, w.tailLen)) : 1;
      const a = w.alpha * fadeOut;
      const rgb = w.tone === 'gold' ? goldRgb : w.tone === 'secondary' ? secondaryRgb : primaryRgb;

      const total = trObj.totalLen;
      const distTail = uTail * total;
      const distHead = uHead * total;
      drawPcbCometPulse(ctx, trObj, distTail, distHead, rgb, w.width, a, theme.isLight, w.progress <= 1.02, null);
    }

    // 4. Illuminated Endpoint Nodes when waves reach screen edges
    for (let i = 0; i < pcbTraces.length; i++) {
      const trObj = pcbTraces[i];
      if (trObj.nodeGlow <= 0.01) continue;
      const gAlpha = trObj.nodeGlow;
      const ep = trObj.endPt;
      ctx.fillStyle = `rgba(${primaryRgb}, ${(gAlpha * 0.3).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, 7.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = theme.isLight
        ? `rgba(${primaryRgb}, ${(gAlpha * 0.9).toFixed(3)})`
        : `rgba(255, 255, 255, ${(gAlpha * 0.9).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, 3.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawSpriteTile(x, y, size, colorName, useTraySprite = false, isGoldenChip = false) {
    if (size <= 2) return;
    if (isGoldenChip) {
      const gSpr = useTraySprite ? cache.goldenChipTray : cache.goldenChipBoard;
      if (gSpr) ctx.drawImage(gSpr, x, y, size, size);
      return;
    }
    const spr = useTraySprite ? cache.trayTiles.get(colorName) : cache.boardTiles.get(colorName);
    if (spr) ctx.drawImage(spr, x, y, size, size);
  }

  function drawPieceCentered(piece, cx, cy, cellSize, alpha = 1, useTraySprite = false, drawShadow = false) {
    if (cellSize <= 2) return;
    const w = piece.cols * cellSize;
    const h = piece.rows * cellSize;
    const startX = cx - w * 0.5;
    const startY = cy - h * 0.5;

    if (drawShadow) {
      const pad = Math.max(1.5, cellSize * 0.07);
      const r = Math.max(3, cellSize * 0.18);
      ctx.fillStyle = 'rgba(2, 6, 23, 0.32)';
      for (let rIdx = 0; rIdx < piece.rows; rIdx++) {
        for (let cIdx = 0; cIdx < piece.cols; cIdx++) {
          if (piece.shape[rIdx][cIdx]) {
            roundRectPath(
              ctx,
              startX + cIdx * cellSize + pad,
              startY + rIdx * cellSize + pad + 7,
              cellSize - pad * 2,
              cellSize - pad * 2,
              r
            );
            ctx.fill();
          }
        }
      }
    }

    const prevAlpha = ctx.globalAlpha;
    if (alpha !== 1) ctx.globalAlpha = alpha;

    const hasSpin = piece.rotateAnim > 0;
    if (hasSpin) {
      const angle = -easeOutCubic(piece.rotateAnim) * (Math.PI * 0.5);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.translate(-cx, -cy);
    }

    for (let rIdx = 0; rIdx < piece.rows; rIdx++) {
      for (let cIdx = 0; cIdx < piece.cols; cIdx++) {
        if (piece.shape[rIdx][cIdx]) {
          const tx = startX + cIdx * cellSize;
          const ty = startY + rIdx * cellSize;
          const isGold = Boolean(
            piece.goldenChip && piece.goldenChip.r === rIdx && piece.goldenChip.c === cIdx
          );
          drawSpriteTile(tx, ty, cellSize, piece.color.name, useTraySprite, isGold);

          if (piece.diode && piece.diode.r === rIdx && piece.diode.c === cIdx) {
            const dSpr = piece.diode.dir === 'h'
              ? (useTraySprite ? cache.diodeHTray : cache.diodeHOverlay)
              : (useTraySprite ? cache.diodeVTray : cache.diodeVOverlay);
            if (dSpr) ctx.drawImage(dSpr, tx, ty, cellSize, cellSize);
          } else if (piece.chargedCore && piece.chargedCore.r === rIdx && piece.chargedCore.c === cIdx) {
            const cSpr = useTraySprite ? cache.chargedCoreTray : cache.chargedCoreBoard;
            if (cSpr) ctx.drawImage(cSpr, tx, ty, cellSize, cellSize);
          }
        }
      }
    }

    if (hasSpin) ctx.restore();
    if (alpha !== 1) ctx.globalAlpha = prevAlpha;
  }

  function drawBoardDynamic(pulse, theme) {
    const { boardX, boardY, boardW, boardH, boardPad, cellSize } = layout;

    // Overload x2 Frenzy subtle pulsing bright border (cheap alpha stroke, ZERO shadowBlur)
    if (state.overloadMoves > 0 && state.screen === 'playing' && !state.isGameOver) {
      const ovPulse = 0.5 + 0.5 * Math.sin(state.time * 6.2);
      const frameX = boardX - boardPad;
      const frameY = boardY - boardPad;
      const frameW = boardW + boardPad * 2;
      const frameH = boardH + boardPad * 2;
      const frameRadius = Math.max(14, cellSize * 0.34);

      roundRectPath(ctx, frameX, frameY, frameW, frameH, frameRadius);
      ctx.strokeStyle = `rgba(${theme.accentRgb}, ${0.2 + ovPulse * 0.22})`;
      ctx.lineWidth = 8;
      ctx.stroke();

      ctx.strokeStyle = theme.accentBright;
      ctx.globalAlpha = 0.55 + ovPulse * 0.35;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Rush 90s Escalating Final Countdown Edge Pulse (<= 20s amber, <= 10s pulsing crimson, ZERO shadowBlur!)
    if (
      state.mode === 'rush' &&
      state.screen === 'playing' &&
      !state.isGameOver &&
      state.rushTimeLeft <= 20 &&
      state.boardPulseAccent <= 0 &&
      state.boardPulseGold <= 0
    ) {
      const isCritical = state.rushTimeLeft <= 10;
      const rPulse = 0.5 + 0.5 * Math.sin(state.time * (isCritical ? 8.5 : 4.5));
      const frameX = boardX - boardPad;
      const frameY = boardY - boardPad;
      const frameW = boardW + boardPad * 2;
      const frameH = boardH + boardPad * 2;
      const frameRadius = Math.max(14, cellSize * 0.34);

      roundRectPath(ctx, frameX, frameY, frameW, frameH, frameRadius);
      ctx.strokeStyle = isCritical
        ? `rgba(244, 63, 94, ${0.22 + rPulse * 0.28})`
        : `rgba(245, 158, 11, ${0.14 + rPulse * 0.16})`;
      ctx.lineWidth = isCritical ? 8 : 6.5;
      ctx.stroke();

      ctx.strokeStyle = isCritical
        ? `rgba(251, 113, 133, ${0.46 + rPulse * 0.42})`
        : `rgba(251, 191, 36, ${0.32 + rPulse * 0.28})`;
      ctx.lineWidth = isCritical ? 2.4 : 1.9;
      ctx.stroke();
    }

    // Subtle Low-Space Danger Pulse around outer board frame (alpha oscillation, ZERO shadowBlur!)
    if (state.isLowSpace && state.screen === 'playing' && !state.isGameOver && state.boardPulseAccent <= 0 && state.boardPulseGold <= 0) {
      const dangerPulse = 0.5 + 0.5 * Math.sin(state.time * 4.8);
      const frameX = boardX - boardPad;
      const frameY = boardY - boardPad;
      const frameW = boardW + boardPad * 2;
      const frameH = boardH + boardPad * 2;
      const frameRadius = Math.max(14, cellSize * 0.34);

      roundRectPath(ctx, frameX, frameY, frameW, frameH, frameRadius);
      ctx.strokeStyle = `rgba(245, 158, 11, ${0.14 + dangerPulse * 0.16})`;
      ctx.lineWidth = 7;
      ctx.stroke();

      ctx.strokeStyle = `rgba(244, 63, 94, ${0.28 + dangerPulse * 0.32})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    if (state.boardPulseAccent > 0 || state.boardPulseGold > 0) {
      const isGold = state.boardPulseGold >= state.boardPulseAccent;
      const strength = Math.max(state.boardPulseAccent, state.boardPulseGold);
      const rgb = isGold ? '251, 191, 36' : theme.accentRgb;
      const frameX = boardX - boardPad;
      const frameY = boardY - boardPad;
      const frameW = boardW + boardPad * 2;
      const frameH = boardH + boardPad * 2;
      const frameRadius = Math.max(14, cellSize * 0.34);

      roundRectPath(ctx, frameX, frameY, frameW, frameH, frameRadius);
      ctx.strokeStyle = `rgba(${rgb}, ${strength * 0.28})`;
      ctx.lineWidth = 8;
      ctx.stroke();

      ctx.strokeStyle = `rgba(${rgb}, ${strength * 0.85})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    const cellGap = Math.max(1.5, cellSize * 0.06);
    const cellR = Math.max(4, cellSize * 0.16);
    const cs = cellSize - cellGap * 2;

    const allTerms = [state.inputTerm, ...state.outputTerms];
    for (let i = 0; i < allTerms.length; i++) {
      const term = allTerms[i];
      const entry = terminalEntryCell(term);
      const ex = boardX + entry.c * cellSize + cellGap;
      const ey = boardY + entry.r * cellSize + cellGap;

      if (term.role === 'input') {
        // Source Entry Cell: ALWAYS Electric Cyan soft-filled energized tint + crisp solid edge
        const sPal = getSourcePalette(theme);
        ctx.fillStyle = `rgba(${sPal.rgb}, ${0.12 + pulse * 0.09})`;
        ctx.strokeStyle = `rgba(${sPal.rgb}, ${0.5 + pulse * 0.34})`;
        ctx.lineWidth = 1.6;
        roundRectPath(ctx, ex, ey, cs, cs, cellR);
        ctx.fill();
        ctx.stroke();
      } else {
        // Target Receiver Cell: ALWAYS Emerald Green (normal) or Prestige Gold (2x) dashed inner target frame
        const tPal = getTargetPalette(theme, term.isGolden);
        ctx.save();
        ctx.fillStyle = `rgba(${tPal.rgb}, ${0.08 + pulse * 0.06})`;
        roundRectPath(ctx, ex, ey, cs, cs, cellR);
        ctx.fill();

        const dashInset = 1.5;
        ctx.setLineDash([Math.max(4, cellSize * 0.12), Math.max(3, cellSize * 0.09)]);
        ctx.strokeStyle = `rgba(${tPal.rgb}, ${0.62 + pulse * 0.32})`;
        ctx.lineWidth = term.isGolden ? 1.9 : 1.65;
        roundRectPath(ctx, ex + dashInset, ey + dashInset, cs - dashInset * 2, cs - dashInset * 2, Math.max(3, cellR - 1));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    if (!tutorial.active && !profile.firstCircuitDone && state.screen === 'playing' && !state.pendingCircuitClear && !state.isGameOver) {
      drawOnboardingHint(theme);
    }

    const conduitBoost = state.energizedNearGoal || state.overloadMoves > 0;
    const energizedAlpha = profile.settings.reducedMotion
      ? (conduitBoost ? 0.78 : 0.66)
      : (conduitBoost ? 0.64 : 0.54) + (conduitBoost ? 0.22 : 0.18) * Math.sin(state.time * (conduitBoost ? 5.0 : 3.6));
    for (let r = 0; r < state.gridRows; r++) {
      const row = state.grid[r];
      const gy = boardY + r * cellSize;
      for (let c = 0; c < state.gridCols; c++) {
        const cell = row[c];
        if (!cell) continue;
        const gx = boardX + c * cellSize;

        const drawOneBoardCell = (dx, dy, dW, dH = dW) => {
          if (cell.isInsulator && cache.insulatorTile) {
            ctx.drawImage(cache.insulatorTile, dx, dy, dW, dH);
            return;
          }
          if (cell.isGoldenChip && cache.goldenChipBoard) {
            ctx.drawImage(cache.goldenChipBoard, dx, dy, dW, dH);
          } else {
            const spr = cache.boardTiles.get(cell.color.name);
            if (spr) ctx.drawImage(spr, dx, dy, dW, dH);
          }
          if (cell.fuseHp === 2 && cache.fuseLockedOverlay) {
            ctx.drawImage(cache.fuseLockedOverlay, dx, dy, dW, dH);
          } else if (cell.fuseHp === 1 && cache.fuseCrackedOverlay) {
            ctx.drawImage(cache.fuseCrackedOverlay, dx, dy, dW, dH);
          }
          if (cell.diodeDir) {
            const dSpr = cell.diodeDir === 'h' ? cache.diodeHOverlay : cache.diodeVOverlay;
            if (dSpr) ctx.drawImage(dSpr, dx, dy, dW, dH);
          }
          if (cell.overheatTurns > 0 && cache.overheatOverlay) {
            ctx.drawImage(cache.overheatOverlay, dx, dy, dW, dH);
            const urgent = cell.overheatTurns <= 2;
            const dSize = Math.min(dW, dH);
            ctx.save();
            ctx.font = `900 ${Math.max(11, Math.round(dSize * 0.44))}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = urgent ? '#fef08a' : '#ffffff';
            ctx.fillText(String(cell.overheatTurns), dx + dW * 0.5, dy + dH * 0.52);
            ctx.restore();
          }
          if (cell.energized && cache.energizedOverlay) {
            ctx.globalAlpha = energizedAlpha;
            ctx.drawImage(cache.energizedOverlay, dx, dy, dW, dH);
            ctx.globalAlpha = 1;
          }
        };

        const dynSpring = activeCellSprings.size > 0 ? activeCellSprings.get(r * 16 + c) : null;

        if (dynSpring && dynSpring.kind === 'jelly') {
          const sx = 1 + dynSpring.squish;
          const sy = 1 - dynSpring.squish * 0.92;
          const dw = cellSize * sx;
          const dh = cellSize * sy;
          drawOneBoardCell(
            gx + (cellSize - dw) * 0.5 + dynSpring.nudgeX,
            gy + (cellSize - dh) * 0.5 + dynSpring.nudgeY,
            dw,
            dh
          );
        } else if (cell.settleT !== undefined && cell.settleT < 1) {
          // 120ms tactile squash-and-stretch settle bounce on newly placed blocks
          const t = cell.settleT;
          let sx, sy;
          if (t < 0.42) {
            const k = Math.sin((t / 0.42) * Math.PI * 0.5);
            sx = 1 + 0.1 * k;
            sy = 1 - 0.1 * k;
          } else {
            const k = (t - 0.42) / 0.58;
            const b = Math.sin(k * Math.PI) * (1 - k) * 0.08;
            sx = 1 + 0.1 * (1 - easeOutCubic(k)) - b;
            sy = 1 - 0.1 * (1 - easeOutCubic(k)) + b;
          }
          const dw = cellSize * sx;
          const dh = cellSize * sy;
          drawOneBoardCell(gx + (cellSize - dw) * 0.5, gy + (cellSize - dh) * 0.5, dw, dh);
        } else if (cell.scale < 1) {
          const s = easeOutBack(cell.scale);
          const drawSize = cellSize * s;
          const offset = (cellSize - drawSize) * 0.5;
          drawOneBoardCell(gx + offset, gy + offset, drawSize, drawSize);
        } else {
          drawOneBoardCell(gx, gy, cellSize, cellSize);
        }

        if (dynSpring && dynSpring.kind === 'plasma' && dynSpring.life > 0) {
          drawPlasmaCellSurgeOverlay(gx, gy, cellSize, dynSpring.life / dynSpring.duration);
        }
      }
    }

    // Live Energy Conduit: continuous layered trace, directional traveling current, micro circuit pads & Power Snap surges (ZERO shadowBlur!)
    drawLiveEnergyConduit(theme);

    if (state.pendingCircuitClear) {
      const pending = state.pendingCircuitClear;
      const isGold = pending.hitGoldenChip || pending.hitGoldenTerminal;
      const chargeT = Math.min(1, pending.timer / pending.duration);
      const flash = 0.38 + 0.36 * Math.sin(state.time * 42) + chargeT * 0.25;
      const pad = Math.max(1.5, cellSize * 0.06);
      const tileR = Math.max(3, cellSize * 0.18);

      ctx.fillStyle = isGold
        ? `rgba(254, 240, 138, ${Math.min(0.84, flash * 0.72)})`
        : `rgba(${theme.accentRgb}, ${Math.min(0.75, flash * 0.6)})`;
      ctx.strokeStyle = isGold ? GOLD_CORE : theme.accentCore;
      ctx.lineWidth = 2;

      for (let i = 0; i < pending.circuitPath.length; i++) {
        const node = pending.circuitPath[i];
        roundRectPath(
          ctx,
          boardX + node.c * cellSize + pad,
          boardY + node.r * cellSize + pad,
          cellSize - pad * 2,
          cellSize - pad * 2,
          tileR
        );
        ctx.fill();
        ctx.stroke();
      }
    }

    if (state.activeHint && !(state.drag && state.drag.isValidSnap)) {
      drawActiveHintOverlay(theme, pulse);
    }
    if (state.drag && state.drag.isValidSnap) drawSnapPreview(state.drag);
    if (state.empTargeting) drawEmpTargetingOverlay(theme, pulse);

    // Instant ~90ms White/Bright Impact Flash right before cell shatter (zero-GC pool, ZERO shadowBlur)
    const IMPACT_FLASH_SEC = 0.09;
    for (let i = 0; i < MAX_CLEARING_CELLS; i++) {
      const cc = clearingCellPool[i];
      if (!cc.active) continue;
      if (cc.life < IMPACT_FLASH_SEC) {
        const ft = cc.life / IMPACT_FLASH_SEC;
        const pad = Math.max(1.2, cellSize * 0.05);
        const fx = boardX + cc.c * cellSize + pad;
        const fy = boardY + cc.r * cellSize + pad;
        const fs = cellSize - pad * 2;
        roundRectPath(ctx, fx, fy, fs, fs, Math.max(3, fs * 0.2));
        ctx.fillStyle = cc.isGold
          ? `rgba(255, 251, 235, ${1 - ft * 0.15})`
          : `rgba(255, 255, 255, ${1 - ft * 0.12})`;
        ctx.fill();
        ctx.strokeStyle = cc.isGold ? GOLD_BRIGHT : (cc.isCircuit ? theme.accentBright : cc.color.light);
        ctx.lineWidth = 2;
        ctx.stroke();
        continue;
      }

      const shatterT = Math.min(1, (cc.life - IMPACT_FLASH_SEC) / Math.max(0.08, cc.duration - IMPACT_FLASH_SEC));
      const scale = Math.max(0.01, 1 - shatterT * shatterT);
      const drawSize = cellSize * scale;
      if (drawSize <= 3) continue;
      const offset = (cellSize - drawSize) * 0.5;
      const x = boardX + cc.c * cellSize + offset;
      const y = boardY + cc.r * cellSize + offset;

      if (cc.isCircuit) {
        roundRectPath(ctx, x + 2, y + 2, drawSize - 4, drawSize - 4, Math.max(2, drawSize * 0.2));
        ctx.fillStyle = cc.isGold
          ? `rgba(251, 191, 36, ${1 - shatterT})`
          : `rgba(${theme.accentRgb}, ${1 - shatterT})`;
        ctx.fill();
      } else {
        ctx.globalAlpha = 1 - shatterT;
        drawSpriteTile(x, y, drawSize, cc.color.name, false, cc.isGold);
        ctx.globalAlpha = 1;
      }
    }

    for (let i = 0; i < MAX_LINE_FLASHES; i++) {
      const lf = lineFlashPool[i];
      if (!lf.active) continue;
      const t = lf.life / lf.duration;
      const alpha = Math.sin(t * Math.PI) * 0.52;
      ctx.fillStyle = theme.isLight ? `rgba(${theme.accentRgb}, ${alpha * 0.6})` : `rgba(255, 255, 255, ${alpha})`;
      if (lf.type === 'row') {
        roundRectPath(ctx, boardX, boardY + lf.index * cellSize + 2, boardW, cellSize - 4, 8);
      } else {
        roundRectPath(ctx, boardX + lf.index * cellSize + 2, boardY, cellSize - 4, boardH, 8);
      }
      ctx.fill();
    }

    // Diode / Line Blaster crisp laser beam sweeps (layered strokes, ZERO shadowBlur)
    for (let i = 0; i < state.laserBeams.length; i++) {
      const lb = state.laserBeams[i];
      const t = lb.life / lb.duration;
      const alpha = Math.max(0, 1 - t * t);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (lb.type === 'h') {
        const y = boardY + (lb.index + 0.5) * cellSize;
        ctx.moveTo(boardX - 6, y);
        ctx.lineTo(boardX + boardW + 6, y);
      } else {
        const x = boardX + (lb.index + 0.5) * cellSize;
        ctx.moveTo(x, boardY - 6);
        ctx.lineTo(x, boardY + boardH + 6);
      }
      if (isPerfGraphics()) {
        ctx.strokeStyle = theme.accentBright;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = Math.max(4, cellSize * 0.14);
        ctx.stroke();
      } else {
        ctx.strokeStyle = `rgba(${theme.accentRgb}, ${alpha * 0.32})`;
        ctx.lineWidth = Math.max(14, cellSize * 0.48) * (1 - t * 0.35);
        ctx.stroke();

        ctx.strokeStyle = theme.accentBright;
        ctx.globalAlpha = alpha * 0.85;
        ctx.lineWidth = Math.max(5.5, cellSize * 0.18) * (1 - t * 0.3);
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = alpha;
        ctx.lineWidth = Math.max(2.2, cellSize * 0.08);
        ctx.stroke();
      }
      ctx.restore();
    }

    const perfGfx = isPerfGraphics();
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const sw = shockwavePool[i];
      if (!sw.active) continue;
      const t = sw.life / sw.duration;
      const radius = sw.maxRadius * easeOutCubic(t);
      const alpha = Math.max(0, 1 - t);
      const rgb = sw.isGold ? '251, 191, 36' : theme.accentRgb;

      ctx.beginPath();
      ctx.arc(sw.x, sw.y, radius, 0, Math.PI * 2);
      if (perfGfx) {
        ctx.strokeStyle = sw.isGold ? `rgba(254, 240, 138, ${alpha})` : `rgba(${rgb}, ${alpha})`;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      } else {
        ctx.strokeStyle = `rgba(${rgb}, ${alpha * 0.28})`;
        ctx.lineWidth = 10 * (1 - t * 0.5);
        ctx.stroke();

        ctx.strokeStyle = sw.isGold ? `rgba(254, 240, 138, ${alpha})` : `rgba(255, 255, 255, ${alpha})`;
        ctx.lineWidth = 3 * (1 - t * 0.4);
        ctx.stroke();
      }
    }

    for (let i = 0; i < allTerms.length; i++) {
      const term = allTerms[i];
      const isActive = state.energizedTermIds.has(i);
      const phasePulse = i % 2 === 0 ? pulse : 1 - pulse * 0.6;
      drawTerminalNode(term, isActive, phasePulse, theme);
    }

    drawLightningBolts(theme);
  }

  function drawLiveEnergyConduit(theme) {
    // Sleek "Gap Micro-Bridges" (spanning ONLY the narrow gap between touching energized edges —
    // ZERO center-to-center mesh lines or hollow dots slicing across block faces!) + Edge-Hugging Power Snap.
    const hasSourcePower = state.energizedTermIds.has(0);
    const edges = state.energizedEdges;
    const { boardX, boardY, cellSize } = layout;
    const isLight = Boolean(theme.isLight);
    const reduced = Boolean(profile.settings.reducedMotion);
    const boosted = state.energizedNearGoal || state.overloadMoves > 0;

    const tilePad = Math.min(cellSize * 0.14, Math.max(1.2, cellSize * 0.055));
    const bridgeTuck = 0.6; // tiny edge tuck into bevel so pins never float disconnected

    // Theme-aware plasma pin palette across all Arena Themes
    const haloRgb = isLight ? '2, 132, 199' : (theme.pulseARgb || theme.accentRgb);
    const outerStroke = isLight ? '#0284c7' : theme.accentBright;
    const coreStroke = isLight ? '#f0f9ff' : '#ffffff';

    if (hasSourcePower) {
      const inEntry = terminalEntryCell(state.inputTerm);
      const anchor = terminalAnchor(state.inputTerm, true);
      const side = state.inputTerm.side;
      const cellLeft = boardX + inEntry.c * cellSize;
      const cellTop = boardY + inEntry.r * cellSize;
      let termEdgeX = cellLeft + cellSize * 0.5;
      let termEdgeY = cellTop + cellSize * 0.5;
      if (side === 'left') termEdgeX = cellLeft + tilePad + bridgeTuck;
      else if (side === 'right') termEdgeX = cellLeft + cellSize - tilePad - bridgeTuck;
      else if (side === 'top') termEdgeY = cellTop + tilePad + bridgeTuck;
      else termEdgeY = cellTop + cellSize - tilePad - bridgeTuck;

      const breath = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(state.time * (boosted ? 5.4 : 3.6));

      ctx.save();
      ctx.lineCap = 'round';

      // 1. Base Gap Micro-Bridges batched into a single crisp 3-pass draw (ZERO shadowBlur!)
      ctx.beginPath();
      // Source terminal prong -> outer edge of first connected block
      ctx.moveTo(anchor.prongX, anchor.prongY);
      ctx.lineTo(termEdgeX, termEdgeY);

      // Block-to-block gap plasma pins (ONLY across the narrow gap between adjacent tile edges)
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i];
        if (e.r1 === e.r2) {
          const boundaryX = boardX + Math.max(e.c1, e.c2) * cellSize;
          const midY = boardY + (e.r1 + 0.5) * cellSize;
          ctx.moveTo(boundaryX - tilePad - bridgeTuck, midY);
          ctx.lineTo(boundaryX + tilePad + bridgeTuck, midY);
        } else {
          const midX = boardX + (e.c1 + 0.5) * cellSize;
          const boundaryY = boardY + Math.max(e.r1, e.r2) * cellSize;
          ctx.moveTo(midX, boundaryY - tilePad - bridgeTuck);
          ctx.lineTo(midX, boundaryY + tilePad + bridgeTuck);
        }
      }

      // Pass A: Soft energy aura spanning the gap
      ctx.strokeStyle = `rgba(${haloRgb}, ${(isLight ? 0.28 : 0.3) + breath * 0.14})`;
      ctx.lineWidth = Math.max(6.4, cellSize * 0.175);
      ctx.stroke();

      // Pass B: Crisp theme-accented plasma pin
      ctx.strokeStyle = outerStroke;
      ctx.globalAlpha = isLight ? 0.92 : (0.78 + breath * 0.16);
      ctx.lineWidth = Math.max(3.0, cellSize * 0.082);
      ctx.stroke();

      // Pass C: Bright white / ice-white luminous core filament
      ctx.strokeStyle = coreStroke;
      ctx.globalAlpha = isLight ? 0.94 : (0.82 + breath * 0.16);
      ctx.lineWidth = Math.max(1.3, cellSize * 0.036);
      ctx.stroke();

      // 2. Gentle Outward Traveling Shimmer across Gap Pins using cached distFromSource
      if (!reduced) {
        const flowSpeed = boosted ? 5.8 : 3.4;
        const tPhase = state.time * flowSpeed;
        const drawPinShimmer = (x1, y1, x2, y2, distFrom) => {
          const raw = 0.5 + 0.5 * Math.cos(tPhase - distFrom * 1.15);
          const crest = raw * raw * raw * raw; // crisp traveling pulse crest
          if (crest < 0.12) return;

          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);

          ctx.globalAlpha = 1;
          ctx.strokeStyle = `rgba(${haloRgb}, ${(crest * (boosted ? 0.55 : 0.42)).toFixed(3)})`;
          ctx.lineWidth = Math.max(8.2, cellSize * 0.23);
          ctx.stroke();

          ctx.strokeStyle = coreStroke;
          ctx.globalAlpha = Math.min(1, crest * (boosted ? 1.0 : 0.88));
          ctx.lineWidth = Math.max(2.2, cellSize * 0.062);
          ctx.stroke();
        };

        drawPinShimmer(anchor.prongX, anchor.prongY, termEdgeX, termEdgeY, -1);
        for (let i = 0; i < edges.length; i++) {
          const e = edges[i];
          if (e.r1 === e.r2) {
            const boundaryX = boardX + Math.max(e.c1, e.c2) * cellSize;
            const midY = boardY + (e.r1 + 0.5) * cellSize;
            drawPinShimmer(boundaryX - tilePad - bridgeTuck, midY, boundaryX + tilePad + bridgeTuck, midY, e.distFrom);
          } else {
            const midX = boardX + (e.c1 + 0.5) * cellSize;
            const boundaryY = boardY + Math.max(e.r1, e.r2) * cellSize;
            drawPinShimmer(midX, boundaryY - tilePad - bridgeTuck, midX, boundaryY + tilePad + bridgeTuck, e.distFrom);
          }
        }
      }

      ctx.restore();
    }

    // 3. Edge-Hugging ~220ms "Power Snap" Inner-Rim Flash on Newly Connected Cells (zero center clutter!)
    let anySnap = false;
    for (let i = 0; i < MAX_POWER_SNAPS; i++) {
      if (powerSnapPool[i].active) { anySnap = true; break; }
    }
    if (anySnap) {
      const ts = cellSize - tilePad * 2;
      const snapInset = Math.max(1.6, ts * 0.06);
      const snapSize = Math.max(4, ts - snapInset * 2);
      const snapR = Math.max(2, ts * 0.2 - snapInset * 0.6);

      ctx.save();
      for (let i = 0; i < MAX_POWER_SNAPS; i++) {
        const ps = powerSnapPool[i];
        if (!ps.active || ps.life < ps.delay) continue;
        const t = Math.min(1, (ps.life - ps.delay) / ps.duration);
        const inv = 1 - t;
        const gx = boardX + ps.c * cellSize + tilePad + snapInset;
        const gy = boardY + ps.r * cellSize + tilePad + snapInset;

        // Brief bright edge-hugging surge wash + luminous rim flash
        roundRectPath(ctx, gx, gy, snapSize, snapSize, snapR);
        ctx.fillStyle = isLight
          ? `rgba(240, 249, 255, ${(inv * inv * 0.36).toFixed(3)})`
          : `rgba(255, 255, 255, ${(inv * inv * 0.28).toFixed(3)})`;
        ctx.fill();

        ctx.strokeStyle = `rgba(${haloRgb}, ${(inv * 0.6).toFixed(3)})`;
        ctx.lineWidth = Math.max(3.8, cellSize * 0.1) * (0.65 + 0.35 * inv);
        ctx.stroke();

        ctx.strokeStyle = isLight
          ? `rgba(240, 249, 255, ${(inv * 0.95).toFixed(3)})`
          : `rgba(255, 255, 255, ${(inv * 0.95).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.5, cellSize * 0.04);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawOnboardingHint(theme) {
    const out = state.outputTerms[0];
    if (!out) return;
    const a = terminalEntryCell(state.inputTerm);
    const b = terminalEntryCell(out);
    const x1 = layout.boardX + (a.c + 0.5) * layout.cellSize;
    const y1 = layout.boardY + (a.r + 0.5) * layout.cellSize;
    const x2 = layout.boardX + (b.c + 0.5) * layout.cellSize;
    const y2 = layout.boardY + (b.r + 0.5) * layout.cellSize;
    const midX = (x1 + x2) * 0.5;
    const midY = (y1 + y2) * 0.5 - layout.cellSize * 0.85;

    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.lineDashOffset = -state.time * 28;
    ctx.strokeStyle = `rgba(${theme.accentRgb}, ${theme.isLight ? 0.65 : 0.48})`;
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(midX, midY, x2, y2);
    ctx.stroke();
    ctx.setLineDash([]);

    const text = tr('onboardingHint');
    ctx.font = '700 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const tw = ctx.measureText(text).width;
    const pw = Math.min(layout.boardW - 10, tw + 22);
    const ph = 26;
    const px = layout.boardX + layout.boardW * 0.5 - pw * 0.5;
    const py = layout.boardY + Math.max(8, layout.cellSize * 0.22);

    roundRectPath(ctx, px, py, pw, ph, 13);
    ctx.fillStyle = theme.isLight ? 'rgba(255, 255, 255, 0.94)' : 'rgba(8, 13, 26, 0.86)';
    ctx.fill();
    ctx.strokeStyle = `rgba(${theme.accentRgb}, 0.65)`;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = theme.isLight ? '#0f172a' : theme.accentBright;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, layout.boardX + layout.boardW * 0.5, py + ph * 0.5 + 0.5, pw - 10);
    ctx.restore();
  }

  function drawEmpTargetingOverlay(theme, pulse) {
    const { boardX, boardY, boardW, boardH, cellSize } = layout;

    roundRectPath(ctx, boardX - 2, boardY - 2, boardW + 4, boardH + 4, 10);
    ctx.strokeStyle = `rgba(244, 63, 94, ${0.4 + pulse * 0.4})`;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const target = state.empHoverCell || { r: Math.floor(state.gridRows / 2), c: Math.floor(state.gridCols / 2) };
    const r0 = Math.max(0, target.r - 1);
    const r1 = Math.min(state.gridRows - 1, target.r + 1);
    const c0 = Math.max(0, target.c - 1);
    const c1 = Math.min(state.gridCols - 1, target.c + 1);

    const bx = boardX + c0 * cellSize + 2;
    const by = boardY + r0 * cellSize + 2;
    const bw = (c1 - c0 + 1) * cellSize - 4;
    const bh = (r1 - r0 + 1) * cellSize - 4;

    roundRectPath(ctx, bx, by, bw, bh, 10);
    ctx.fillStyle = `rgba(${theme.accentRgb}, ${0.16 + pulse * 0.12})`;
    ctx.fill();
    ctx.strokeStyle = `rgba(244, 63, 94, ${0.7 + pulse * 0.3})`;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    const label = tr('empTargetHint');
    ctx.save();
    ctx.font = '800 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const tw = ctx.measureText(label).width;
    const pw = Math.min(boardW - 8, tw + 20);
    const ph = 24;
    const px = boardX + boardW * 0.5 - pw * 0.5;
    const py = boardY + 8;

    roundRectPath(ctx, px, py, pw, ph, 12);
    ctx.fillStyle = 'rgba(136, 19, 55, 0.94)';
    ctx.fill();
    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = '#fff1f2';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, boardX + boardW * 0.5, py + ph * 0.5 + 0.5, pw - 10);
    ctx.restore();
  }

  function drawSnapPreview(drag) {
    const { boardX, boardY, boardW, boardH, cellSize } = layout;
    const { piece, snapRow, snapCol, previewRows, previewCols, previewCircuit } = drag;
    const theme = getActiveTheme();

    // 1. Live Row / Column Clear Preview (crisp pulsing fill + inner border, ZERO shadowBlur)
    if (previewRows.length > 0 || previewCols.length > 0) {
      const pulseWave = 0.5 + 0.5 * Math.sin(state.time * 10);
      const fillAlpha = (theme.isLight ? 0.18 : 0.2) + pulseWave * 0.14;
      const strokeAlpha = 0.58 + pulseWave * 0.36;
      const isCross = previewRows.length >= 1 && previewCols.length >= 1;
      const rgb = isCross ? '251, 191, 36' : theme.accentRgb;

      ctx.fillStyle = `rgba(${rgb}, ${fillAlpha})`;
      ctx.strokeStyle = isCross ? `rgba(254, 240, 138, ${strokeAlpha})` : `rgba(${rgb}, ${strokeAlpha})`;
      ctx.lineWidth = isCross ? 2.2 : 1.8;

      for (let i = 0; i < previewRows.length; i++) {
        roundRectPath(ctx, boardX + 2, boardY + previewRows[i] * cellSize + 2, boardW - 4, cellSize - 4, 8);
        ctx.fill();
        ctx.stroke();
      }
      for (let i = 0; i < previewCols.length; i++) {
        roundRectPath(ctx, boardX + previewCols[i] * cellSize + 2, boardY + 2, cellSize - 4, boardH - 4, 8);
        ctx.fill();
        ctx.stroke();
      }
    }

    const pad = Math.max(1.5, cellSize * 0.06);
    const r = Math.max(3, cellSize * 0.18);

    // 2. Ghost Piece Snap Preview
    for (let rIdx = 0; rIdx < piece.rows; rIdx++) {
      for (let cIdx = 0; cIdx < piece.cols; cIdx++) {
        if (!piece.shape[rIdx][cIdx]) continue;
        const gx = boardX + (snapCol + cIdx) * cellSize;
        const gy = boardY + (snapRow + rIdx) * cellSize;
        const isGold = Boolean(
          piece.goldenChip && piece.goldenChip.r === rIdx && piece.goldenChip.c === cIdx
        );

        ctx.globalAlpha = 0.42;
        drawSpriteTile(gx, gy, cellSize, piece.color.name, false, isGold);

        ctx.globalAlpha = 0.88;
        ctx.strokeStyle = isGold ? GOLD_BRIGHT : piece.color.light;
        ctx.lineWidth = 1.6;
        roundRectPath(ctx, gx + pad, gy + pad, cellSize - pad * 2, cellSize - pad * 2, r);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // 3. Live Predicted Circuit Path Preview (Animated flowing dashed energy arc, ZERO shadowBlur!)
    if (previewCircuit && previewCircuit.path && previewCircuit.path.length > 0) {
      const cPulse = 0.5 + 0.5 * Math.sin(state.time * 11);
      const isGold = previewCircuit.isGolden;
      const rgb = isGold ? '251, 191, 36' : theme.accentRgb;
      const bright = isGold ? GOLD_BRIGHT : theme.accentBright;
      const path = previewCircuit.path;

      // Subtle glowing rim on every cell along the predicted circuit path
      ctx.fillStyle = `rgba(${rgb}, ${0.14 + cPulse * 0.12})`;
      ctx.strokeStyle = `rgba(${rgb}, ${0.5 + cPulse * 0.35})`;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < path.length; i++) {
        const node = path[i];
        roundRectPath(
          ctx,
          boardX + node.c * cellSize + pad,
          boardY + node.r * cellSize + pad,
          cellSize - pad * 2,
          cellSize - pad * 2,
          r
        );
        ctx.fill();
        ctx.stroke();
      }

      // Animated dashed flowing current line from ⚡ Source through path to Target socket
      const startAnchor = terminalAnchor(state.inputTerm, true);
      const endAnchor = terminalAnchor(previewCircuit.outputTerm, true);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(startAnchor.x, startAnchor.y);
      for (let i = 0; i < path.length; i++) {
        ctx.lineTo(
          boardX + (path[i].c + 0.5) * cellSize,
          boardY + (path[i].r + 0.5) * cellSize
        );
      }
      ctx.lineTo(endAnchor.x, endAnchor.y);

      // Soft outer energy channel
      ctx.strokeStyle = `rgba(${rgb}, ${0.28 + cPulse * 0.18})`;
      ctx.lineWidth = Math.max(9, cellSize * 0.28);
      ctx.stroke();

      // Animated flowing dashed bright core
      ctx.setLineDash([10, 7]);
      ctx.lineDashOffset = -state.time * 54;
      ctx.strokeStyle = bright;
      ctx.lineWidth = Math.max(3.2, cellSize * 0.1);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.72 + cPulse * 0.28;
      ctx.lineWidth = Math.max(1.5, cellSize * 0.045);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawTerminalNode(term, isActive, pulse, theme) {
    const { termRadius } = layout;
    const anchor = terminalAnchor(term, true);
    const isInput = term.role === 'input';
    const isGold = Boolean(term.isGolden);
    const isPreviewLit = !isInput && Boolean(
      state.drag && state.drag.isValidSnap && state.drag.previewCircuit && state.drag.previewCircuit.outputTerm === term
    );
    const isReceiverLit = !isInput && (isActive || isPreviewLit);

    const tPal = isInput
      ? getSourcePalette(theme)
      : getTargetPalette(theme, isGold);

    const rgb = tPal.rgb;
    const primary = tPal.primary;
    const bright = tPal.bright;

    // Connector prong linking terminal housing to the board edge
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(anchor.x, anchor.y);
    ctx.lineTo(anchor.prongX, anchor.prongY);
    ctx.strokeStyle = `rgba(${rgb}, ${(isInput || isReceiverLit ? 0.34 : 0.18) + pulse * (isInput || isReceiverLit ? 0.22 : 0.12)})`;
    ctx.lineWidth = Math.max(7, termRadius * 0.75);
    ctx.stroke();

    ctx.strokeStyle = isInput || isReceiverLit ? bright : primary;
    ctx.lineWidth = Math.max(2.6, termRadius * 0.32);
    ctx.stroke();

    // Source-only inward-pointing directional chevron pointing straight into the entry cell
    if (isInput) {
      const dx = anchor.prongX - anchor.x;
      const dy = anchor.prongY - anchor.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = dx / len;
      const uy = dy / len;
      const px = -uy;
      const py = ux;
      const tipX = anchor.prongX + ux * Math.max(2.5, termRadius * 0.22);
      const tipY = anchor.prongY + uy * Math.max(2.5, termRadius * 0.22);
      const back = Math.max(4.2, termRadius * 0.38);
      const halfW = Math.max(3.6, termRadius * 0.34);

      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX - ux * back + px * halfW, tipY - uy * back + py * halfW);
      ctx.lineTo(tipX - ux * back - px * halfW, tipY - uy * back - py * halfW);
      ctx.closePath();
      ctx.fillStyle = theme.isLight ? primary : bright;
      ctx.fill();
      ctx.strokeStyle = theme.isLight ? '#ffffff' : '#082f49';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    const haloSpr = isInput ? cache.accentHalo : isGold ? cache.goldHalo : (cache.targetHalo || cache.accentHalo);
    if (haloSpr) {
      const scale = isInput
        ? 0.98 + pulse * 0.26
        : isReceiverLit
          ? 1.06 + pulse * 0.28
          : 0.86 + pulse * 0.16;
      const drawSize = cache.haloSize * scale;
      ctx.globalAlpha = isInput ? 1 : (isReceiverLit ? 0.98 : isGold ? 0.88 : 0.52);
      ctx.drawImage(haloSpr, anchor.x - drawSize * 0.5, anchor.y - drawSize * 0.5, drawSize, drawSize);
      ctx.globalAlpha = 1;
    }

    const sockSpr = isInput
      ? cache.inputSocket
      : isGold
        ? (isReceiverLit && cache.goldLitSocket ? cache.goldLitSocket : cache.goldSocket)
        : (isReceiverLit && cache.targetLitSocket ? cache.targetLitSocket : cache.accentSocket);
    if (sockSpr) {
      const sockSize = cache.socketSize;
      ctx.drawImage(sockSpr, anchor.x - sockSize * 0.5, anchor.y - sockSize * 0.5, sockSize, sockSize);
    }

    if (isGold) {
      ctx.save();
      ctx.font = `900 ${Math.max(8, Math.round(termRadius * 0.72))}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#451a03';
      ctx.fillText('2x', anchor.x, anchor.y + 0.5);
      ctx.restore();
    }

    // Shifting Socket countdown pip badge positioned cleanly on outer corner so it NEVER obscures the crosshair icon
    if (isShiftingSocketActive() && term === state.outputTerms[0]) {
      const pipR = Math.max(6.2, termRadius * 0.5);
      const px = anchor.x + (term.side === 'left' ? -termRadius * 0.95 : termRadius * 0.95);
      const py = anchor.y - termRadius * 0.95;
      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, pipR, 0, Math.PI * 2);
      ctx.fillStyle = state.shiftCountdown <= 2 ? '#e11d48' : '#0f172a';
      ctx.fill();
      ctx.strokeStyle = state.shiftCountdown <= 2 ? '#fda4af' : bright;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.font = `900 ${Math.max(8, Math.round(pipR * 1.24))}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(String(state.shiftCountdown), px, py + 0.5);
      ctx.restore();
    }
  }

  // Reusable typed-array scratch buffers for Zero-GC lightning bolt generation
  const _boltSrcX = new Float32Array(128);
  const _boltSrcY = new Float32Array(128);

  function drawLightningBolts(theme) {
    if (state.lightningBolts.length === 0) return;
    const { boardX, boardY, cellSize } = layout;
    const perf = isPerfGraphics();

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let bIdx = 0; bIdx < state.lightningBolts.length; bIdx++) {
      const bolt = state.lightningBolts[bIdx];
      const hold = bolt.holdDuration || 0.35;
      const fadeProgress = bolt.life <= hold ? 0 : (bolt.life - hold) / Math.max(0.01, bolt.duration - hold);
      const alpha = Math.max(0, 1 - fadeProgress * fadeProgress) * (bolt.isDemo ? 0.58 : 1);

      if (!bolt.jaggedX || bolt.jitterTimer <= 0) {
        bolt.jitterTimer = perf ? 0.068 : 0.04;
        const startAnchor = terminalAnchor(bolt.inputTerm, false);
        const endAnchor = terminalAnchor(bolt.outputTerm, false);
        const pathLen = Math.min(120, bolt.path.length);
        const srcCount = pathLen + 2;
        _boltSrcX[0] = startAnchor.x;
        _boltSrcY[0] = startAnchor.y;
        for (let i = 0; i < pathLen; i++) {
          const node = bolt.path[i];
          _boltSrcX[i + 1] = boardX + (node.c + 0.5) * cellSize;
          _boltSrcY[i + 1] = boardY + (node.r + 0.5) * cellSize;
        }
        _boltSrcX[srcCount - 1] = endAnchor.x;
        _boltSrcY[srcCount - 1] = endAnchor.y;

        const outCount = perf ? (srcCount - 1) * 2 + 1 : (srcCount - 1) * 3 + 1;
        if (!bolt.jaggedX || bolt.jaggedX.length < outCount) {
          bolt.jaggedX = new Float32Array(outCount);
          bolt.jaggedY = new Float32Array(outCount);
        }
        bolt.jaggedLen = outCount;

        const jx = bolt.jaggedX;
        const jy = bolt.jaggedY;
        const jitterAmt = cellSize * (perf ? 0.16 : 0.24) * (1 - fadeProgress * 0.4);
        let wi = 0;
        jx[wi] = _boltSrcX[0];
        jy[wi++] = _boltSrcY[0];
        for (let i = 0; i < srcCount - 1; i++) {
          const ax = _boltSrcX[i];
          const ay = _boltSrcY[i];
          const bx = _boltSrcX[i + 1];
          const by = _boltSrcY[i + 1];
          if (perf) {
            jx[wi] = ax + (bx - ax) * 0.5 + (Math.random() - 0.5) * jitterAmt;
            jy[wi++] = ay + (by - ay) * 0.5 + (Math.random() - 0.5) * jitterAmt;
          } else {
            jx[wi] = ax + (bx - ax) * 0.33 + (Math.random() - 0.5) * jitterAmt;
            jy[wi++] = ay + (by - ay) * 0.33 + (Math.random() - 0.5) * jitterAmt;
            jx[wi] = ax + (bx - ax) * 0.67 + (Math.random() - 0.5) * jitterAmt;
            jy[wi++] = ay + (by - ay) * 0.67 + (Math.random() - 0.5) * jitterAmt;
          }
          jx[wi] = bx;
          jy[wi++] = by;
        }
      }

      const jx = bolt.jaggedX;
      const jy = bolt.jaggedY;
      const jLen = bolt.jaggedLen || 0;
      if (jLen < 2) continue;

      const rgb = bolt.isGolden ? '251, 191, 36' : theme.accentRgb;
      const bright = bolt.isGolden ? GOLD_BRIGHT : theme.accentBright;

      ctx.beginPath();
      ctx.moveTo(jx[0], jy[0]);
      for (let i = 1; i < jLen; i++) ctx.lineTo(jx[i], jy[i]);

      if (perf) {
        // Performance Mode: Single crisp high-visibility stroke pass (zero multi-layer overdraw!)
        ctx.strokeStyle = bolt.surgeColor ? bolt.surgeColor.light : (bolt.isGolden ? GOLD_BRIGHT : bright);
        ctx.globalAlpha = alpha;
        ctx.lineWidth = Math.max(3.4, cellSize * 0.11);
        ctx.stroke();
        ctx.globalAlpha = 1;
        continue;
      }

      // High Mode: Sleek 3-pass layered glow (eliminates redundant stacked alpha passes, ZERO shadowBlur!)
      ctx.strokeStyle = bolt.surgeColor
        ? bolt.surgeColor.base
        : `rgba(${rgb}, ${alpha * 0.34})`;
      ctx.globalAlpha = bolt.surgeColor ? alpha * 0.42 : 1;
      ctx.lineWidth = Math.max(12, cellSize * (bolt.isGolden ? 0.42 : 0.36));
      ctx.stroke();

      ctx.strokeStyle = bolt.surgeColor ? bolt.surgeColor.light : bright;
      ctx.globalAlpha = alpha * 0.9;
      ctx.lineWidth = Math.max(4.5, cellSize * 0.14);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = alpha;
      ctx.lineWidth = Math.max(2, cellSize * 0.065);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawShapeGhostSilhouette(shape, cx, cy, cellSize, strokeColor, fillColor, dashed = true) {
    if (!shape || cellSize <= 2) return;
    const rows = shape.length;
    const cols = shape[0].length;
    const startX = cx - cols * cellSize * 0.5;
    const startY = cy - rows * cellSize * 0.5;
    const pad = Math.max(1.2, cellSize * 0.08);
    const rad = Math.max(2.5, cellSize * 0.2);

    ctx.save();
    if (dashed) ctx.setLineDash([4, 3]);
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = fillColor;
    ctx.lineWidth = 1.5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!shape[r][c]) continue;
        roundRectPath(ctx, startX + c * cellSize + pad, startY + r * cellSize + pad, cellSize - pad * 2, cellSize - pad * 2, rad);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawRotateCornerCue(x, y, theme, pulse) {
    ctx.save();
    ctx.strokeStyle = `rgba(${theme.accentRgb}, ${0.58 + pulse * 0.38})`;
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y, 5.2, -Math.PI * 0.75, Math.PI * 0.55);
    ctx.stroke();
    // Tiny CW arrowhead
    const ax = x + Math.cos(Math.PI * 0.55) * 5.2;
    const ay = y + Math.sin(Math.PI * 0.55) * 5.2;
    ctx.beginPath();
    ctx.moveTo(ax - 2.6, ay - 1.6);
    ctx.lineTo(ax, ay);
    ctx.lineTo(ax + 1.8, ay - 2.8);
    ctx.stroke();
    ctx.restore();
  }

  // Uniform Tray Cell Scale + Overflow-Clamp ONLY for oversized 4-5 cell pieces (keeps 1x1, L, 2x2, 3x3 100% consistent!)
  function getSlotPieceCellSize(piece, slot, isHold = false) {
    const base = layout.trayCellSize;
    if (!piece || !slot) return base;
    const padX = Math.max(10, slot.w * 0.12);
    const padY = isHold ? Math.max(22, slot.h * 0.22) : Math.max(10, slot.h * 0.12);
    const maxW = Math.max(16, slot.w - padX * 2);
    const maxH = Math.max(16, slot.h - padY * 2);
    const cols = Math.max(1, piece.cols || (piece.shape && piece.shape[0] ? piece.shape[0].length : 1));
    const rows = Math.max(1, piece.rows || (piece.shape ? piece.shape.length : 1));
    const fitCap = Math.min(maxW / cols, maxH / rows);
    return Math.max(9, Math.min(base, fitCap));
  }

  // Crisp Pulsing Smart Hint Target Silhouette on Board (ZERO shadowBlur, 60-120 FPS)
  function drawActiveHintOverlay(theme, pulse) {
    const hint = state.activeHint;
    if (!hint || !hint.piece) return;
    if (!isHintStillValid(hint)) {
      state.activeHint = null;
      syncVoltageAndStageUI(false);
      return;
    }
    const { boardX, boardY, cellSize } = layout;
    const boost = state.hintFocusBoost || 0;
    const pad = Math.max(2, cellSize * 0.08);
    const tileR = Math.max(4, cellSize * 0.2);
    const fillAlpha = Math.min(0.55, 0.22 + pulse * 0.16 + boost * 0.2);
    const strokeAlpha = Math.min(1, 0.78 + pulse * 0.22);
    const strokeCol = theme.isLight ? '#d97706' : GOLD_BRIGHT;
    const fillCol = theme.isLight ? `rgba(245, 158, 11, ${fillAlpha})` : `rgba(251, 191, 36, ${fillAlpha})`;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([Math.max(4, cellSize * 0.16), Math.max(3, cellSize * 0.1)]);
    ctx.lineDashOffset = -(state.time * 24);

    const shape = hint.piece.shape;
    for (let pr = 0; pr < shape.length; pr++) {
      for (let pc = 0; pc < shape[pr].length; pc++) {
        if (!shape[pr][pc]) continue;
        const gx = boardX + (hint.c + pc) * cellSize + pad;
        const gy = boardY + (hint.r + pr) * cellSize + pad;
        const gs = cellSize - pad * 2;

        // Expanding focus echo ring on initial hint tap / re-tap (pure stroke, 0 shadowBlur)
        if (boost > 0.02) {
          const expand = (1 - boost) * 6;
          ctx.save();
          ctx.setLineDash([]);
          ctx.globalAlpha = boost * 0.75;
          roundRectPath(ctx, gx - expand, gy - expand, gs + expand * 2, gs + expand * 2, tileR + expand * 0.4);
          ctx.strokeStyle = theme.isLight ? '#0284c7' : GOLD_CORE;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }

        roundRectPath(ctx, gx, gy, gs, gs, tileR);
        ctx.fillStyle = fillCol;
        ctx.fill();

        ctx.globalAlpha = strokeAlpha;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Crisp inner center dot for instant visibility on both dark & Arctic Lab themes
        ctx.beginPath();
        ctx.arc(gx + gs * 0.5, gy + gs * 0.5, Math.max(2.4, cellSize * 0.095), 0, Math.PI * 2);
        ctx.fillStyle = theme.isLight ? '#b45309' : GOLD_CORE;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawTrayPieces(theme) {
    const { slotRects, holdRect, trayCellSize } = layout;
    const rotPulse = state.rotateMode ? 0.45 + 0.45 * Math.sin(state.time * 7.5) : 0;

    // Draw Hold pocket icon, label & active hover highlight
    if (holdRect) {
      const hovering = Boolean(state.drag && state.drag.hoveringHold);
      if (hovering) {
        // Clear visual confirmation when Hold is explicitly armed (piece visual center inside Hold inner drop zone)
        roundRectPath(ctx, holdRect.x - 2, holdRect.y - 2, holdRect.w + 4, holdRect.h + 4, 18);
        ctx.fillStyle = `rgba(${theme.accentRgb}, ${theme.isLight ? 0.2 : 0.22})`;
        ctx.fill();
        ctx.strokeStyle = theme.isLight ? theme.accent : theme.accentBright;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      } else if (state.holdPiece) {
        roundRectPath(ctx, holdRect.x + 1.5, holdRect.y + 1.5, holdRect.w - 3, holdRect.h - 3, 14.5);
        ctx.strokeStyle = theme.isLight ? 'rgba(2, 132, 199, 0.5)' : `rgba(${theme.accentRgb}, 0.42)`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      const pocketColor = hovering
        ? theme.accent
        : theme.isLight
          ? 'rgba(15, 23, 42, 0.56)'
          : `rgba(${theme.accentRgb}, 0.78)`;

      ctx.save();
      const showPocketIcon = holdRect.w >= 86;
      if (showPocketIcon) {
        // Subtle recessed pocket tray icon in top-left corner of Hold pocket
        const ix = holdRect.x + 10;
        const iy = holdRect.y + 8;
        ctx.strokeStyle = pocketColor;
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(ix, iy + 3.5);
        ctx.lineTo(ix, iy + 7);
        ctx.lineTo(ix + 7, iy + 7);
        ctx.lineTo(ix + 7, iy + 3.5);
        ctx.moveTo(ix + 3.5, iy);
        ctx.lineTo(ix + 3.5, iy + 4.8);
        ctx.moveTo(ix + 1.8, iy + 3.2);
        ctx.lineTo(ix + 3.5, iy + 5);
        ctx.lineTo(ix + 5.2, iy + 3.2);
        ctx.stroke();
      }

      ctx.font = `${showPocketIcon ? '800 9.5px' : '800 8.5px'} "Rubik", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = pocketColor;
      ctx.fillText(
        tr('hold'),
        showPocketIcon ? holdRect.cx + 5 : holdRect.cx,
        holdRect.y + 7,
        showPocketIcon ? holdRect.w - 26 : holdRect.w - 8
      );
      ctx.restore();
    }

    // Rotate Mode helper banner (above bottom tray in portrait; centered near bottom of board in tablet landscape)
    if (state.rotateMode && state.rotateSelectedSlot === null) {
      const label = tr('rotateHint');
      ctx.save();
      ctx.font = '800 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      const tw = ctx.measureText(label).width;
      const maxPillW = layout.isSideTray ? Math.min(layout.boardW - 12, 300) : layout.trayW - 8;
      const pw = Math.min(maxPillW, tw + 22);
      const ph = 24;
      const anchorX = layout.isSideTray
        ? layout.boardX + layout.boardW * 0.5
        : layout.trayX + layout.trayW * 0.5;
      const px = Math.max(8, Math.min(layout.width - pw - 8, anchorX - pw * 0.5));
      const py = layout.isSideTray
        ? Math.max(8, layout.boardY + layout.boardH - ph - 8)
        : Math.max(8, layout.trayY - ph - 6);

      roundRectPath(ctx, px, py, pw, ph, 12);
      ctx.fillStyle = theme.isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(8, 13, 26, 0.94)';
      ctx.fill();
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 1.3;
      ctx.stroke();

      ctx.fillStyle = theme.isLight ? '#0f172a' : theme.accentBright;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px + pw * 0.5, py + ph * 0.5 + 0.5, pw - 12);
      ctx.restore();
    }

    for (let i = 0; i < TRAY_SLOTS; i++) {
      const piece = state.tray[i];
      if (!piece) continue;
      if (state.drag && state.drag.slotIndex === i) continue;

      let isReturning = false;
      for (let k = 0; k < state.returning.length; k++) {
        if (state.returning[k].slotIndex === i) { isReturning = true; break; }
      }
      if (isReturning) continue;

      const slot = slotRects[i];
      const slotCellSize = getSlotPieceCellSize(piece, slot, false);
      const isHintedSlot = Boolean(state.activeHint && state.activeHint.slotRef === i);
      const isSelectedForRotate = state.rotateMode && state.rotateSelectedSlot === i && Boolean(state.rotatePreviewPiece);
      const isRotatable = state.rotateMode && !isShapeSymmetric(piece.shape);

      if (isHintedSlot && !state.rotateMode) {
        const hp = 0.5 + 0.5 * Math.sin(state.time * 6.2);
        const boost = state.hintFocusBoost || 0;
        if (boost > 0.02) {
          const ex = (1 - boost) * 6;
          ctx.save();
          ctx.globalAlpha = boost * 0.72;
          roundRectPath(ctx, slot.x + 4 - ex, slot.y + 4 - ex, slot.w - 8 + ex * 2, slot.h - 8 + ex * 2, 16 + ex * 0.4);
          ctx.strokeStyle = theme.isLight ? '#0284c7' : GOLD_CORE;
          ctx.lineWidth = 2.2;
          ctx.stroke();
          ctx.restore();
        }
        roundRectPath(ctx, slot.x + 4, slot.y + 4, slot.w - 8, slot.h - 8, 16);
        ctx.fillStyle = theme.isLight ? `rgba(245, 158, 11, ${0.13 + hp * 0.08 + boost * 0.1})` : `rgba(251, 191, 36, ${0.12 + hp * 0.1 + boost * 0.12})`;
        ctx.fill();
        ctx.strokeStyle = theme.isLight ? '#d97706' : GOLD_BRIGHT;
        ctx.lineWidth = 2.6;
        ctx.stroke();
      }

      if (isSelectedForRotate) {
        roundRectPath(ctx, slot.x + 4, slot.y + 5, slot.w - 8, slot.h - 10, 12);
        ctx.fillStyle = `rgba(${theme.accentRgb}, 0.14)`;
        ctx.fill();
        ctx.strokeStyle = theme.accentBright;
        ctx.lineWidth = 2.4;
        ctx.stroke();

        const prev = state.rotatePreviewPiece;
        const rotCellSize = Math.min(slotCellSize, getSlotPieceCellSize(prev, slot, false));
        // Faint ghost of original orientation behind the live rotated preview
        drawShapeGhostSilhouette(
          piece.shape,
          slot.cx,
          slot.cy,
          rotCellSize,
          `rgba(${theme.accentRgb}, 0.36)`,
          `rgba(${theme.accentRgb}, 0.06)`,
          true
        );

        drawPieceCentered(prev, slot.cx, slot.cy, rotCellSize, prev.canFit ? 1 : 0.58, true, false);

        // Crisp fit dot in top-right corner of selected slot
        if (prev.canFit) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(slot.x + slot.w - 14, slot.y + 15, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = '#10b981';
          ctx.fill();
          ctx.restore();
        }
        continue;
      }

      if (isRotatable) {
        roundRectPath(ctx, slot.x + 5, slot.y + 7, slot.w - 10, slot.h - 14, 11);
        ctx.strokeStyle = `rgba(${theme.accentRgb}, ${rotPulse})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Immediate ghost preview showing where a 90° CW rotation goes
        if (piece._rotGhostShape) {
          const ghostCellSize = Math.min(slotCellSize, getSlotPieceCellSize({ shape: piece._rotGhostShape }, slot, false));
          drawShapeGhostSilhouette(
            piece._rotGhostShape,
            slot.cx,
            slot.cy,
            ghostCellSize,
            `rgba(${theme.accentRgb}, ${0.38 + rotPulse * 0.32})`,
            `rgba(${theme.accentRgb}, 0.08)`,
            true
          );
        }
        drawRotateCornerCue(slot.x + slot.w - 15, slot.y + 17, theme, rotPulse);
      }

      const scale = Math.max(0.08, easeOutBack(piece.spawnProgress));
      const alpha = state.empTargeting
        ? 0.28
        : state.rotateMode && isShapeSymmetric(piece.shape)
          ? 0.3
          : state.rotateMode && state.rotateSelectedSlot !== null
            ? 0.45
            : piece.canFit
              ? 1
              : 0.34;
      drawPieceCentered(piece, slot.cx, slot.cy, slotCellSize * scale, alpha, true, false);
    }

    // Draw Held piece inside Hold slot
    if (state.holdPiece && holdRect) {
      const beingDragged = state.drag && state.drag.slotIndex === 'hold';
      let isReturning = false;
      for (let k = 0; k < state.returning.length; k++) {
        if (state.returning[k].slotIndex === 'hold') { isReturning = true; break; }
      }
      if (!beingDragged && !isReturning) {
        const holdCellSize = getSlotPieceCellSize(state.holdPiece, holdRect, true);
        const isHintedHold = Boolean(state.activeHint && state.activeHint.slotRef === 'hold');
        if (isHintedHold && !state.rotateMode) {
          const hp = 0.5 + 0.5 * Math.sin(state.time * 6.2);
          const boost = state.hintFocusBoost || 0;
          if (boost > 0.02) {
            const ex = (1 - boost) * 6;
            ctx.save();
            ctx.globalAlpha = boost * 0.72;
            roundRectPath(ctx, holdRect.x + 1 - ex, holdRect.y + 1 - ex, holdRect.w - 2 + ex * 2, holdRect.h - 2 + ex * 2, 15 + ex * 0.4);
            ctx.strokeStyle = theme.isLight ? '#0284c7' : GOLD_CORE;
            ctx.lineWidth = 2.2;
            ctx.stroke();
            ctx.restore();
          }
          roundRectPath(ctx, holdRect.x + 1, holdRect.y + 1, holdRect.w - 2, holdRect.h - 2, 15);
          ctx.fillStyle = theme.isLight ? `rgba(245, 158, 11, ${0.14 + hp * 0.08 + boost * 0.1})` : `rgba(251, 191, 36, ${0.12 + hp * 0.1 + boost * 0.12})`;
          ctx.fill();
          ctx.strokeStyle = theme.isLight ? '#d97706' : GOLD_BRIGHT;
          ctx.lineWidth = 2.6;
          ctx.stroke();
        }
        const isSelectedForRotate =
          state.rotateMode && state.rotateSelectedSlot === 'hold' && Boolean(state.rotatePreviewPiece);
        const isRotatable = state.rotateMode && !isShapeSymmetric(state.holdPiece.shape);

        if (isSelectedForRotate) {
          roundRectPath(ctx, holdRect.x + 1, holdRect.y + 1, holdRect.w - 2, holdRect.h - 2, 12);
          ctx.fillStyle = `rgba(${theme.accentRgb}, 0.14)`;
          ctx.fill();
          ctx.strokeStyle = theme.accentBright;
          ctx.lineWidth = 2.4;
          ctx.stroke();

          const prev = state.rotatePreviewPiece;
          const rotHoldCellSize = Math.min(holdCellSize, getSlotPieceCellSize(prev, holdRect, true));
          drawShapeGhostSilhouette(
            state.holdPiece.shape,
            holdRect.cx,
            holdRect.cy,
            rotHoldCellSize,
            `rgba(${theme.accentRgb}, 0.36)`,
            `rgba(${theme.accentRgb}, 0.06)`,
            true
          );
          drawPieceCentered(prev, holdRect.cx, holdRect.cy, rotHoldCellSize, prev.canFit ? 1 : 0.58, true, false);
        } else {
          if (isRotatable) {
            roundRectPath(ctx, holdRect.x + 2, holdRect.y + 2, holdRect.w - 4, holdRect.h - 4, 11);
            ctx.strokeStyle = `rgba(${theme.accentRgb}, ${rotPulse})`;
            ctx.lineWidth = 2;
            ctx.stroke();
            if (state.holdPiece._rotGhostShape) {
              const ghostHoldCellSize = Math.min(holdCellSize, getSlotPieceCellSize({ shape: state.holdPiece._rotGhostShape }, holdRect, true));
              drawShapeGhostSilhouette(
                state.holdPiece._rotGhostShape,
                holdRect.cx,
                holdRect.cy,
                ghostHoldCellSize,
                `rgba(${theme.accentRgb}, ${0.38 + rotPulse * 0.32})`,
                `rgba(${theme.accentRgb}, 0.08)`,
                true
              );
            }
            drawRotateCornerCue(holdRect.x + holdRect.w - 11, holdRect.y + 19, theme, rotPulse);
          }
          const scale = Math.max(0.08, easeOutBack(state.holdPiece.spawnProgress));
          const alpha = state.empTargeting
            ? 0.28
            : state.rotateMode && isShapeSymmetric(state.holdPiece.shape)
              ? 0.3
              : state.rotateMode && state.rotateSelectedSlot !== null
                ? 0.45
                : state.holdPiece.canFit
                  ? 1
                  : 0.34;
          drawPieceCentered(state.holdPiece, holdRect.cx, holdRect.cy, holdCellSize * scale, alpha, true, false);
        }
      }
    }

    for (let i = 0; i < state.returning.length; i++) {
      const item = state.returning[i];
      const t = easeOutCubic(Math.min(1, item.life / item.duration));
      const x = item.fromX + (item.toX - item.fromX) * t;
      const y = item.fromY + (item.toY - item.fromY) * t;
      const cs = item.fromCellSize + (item.toCellSize - item.fromCellSize) * t;
      drawPieceCentered(item.piece, x, y, cs, item.piece.canFit ? 1 : 0.45, false, false);
    }
  }

  function drawDraggedPiece() {
    const drag = state.drag;
    if (!drag) return;
    const skin = getActiveSkinId();

    if (!profile.settings.reducedMotion && skin === 'jelly') {
      // Tactile pickup squish + subtle clamped velocity-driven stretch/skew (never distorts placement!)
      const vxStretch = Math.max(-0.1, Math.min(0.1, (drag.velX || 0) * 0.00011));
      const vyStretch = Math.max(-0.1, Math.min(0.1, (drag.velY || 0) * 0.00011));
      const squish = drag.jellySquish || 0;
      const sx = Math.max(0.86, Math.min(1.16, 1 + squish + Math.abs(vxStretch) - Math.abs(vyStretch) * 0.5));
      const sy = Math.max(0.86, Math.min(1.16, 1 - squish * 0.92 + Math.abs(vyStretch) - Math.abs(vxStretch) * 0.5));
      const skewX = Math.max(-0.08, Math.min(0.08, -(drag.velX || 0) * 0.00009));

      ctx.save();
      ctx.translate(drag.currentX, drag.currentY);
      ctx.transform(sx, 0, skewX, sy, 0, 0);
      drawPieceCentered(drag.piece, 0, 0, drag.cellSize, 0.96, false, true);
      ctx.restore();
      return;
    }

    drawPieceCentered(drag.piece, drag.currentX, drag.currentY, drag.cellSize, 0.96, false, true);

    if (!profile.settings.reducedMotion && skin === 'plasma') {
      // Surging plasma core + sweeping sheen across dragged piece's connected cells (ZERO shadowBlur)
      const p = drag.piece;
      const cs = drag.cellSize;
      const startX = drag.currentX - p.cols * cs * 0.5;
      const startY = drag.currentY - p.rows * cs * 0.5;
      const phase = (drag.plasmaAge || 0) * 4.4;
      for (let r = 0; r < p.rows; r++) {
        for (let c = 0; c < p.cols; c++) {
          if (!p.shape[r][c]) continue;
          const wave = 0.5 + 0.5 * Math.sin(phase - (r + c) * 0.85);
          drawPlasmaCellSurgeOverlay(startX + c * cs, startY + r * cs, cs, 0.2 + wave * 0.6);
        }
      }
    }
  }

  function drawParticlesAndTexts(theme) {
    // Upgraded Color-Matched Particles (Zero-GC Pool: strictly <= 60 High, <= 16 Performance)
    const perf = isPerfGraphics();
    const limit = perf ? 16 : MAX_PARTICLES;
    for (let i = 0; i < limit; i++) {
      const p = particlePool[i];
      if (!p.active) continue;
      const t = p.life / p.duration;
      const alpha = Math.max(0, 1 - t * t);
      const s = p.size * (1 - t * 0.48);
      ctx.globalAlpha = alpha;

      if (perf || p.sparkType === 'perf') {
        // Performance Mode: ultra-fast solid square spark (zero save/restore, zero alpha-glow blit!)
        const half = s * 0.5;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - half, p.y - half, s, s);
      } else if (p.sparkType === 'gold' && cache.goldParticle) {
        const d = s * 3.4;
        ctx.drawImage(cache.goldParticle, p.x - d * 0.5, p.y - d * 0.5, d, d);
      } else if (p.sparkType === 'accent' && cache.accentParticle) {
        const d = s * 3.4;
        ctx.drawImage(cache.accentParticle, p.x - d * 0.5, p.y - d * 0.5, d, d);
      } else if (p.sparkType === 'streak') {
        const ang = Math.atan2(p.vy, p.vx);
        const len = Math.max(4, s);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(ang);
        ctx.lineCap = 'round';
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1.6, 2.5 * (1 - t * 0.4));
        ctx.beginPath();
        ctx.moveTo(-len * 0.55, 0);
        ctx.lineTo(len * 0.45, 0);
        ctx.stroke();
        ctx.strokeStyle = theme.isLight ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-len * 0.2, 0);
        ctx.lineTo(len * 0.4, 0);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        roundRectPath(ctx, -s * 0.5, -s * 0.5, s, s, Math.max(1.2, s * 0.3));
        ctx.fillStyle = p.color;
        ctx.fill();
        if (theme.isLight) {
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.32)';
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
        ctx.fillRect(-s * 0.32, -s * 0.32, s * 0.36, s * 0.36);
        ctx.restore();
      }
    }
    ctx.globalAlpha = 1;

    // Tier 1: Minimal Crisp Floating Score Numbers (Zero-GC Pre-Allocated Pool, 680ms fast fade)
    let textStyleReady = false;
    for (let i = 0; i < MAX_FLOATING_TEXTS; i++) {
      const ft = floatingTextPool[i];
      if (!ft.active) continue;
      if (!textStyleReady) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';
        textStyleReady = true;
      }
      const t = ft.life / ft.duration;
      const ease = easeOutCubic(Math.min(1, t * 1.35));
      const y = ft.y - ease * 34;
      const alpha = t < 0.62 ? 1 : Math.max(0, 1 - (t - 0.62) / 0.38);
      const scale = t < 0.18 ? 0.82 + (t / 0.18) * 0.24 : 1.06 - Math.min(0.06, (t - 0.18) * 0.12);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(ft.x, y);
      ctx.scale(scale, scale);
      ctx.font = `900 ${ft.fontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;

      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(8, 13, 26, 0.94)';
      ctx.strokeText(ft.text, 0, 0);

      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    }

    // Tier 2: Single Sleek Queued Event Banner Pill (Top-Center of Board, ZERO overlap, ZERO shadowBlur)
    if (state.eventBanner) {
      const eb = state.eventBanner;
      const t = eb.life / eb.duration;
      const enter = t < 0.16 ? easeOutBack(t / 0.16) : 1;
      const exitAlpha = t > 0.76 ? Math.max(0, 1 - (t - 0.76) / 0.24) : 1;
      const bx = layout.boardX + layout.boardW * 0.5;
      const by = Math.max(18, layout.boardY - Math.max(6, layout.boardPad * 0.35));

      ctx.save();
      ctx.globalAlpha = exitAlpha;
      ctx.translate(bx, by - (1 - Math.min(1, enter)) * 6);
      ctx.scale(Math.min(1.06, enter), Math.min(1.06, enter));

      ctx.font = '900 13px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      const maxPillW = Math.max(180, layout.boardW - 12);
      const textW = Math.min(maxPillW - 26, ctx.measureText(eb.text).width);
      const pillW = Math.min(maxPillW, textW + 28);
      const pillH = 28;

      // Soft outer contrast rim (layered rounded rect, ZERO shadowBlur)
      roundRectPath(ctx, -pillW * 0.5 - 2, -pillH * 0.5 - 2, pillW + 4, pillH + 4, 16);
      ctx.fillStyle = theme.isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(2, 6, 23, 0.42)';
      ctx.fill();

      roundRectPath(ctx, -pillW * 0.5, -pillH * 0.5, pillW, pillH, 14);
      ctx.fillStyle = theme.isLight ? 'rgba(15, 23, 42, 0.94)' : 'rgba(8, 13, 26, 0.94)';
      ctx.fill();
      ctx.strokeStyle = eb.accentColor || theme.accentBright;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(eb.text, 0, 0.5, pillW - 18);
      ctx.restore();
    }
  }

  // =========================================================================
  // Full-Screen Borderless "Live Circuit" PCB Background (Start Screen ONLY)
  // Zero ctx.shadowBlur, cached offscreen static traces, DPR <= 1.5, pauses on PLAY
  // =========================================================================
  const MenuCircuitBg = (() => {
    const mctx = menuBgCanvas ? menuBgCanvas.getContext('2d', { alpha: true }) : null;
    let w = 0;
    let h = 0;
    let dpr = 1;
    let staticLayer = null;
    let traces = [];
    const pulses = Array.from({ length: 9 }, (_, i) => ({
      traceIdx: i,
      t: (i * 0.13) % 1,
      speed: 0.085 + (i % 3) * 0.032,
      isGold: i % 3 === 1,
    }));

    function buildTraceGeometry(W, H) {
      const mX = Math.max(24, W * 0.08);
      const mY = Math.max(36, H * 0.09);
      const midX = W * 0.5;
      const midY = H * 0.5;
      return [
        // Upper-left PCB branches
        [[0, H * 0.14], [W * 0.16, H * 0.14], [W * 0.24, H * 0.22], [W * 0.24, H * 0.34]],
        [[W * 0.11, 0], [W * 0.11, H * 0.11], [W * 0.22, H * 0.20], [W * 0.36, H * 0.20]],
        // Upper-right PCB branches
        [[W, H * 0.15], [W * 0.84, H * 0.15], [W * 0.76, H * 0.23], [W * 0.76, H * 0.35]],
        [[W * 0.89, 0], [W * 0.89, H * 0.12], [W * 0.78, H * 0.21], [W * 0.64, H * 0.21]],
        // Mid-side horizontal feeder lines
        [[0, midY - H * 0.08], [mX * 1.4, midY - H * 0.08], [mX * 2.1, midY - H * 0.02]],
        [[W, midY - H * 0.06], [W - mX * 1.4, midY - H * 0.06], [W - mX * 2.1, midY + H * 0.01]],
        // Lower-left PCB branches
        [[0, H * 0.82], [W * 0.15, H * 0.82], [W * 0.24, H * 0.74], [W * 0.24, H * 0.64]],
        [[W * 0.14, H], [W * 0.14, H * 0.88], [W * 0.26, H * 0.78], [W * 0.40, H * 0.78]],
        // Lower-right PCB branches
        [[W, H * 0.83], [W * 0.85, H * 0.83], [W * 0.76, H * 0.75], [W * 0.76, H * 0.65]],
        [[W * 0.86, H], [W * 0.86, H * 0.88], [W * 0.74, H * 0.78], [W * 0.60, H * 0.78]],
        // Subtle outer corner accents
        [[midX - W * 0.26, 0], [midX - W * 0.26, mY * 0.75], [midX - W * 0.18, mY * 1.25]],
        [[midX + W * 0.26, 0], [midX + W * 0.26, mY * 0.75], [midX + W * 0.18, mY * 1.25]],
      ];
    }

    function rebuild(theme, force = false) {
      if (!menuBgCanvas || !mctx) return;
      const t = theme || getActiveTheme();
      const nextDpr = getEffectiveDpr();
      const nextW = Math.max(300, Math.round(window.innerWidth || 390));
      const nextH = Math.max(480, Math.round(window.innerHeight || 844));
      if (!force && staticLayer && nextW === w && nextH === h && nextDpr === dpr) {
        return; // Unchanged viewport & theme -> never interrupt or reset Live Circuit background!
      }
      dpr = nextDpr;
      w = nextW;
      h = nextH;
      menuBgCanvas.width = Math.round(w * dpr);
      menuBgCanvas.height = Math.round(h * dpr);

      const rawTraces = buildTraceGeometry(w, h);
      traces = [];
      for (let i = 0; i < rawTraces.length; i++) {
        const smooth = buildSmoothPcbPolyline(rawTraces[i], 13, 6);
        if (smooth) traces.push(smooth);
      }

      const off = createOffscreen(w, h);
      const g = off.ctx;
      g.clearRect(0, 0, w, h);

      // Subtle architectural PCB dot grid
      const dotStep = w >= 700 ? 46 : 38;
      g.fillStyle = t.isLight ? 'rgba(51, 65, 85, 0.075)' : `rgba(${t.accentRgb}, 0.06)`;
      for (let y = dotStep * 0.5; y < h; y += dotStep) {
        for (let x = dotStep * 0.5; x < w; x += dotStep) {
          g.fillRect(x, y, 1.5, 1.5);
        }
      }

      // Smooth rounded-corner PCB traces & terminal pad rings (pre-baked ONCE!)
      g.lineCap = 'round';
      g.lineJoin = 'round';
      for (let i = 0; i < traces.length; i++) {
        const trObj = traces[i];
        const pts = trObj.pts;
        const isGoldTrace = i % 3 === 1;
        g.beginPath();
        g.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) g.lineTo(pts[k].x, pts[k].y);
        g.strokeStyle = t.isLight
          ? 'rgba(51, 65, 85, 0.14)'
          : isGoldTrace
            ? `rgba(${t.pulseBRgb || '251, 191, 36'}, 0.18)`
            : `rgba(${t.traceRgb || t.accentRgb}, 0.18)`;
        g.lineWidth = 1.6;
        g.stroke();

        // Terminal node ring at end of trace
        const end = trObj.endPt;
        g.beginPath();
        g.arc(end.x, end.y, 4.2, 0, Math.PI * 2);
        g.fillStyle = t.isLight ? '#edf2f7' : t.metaTheme || 'rgba(8, 13, 26, 0.9)';
        g.fill();
        g.strokeStyle = t.isLight
          ? (isGoldTrace ? 'rgba(217, 119, 6, 0.45)' : 'rgba(2, 132, 199, 0.44)')
          : isGoldTrace
            ? `rgba(${t.pulseBRgb || '251, 191, 36'}, 0.52)`
            : `rgba(${t.pulseARgb || t.accentRgb}, 0.48)`;
        g.lineWidth = 1.5;
        g.stroke();
      }

      staticLayer = off.canvas;
      for (let i = 0; i < pulses.length; i++) {
        pulses[i].traceIdx = i % Math.max(1, traces.length);
      }
    }

    function updateAndDraw(dt, theme) {
      if (!mctx || !startOverlay || startOverlay.classList.contains('hidden')) return;
      if (!staticLayer) rebuild(theme);

      mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mctx.clearRect(0, 0, w, h);
      if (staticLayer) mctx.drawImage(staticLayer, 0, 0, w, h);

      if (!isBgAnimationActive() || traces.length === 0) return;

      const tailSpan = 0.15;
      mctx.save();
      mctx.lineCap = 'round';
      mctx.lineJoin = 'round';
      for (let i = 0; i < pulses.length; i++) {
        const p = pulses[i];
        p.t = (p.t + p.speed * dt) % (1 + tailSpan);
        const trObj = traces[p.traceIdx];
        if (!trObj || trObj.totalLen <= 0) continue;

        const uHead = Math.min(1, p.t);
        const uTail = Math.max(0, p.t - tailSpan);
        if (uHead <= uTail) continue;

        const fadeOut = p.t > 1 ? Math.max(0, 1 - (p.t - 1) / tailSpan) : 1;
        const rgb = p.isGold
          ? (theme.isLight ? '217, 119, 6' : (theme.pulseBRgb || '251, 191, 36'))
          : (theme.isLight ? '2, 132, 199' : (theme.pulseARgb || theme.accentRgb));
        const dotColor = theme.isLight ? (p.isGold ? '#b45309' : '#0284c7') : '#ffffff';

        drawPcbCometPulse(
          mctx,
          trObj,
          uTail * trObj.totalLen,
          uHead * trObj.totalLen,
          rgb,
          2.1,
          fadeOut,
          theme.isLight,
          p.t <= 1.01,
          dotColor
        );
      }
      mctx.restore();
    }

    return { rebuild, updateAndDraw };
  })();

  function render() {
    if (state.screen === 'start' && !tutorial.active) {
      return; // Full-screen Live Circuit Home Screen uses dedicated menuBgCanvas (0 wasted game-canvas GPU cycles!)
    }
    const theme = getActiveTheme();
    ctx.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0);
    ctx.clearRect(0, 0, layout.width, layout.height);

    const hasShake = state.shakeTime > 0 && profile.settings.shake;
    if (hasShake) {
      const ratio = state.shakeTime / Math.max(0.01, state.shakeDuration);
      const decay = ratio * ratio;
      const mag = Math.min(5.0, state.shakeMagnitude) * decay;
      const phase = (state.shakeDuration - state.shakeTime) * 62;
      const oscA = Math.sin(phase);
      const oscB = Math.cos(phase * 0.78);
      const hasDir = state.shakeDirX !== 0 || state.shakeDirY !== 0;
      const ox = hasDir ? (oscA * state.shakeDirX + oscB * 0.35) * mag : oscA * mag;
      const oy = hasDir ? (oscA * state.shakeDirY + oscB * 0.35) * mag : oscB * mag;
      ctx.save();
      ctx.translate(ox, oy);
    }

    if (cache.staticScene) {
      ctx.drawImage(cache.staticScene, 0, 0, layout.width, layout.height);
    }

    drawBackgroundDataPulses(theme);

    const pulse = 0.5 + 0.5 * Math.sin(state.time * 4.0);
    drawBoardDynamic(pulse, theme);
    drawTrayPieces(theme);
    if (tutorial.active) drawTutorialOverlay(theme);
    drawParticlesAndTexts(theme);

    if (hasShake) ctx.restore();

    drawDraggedPiece();
  }

  // =========================================================================
  // Easing Functions
  // =========================================================================
  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function easeOutBack(t) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  }

  // =========================================================================
  // Main Animation Loop, Unified Debounced Resize & Global Error Boundary
  // =========================================================================
  let lastTimestamp = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
    lastTimestamp = now;

    try {
      update(dt);
      if (state.screen === 'start' && !tutorial.active) {
        MenuCircuitBg.updateAndDraw(dt, getActiveTheme());
      } else {
        render();
      }
    } catch {
      // Defensive guard: never allow a transient frame exception to halt rAF
      cancelActiveDrag(false);
    }
  }

  // =========================================================================
  // Automatic Screen Calibration & Event-Driven HUD Row 1 Auto-Fit Engine
  // - Analyzes actual screen dimensions once at startup (+ on resize/rotation)
  // - Dynamically scales --ui-scale & --score-fit / --best-fit so Row 1 elements
  //   can mathematically NEVER collide or overlap on any phone/tablet resolution
  // - Strictly event-driven (zero per-frame DOM reads inside rAF)
  // =========================================================================
  let lastCalibratedW = 0;
  let lastCalibratedH = 0;
  let lastHudFitKey = '';

  function calibrateScreenMetrics(force = false) {
    const vw = Math.max(300, window.innerWidth || 390);
    const vh = Math.max(480, window.innerHeight || 844);
    if (!force && vw === lastCalibratedW && vh === lastCalibratedH) return;
    lastCalibratedW = vw;
    lastCalibratedH = vh;

    const minDim = Math.min(vw, vh);
    // Smooth continuous UI scale from compact 320px phones (0.84) up to standard >=400px (1.0)
    const widthScale = Math.max(0.84, Math.min(1, vw / 400));
    const heightScale = vh < 680 ? Math.max(0.88, vh / 680) : 1;
    const uiScale = Math.min(widthScale, heightScale);

    const root = document.documentElement;
    root.style.setProperty('--ui-scale', uiScale.toFixed(3));
    root.dataset.viewportTier = minDim <= 375 ? 'compact' : minDim >= 720 ? 'wide' : 'standard';

    fitHudRow1(true);
  }

  function fitHudRow1(force = false) {
    if (!hudEl || !scoreEl) return;
    const scoreText = scoreEl.textContent || '0';
    const bestText = bestScoreEl ? (bestScoreEl.textContent || '0') : '0';
    const fitKey = `${lastCalibratedW}|${scoreText.length}|${bestText.length}`;
    if (!force && fitKey === lastHudFitKey) return;
    lastHudFitKey = fitKey;

    const root = document.documentElement;
    // Reset to natural scale before measuring available gap
    root.style.setProperty('--score-fit', '1');
    root.style.setProperty('--best-fit', '1');

    // Compact Best Score font slightly if it reaches 6+ digits on narrow phones
    const vw = lastCalibratedW || window.innerWidth || 390;
    if (vw <= 430 && bestText.length >= 6) {
      const bestFit = Math.max(0.76, 1 - (bestText.length - 5) * 0.08);
      root.style.setProperty('--best-fit', bestFit.toFixed(3));
    }

    const hudRect = hudEl.getBoundingClientRect();
    if (!hudRect || hudRect.width < 200) return;

    const actionsW = hudActionsEl ? hudActionsEl.getBoundingClientRect().width : 84;
    const leftW = hudLeftEl ? hudLeftEl.getBoundingClientRect().width : 84;
    // Symmetric 1fr auto 1fr grid: center stays dead-center, so max safe width is bounded by the wider side
    const sideMax = Math.max(leftW, actionsW);
    const padX = 28; // horizontal padding + inter-column gaps
    const availCenterW = Math.max(72, hudRect.width - padX - sideMax * 2 - 12);
    const scoreW = scoreEl.getBoundingClientRect().width;

    if (scoreW > availCenterW && scoreW > 0) {
      const ratio = Math.max(0.58, Math.min(1, availCenterW / scoreW));
      root.style.setProperty('--score-fit', ratio.toFixed(3));
    }
  }

  // Auto-Adapting Responsive Tool Dock (Portrait Phone <=720px -> Bottom Thumb Dock; Wide/Tablet -> Tier 2 Strip)
  const portraitPhoneMq = typeof window.matchMedia === 'function'
    ? window.matchMedia('(max-width: 720px) and (orientation: portrait)')
    : null;

  function isPortraitPhoneViewport() {
    if (portraitPhoneMq) return portraitPhoneMq.matches;
    return (window.innerWidth || 0) <= 720 && (window.innerHeight || 0) > (window.innerWidth || 0);
  }

  function syncResponsiveToolDock() {
    if (!voltageStripEl || !voltageToolsEl || !mobileToolDockEl) return false;
    const useBottomDock = isPortraitPhoneViewport();
    const targetParent = useBottomDock ? mobileToolDockEl : voltageStripEl;
    let moved = false;
    if (voltageToolsEl.parentElement !== targetParent) {
      targetParent.appendChild(voltageToolsEl);
      moved = true;
    }
    mobileToolDockEl.classList.toggle('is-active', useBottomDock);
    return moved;
  }

  let resizeTimer = null;
  function scheduleResize(delayMs = 50) {
    if (resizeTimer !== null) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      resizeTimer = null;
      calibrateScreenMetrics(false);
      const dockMoved = syncResponsiveToolDock();
      computeLayout(dockMoved);
      fitHudRow1(true);
      MenuCircuitBg.rebuild(getActiveTheme());
    }, delayMs);
  }

  if (portraitPhoneMq) {
    const onMqChange = () => {
      const dockMoved = syncResponsiveToolDock();
      computeLayout(dockMoved);
    };
    if (typeof portraitPhoneMq.addEventListener === 'function') {
      portraitPhoneMq.addEventListener('change', onMqChange);
    } else if (typeof portraitPhoneMq.addListener === 'function') {
      portraitPhoneMq.addListener(onMqChange);
    }
  }

  window.addEventListener('resize', () => scheduleResize(50));
  window.addEventListener('orientationchange', () => {
    cancelActiveDrag(false);
    scheduleResize(120);
  });
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(() => scheduleResize(40));
    ro.observe(canvas.parentElement || canvas);
  }

  // Global defensive safety boundary (prevents stuck drags / silent freeze on WebView errors)
  window.addEventListener('error', () => {
    cancelActiveDrag(false);
  });
  window.addEventListener('unhandledrejection', (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
  });

  // =========================================================================
  // Game-Native Launch Splash Controller (Real Milestones + 1.1s Eased Pacing + 2.5s Fail-Safe)
  // =========================================================================
  const LaunchSplash = (() => {
    const el = document.getElementById('launch-splash');
    const fillEl = document.getElementById('splashProgressFill');
    const barEl = document.getElementById('splashProgressBar');
    const statusEl = document.getElementById('splashStatusText');
    const MIN_DISPLAY_MS = 1100;
    const FAILSAFE_MS = 2500;
    const startMs = typeof window.__CL_BOOT_START === 'number' ? window.__CL_BOOT_START : performance.now();

    let milestone = 0.25; // 25%: DOM + profile/theme loaded
    let displayed = 0.08;
    let fontsReady = false;
    let cachesReady = false;
    let completed = false;
    let rafId = 0;
    let failsafeTimer = null;

    function isReduced() {
      return Boolean(
        (profile && profile.settings && profile.settings.reducedMotion) ||
        window.__CL_BOOT_REDUCED ||
        (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
      );
    }

    function setVisualProgress(p) {
      const clamped = Math.max(0, Math.min(1, p));
      if (fillEl) fillEl.style.transform = `scaleX(${clamped.toFixed(4)})`;
      if (barEl) barEl.setAttribute('aria-valuenow', String(Math.round(clamped * 100)));
    }

    function updateStatus(isReady) {
      if (!statusEl) return;
      try {
        statusEl.textContent = tr(isReady ? 'splashReady' : 'splashInit');
      } catch {
        statusEl.textContent = isReady ? 'READY' : 'INITIALIZING CIRCUIT...';
      }
    }

    function setMilestone(val) {
      if (val > milestone) milestone = Math.min(1, val);
    }

    function finishReveal() {
      if (completed) return;
      completed = true;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (failsafeTimer !== null) {
        clearTimeout(failsafeTimer);
        failsafeTimer = null;
      }
      setVisualProgress(1);
      updateStatus(true);

      if (!el) {
        if (appEl) appEl.classList.remove('splash-loading', 'splash-revealing');
        return;
      }

      const reduced = isReduced();
      el.classList.add('is-ignited');

      if (reduced) {
        setTimeout(() => {
          el.classList.add('is-revealing');
          if (appEl) {
            appEl.classList.remove('splash-loading');
            appEl.classList.add('splash-revealing');
          }
          setTimeout(() => {
            el.classList.add('is-done');
            if (appEl) appEl.classList.remove('splash-revealing');
          }, 220);
        }, 90);
      } else {
        // 1. Circuit Ignition (~160ms) -> Target Socket (◎) snaps emerald + shockwave expands
        // 2. Smooth Reveal (~340ms) -> Splash scales 1.06 & fades while Start Screen settles 0.96 -> 1
        setTimeout(() => {
          el.classList.add('is-revealing');
          if (appEl) {
            appEl.classList.remove('splash-loading');
            appEl.classList.add('splash-revealing');
          }
          setTimeout(() => {
            el.classList.add('is-done');
            if (appEl) appEl.classList.remove('splash-revealing');
          }, 370);
        }, 160);
      }
    }

    function tick() {
      if (completed || !el) return;
      const now = performance.now();
      const elapsed = Math.max(0, now - startMs);
      const timeFrac = Math.min(1, elapsed / (MIN_DISPLAY_MS - 60));
      // Smooth cubic ease-out pacing curve coupled to real milestones
      const easedTime = 1 - Math.pow(1 - timeFrac, 2.15);
      const allReady = fontsReady && cachesReady;
      const target = allReady
        ? Math.min(1, 0.16 + easedTime * 0.84)
        : Math.min(milestone, 0.16 + easedTime * 0.78);

      displayed += (target - displayed) * 0.18;
      if (allReady && elapsed >= MIN_DISPLAY_MS && displayed >= 0.975) {
        finishReveal();
        return;
      }
      setVisualProgress(displayed);
      rafId = requestAnimationFrame(tick);
    }

    function start() {
      if (!el) {
        if (appEl) appEl.classList.remove('splash-loading');
        return;
      }
      updateStatus(false);
      setVisualProgress(displayed);

      // Milestone 2 (~55%): Local bundled Rubik fonts ready
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          fontsReady = true;
          setMilestone(cachesReady ? 1 : 0.55);
        }).catch(() => {
          fontsReady = true;
          setMilestone(cachesReady ? 1 : 0.55);
        });
      } else {
        fontsReady = true;
        setMilestone(0.55);
      }

      // Hard fail-safe (2.5s): NEVER trap the player even if a font/asset stalls
      failsafeTimer = setTimeout(() => {
        fontsReady = true;
        cachesReady = true;
        milestone = 1;
        finishReveal();
      }, FAILSAFE_MS);

      rafId = requestAnimationFrame(tick);
    }

    function markCachesReady() {
      cachesReady = true;
      setMilestone(fontsReady ? 1 : 0.85);
    }

    return { start, setMilestone, markCachesReady, finishReveal };
  })();

  // Boot (defensively guarded so no corrupted storage key can ever brick app launch)
  LaunchSplash.start();
  try {
    checkAndUnlockBadges(false);
    saveProfile();
    applyReducedMotion();
    applyTheme(profile.selectedTheme, false);
    LaunchSplash.setMilestone(0.25);
    calibrateScreenMetrics(true);
    syncResponsiveToolDock();
    computeLayout(true);
    MenuCircuitBg.rebuild(getActiveTheme(), true);
    LaunchSplash.markCachesReady();
    resetGame(true, false);
    applyTranslations();
    fitHudRow1(true);
    // Auto-launch interactive 3-step FTUE ONLY on a truly fresh install (never blocks returning players!)
    if (shouldAutoLaunchFtue()) {
      startTutorial(false);
    }
  } catch {
    applyTheme('cyan', false);
    calibrateScreenMetrics(true);
    syncResponsiveToolDock();
    computeLayout(true);
    LaunchSplash.markCachesReady();
    resetGame(true, false);
  }
  requestAnimationFrame(frame);
})();
