export type AppLanguage = 'en' | 'vn';

export interface Translations {
  appName: string;
  tagline: string;
  loading: string;
  nav: {
    worlds: string;
    collection: string;
    evolution: string;
    rewards: string;
    settings: string;
    home: string;
    monsters: string;
    play: string;
  };
  home: {
    kicker: string;
    headline: string;
    subtitle: string;
    playNow: string;
    chooseLevel: string;
    currentPartner: string;
    playerLevel: string;
    stars: string;
    levelsCleared: string;
    change: string;
    cards: {
      collection: string;
      evolution: string;
      dailyRewards: string;
      missions: string;
      howToPlay: string;
      settings: string;
      monstersCount: string;
      familyTrees: string;
      claimReady: string;
      day: string;
      dailyGoals: string;
      controlsTips: string;
      audioPrivacy: string;
    };
  };
  worlds: {
    title: string;
    subtitle: string;
    starsNeeded: string;
    earnMore: string;
    level: string;
    goal: string;
    best: string;
    play: string;
    playAgain: string;
    locked: string;
  };
  collection: {
    title: string;
    subtitle: string;
    all: string;
    special: string;
    stage: string;
    speed: string;
    growth: string;
    magnet: string;
    selectedPartner: string;
    selectPartner: string;
    unlock: string;
    coinsNeeded: string;
    coins: string;
  };
  evolution: {
    title: string;
    subtitle: string;
    discovered: string;
    active: string;
    equip: string;
    specialTitle: string;
    specialSubtitle: string;
  };
  rewards: {
    title: string;
    subtitle: string;
    tabRewards: string;
    tabMissions: string;
    tabAchievements: string;
    tabHistory: string;
    day: string;
    coins: string;
    dayReady: string;
    claimedTitle: string;
    comeBackHint: string;
    claimDaily: string;
    comeBackTomorrow: string;
    bonusCrate: string;
    claimViaAd: string;
    progress: string;
    claimed: string;
    claimReward: string;
    inProgress: string;
    done: string;
    claim: string;
    locked: string;
    levelsWon: string;
    evolutions: string;
    bestCombo: string;
    totalCoins: string;
    emptyHistory: string;
  };
  settings: {
    howToTitle: string;
    howToSubtitle: string;
    steps: {step: string; body: string}[];
    title: string;
    subtitle: string;
    sound: string;
    soundHint: string;
    on: string;
    off: string;
    musicVolume: string;
    effectsVolume: string;
    controlMode: string;
    controlHint: string;
    dragFollow: string;
    joystick: string;
    reducedMotion: string;
    reducedMotionHint: string;
    enabled: string;
    standard: string;
    installApp: string;
    installHint: string;
    privacyTitle: string;
    privacyBody: string;
    privacyStateDisabled: string;
    privacyStateConfigured: string;
    essentialOnly: string;
    languageLabel: string;
    resetTitle: string;
    resetHint: string;
    resetButton: string;
    cancel: string;
    confirmReset: string;
    privacyOptions: string;
  };
  hud: {
    goal: string;
    stage: string;
    combo: string;
    magnet: string;
    speed: string;
    shield: string;
    doubleScore: string;
    evolutionUnlocked: string;
    paused: string;
    resume: string;
    restartLevel: string;
    sound: string;
    backToWorlds: string;
    levelCleared: string;
    timeUp: string;
    outOfLives: string;
    score: string;
    coins: string;
    xp: string;
    newBest: string;
    newEvolution: string;
    doubleBonusApplied: string;
    optionalDouble: string;
    optionalContinue: string;
    optionalContinueHint: string;
    adLoading: string;
    reviveUsed: string;
    reviveGranted: string;
    nextLevel: string;
    playAgain: string;
    tryAgain: string;
    worldsMenu: string;
  };
  install: {
    addToHome: string;
    installApp: string;
    installTitleIOS: string;
    installTitleDesktop: string;
    installSubtitle: string;
    iosStep1: string;
    iosStep2: string;
    iosStep3: string;
    desktopHint: string;
    done: string;
    offlineBadge: string;
  };
  androidLanding: {
    subtitle: string;
    downloadButton: string;
    supportingText: string;
    checkingFile: string;
    notReadyTitle: string;
    notReadyNote: string;
  };
  toasts: {
    partnerUpdated: string;
    monsterUnlocked: string;
    missionClaimed: string;
    achievementClaimed: string;
    resetDone: string;
    dayClaimed: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  en: {
    appName: 'EvoBites',
    tagline: 'Eat. Grow. Evolve.',
    loading: 'Loading EvoBites...',
    nav: {
      worlds: 'Worlds',
      collection: 'Collection',
      evolution: 'Evolution',
      rewards: 'Rewards',
      settings: 'Settings',
      home: 'Home',
      monsters: 'Monsters',
      play: 'Play',
    },
    home: {
      kicker: 'Eat. Grow. Evolve. · Free offline-ready arcade',
      headline: 'Chomp treats and evolve cute monsters',
      subtitle:
        'Guide your monster through 5 sunlit worlds and 20 handcrafted levels. Outgrow rival chompers, unlock 18 original designs, and save every star right on your device.',
      playNow: 'Play Now',
      chooseLevel: 'Choose Level',
      currentPartner: 'Current Partner',
      playerLevel: 'Player Level',
      stars: 'stars',
      levelsCleared: 'levels cleared',
      change: 'Change',
      cards: {
        collection: 'Collection',
        evolution: 'Evolution',
        dailyRewards: 'Daily Rewards',
        missions: 'Missions',
        howToPlay: 'How to Play',
        settings: 'Settings',
        monstersCount: 'monsters',
        familyTrees: '5 family trees',
        claimReady: 'Claim ready',
        day: 'Day',
        dailyGoals: 'Daily goals',
        controlsTips: 'Controls & tips',
        audioPrivacy: 'Audio & language',
      },
    },
    worlds: {
      title: 'Worlds & Levels',
      subtitle: '5 themed worlds · 20 playable levels',
      starsNeeded: 'stars',
      earnMore: 'more stars to unlock',
      level: 'Level',
      goal: 'Goal',
      best: 'Best',
      play: 'Play',
      playAgain: 'Play Again',
      locked: 'Locked',
    },
    collection: {
      title: 'Monster Collection',
      subtitle: 'original monsters unlocked',
      all: 'All',
      special: 'Special',
      stage: 'Stage',
      speed: 'Speed',
      growth: 'Growth',
      magnet: 'Magnet',
      selectedPartner: 'Selected Partner',
      selectPartner: 'Select Partner',
      unlock: 'Unlock',
      coinsNeeded: 'coins needed',
      coins: 'coins',
    },
    evolution: {
      title: 'Evolution Trees',
      subtitle:
        'Feed your monster during levels to evolve Stage 1 → 2 → 3 and discover new looks automatically.',
      discovered: 'discovered',
      active: 'Active',
      equip: 'Equip',
      specialTitle: 'Rare & Special Variants',
      specialSubtitle: 'Limited-look companions with boosted movement and magnet perks',
    },
    rewards: {
      title: 'Rewards & Missions',
      subtitle: 'Track your streak, daily goals, and milestones',
      tabRewards: 'Daily Rewards',
      tabMissions: 'Daily Missions',
      tabAchievements: 'Achievements',
      tabHistory: 'Reward History',
      day: 'Day',
      coins: 'coins',
      dayReady: 'Reward Ready',
      claimedTitle: 'Daily Reward Claimed',
      comeBackHint: 'Come back tomorrow to continue your streak without losing progress.',
      claimDaily: 'Claim Daily Reward',
      comeBackTomorrow: 'Come Back Tomorrow',
      bonusCrate: 'Optional Bonus Crate',
      claimViaAd: 'Claim Bonus (+75 coins)',
      progress: 'Progress',
      claimed: 'Claimed',
      claimReward: 'Claim Reward',
      inProgress: 'In Progress',
      done: 'Done',
      claim: 'Claim',
      locked: 'Locked',
      levelsWon: 'Levels Won',
      evolutions: 'Evolutions',
      bestCombo: 'Best Combo',
      totalCoins: 'Total Coins',
      emptyHistory: 'Play your first level or claim a daily reward to build your history.',
    },
    settings: {
      howToTitle: 'How to Play',
      howToSubtitle: 'Eat. Grow. Evolve. Short 1–3 minute arcade runs.',
      steps: [
        {
          step: '01. Move Around',
          body: 'On mobile, drag with one finger or switch to the floating joystick in Settings. On desktop, use WASD, Arrow Keys, or click-and-drag with your mouse.',
        },
        {
          step: '02. Eat & Grow',
          body: 'Gobble berries, macarons, wafers, gummy drops, and smaller rival monsters to build combos, collect coins, and grow bigger.',
        },
        {
          step: '03. Watch Out for Dangers',
          body: 'Dodge spiky hazards and larger rival monsters until you outgrow them. Shields block one bump automatically.',
        },
        {
          step: '04. Evolve & Unlock',
          body: 'Fill your evolution bar inside each level to transform through Stage 1, 2, and 3. Discovered forms join your Collection permanently.',
        },
      ],
      title: 'Settings & Privacy',
      subtitle: 'Audio, touch controls, language, and privacy preferences saved on your device.',
      sound: 'Sound',
      soundHint: 'Master audio toggle for music and effects',
      on: 'On',
      off: 'Off',
      musicVolume: 'Music Volume',
      effectsVolume: 'Effects Volume',
      controlMode: 'Touch Control Mode',
      controlHint: 'Choose how your monster follows finger input on mobile screens',
      dragFollow: 'Drag Follow',
      joystick: 'Joystick',
      reducedMotion: 'Reduced Motion',
      reducedMotionHint: 'Softens screen shake, flashes, and particles',
      enabled: 'Enabled',
      standard: 'Standard',
      installApp: 'Install App',
      installHint: 'Add EvoBites to your Home Screen for quick fullscreen play',
      privacyTitle: 'Privacy & Language',
      privacyBody:
        'EvoBites saves game progress locally on your device without requiring an account, precise location, or personal contact data. We do not sell personal information. Advertising is currently',
      privacyStateDisabled: 'disabled',
      privacyStateConfigured: 'configured',
      essentialOnly: 'Essential Storage Only',
      languageLabel: 'Language',
      resetTitle: 'Reset Saved Progress',
      resetHint: 'Clears local coins, unlocked monsters, stars, and mission history on this device.',
      resetButton: 'Reset Data',
      cancel: 'Cancel',
      confirmReset: 'Confirm Reset',
      privacyOptions: 'Privacy Options',
    },
    hud: {
      goal: 'Goal',
      stage: 'Stage',
      combo: 'Combo',
      magnet: 'Magnet',
      speed: 'Speed',
      shield: 'Shield',
      doubleScore: '2x Score',
      evolutionUnlocked: 'Evolution Unlocked',
      paused: 'Paused',
      resume: 'Resume',
      restartLevel: 'Restart Level',
      sound: 'Sound',
      backToWorlds: 'Back to Worlds',
      levelCleared: 'Level Cleared!',
      timeUp: 'Time Up',
      outOfLives: 'Out of Lives',
      score: 'Score',
      coins: 'Coins',
      xp: 'XP',
      newBest: 'New Personal Best!',
      newEvolution: 'New Evolution Discovered',
      doubleBonusApplied: 'Double Coins Bonus Applied',
      optionalDouble: 'Double Coins Bonus',
      optionalContinue: 'Watch Ad for 1 Revive',
      optionalContinueHint: 'Optional: watch one short ad to receive 1 revive and continue this run.',
      adLoading: 'Loading ad...',
      reviveUsed: 'Revive already used for this run.',
      reviveGranted: '1 revive granted! Keep playing!',
      nextLevel: 'Next Level',
      playAgain: 'Play Again',
      tryAgain: 'Try Again',
      worldsMenu: 'Worlds Menu',
    },
    install: {
      addToHome: 'Add to Home Screen',
      installApp: 'Install App',
      installTitleIOS: 'Add to Home Screen',
      installTitleDesktop: 'Install EvoBites',
      installSubtitle: 'Play fullscreen with offline progress saving',
      iosStep1: 'Open EvoBites in Safari on your iPhone or iPad and tap the Share button.',
      iosStep2: 'Scroll down and choose Add to Home Screen.',
      iosStep3: 'Tap Add to launch EvoBites like an app.',
      desktopHint:
        'Use your browser address bar install button or menu option ("Install EvoBites") to play offline right from your desktop.',
      done: 'Done',
      offlineBadge: 'Offline Mode · Progress saves locally',
    },
    androidLanding: {
      subtitle: 'Get the full game for Android',
      downloadButton: 'Download APK',
      supportingText: 'Install EvoBites on your Android device and start playing!',
      checkingFile: 'Checking APK availability...',
      notReadyTitle: 'APK file not uploaded yet',
      notReadyNote: 'Please place the official APK file at public/downloads/evobites.apk to enable direct download.',
    },
    toasts: {
      partnerUpdated: 'Partner updated!',
      monsterUnlocked: 'New monster unlocked!',
      missionClaimed: 'Mission reward claimed!',
      achievementClaimed: 'Achievement reward claimed!',
      resetDone: 'Local progress reset.',
      dayClaimed: 'Daily reward claimed',
    },
  },
  vn: {
    appName: 'EvoBites',
    tagline: 'Ăn. Lớn Lên. Tiến Hóa.',
    loading: 'Đang tải EvoBites...',
    nav: {
      worlds: 'Thế giới',
      collection: 'Bộ sưu tập',
      evolution: 'Tiến hóa',
      rewards: 'Phần thưởng',
      settings: 'Cài đặt',
      home: 'Trang chủ',
      monsters: 'Quái thú',
      play: 'Chơi',
    },
    home: {
      kicker: 'Ăn. Lớn Lên. Tiến Hóa. · Chơi offline miễn phí',
      headline: 'Gặm kẹo ngon và tiến hóa quái thú đáng yêu',
      subtitle:
        'Điều khiển quái thú qua 5 thế giới rực rỡ và 20 màn chơi thú vị. Vượt mặt đối thủ, mở khóa 18 thiết kế độc đáo và lưu toàn bộ tiến trình trên thiết bị của bạn.',
      playNow: 'Chơi ngay',
      chooseLevel: 'Chọn màn chơi',
      currentPartner: 'Bạn đồng hành',
      playerLevel: 'Cấp người chơi',
      stars: 'sao',
      levelsCleared: 'màn hoàn thành',
      change: 'Đổi',
      cards: {
        collection: 'Bộ sưu tập',
        evolution: 'Tiến hóa',
        dailyRewards: 'Quà hằng ngày',
        missions: 'Nhiệm vụ',
        howToPlay: 'Cách chơi',
        settings: 'Cài đặt',
        monstersCount: 'quái thú',
        familyTrees: '5 nhánh tiến hóa',
        claimReady: 'Có thể nhận',
        day: 'Ngày',
        dailyGoals: 'Mục tiêu ngày',
        controlsTips: 'Điều khiển & mẹo',
        audioPrivacy: 'Âm thanh & ngôn ngữ',
      },
    },
    worlds: {
      title: 'Thế giới & Màn chơi',
      subtitle: '5 thế giới · 20 màn chơi',
      starsNeeded: 'sao',
      earnMore: 'sao nữa để mở khóa',
      level: 'Màn',
      goal: 'Mục tiêu',
      best: 'Kỷ lục',
      play: 'Chơi',
      playAgain: 'Chơi lại',
      locked: 'Đã khóa',
    },
    collection: {
      title: 'Bộ sưu tập Quái thú',
      subtitle: 'quái thú đã mở khóa',
      all: 'Tất cả',
      special: 'Đặc biệt',
      stage: 'Bậc',
      speed: 'Tốc độ',
      growth: 'Tăng trưởng',
      magnet: 'Nam châm',
      selectedPartner: 'Đang đồng hành',
      selectPartner: 'Chọn đồng hành',
      unlock: 'Mở khóa',
      coinsNeeded: 'xu cần thiết',
      coins: 'xu',
    },
    evolution: {
      title: 'Cây Tiến hóa',
      subtitle:
        'Cho quái thú ăn trong màn chơi để tiến hóa Bậc 1 → 2 → 3 và tự động mở khóa ngoại hình mới.',
      discovered: 'đã khám phá',
      active: 'Đang dùng',
      equip: 'Trang bị',
      specialTitle: 'Phiên bản Hiếm & Đặc biệt',
      specialSubtitle: 'Bạn đồng hành giới hạn với chỉ số tốc độ và hút kẹo vượt trội',
    },
    rewards: {
      title: 'Phần thưởng & Nhiệm vụ',
      subtitle: 'Theo dõi chuỗi đăng nhập, mục tiêu hằng ngày và thành tựu',
      tabRewards: 'Quà ngày',
      tabMissions: 'Nhiệm vụ',
      tabAchievements: 'Thành tựu',
      tabHistory: 'Lịch sử',
      day: 'Ngày',
      coins: 'xu',
      dayReady: 'Quà sẵn sàng',
      claimedTitle: 'Đã nhận quà hôm nay',
      comeBackHint: 'Quay lại vào ngày mai để giữ chuỗi điểm danh và nhận thêm thưởng.',
      claimDaily: 'Nhận quà hôm nay',
      comeBackTomorrow: 'Quay lại ngày mai',
      bonusCrate: 'Hộp thưởng tùy chọn',
      claimViaAd: 'Nhận thưởng (+75 xu)',
      progress: 'Tiến độ',
      claimed: 'Đã nhận',
      claimReward: 'Nhận thưởng',
      inProgress: 'Đang thực hiện',
      done: 'Xong',
      claim: 'Nhận',
      locked: 'Khóa',
      levelsWon: 'Màn thắng',
      evolutions: 'Tiến hóa',
      bestCombo: 'Combo cao nhất',
      totalCoins: 'Tổng xu',
      emptyHistory: 'Hãy chơi màn đầu tiên hoặc nhận quà ngày để xem lịch sử thưởng.',
    },
    settings: {
      howToTitle: 'Cách chơi',
      howToSubtitle: 'Ăn. Lớn Lên. Tiến Hóa. Mỗi ván ngắn gọn 1–3 phút.',
      steps: [
        {
          step: '01. Di chuyển',
          body: 'Trên điện thoại, kéo bằng một ngón tay hoặc bật cần điều khiển nổi trong Cài đặt. Trên máy tính, dùng WASD, phím mũi tên hoặc kéo chuột.',
        },
        {
          step: '02. Ăn & Lớn lên',
          body: 'Thu thập kẹo, trái cây, bánh ngọt và các quái thú nhỏ hơn để tạo combo, gom xu và lớn nhanh hơn.',
        },
        {
          step: '03. Né chướng ngại',
          body: 'Tránh các bẫy gai và quái thú lớn hơn cho đến khi bạn vượt kích thước của chúng. Khiên giúp đỡ một lần va chạm.',
        },
        {
          step: '04. Tiến hóa & Mở khóa',
          body: 'Làm đầy thanh tiến hóa trong màn chơi để biến hình qua Bậc 1, 2 và 3. Các dạng đã khám phá sẽ lưu vĩnh viễn.',
        },
      ],
      title: 'Cài đặt & Quyền riêng tư',
      subtitle: 'Âm thanh, điều khiển cảm ứng, ngôn ngữ và tùy chọn riêng tư trên thiết bị.',
      sound: 'Âm thanh',
      soundHint: 'Bật/tắt toàn bộ nhạc nền và hiệu ứng',
      on: 'Bật',
      off: 'Tắt',
      musicVolume: 'Âm lượng nhạc',
      effectsVolume: 'Âm lượng hiệu ứng',
      controlMode: 'Kiểu điều khiển cảm ứng',
      controlHint: 'Chọn cách quái thú di chuyển theo ngón tay trên điện thoại',
      dragFollow: 'Kéo theo tay',
      joystick: 'Cần gạt nổi',
      reducedMotion: 'Giảm chuyển động',
      reducedMotionHint: 'Giảm rung màn hình, chớp sáng và hạt hiệu ứng',
      enabled: 'Đã bật',
      standard: 'Tiêu chuẩn',
      installApp: 'Cài ứng dụng',
      installHint: 'Thêm EvoBites vào Màn hình chính để chơi toàn màn hình mượt mà',
      privacyTitle: 'Quyền riêng tư & Ngôn ngữ',
      privacyBody:
        'EvoBites lưu tiến trình trực tiếp trên thiết bị mà không cần tài khoản, vị trí hay thông tin cá nhân. Chúng tôi không bán dữ liệu cá nhân. Quảng cáo hiện đang',
      privacyStateDisabled: 'tắt',
      privacyStateConfigured: 'được cấu hình',
      essentialOnly: 'Chỉ lưu trữ cần thiết',
      languageLabel: 'Ngôn ngữ',
      resetTitle: 'Đặt lại tiến trình',
      resetHint: 'Xóa toàn bộ xu, quái thú đã mở khóa, sao và lịch sử trên thiết bị này.',
      resetButton: 'Đặt lại',
      cancel: 'Hủy',
      confirmReset: 'Xác nhận xóa',
      privacyOptions: 'Tùy chọn quyền riêng tư',
    },
    hud: {
      goal: 'Mục tiêu',
      stage: 'Bậc',
      combo: 'Combo',
      magnet: 'Nam châm',
      speed: 'Tăng tốc',
      shield: 'Khiên',
      doubleScore: 'x2 Điểm',
      evolutionUnlocked: 'Đã tiến hóa!',
      paused: 'Tạm dừng',
      resume: 'Tiếp tục',
      restartLevel: 'Chơi lại màn',
      sound: 'Âm thanh',
      backToWorlds: 'Về danh sách thế giới',
      levelCleared: 'Qua màn!',
      timeUp: 'Hết giờ',
      outOfLives: 'Hết mạng',
      score: 'Điểm',
      coins: 'Xu',
      xp: 'XP',
      newBest: 'Kỷ lục mới!',
      newEvolution: 'Khám phá tiến hóa mới',
      doubleBonusApplied: 'Đã áp dụng nhân đôi xu',
      optionalDouble: 'Nhân đôi xu thưởng',
      optionalContinue: 'Xem quảng cáo nhận 1 hồi sinh',
      optionalContinueHint: 'Tùy chọn: xem 1 quảng cáo ngắn để nhận 1 lần hồi sinh và tiếp tục màn chơi.',
      adLoading: 'Đang tải quảng cáo...',
      reviveUsed: 'Bạn đã dùng hồi sinh trong lượt này.',
      reviveGranted: 'Đã nhận 1 hồi sinh! Tiếp tục nào!',
      nextLevel: 'Màn tiếp theo',
      playAgain: 'Chơi lại',
      tryAgain: 'Thử lại',
      worldsMenu: 'Menu thế giới',
    },
    install: {
      addToHome: 'Thêm vào MH chính',
      installApp: 'Cài ứng dụng',
      installTitleIOS: 'Thêm vào Màn hình chính',
      installTitleDesktop: 'Cài đặt EvoBites',
      installSubtitle: 'Chơi toàn màn hình và lưu tiến trình offline',
      iosStep1: 'Mở EvoBites bằng Safari trên iPhone/iPad và chạm nút Chia sẻ.',
      iosStep2: 'Cuộn xuống và chọn Thêm vào MH chính.',
      iosStep3: 'Chạm Thêm để mở EvoBites như một ứng dụng thực thụ.',
      desktopHint:
        'Nhấn biểu tượng cài đặt trên thanh địa chỉ trình duyệt ("Cài đặt EvoBites") để chơi offline ngay trên máy tính.',
      done: 'Xong',
      offlineBadge: 'Chế độ Offline · Đã lưu tiến trình cục bộ',
    },
    androidLanding: {
      subtitle: 'Tải trọn bộ trò chơi cho Android',
      downloadButton: 'Tải APK',
      supportingText: 'Cài đặt EvoBites trên thiết bị Android và bắt đầu chơi ngay!',
      checkingFile: 'Đang kiểm tra tệp APK...',
      notReadyTitle: 'Chưa có tệp APK',
      notReadyNote: 'Vui lòng đặt tệp APK chính thức tại public/downloads/evobites.apk để kích hoạt tải xuống trực tiếp.',
    },
    toasts: {
      partnerUpdated: 'Đã đổi bạn đồng hành!',
      monsterUnlocked: 'Đã mở khóa quái thú mới!',
      missionClaimed: 'Đã nhận thưởng nhiệm vụ!',
      achievementClaimed: 'Đã nhận thưởng thành tựu!',
      resetDone: 'Đã đặt lại dữ liệu cục bộ.',
      dayClaimed: 'Đã nhận quà hằng ngày',
    },
  },
};

export function getTranslations(lang: AppLanguage | undefined): Translations {
  return lang === 'vn' ? TRANSLATIONS.vn : TRANSLATIONS.en;
}
