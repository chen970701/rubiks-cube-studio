/**
 * 国际化核心（零依赖）。
 *
 * 之所以做成零依赖：cube-engine 是纯逻辑层，不允许依赖 React / zustand，
 * 但它抛出的报错会直接显示在界面上，因此也需要翻译能力。
 * 这里只做三件事：词典、插值、当前语言读写。
 *
 * 默认语言为中文；界面语言由 settingsStore 持久化并在启动时同步到此处。
 */

export type Locale = 'zh' | 'en';

export type Params = Record<string, string | number>;

const zh = {
  // ---- 应用外壳 ----
  'app.tagline': '3D 魔方模拟器 · 练习 · 自动求解',

  'nav.settings': '设置',
  'nav.language': '语言',

  'status.IDLE': '空闲',
  'status.SCRAMBLING': '打乱中',
  'status.SCRAMBLED': '已打乱',
  'status.SOLVING': '求解中',
  'status.PLAYING': '播放中',
  'status.PAUSED': '已暂停',
  'status.MANUAL': '手动操作',
  'status.SOLVED': '已还原',
  'status.ERROR': '错误',

  'bottom.cube': '{size}×{size} 魔方',
  'bottom.busy': '执行中',
  'bottom.queue': '队列 {n}',
  'bottom.ready': '就绪',
  'bottom.stateMachine': '状态机：{status}',
  'bottom.close': '关闭',
  'bottom.hint': '键盘：R L U D F B 转动 · Shift 逆时针 · 空格计时 · Z/Y 撤销重做',
  'bottom.hintSlice': 'M E S 中间层',

  'viewport.hint': '左键拖动魔方转动 · 拖动空白处旋转视角 · 滚轮缩放 · 中键平移 · 双击复位',

  'view.label': '视角',
  'view.default': '默认',
  'view.front': '正面',
  'view.top': '顶部',
  'view.right': '右侧',
  'view.reset': '重置视角',

  'net.title': '展开图',

  // ---- 魔方操作 ----
  'cube.title': '魔方操作',
  'cube.subtitle': '手动步数 {n}',
  'cube.reset': '复位',
  'cube.faceClockwise': '{face}：{name}面顺时针',
  'cube.sliceClockwise': '{face}：{name}顺时针',
  'cube.counterClockwise': "{face}'：逆时针",
  'cube.halfTurn': '{face}2：180°',
  'cube.undo': '撤销 (Z)',
  'cube.redo': '重做 (Y)',
  'cube.placeholder3': "输入公式，如 R U R' U' 或 M E S",
  'cube.placeholder2': "输入公式，如 R U R' U'",
  'cube.run': '执行',

  'face.U': '上',
  'face.R': '右',
  'face.F': '前',
  'face.D': '下',
  'face.L': '左',
  'face.B': '后',

  'slice.M': '中层（左右之间）',
  'slice.E': '赤道层（上下之间）',
  'slice.S': '中立层（前后之间）',

  // ---- 打乱 ----
  'scramble.title': '打乱控制',
  'scramble.subtitle': '随机步数 {min} ~ {max}',
  'scramble.button': '随机打乱',
  'scramble.busy': '打乱中…',
  'scramble.current': '本次打乱公式',
  'scramble.steps': '{n} 步',
  'scramble.empty': '尚未打乱',

  // ---- 还原 ----
  'solve.title': '还原控制',
  'solve.subtitleIdle': 'Kociemba / IDA* 自动求解',
  'solve.subtitle': '{algorithm} · 耗时 {ms}ms',
  'solve.button': '自动还原',
  'solve.resolve': '重新求解',
  'solve.solving': '计算解法中…',
  'solve.progress': '进度 {index} / {total}',
  'solve.remaining': '剩余 {n} 步',
  'solve.prev': '上一步',
  'solve.next': '下一步',
  'solve.play': '播放',
  'solve.pause': '暂停',
  'solve.resume': '继续',
  'solve.reset': '重置',
  'solve.resetTitle': '重置进度',
  'solve.exit': '退出播放',
  'solve.emptyHint':
    '点击「自动还原」后，求解器会在后台线程计算还原步骤并验证结果，随后可播放或逐步查看。',

  // ---- 公式 ----
  'formula.title': '公式展示',
  'formula.subtitle': 'Singmaster 记号',
  'formula.scramble': '打乱公式',
  'formula.steps': '还原步骤',
  'formula.empty': '点击「自动还原」生成步骤',
  'formula.current': '当前',

  // ---- 计时器 ----
  'timer.title': '计时器',
  'timer.subtitleSpeed': '竞速模式',
  'timer.subtitleSimple': '简单计时',
  'timer.modeSimple': '简单',
  'timer.modeSpeed': '竞速',
  'timer.running': '计时中',
  'timer.paused': '已暂停',
  'timer.stopped': '已停止',
  'timer.idle': '按空格开始',
  'timer.start': '开始',
  'timer.pause': '暂停',
  'timer.resume': '继续',
  'timer.stop': '停止',
  'timer.reset': '重置',
  'timer.this': '本次',
  'timer.best': '{size}×{size} 最好成绩',
  'timer.hint': '竞速模式：打乱后按空格开始计时，手动还原魔方后自动停止并记录成绩。',

  // ---- 历史 ----
  'history.title': '成绩与历史',
  'history.subtitle': '{size}×{size} · 共 {n} 条',
  'history.clear': '清空',
  'history.confirmClear': '确认清空',
  'history.cancel': '取消',
  'history.best': '最好成绩',
  'history.average': '平均成绩',
  'history.loading': '加载中…',
  'history.empty': '暂无记录',
  'history.emptyHint': '完成一次练习或自动还原后会自动保存',
  'history.mode.speed': '竞速',
  'history.mode.practice': '练习',
  'history.mode.auto': '自动还原',
  'history.incomplete': '未完成',
  'history.moves': '{n} 步',
  'history.viewDetail': '查看详情',
  'history.loadState': '载入该状态并继续练习',
  'history.delete': '删除',
  'history.detailTitle': '记录详情',
  'history.fieldTime': '完成时间',
  'history.fieldMoves': '手动步数',
  'history.fieldScramble': '打乱公式',
  'history.fieldSolution': '求解公式（{n} 步）',
  'history.close': '关闭',
  'history.loadAndPractice': '载入并练习',

  // ---- 设置 ----
  'settings.tabGeneral': '通用设置',
  'settings.tabShortcuts': '快捷键',
  'settings.language': '界面语言',
  'settings.languageHint': '切换后立即生效，并会被记住',
  'settings.animLabel': '手动转动动画时长',
  'settings.playbackLabel': '还原播放速度',
  'settings.playbackHint': '影响分步还原与自动播放',
  'settings.speed.slow': '慢速',
  'settings.speed.normal': '正常',
  'settings.speed.fast': '快速',
  'settings.scramble2': '2×2 打乱步数',
  'settings.scramble3': '3×3 打乱步数',
  'settings.netLabel': '显示 2D 展开图',
  'settings.netHint': '用于核对 3D 展示与逻辑状态',
  'settings.kbdLabel': '启用键盘快捷键',
  'settings.kbdHint': '关闭后按键不会转动魔方',
  'settings.note':
    '说明：当前打乱使用「随机合法转动序列」，并不保证数学意义上的均匀随机状态。求解采用 2×2 专用 IDA* 与 3×3 Kociemba 两阶段算法，并在播放前验证结果。',
  'settings.shortcutNote':
    'Ctrl + 按键的双层转动未启用：引擎只支持外层转动，保持中心块方向固定，这样求解器与 3D 展示的坐标约定才能始终一致。',
  'settings.reset': '恢复默认',
  'settings.done': '完成',

  'shortcut.faces': '对应面顺时针转动',
  'shortcut.slices': '中间层顺时针转动（仅 3×3）',
  'shortcut.shift': '对应层逆时针转动',
  'shortcut.space': '计时器开始 / 暂停 / 继续',
  'shortcut.undo': '撤销上一步',
  'shortcut.redo': '重做',
  'shortcut.esc': '取消当前交互 / 关闭弹窗',
  'shortcut.dragCube': '转动对应层（外层或中间层）',
  'shortcut.dragEmpty': '旋转观察视角',
  'shortcut.wheel': '缩放 / 平移',
  'shortcut.dblclick': '恢复默认视角',

  // ---- 移动端 ----
  'mobile.tab.solve': '求解',
  'mobile.tab.formula': '公式',
  'mobile.tab.history': '记录',
  'mobile.tab.settings': '设置',
  'mobile.sheet.handle': '拖动调整面板高度',
  'mobile.sheet.close': '收起面板',
  'mobile.hint.title': '手势提示',
  'mobile.hint.turn': '在魔方表面滑动手指 → 转动对应层',
  'mobile.hint.orbit': '在空白处单指拖动 → 旋转视角',
  'mobile.hint.pinch': '双指捏合 / 张开 → 缩放',
  'mobile.hint.pan': '双指一起拖动 → 平移',
  'mobile.hint.reset': '双击画面 → 恢复默认视角',
  'mobile.hint.dismiss': '知道了',
  'mobile.hint.restore': '重新显示手势提示',
  'mobile.timer.tap': '点击数字开始 / 暂停',
  'mobile.timer.best': '{size}×{size} 最好',
  'mobile.action.scramble': '打乱',
  'mobile.action.solve': '自动还原',
  'mobile.action.reset': '重置',
  'mobile.action.undo': '撤销',
  'mobile.action.redo': '重做',
  'mobile.formula.input': '输入公式并执行',
  'mobile.formula.copy': '复制',
  'mobile.formula.copied': '已复制到剪贴板',
  'mobile.formula.copyFailed': '复制失败，请长按手动选择',
  'mobile.history.practiceAgain': '再次练习',
  'mobile.history.detail': '详情',
  'mobile.settings.noShortcuts': '移动端没有键盘快捷键，手势说明见「手势提示」。',
  'mobile.landscape.panel': '功能面板',

  // ---- 提示与错误（store） ----
  'toast.waitBusy': '请等待当前操作完成',
  'toast.waitBusySwitch': '请等待当前操作完成后再切换规格',
  'toast.switched': '已切换到 {size}×{size} 魔方',
  'toast.loaded': '已载入历史状态，可以继续练习',
  'toast.stateCorrupted': '状态数据损坏，无法载入',
  'toast.sizeMismatch': '记录中的魔方规格与数据不一致',
  'toast.manualBlockedPlayback': '当前处于还原播放模式，请先「退出播放」再手动操作',
  'toast.manualBlocked': '当前状态不允许手动转动',
  'toast.noSliceOn2x2': '2×2 魔方没有中间层，无法执行 {move}',
  'toast.parseFailed': '公式解析失败',
  'toast.nothingToUndo': '没有可撤销的操作',
  'toast.nothingToRedo': '没有可重做的操作',
  'toast.scrambleDone': '打乱完成，可以开始练习',
  'toast.scrambleInvalid': '打乱后状态非法：{reason}',
  'toast.alreadySolved': '魔方已经还原，无需求解',
  'toast.solutionReady': '解法已就绪，共 {n} 步',
  'toast.solutionExists': '已有可用解法，可直接播放或重置进度',
  'toast.solveFailed': '求解失败',
  'toast.verifyFailed': '求解结果验证失败，已拒绝播放',
  'toast.needSolveFirst': '请先点击「求解」生成还原步骤',
  'toast.playbackFinished': '还原步骤已全部播放完毕',
  'toast.playbackNotSolved': '还原播放结束后魔方未还原',
  'toast.pauseFirstStep': '请先暂停再单步执行',
  'toast.pauseFirstReset': '请先暂停再重置进度',
  'toast.atLastStep': '已经是最后一步',
  'toast.atFirstStep': '已经是第一步',
  'toast.exitPlaybackFirst': '请先退出还原播放模式',
  'toast.exitedPlayback': '已退出还原播放模式，可手动操作',
  'toast.cancelled': '已取消当前操作',
  'toast.autoSolveDone': '自动还原完成',
  'toast.solvedWithTime': '还原成功，用时 {seconds} 秒',
  'toast.solved': '魔方已还原',
  'toast.dragTooShort': '拖动距离太短',
  'toast.dragAmbiguous': '拖动方向不明确，请沿魔方边缘方向拖动',

  // ---- 引擎报错 ----
  'engine.common.unknown': '未知原因',
  'engine.common.unknownError': '未知错误',
  'engine.parse.badToken': '无法识别的转动记号："{token}"',
  'engine.parse.badContent': '公式中存在无法识别的内容："{text}"（位置 {pos}）',
  'engine.layers.noMiddle': '{n}×{n} 魔方没有中间层，无法执行 {face} 转动',
  'engine.layers.illegalLayer': '非法的层：axis={axis}，layer={layer}（n={n}）',
  'engine.layers.turns': '转动次数必须为 1、2 或 3',
  'engine.orientation.notCenter': '该 cubie 不是中心块',
  'engine.orientation.notRigid': '魔方状态非法：中心块不构成整体旋转，无法归一化',
  'engine.scramble.tooTight': '打乱生成失败：约束过紧',
  'engine.solver.invalidState': '魔方状态非法，无法求解：{reason}',
  'engine.solver.verifyFailed': '求解结果验证失败：执行解法后魔方未还原，已拒绝该结果',
  'engine.solver.name2x2': 'IDA* + 剪枝表（2×2 角块坐标）',
  'engine.solver.name3x3': 'Kociemba Two-Phase（cubejs）',
  'engine.solver3.only3': 'solve3x3 仅支持 3×3 魔方',
  'engine.solver3.noSolution': '求解器未返回有效解',
  'engine.solver2.only2': 'solve2x2 仅支持 2×2 魔方',
  'engine.solver2.orientationMismatch': '角块朝向与槽位不匹配，状态非法',
  'engine.solver2.missingDbl': '状态缺少 DBL 角块',
  'engine.solver2.normNotDbl': '规范化失败：DBL 槽位上的不是 DBL 角块',
  'engine.solver2.normMoved': '规范化失败：DBL 角块离开了原位',
  'engine.solver2.depthExceeded': '2×2 求解失败：超出搜索深度',
  'engine.solver2.unexpectedSlice': '2×2 求解器不应出现中间层转动',
  'engine.solver2.conjugateFailed': '转动换算失败：无法映射到真实面',
  'engine.state.notJson': '魔方状态不是合法 JSON',
  'engine.state.badFormat': '魔方状态格式错误',
  'engine.state.badVersion': '不支持的状态版本：{v}',
  'engine.state.badSize': '不支持的魔方规格：{size}',
  'engine.state.noCubies': '魔方状态缺少 cubies',
  'engine.state.badCubieLength': 'cubie 数据长度错误',
  'engine.state.nonInteger': 'cubie 数据必须为整数',
  'engine.state.outOfRange': 'cubie 坐标越界',
  'engine.state.badKind': 'cubie 类型错误',
  'engine.state.countMismatch': 'cubie 数量与规格不符',
  'engine.state.foreignCubie': 'cubie #{id} 不属于 {n}×{n} 魔方',
  'engine.state.missingCubie': 'cubie #{id} 不存在（size={size}）',
  'engine.facelets.cannotDerive': '无法从 home 坐标推导贴纸朝向',
  'engine.facelets.badNormal': '贴纸法线非法',
  'engine.facelets.inconsistent': 'cubie #{id} 的贴纸朝向与位置不自洽（状态损坏）',
  'engine.facelets.duplicate': '同一格出现两张贴纸，状态损坏',
  'engine.facelets.incomplete': 'facelet 覆盖不完整',
  'engine.analysis.badLength': 'facelet 长度应为 {expected}，实际为 {actual}',
  'engine.analysis.badChar': '出现非法颜色字符 "{ch}"',
  'engine.analysis.badCount': '颜色 {face} 出现 {count} 次，应为 {expected} 次',
  'engine.analysis.unknownCorner': '存在无法识别的角块',
  'engine.analysis.cornerDup': '角块排列重复或缺失',
  'engine.analysis.cornerTwist': '角块扭转量之和为 {twist}，不是 3 的倍数',
  'engine.analysis.unknownEdge': '存在无法识别的棱块',
  'engine.analysis.edgeDup': '棱块排列重复或缺失',
  'engine.analysis.edgeFlip': '棱块翻转量之和为 {flip}，不是 2 的倍数',
  'engine.analysis.parity': '角块与棱块排列奇偶性不一致',
} as const;

/** 英文词典：键集合必须与中文完全一致（由 tests/i18n.test.ts 校验） */
const en: Record<keyof typeof zh, string> = {
  // ---- App shell ----
  'app.tagline': '3D Cube Simulator · Practice · Solver',

  'nav.settings': 'Settings',
  'nav.language': 'Language',

  'status.IDLE': 'Idle',
  'status.SCRAMBLING': 'Scrambling',
  'status.SCRAMBLED': 'Scrambled',
  'status.SOLVING': 'Solving',
  'status.PLAYING': 'Playing',
  'status.PAUSED': 'Paused',
  'status.MANUAL': 'Manual',
  'status.SOLVED': 'Solved',
  'status.ERROR': 'Error',

  'bottom.cube': '{size}×{size} cube',
  'bottom.busy': 'Working',
  'bottom.queue': 'Queue {n}',
  'bottom.ready': 'Ready',
  'bottom.stateMachine': 'State: {status}',
  'bottom.close': 'Close',
  'bottom.hint': 'Keys: R L U D F B turn · Shift reverse · Space timer · Z/Y undo/redo',
  'bottom.hintSlice': 'M E S slices',

  'viewport.hint': 'Drag cube to turn · drag empty space to orbit · wheel to zoom · middle-drag to pan · double-click to reset',

  'view.label': 'View',
  'view.default': 'Default',
  'view.front': 'Front',
  'view.top': 'Top',
  'view.right': 'Right',
  'view.reset': 'Reset view',

  'net.title': 'Net',

  // ---- Cube controls ----
  'cube.title': 'Cube Controls',
  'cube.subtitle': 'Manual moves {n}',
  'cube.reset': 'Reset',
  'cube.faceClockwise': '{face}: {name} face clockwise',
  'cube.sliceClockwise': '{face}: {name} clockwise',
  'cube.counterClockwise': "{face}': counter-clockwise",
  'cube.halfTurn': '{face}2: 180°',
  'cube.undo': 'Undo (Z)',
  'cube.redo': 'Redo (Y)',
  'cube.placeholder3': "Enter an algorithm, e.g. R U R' U' or M E S",
  'cube.placeholder2': "Enter an algorithm, e.g. R U R' U'",
  'cube.run': 'Run',

  'face.U': 'Up',
  'face.R': 'Right',
  'face.F': 'Front',
  'face.D': 'Down',
  'face.L': 'Left',
  'face.B': 'Back',

  'slice.M': 'Middle layer (between L and R)',
  'slice.E': 'Equatorial layer (between U and D)',
  'slice.S': 'Standing layer (between F and B)',

  // ---- Scramble ----
  'scramble.title': 'Scramble',
  'scramble.subtitle': 'Random length {min} ~ {max}',
  'scramble.button': 'Scramble',
  'scramble.busy': 'Scrambling…',
  'scramble.current': 'Current scramble',
  'scramble.steps': '{n} moves',
  'scramble.empty': 'Not scrambled yet',

  // ---- Solve ----
  'solve.title': 'Solve',
  'solve.subtitleIdle': 'Kociemba / IDA* auto solver',
  'solve.subtitle': '{algorithm} · took {ms}ms',
  'solve.button': 'Auto solve',
  'solve.resolve': 'Re-solve',
  'solve.solving': 'Solving…',
  'solve.progress': 'Progress {index} / {total}',
  'solve.remaining': '{n} left',
  'solve.prev': 'Prev',
  'solve.next': 'Next',
  'solve.play': 'Play',
  'solve.pause': 'Pause',
  'solve.resume': 'Resume',
  'solve.reset': 'Reset',
  'solve.resetTitle': 'Reset progress',
  'solve.exit': 'Exit playback',
  'solve.emptyHint':
    'Click "Auto solve" and the solver computes the solution in a background thread and verifies it. You can then play it back or step through it.',

  // ---- Formulas ----
  'formula.title': 'Formulas',
  'formula.subtitle': 'Singmaster notation',
  'formula.scramble': 'Scramble',
  'formula.steps': 'Solution steps',
  'formula.empty': 'Click "Auto solve" to generate steps',
  'formula.current': 'Current',

  // ---- Timer ----
  'timer.title': 'Timer',
  'timer.subtitleSpeed': 'Speed mode',
  'timer.subtitleSimple': 'Simple timer',
  'timer.modeSimple': 'Simple',
  'timer.modeSpeed': 'Speed',
  'timer.running': 'Timing',
  'timer.paused': 'Paused',
  'timer.stopped': 'Stopped',
  'timer.idle': 'Press Space to start',
  'timer.start': 'Start',
  'timer.pause': 'Pause',
  'timer.resume': 'Resume',
  'timer.stop': 'Stop',
  'timer.reset': 'Reset',
  'timer.this': 'This',
  'timer.best': '{size}×{size} best',
  'timer.hint': 'Speed mode: scramble, press Space to start, then solve by hand — the timer stops automatically and the result is saved.',

  // ---- History ----
  'history.title': 'Results & History',
  'history.subtitle': '{size}×{size} · {n} records',
  'history.clear': 'Clear',
  'history.confirmClear': 'Confirm clear',
  'history.cancel': 'Cancel',
  'history.best': 'Best',
  'history.average': 'Average',
  'history.loading': 'Loading…',
  'history.empty': 'No records yet',
  'history.emptyHint': 'Records are saved automatically after a solve',
  'history.mode.speed': 'Speed',
  'history.mode.practice': 'Practice',
  'history.mode.auto': 'Auto',
  'history.incomplete': 'Incomplete',
  'history.moves': '{n} moves',
  'history.viewDetail': 'View details',
  'history.loadState': 'Load this state and keep practicing',
  'history.delete': 'Delete',
  'history.detailTitle': 'Record details',
  'history.fieldTime': 'Time',
  'history.fieldMoves': 'Manual moves',
  'history.fieldScramble': 'Scramble',
  'history.fieldSolution': 'Solution ({n} moves)',
  'history.close': 'Close',
  'history.loadAndPractice': 'Load & practice',

  // ---- Settings ----
  'settings.tabGeneral': 'General',
  'settings.tabShortcuts': 'Shortcuts',
  'settings.language': 'Interface language',
  'settings.languageHint': 'Applies immediately and is remembered',
  'settings.animLabel': 'Manual move animation',
  'settings.playbackLabel': 'Playback speed',
  'settings.playbackHint': 'Affects step-by-step and auto playback',
  'settings.speed.slow': 'Slow',
  'settings.speed.normal': 'Normal',
  'settings.speed.fast': 'Fast',
  'settings.scramble2': '2×2 scramble length',
  'settings.scramble3': '3×3 scramble length',
  'settings.netLabel': 'Show 2D net',
  'settings.netHint': 'Cross-check the 3D view against the logical state',
  'settings.kbdLabel': 'Enable keyboard shortcuts',
  'settings.kbdHint': 'Keys will not turn the cube when off',
  'settings.note':
    'Note: scrambles are random legal move sequences and are not guaranteed to be uniformly random states. Solving uses a dedicated IDA* for 2×2 and the Kociemba two-phase algorithm for 3×3, and every solution is verified before playback.',
  'settings.shortcutNote':
    'Ctrl + key double-layer turns are not enabled: the engine only turns outer layers so that centers stay fixed, which keeps the solver and the 3D view in the same coordinate convention.',
  'settings.reset': 'Restore defaults',
  'settings.done': 'Done',

  'shortcut.faces': 'Turn the face clockwise',
  'shortcut.slices': 'Turn the middle layer clockwise (3×3 only)',
  'shortcut.shift': 'Turn the layer counter-clockwise',
  'shortcut.space': 'Start / pause / resume the timer',
  'shortcut.undo': 'Undo the last move',
  'shortcut.redo': 'Redo',
  'shortcut.esc': 'Cancel the current interaction / close dialogs',
  'shortcut.dragCube': 'Turn the layer (outer or middle)',
  'shortcut.dragEmpty': 'Orbit the camera',
  'shortcut.wheel': 'Zoom / pan',
  'shortcut.dblclick': 'Restore the default view',

  // ---- Mobile ----
  'mobile.tab.solve': 'Solve',
  'mobile.tab.formula': 'Formula',
  'mobile.tab.history': 'Records',
  'mobile.tab.settings': 'Settings',
  'mobile.sheet.handle': 'Drag to resize the panel',
  'mobile.sheet.close': 'Collapse panel',
  'mobile.hint.title': 'Gestures',
  'mobile.hint.turn': 'Swipe on the cube → turn that layer',
  'mobile.hint.orbit': 'Drag empty space with one finger → orbit',
  'mobile.hint.pinch': 'Pinch / spread with two fingers → zoom',
  'mobile.hint.pan': 'Drag with two fingers → pan',
  'mobile.hint.reset': 'Double-tap → restore the default view',
  'mobile.hint.dismiss': 'Got it',
  'mobile.hint.restore': 'Show gesture tips again',
  'mobile.timer.tap': 'Tap the digits to start / pause',
  'mobile.timer.best': '{size}×{size} best',
  'mobile.action.scramble': 'Scramble',
  'mobile.action.solve': 'Auto solve',
  'mobile.action.reset': 'Reset',
  'mobile.action.undo': 'Undo',
  'mobile.action.redo': 'Redo',
  'mobile.formula.input': 'Enter an algorithm and run it',
  'mobile.formula.copy': 'Copy',
  'mobile.formula.copied': 'Copied to clipboard',
  'mobile.formula.copyFailed': 'Copy failed — press and hold to select manually',
  'mobile.history.practiceAgain': 'Practice again',
  'mobile.history.detail': 'Details',
  'mobile.settings.noShortcuts': 'There are no keyboard shortcuts on mobile. See "Gestures" for touch controls.',
  'mobile.landscape.panel': 'Panels',

  // ---- Toasts & errors (store) ----
  'toast.waitBusy': 'Please wait for the current operation to finish',
  'toast.waitBusySwitch': 'Please wait for the current operation before switching size',
  'toast.switched': 'Switched to the {size}×{size} cube',
  'toast.loaded': 'History state loaded — you can keep practicing',
  'toast.stateCorrupted': 'The state data is corrupted and cannot be loaded',
  'toast.sizeMismatch': 'The cube size in the record does not match the data',
  'toast.manualBlockedPlayback': 'Playback mode is active — exit playback before turning manually',
  'toast.manualBlocked': 'Manual moves are not allowed in the current state',
  'toast.noSliceOn2x2': 'A 2×2 cube has no middle layer — cannot apply {move}',
  'toast.parseFailed': 'Failed to parse the algorithm',
  'toast.nothingToUndo': 'Nothing to undo',
  'toast.nothingToRedo': 'Nothing to redo',
  'toast.scrambleDone': 'Scramble complete — ready to practice',
  'toast.scrambleInvalid': 'Invalid state after scrambling: {reason}',
  'toast.alreadySolved': 'The cube is already solved',
  'toast.solutionReady': 'Solution ready — {n} moves',
  'toast.solutionExists': 'A solution is already available — play it or reset progress',
  'toast.solveFailed': 'Solving failed',
  'toast.verifyFailed': 'Solution verification failed — playback rejected',
  'toast.needSolveFirst': 'Click "Auto solve" first to generate the steps',
  'toast.playbackFinished': 'All solution steps have been played',
  'toast.playbackNotSolved': 'The cube is not solved after playback finished',
  'toast.pauseFirstStep': 'Pause before stepping',
  'toast.pauseFirstReset': 'Pause before resetting progress',
  'toast.atLastStep': 'Already at the last step',
  'toast.atFirstStep': 'Already at the first step',
  'toast.exitPlaybackFirst': 'Exit playback mode first',
  'toast.exitedPlayback': 'Playback mode exited — manual moves enabled',
  'toast.cancelled': 'Current operation cancelled',
  'toast.autoSolveDone': 'Auto solve complete',
  'toast.solvedWithTime': 'Solved in {seconds}s',
  'toast.solved': 'Cube solved',
  'toast.dragTooShort': 'Drag is too short',
  'toast.dragAmbiguous': 'Ambiguous drag — drag along a cube edge',

  // ---- Engine errors ----
  'engine.common.unknown': 'unknown reason',
  'engine.common.unknownError': 'unknown error',
  'engine.parse.badToken': 'Unrecognized move token: "{token}"',
  'engine.parse.badContent': 'Unrecognized content in the algorithm: "{text}" (at position {pos})',
  'engine.layers.noMiddle': 'A {n}×{n} cube has no middle layer — cannot apply the {face} turn',
  'engine.layers.illegalLayer': 'Illegal layer: axis={axis}, layer={layer} (n={n})',
  'engine.layers.turns': 'The number of turns must be 1, 2 or 3',
  'engine.orientation.notCenter': 'This cubie is not a center piece',
  'engine.orientation.notRigid': 'Invalid cube state: centers do not form a rigid rotation and cannot be normalized',
  'engine.scramble.tooTight': 'Failed to generate a scramble: constraints are too tight',
  'engine.solver.invalidState': 'Invalid cube state, cannot solve: {reason}',
  'engine.solver.verifyFailed': 'Solution verification failed: the cube is not solved after applying it, result rejected',
  'engine.solver.name2x2': 'IDA* + pruning tables (2×2 corner coordinates)',
  'engine.solver.name3x3': 'Kociemba Two-Phase (cubejs)',
  'engine.solver3.only3': 'solve3x3 only supports 3×3 cubes',
  'engine.solver3.noSolution': 'The solver returned no valid solution',
  'engine.solver2.only2': 'solve2x2 only supports 2×2 cubes',
  'engine.solver2.orientationMismatch': 'Corner orientation does not match its slot — invalid state',
  'engine.solver2.missingDbl': 'The state has no DBL corner',
  'engine.solver2.normNotDbl': 'Normalization failed: the DBL slot does not hold the DBL corner',
  'engine.solver2.normMoved': 'Normalization failed: the DBL corner left its home position',
  'engine.solver2.depthExceeded': '2×2 solve failed: search depth exceeded',
  'engine.solver2.unexpectedSlice': 'A 2×2 solver must never produce slice moves',
  'engine.solver2.conjugateFailed': 'Move conjugation failed: cannot map to a real face',
  'engine.state.notJson': 'The cube state is not valid JSON',
  'engine.state.badFormat': 'Malformed cube state',
  'engine.state.badVersion': 'Unsupported state version: {v}',
  'engine.state.badSize': 'Unsupported cube size: {size}',
  'engine.state.noCubies': 'The cube state has no cubies',
  'engine.state.badCubieLength': 'Malformed cubie data length',
  'engine.state.nonInteger': 'Cubie data must be integers',
  'engine.state.outOfRange': 'Cubie coordinates are out of range',
  'engine.state.badKind': 'Invalid cubie kind',
  'engine.state.countMismatch': 'The number of cubies does not match the cube size',
  'engine.state.foreignCubie': 'Cubie #{id} does not belong to a {n}×{n} cube',
  'engine.state.missingCubie': 'Cubie #{id} does not exist (size={size})',
  'engine.facelets.cannotDerive': 'Cannot derive sticker orientation from the home position',
  'engine.facelets.badNormal': 'Illegal sticker normal',
  'engine.facelets.inconsistent': 'Cubie #{id}: sticker orientation is inconsistent with its position (corrupted state)',
  'engine.facelets.duplicate': 'Two stickers occupy the same cell — corrupted state',
  'engine.facelets.incomplete': 'Incomplete facelet coverage',
  'engine.analysis.badLength': 'Facelet length should be {expected}, got {actual}',
  'engine.analysis.badChar': 'Illegal color character "{ch}"',
  'engine.analysis.badCount': 'Color {face} appears {count} times, expected {expected}',
  'engine.analysis.unknownCorner': 'Unrecognized corner piece found',
  'engine.analysis.cornerDup': 'Corner permutation has duplicates or gaps',
  'engine.analysis.cornerTwist': 'The sum of corner twists is {twist}, which is not a multiple of 3',
  'engine.analysis.unknownEdge': 'Unrecognized edge piece found',
  'engine.analysis.edgeDup': 'Edge permutation has duplicates or gaps',
  'engine.analysis.edgeFlip': 'The sum of edge flips is {flip}, which is not a multiple of 2',
  'engine.analysis.parity': 'Corner and edge permutation parities do not match',
};

export type MessageKey = keyof typeof zh;

const dictionaries: Record<Locale, Record<MessageKey, string>> = {
  zh: zh as unknown as Record<MessageKey, string>,
  en,
};

let current: Locale = 'zh';
const listeners = new Set<(locale: Locale) => void>();

/** 当前语言 */
export function getLocale(): Locale {
  return current;
}

/** 切换语言（会通知所有订阅者） */
export function setLocale(next: Locale): void {
  if (next === current) return;
  current = next;
  for (const listener of listeners) listener(next);
}

/** 订阅语言变化，返回取消订阅函数 */
export function subscribeLocale(listener: (locale: Locale) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 取一条文案；params 中的 {key} 会被替换 */
export function t(key: MessageKey, params?: Params): string {
  const dict = dictionaries[current];
  let text = dict[key] ?? dictionaries.zh[key] ?? key;
  if (params) {
    for (const [name, value] of Object.entries(params)) {
      text = text.split(`{${name}}`).join(String(value));
    }
  }
  return text;
}

/** 全部键（供测试校验中英对齐） */
export function allMessageKeys(): MessageKey[] {
  return Object.keys(zh) as MessageKey[];
}

/** 指定语言的原始词典（供测试校验） */
export function dictionaryOf(locale: Locale): Record<MessageKey, string> {
  return dictionaries[locale];
}
