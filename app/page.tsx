"use client";

import { type ChangeEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { dailyTexts, difficultyLabels, type DailyDifficulty, type DailyLanguage, type DailyText } from "./daily-content";

type Finger =
  | "左小指"
  | "左无名指"
  | "左中指"
  | "左食指"
  | "右食指"
  | "右中指"
  | "右无名指"
  | "右小指"
  | "双手拇指";

type Lesson = {
  id: string;
  stage: number;
  title: string;
  subtitle: string;
  keys: string[];
  finger: Finger;
  targetWpm: number;
  drills: string[];
  tip: string;
};

type Session = {
  id: string;
  lessonId: string;
  lessonTitle: string;
  date: string;
  wpm: number;
  accuracy: number;
  score: number;
  duration: number;
  mistakes: Record<string, number>;
};

type DailySession = {
  id: string;
  textId: string;
  title: string;
  language: DailyLanguage;
  date: string;
  speed: number;
  accuracy: number;
  duration: number;
};

type Progress = {
  schemaVersion: 1;
  unlockedIndex: number;
  bestScores: Record<string, number>;
  sessions: Session[];
  dailySessions: DailySession[];
  onboardingDone: boolean;
  soundOn: boolean;
};

const STORAGE_KEY = "sprout-type-progress-v1";

const stages = [
  { id: 1, name: "认识键盘", short: "出发", color: "#ffb84d", note: "坐姿、盲打与基准键" },
  { id: 2, name: "中排基地", short: "中排", color: "#ff7c70", note: "从 F、J 开始建立手感" },
  { id: 3, name: "上排森林", short: "上排", color: "#69c6b3", note: "让手指向上探索" },
  { id: 4, name: "下排山谷", short: "下排", color: "#65a6e8", note: "稳定够到下排按键" },
  { id: 5, name: "单词小镇", short: "单词", color: "#9b7de5", note: "组合、空格与大写" },
  { id: 6, name: "句子星球", short: "实战", color: "#ec6ea7", note: "节奏、标点与综合挑战" },
  { id: 7, name: "数字高塔", short: "数字", color: "#e08b55", note: "不看键盘找到数字行" },
  { id: 8, name: "符号工坊", short: "符号", color: "#d96b70", note: "Shift 与常用符号组合" },
  { id: 9, name: "连击训练场", short: "连击", color: "#4eaaa0", note: "高频组合与双手交替" },
  { id: 10, name: "拼音花园", short: "拼音", color: "#5d9a68", note: "为中文输入练熟拼音键位" },
  { id: 11, name: "实用文本", short: "应用", color: "#5e84c5", note: "日期、邮箱与网址输入" },
  { id: 12, name: "耐力远征", short: "长文", color: "#865fb7", note: "长段落、专注与稳定巡航" },
];

const lessons: Lesson[] = [
  {
    id: "posture",
    stage: 1,
    title: "准备出发",
    subtitle: "坐姿与手指归位",
    keys: ["f", "j"],
    finger: "左食指",
    targetWpm: 3,
    drills: ["fj fj jf fj jf", "ff jj fj jf ff", "fj jf fj jf fj"],
    tip: "摸一摸 F 和 J 键上的小凸点。每次按完键，食指都回到这里。",
  },
  {
    id: "space",
    stage: 1,
    title: "拇指小桥",
    subtitle: "学会空格与节奏",
    keys: ["f", "j", " "],
    finger: "双手拇指",
    targetWpm: 4,
    drills: ["f j f j f j", "ff jj ff jj", "fj fj jf jf"],
    tip: "用最舒服的那只拇指轻按空格，其他手指不要离开基准位置。",
  },
  {
    id: "eyes-up",
    stage: 1,
    title: "眼睛向前",
    subtitle: "第一次不看键盘",
    keys: ["f", "j", " "],
    finger: "右食指",
    targetWpm: 5,
    drills: ["fjf jfj fjf", "jjf ffj jff", "fj jf ff jj"],
    tip: "按错没有关系。先停一下，摸到 F、J 的凸点，再继续。",
  },
  {
    id: "dk",
    stage: 2,
    title: "中指搭档",
    subtitle: "认识 D 和 K",
    keys: ["d", "k", "f", "j"],
    finger: "左中指",
    targetWpm: 6,
    drills: ["dk dk fd jk", "df jk df jk", "dd ff jj kk"],
    tip: "左中指负责 D，右中指负责 K。按完后四指仍然贴着中排。",
  },
  {
    id: "sl",
    stage: 2,
    title: "无名指搭档",
    subtitle: "认识 S 和 L",
    keys: ["s", "l", "d", "k"],
    finger: "左无名指",
    targetWpm: 7,
    drills: ["sl sl dk dk", "sad lad ask", "ss dd kk ll"],
    tip: "无名指不太灵活，宁可慢一点，也不要带着整只手移动。",
  },
  {
    id: "a-semicolon",
    stage: 2,
    title: "小指守门员",
    subtitle: "认识 A 和分号",
    keys: ["a", ";", "s", "l"],
    finger: "左小指",
    targetWpm: 8,
    drills: ["as as l; l;", "all fall ask", "a sad lad;"],
    tip: "小指轻轻伸向外侧，手腕保持平直，不要向左右歪。",
  },
  {
    id: "home-row",
    stage: 2,
    title: "中排巡游",
    subtitle: "八个按键混合练习",
    keys: ["a", "s", "d", "f", "j", "k", "l", ";"],
    finger: "右小指",
    targetWpm: 10,
    drills: ["a sad flask", "dad asks; fall", "all kids ask dad"],
    tip: "优先追求 90% 以上准确率。稳定之后，速度会自己长出来。",
  },
  {
    id: "ei",
    stage: 3,
    title: "向上探路",
    subtitle: "认识 E 和 I",
    keys: ["e", "i", "d", "k"],
    finger: "左中指",
    targetWpm: 9,
    drills: ["de ki de ki", "like side kid", "see a lake"],
    tip: "中指从 D、K 向斜上方伸，按完马上回家。",
  },
  {
    id: "ru",
    stage: 3,
    title: "食指上坡",
    subtitle: "认识 R 和 U",
    keys: ["r", "u", "f", "j"],
    finger: "左食指",
    targetWpm: 10,
    drills: ["fr ju fr ju", "read blue fruit", "a red ruler"],
    tip: "食指负责的按键最多。只移动手指，手掌不要跟着抬起。",
  },
  {
    id: "wo",
    stage: 3,
    title: "无名指上坡",
    subtitle: "认识 W 和 O",
    keys: ["w", "o", "s", "l"],
    finger: "左无名指",
    targetWpm: 11,
    drills: ["sw lo sw lo", "slow yellow", "we look well"],
    tip: "手指向上伸时保持放松，按键像轻点桌面一样。",
  },
  {
    id: "ty",
    stage: 3,
    title: "食指会合",
    subtitle: "认识 T 和 Y",
    keys: ["t", "y", "f", "j"],
    finger: "右食指",
    targetWpm: 12,
    drills: ["ft jy ft jy", "try your best", "stay ready"],
    tip: "左食指负责 T，右食指负责 Y。不要用同一只手包办。",
  },
  {
    id: "qp",
    stage: 3,
    title: "上排边界",
    subtitle: "认识 Q 和 P",
    keys: ["q", "p", "a", ";"],
    finger: "左小指",
    targetWpm: 12,
    drills: ["aq p; aq p;", "a quiet place", "please be quick"],
    tip: "小指去得最远，按完一定回到 A 和分号。",
  },
  {
    id: "cm",
    stage: 4,
    title: "向下探路",
    subtitle: "认识 C 和 M",
    keys: ["c", "m", "d", "k"],
    finger: "右中指",
    targetWpm: 11,
    drills: ["dc km dc km", "come make music", "a calm camel"],
    tip: "中指向斜下方伸，手腕不要压在桌沿上。",
  },
  {
    id: "vn",
    stage: 4,
    title: "食指下坡",
    subtitle: "认识 V 和 N",
    keys: ["v", "n", "f", "j"],
    finger: "右食指",
    targetWpm: 12,
    drills: ["fv jn fv jn", "never give in", "seven tiny vans"],
    tip: "V 属于左食指，N 属于右食指。按完回到 F、J。",
  },
  {
    id: "xb",
    stage: 4,
    title: "下排会合",
    subtitle: "认识 X 和 B",
    keys: ["x", "b", "s", "f"],
    finger: "左食指",
    targetWpm: 13,
    drills: ["sx fb sx fb", "a big box", "six blue boxes"],
    tip: "B 用左食指，X 用左无名指。先分工正确，再考虑速度。",
  },
  {
    id: "z-dot",
    stage: 4,
    title: "下排边界",
    subtitle: "认识 Z、逗号和句号",
    keys: ["z", ",", ".", "a", "l"],
    finger: "右无名指",
    targetWpm: 14,
    drills: ["a z, a z.", "zoom, then stop.", "a lazy fox."],
    tip: "标点也有固定手指。逗号用右中指，句号用右无名指。",
  },
  {
    id: "words",
    stage: 5,
    title: "高频小词",
    subtitle: "把字母连成单词",
    keys: ["a", "e", "i", "o", "u"],
    finger: "双手拇指",
    targetWpm: 15,
    drills: ["we can do it", "you are doing well", "keep a steady pace"],
    tip: "每个单词后只按一次空格。眼睛提前看下一个词。",
  },
  {
    id: "shift",
    stage: 5,
    title: "大写魔法",
    subtitle: "Shift 与大写字母",
    keys: ["Shift", "A", "I"],
    finger: "右小指",
    targetWpm: 15,
    drills: ["I am ready.", "A blue bird.", "We Like Typing."],
    tip: "左手打字母时用右 Shift；右手打字母时用左 Shift。",
  },
  {
    id: "rhythm",
    stage: 5,
    title: "节奏练习",
    subtitle: "保持均匀，不抢跑",
    keys: ["all"],
    finger: "双手拇指",
    targetWpm: 17,
    drills: ["slow is smooth", "smooth becomes fast", "breathe and keep going"],
    tip: "像跟着音乐打拍子一样均匀输入，不要忽快忽慢。",
  },
  {
    id: "sentence",
    stage: 6,
    title: "完整句子",
    subtitle: "大小写与标点综合",
    keys: ["all"],
    finger: "双手拇指",
    targetWpm: 18,
    drills: ["Small steps make big progress.", "Today, I typed with all ten fingers.", "Practice makes my hands feel confident."],
    tip: "把句子看成几个词组。错了就停一下，不要带着错误继续冲。",
  },
  {
    id: "story",
    stage: 6,
    title: "迷你故事",
    subtitle: "更长的连续输入",
    keys: ["all"],
    finger: "双手拇指",
    targetWpm: 20,
    drills: [
      "A little bird sits by the window. It sings a soft song, then flies into the warm sky.",
      "Mia finds a tiny seed. She gives it water each day, and soon a green leaf appears.",
    ],
    tip: "不要屏住呼吸。肩膀放松，保持能够长时间坚持的节奏。",
  },
  {
    id: "mastery",
    stage: 6,
    title: "成长测验",
    subtitle: "完成你的第一段盲打",
    keys: ["all"],
    finger: "双手拇指",
    targetWpm: 22,
    drills: [
      "Learning to type is like planting a tree. Accuracy is the root, patience is the water, and speed is the new leaf that grows each day.",
      "I keep my eyes on the screen, my fingers near the home row, and my mind calm. Every careful practice makes me a little better.",
    ],
    tip: "这是综合测验。先确保准确，再用稳定的节奏完成整段文字。",
  },
  {
    id: "number-index",
    stage: 7,
    title: "食指数塔",
    subtitle: "认识 4、5、6、7",
    keys: ["4", "5", "6", "7"],
    finger: "左食指",
    targetWpm: 14,
    drills: ["45 67 54 76", "4567 7654 4567", "44 55 66 77 4567"],
    tip: "食指从 F、J 向上伸到数字行。左食指负责 4、5，右食指负责 6、7。",
  },
  {
    id: "number-middle",
    stage: 7,
    title: "中指数字",
    subtitle: "认识 3 和 8",
    keys: ["3", "8", "4", "7"],
    finger: "左中指",
    targetWpm: 15,
    drills: ["38 83 37 48", "3388 3838 8833", "3 4 7 8 3478"],
    tip: "左中指从 D 够到 3，右中指从 K 够到 8。按完马上回到中排。",
  },
  {
    id: "number-edges",
    stage: 7,
    title: "数字边界",
    subtitle: "认识 1、2、9、0",
    keys: ["1", "2", "9", "0"],
    finger: "左小指",
    targetWpm: 16,
    drills: ["12 90 21 09", "1209 9021 1290", "11 22 99 00 1029"],
    tip: "数字行两端距离最远。小指负责 1、0，无名指负责 2、9，手腕保持平直。",
  },
  {
    id: "number-flow",
    stage: 7,
    title: "数字巡航",
    subtitle: "十个数字混合输入",
    keys: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"],
    finger: "右小指",
    targetWpm: 18,
    drills: ["12345 67890", "2026 0720 1845", "31415 92653 58979"],
    tip: "不要让整只手追着数字跑。每输入一小组，就回到 F、J 重新定位。",
  },
  {
    id: "question-exclaim",
    stage: 8,
    title: "提问与感叹",
    subtitle: "认识 ? 和 !",
    keys: ["?", "!"],
    finger: "右小指",
    targetWpm: 17,
    drills: ["yes? no! why?", "Ready? Go! Again!", "Is it clear? Yes, it is!"],
    tip: "按住与字符相反侧的 Shift：问号用左 Shift 配合右小指，感叹号用右 Shift 配合左小指。",
  },
  {
    id: "quotes-colon",
    stage: 8,
    title: "对话标点",
    subtitle: "引号、冒号与撇号",
    keys: ["'", "\"", ":", ";"],
    finger: "右小指",
    targetWpm: 18,
    drills: ["I'm ready; let's go.", "She said: \"Keep going.\"", "It's 8:30; don't be late."],
    tip: "冒号、分号、引号和撇号都由右小指负责。需要上档符号时配合左 Shift。",
  },
  {
    id: "dash-equals",
    stage: 8,
    title: "连接符号",
    subtitle: "连字符、等号与加号",
    keys: ["-", "_", "=", "+"],
    finger: "右小指",
    targetWpm: 18,
    drills: ["well-known = familiar", "8 + 7 = 15", "step-by-step = steady"],
    tip: "减号和等号位于数字行右侧。小指向右上方伸，按完回到分号。",
  },
  {
    id: "brackets-at",
    stage: 8,
    title: "成对符号",
    subtitle: "括号、@ 与斜杠",
    keys: ["(", ")", "@", "/"],
    finger: "右小指",
    targetWpm: 19,
    drills: ["(focus) + practice", "name@example.com", "day/night (24/7)"],
    tip: "成对符号要看清左右顺序。输入 @ 时用右 Shift 配合左无名指。",
  },
  {
    id: "common-pairs",
    stage: 9,
    title: "高频字母对",
    subtitle: "th、he、in、er 连击",
    keys: ["t", "h", "e", "i", "n", "r"],
    finger: "双手拇指",
    targetWpm: 21,
    drills: ["th he in er an re", "the then there here", "think learn enter inner"],
    tip: "把常见字母对看成一个动作，不要在两个字母之间停顿。",
  },
  {
    id: "hand-switch",
    stage: 9,
    title: "左右接力",
    subtitle: "让双手轮流工作",
    keys: ["all"],
    finger: "双手拇指",
    targetWpm: 22,
    drills: ["read jump type kind", "quiet hands move well", "left and right take turns"],
    tip: "双手交替时保持同样的力度，避免一只手抢跑、另一只手等待。",
  },
  {
    id: "contractions",
    stage: 9,
    title: "缩写连读",
    subtitle: "撇号不打断节奏",
    keys: ["'"],
    finger: "右小指",
    targetWpm: 23,
    drills: ["I'm you're we're they're", "don't can't won't isn't", "We'll keep going; it's easy."],
    tip: "撇号也是单词的一部分。右小指轻点后，其他手指继续下一个字母。",
  },
  {
    id: "speed-bursts",
    stage: 9,
    title: "短程加速",
    subtitle: "三次短冲刺",
    keys: ["all"],
    finger: "双手拇指",
    targetWpm: 25,
    drills: ["quick hands, calm mind", "type light and stay bright", "fast is useful when accuracy stays high"],
    tip: "只在熟悉的短句上加速。发现错误增多，就立刻回到稳定节奏。",
  },
  {
    id: "pinyin-initials",
    stage: 10,
    title: "声母热身",
    subtitle: "双手找到常用声母",
    keys: ["b", "p", "m", "f", "d", "t", "n", "l"],
    finger: "双手拇指",
    targetWpm: 22,
    drills: ["ba pa ma fa", "da ta na la", "bo po mo fo de te ne le"],
    tip: "这里练的是拼音键位，不需要切换中文输入法。先把声母打得清楚均匀。",
  },
  {
    id: "pinyin-finals",
    stage: 10,
    title: "韵母花环",
    subtitle: "复韵母与鼻韵母",
    keys: ["a", "o", "e", "i", "u", "n", "g"],
    finger: "双手拇指",
    targetWpm: 23,
    drills: ["ai ei ui ao ou iu", "an en in un ang eng ing ong", "iao uai ian uan uang iong"],
    tip: "眼睛一次看完整个音节，让手指连续完成，不要逐个字母念。",
  },
  {
    id: "pinyin-phrases",
    stage: 10,
    title: "词组拼音",
    subtitle: "常用词组连贯输入",
    keys: ["all"],
    finger: "双手拇指",
    targetWpm: 24,
    drills: ["zao shang hao", "jin tian hen kai xin", "wo men yi qi xue xi"],
    tip: "每个音节之间按一次空格。保持拼音完整，不要为了速度漏字母。",
  },
  {
    id: "pinyin-sentence",
    stage: 10,
    title: "拼音长句",
    subtitle: "为中文输入建立节奏",
    keys: ["all"],
    finger: "双手拇指",
    targetWpm: 26,
    drills: ["wo xi huan mei tian lian xi da zi", "zhun que bi su du geng zhong yao", "shuang shou fang song yan jing kan ping mu"],
    tip: "这是中文输入前的键位训练。熟练后，在日常输入法里会更容易连续选词。",
  },
  {
    id: "dates-time",
    stage: 11,
    title: "日期与时间",
    subtitle: "数字和标点混合",
    keys: ["0", "1", "2", "-", ":"],
    finger: "右小指",
    targetWpm: 21,
    drills: ["2026-07-20", "08:30 12:45 21:15", "2026-08-01 at 09:00"],
    tip: "数字和标点切换时，先看完整小组，再一次输入，不要边找边猜。",
  },
  {
    id: "email-address",
    stage: 11,
    title: "邮箱地址",
    subtitle: "@、句点与连续字母",
    keys: ["@", "."],
    finger: "左无名指",
    targetWpm: 22,
    drills: ["hello@example.com", "mia.study@school.org", "type.guide2026@example.com"],
    tip: "邮箱不能多空格。输入完成后从头检查用户名、@ 和域名三部分。",
  },
  {
    id: "web-address",
    stage: 11,
    title: "网址路径",
    subtitle: "点、斜杠和连字符",
    keys: [".", "/", "-"],
    finger: "右小指",
    targetWpm: 23,
    drills: ["www.example.com", "example.com/type-guide", "learn.example.org/day-12"],
    tip: "网址里的标点没有空格。把域名和路径分成两段看，会更不容易漏字符。",
  },
  {
    id: "useful-note",
    stage: 11,
    title: "实用便签",
    subtitle: "像真实记录一样输入",
    keys: ["all"],
    finger: "双手拇指",
    targetWpm: 25,
    drills: ["Meet at 8:30; bring 2 books.", "Task #1: practice for 10 minutes.", "Email Mia before 2026-08-01."],
    tip: "实用文本的信息密度更高。数字、大小写和标点都要准确，完成后再整体检查。",
  },
  {
    id: "endurance-calm",
    stage: 12,
    title: "轻松起步",
    subtitle: "连续输入一段完整文字",
    keys: ["all"],
    finger: "双手拇指",
    targetWpm: 24,
    drills: [
      "Good typing feels quiet and steady. My shoulders stay relaxed, my eyes look ahead, and every finger returns home after it moves.",
      "A smooth rhythm is more useful than a short burst of speed. I breathe, read ahead, and let each word arrive at its own pace.",
    ],
    tip: "长文开始时刻意慢一点。找到舒服的节奏后再自然提速。",
  },
  {
    id: "endurance-story",
    stage: 12,
    title: "故事接力",
    subtitle: "跨句保持节奏",
    keys: ["all"],
    finger: "双手拇指",
    targetWpm: 26,
    drills: [
      "Mia opens the old wooden box and finds a tiny silver key. A note says, \"Look where the morning light first touches the room.\"",
      "The rain stops just before sunset. We put on our shoes, follow the bright path, and count seven birds flying home.",
    ],
    tip: "句号是微小的休息点。看清下一句开头，再继续输入。",
  },
  {
    id: "endurance-focus",
    stage: 12,
    title: "专注巡航",
    subtitle: "处理数字与符号变化",
    keys: ["all"],
    finger: "双手拇指",
    targetWpm: 28,
    drills: [
      "On day 12, I practiced for 10 minutes and reached 28 WPM with 96% accuracy. Small, careful steps made the difference.",
      "Plan A: type slowly for 2 minutes. Plan B: raise the speed by 3 WPM, but only if accuracy stays above 92%.",
    ],
    tip: "遇到数字和符号不要慌。速度短暂下降没关系，准确输入后再恢复节奏。",
  },
  {
    id: "final-expedition",
    stage: 12,
    title: "远征终点",
    subtitle: "完成 46 关综合挑战",
    keys: ["all"],
    finger: "双手拇指",
    targetWpm: 30,
    drills: [
      "Typing is now a tool I can trust. I know where the letters, numbers, and symbols live; I can write useful notes, enter web addresses, and keep a steady rhythm through a long paragraph.",
      "Accuracy built the path, practice strengthened my hands, and patience helped me move faster. This is not the end: every message I type will make the skill feel more natural.",
    ],
    tip: "这是整套课程的综合挑战。把重点放在稳定、准确和放松上，完成后仍可以回来刷新三星。",
  },
];

const keyboardRows = [
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "="],
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l", ";", "'"],
  ["z", "x", "c", "v", "b", "n", "m", ",", ".", "/"],
];

const fingerForKey: Record<string, string> = {
  "1": "lp", "2": "lr", "3": "lm", "4": "li", "5": "li",
  "6": "ri", "7": "ri", "8": "rm", "9": "rr", "0": "rp", "-": "rp", "=": "rp",
  q: "lp", a: "lp", z: "lp",
  w: "lr", s: "lr", x: "lr",
  e: "lm", d: "lm", c: "lm",
  r: "li", f: "li", v: "li", t: "li", g: "li", b: "li",
  y: "ri", h: "ri", n: "ri", u: "ri", j: "ri", m: "ri",
  i: "rm", k: "rm", ",": "rm",
  o: "rr", l: "rr", ".": "rr",
  p: "rp", ";": "rp", "'": "rp", "/": "rp",
};

const shiftedKeyBase: Record<string, string> = {
  "!": "1", "@": "2", "#": "3", "$": "4", "%": "5", "^": "6",
  "&": "7", "*": "8", "(": "9", ")": "0", "_": "-", "+": "=",
  ":": ";", "\"": "'", "<": ",", ">": ".", "?": "/",
};

const keyLabels: Record<string, string> = {
  "1": "1!", "2": "2@", "3": "3#", "4": "4$", "5": "5%", "6": "6^",
  "7": "7&", "8": "8*", "9": "9(", "0": "0)", "-": "-_", "=": "=+",
  ";": ";:", "'": "'\"", ",": ",<", ".": ".>", "/": "/?",
};

const fingerNames: Record<string, string> = {
  lp: "左小指", lr: "左无名指", lm: "左中指", li: "左食指",
  ri: "右食指", rm: "右中指", rr: "右无名指", rp: "右小指",
};

function baseKeyFor(character: string) {
  return shiftedKeyBase[character] || character.toLowerCase();
}

const defaultProgress: Progress = {
  schemaVersion: 1,
  unlockedIndex: 0,
  bestScores: {},
  sessions: [],
  dailySessions: [],
  onboardingDone: false,
  soundOn: true,
};

function normalizeProgress(value: unknown): Progress {
  if (!value || typeof value !== "object") return defaultProgress;
  const source = value as Partial<Progress>;
  const knownLessonIds = new Set(lessons.map((lesson) => lesson.id));
  const knownDailyTextIds = new Set(dailyTexts.map((text) => text.id));
  const bestScores = Object.fromEntries(
    Object.entries(source.bestScores || {})
      .filter(([id, score]) => knownLessonIds.has(id) && typeof score === "number" && Number.isFinite(score))
      .map(([id, score]) => [id, clamp(score, 0, 100)]),
  );
  const sessions = Array.isArray(source.sessions)
    ? source.sessions.filter((session): session is Session => Boolean(
        session &&
        typeof session.id === "string" &&
        knownLessonIds.has(session.lessonId) &&
        typeof session.date === "string" &&
        typeof session.wpm === "number" &&
        typeof session.accuracy === "number" &&
        typeof session.score === "number" &&
        typeof session.duration === "number",
      )).slice(0, 200)
    : [];
  const dailySessions = Array.isArray(source.dailySessions)
    ? source.dailySessions.filter((session): session is DailySession => Boolean(
        session &&
        typeof session.id === "string" &&
        knownDailyTextIds.has(session.textId) &&
        typeof session.title === "string" &&
        (session.language === "zh" || session.language === "en") &&
        typeof session.date === "string" &&
        typeof session.speed === "number" &&
        typeof session.accuracy === "number" &&
        typeof session.duration === "number",
      )).slice(0, 200)
    : [];
  const storedUnlockedIndex =
    typeof source.unlockedIndex === "number" && Number.isFinite(source.unlockedIndex)
      ? Math.round(source.unlockedIndex)
      : 0;
  const furthestCompletedIndex = lessons.reduce(
    (furthest, lesson, index) => (bestScores[lesson.id] >= 70 ? index : furthest),
    -1,
  );

  return {
    schemaVersion: 1,
    unlockedIndex: clamp(
      Math.max(storedUnlockedIndex, furthestCompletedIndex + 1),
      0,
      lessons.length - 1,
    ),
    bestScores,
    sessions,
    dailySessions,
    onboardingDone: source.onboardingDone === true,
    soundOn: source.soundOn !== false,
  };
}

function mergeProgress(current: Progress, incoming: Progress): Progress {
  const bestScores = { ...current.bestScores };
  Object.entries(incoming.bestScores).forEach(([lessonId, score]) => {
    bestScores[lessonId] = Math.max(bestScores[lessonId] || 0, score);
  });

  const sessions = Array.from(
    new Map([...current.sessions, ...incoming.sessions].map((session) => [session.id, session])).values(),
  )
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 200);
  const dailySessions = Array.from(
    new Map([...current.dailySessions, ...incoming.dailySessions].map((session) => [session.id, session])).values(),
  )
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 200);

  return normalizeProgress({
    schemaVersion: 1,
    unlockedIndex: Math.max(current.unlockedIndex, incoming.unlockedIndex),
    bestScores,
    sessions,
    dailySessions,
    onboardingDone: current.onboardingDone || incoming.onboardingDone,
    soundOn: current.soundOn,
  });
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function starsFor(score: number) {
  if (score >= 92) return 3;
  if (score >= 80) return 2;
  if (score >= 70) return 1;
  return 0;
}

function scoreResult(accuracy: number, wpm: number, targetWpm: number) {
  const accuracyPoints = clamp((accuracy - 50) / 50, 0, 1) * 72;
  const speedPoints = clamp(wpm / targetWpm, 0, 1) * 28;
  return Math.round(accuracyPoints + speedPoints);
}

function lessonStageProgress(stageId: number, progress: Progress) {
  const stageLessons = lessons.filter((lesson) => lesson.stage === stageId);
  const completed = stageLessons.filter((lesson) => (progress.bestScores[lesson.id] || 0) >= 70).length;
  return { completed, total: stageLessons.length };
}

function activeDays(sessions: Session[]) {
  const dates = new Set(sessions.map((session) => session.date.slice(0, 10)));
  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i += 1) {
    const key = cursor.toISOString().slice(0, 10);
    if (!dates.has(key)) {
      if (i === 0) {
        cursor.setDate(cursor.getDate() - 1);
        continue;
      }
      break;
    }
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export default function Home() {
  const [progress, setProgress] = useState<Progress>(defaultProgress);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState<"map" | "practice" | "library" | "reading" | "stats">("map");
  const [activeLessonIndex, setActiveLessonIndex] = useState(0);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [showGuide, setShowGuide] = useState(false);
  const [drillIndex, setDrillIndex] = useState(0);
  const [typed, setTyped] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [mistakes, setMistakes] = useState<Record<string, number>>({});
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [isFocused, setIsFocused] = useState(false);
  const [result, setResult] = useState<Session | null>(null);
  const [notice, setNotice] = useState("");
  const [resetArmed, setResetArmed] = useState(false);
  const [dailyLanguage, setDailyLanguage] = useState<DailyLanguage>("zh");
  const [dailyDifficulty, setDailyDifficulty] = useState<"all" | DailyDifficulty>("all");
  const [activeDailyTextId, setActiveDailyTextId] = useState(dailyTexts[0].id);
  const [dailyInput, setDailyInput] = useState("");
  const [dailyCommittedInput, setDailyCommittedInput] = useState("");
  const [dailyAttempts, setDailyAttempts] = useState(0);
  const [dailyCorrect, setDailyCorrect] = useState(0);
  const [dailyStartedAt, setDailyStartedAt] = useState<number | null>(null);
  const [dailyNow, setDailyNow] = useState(Date.now());
  const [dailyResult, setDailyResult] = useState<DailySession | null>(null);
  const practiceRef = useRef<HTMLDivElement>(null);
  const dailyInputRef = useRef<HTMLTextAreaElement>(null);
  const dailyCommittedInputRef = useRef("");
  const dailyAttemptsRef = useRef(0);
  const dailyCorrectRef = useRef(0);
  const dailyStartedAtRef = useRef<number | null>(null);
  const dailyIsComposingRef = useRef(false);
  const importProgressRef = useRef<HTMLInputElement>(null);
  const soundContextRef = useRef<AudioContext | null>(null);

  const lesson = lessons[activeLessonIndex];
  const target = lesson.drills[drillIndex % lesson.drills.length];
  const elapsedSeconds = startedAt ? Math.max(1, (now - startedAt) / 1000) : 0;
  const liveAccuracy = attempts ? Math.round((correct / attempts) * 100) : 100;
  const liveWpm = startedAt ? Math.max(0, Math.round((correct / 5) / (elapsedSeconds / 60))) : 0;
  const currentChar = target[typed.length] || "";
  const currentBaseKey = baseKeyFor(currentChar);
  const currentFingerClass = currentChar === " " ? "space" : fingerForKey[currentBaseKey] || "space";
  const currentFingerName = currentChar === " " ? "拇指" : fingerNames[currentFingerClass] || lesson.finger;
  const dailyText = dailyTexts.find((text) => text.id === activeDailyTextId) || dailyTexts[0];
  const sameLanguageTexts = dailyTexts.filter((text) => text.language === dailyText.language);
  const dailyTextIndex = sameLanguageTexts.findIndex((text) => text.id === dailyText.id);
  const nextDailyText = sameLanguageTexts[(dailyTextIndex + 1) % sameLanguageTexts.length];
  const dailyElapsedSeconds = dailyStartedAt ? Math.max(1, (dailyNow - dailyStartedAt) / 1000) : 0;
  const dailyLiveAccuracy = dailyAttempts ? Math.round((dailyCorrect / dailyAttempts) * 100) : 100;
  const dailyLiveSpeed = dailyStartedAt
    ? Math.max(0, Math.round((dailyCorrect / (dailyText.language === "zh" ? 1 : 5)) / (dailyElapsedSeconds / 60)))
    : 0;
  const dailyProgressPercent = Math.round((dailyCommittedInput.length / dailyText.content.length) * 100);

  useEffect(() => {
    const restore = (raw: string | null) => {
      if (!raw) return defaultProgress;
      try {
        return normalizeProgress(JSON.parse(raw));
      } catch {
        return defaultProgress;
      }
    };

    try {
      setProgress(restore(window.localStorage.getItem(STORAGE_KEY)));
    } catch {
      setProgress(defaultProgress);
    }
    setReady(true);

    const syncAcrossTabs = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setProgress(restore(event.newValue));
    };
    window.addEventListener("storage", syncAcrossTabs);
    return () => window.removeEventListener("storage", syncAcrossTabs);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      setNotice("浏览器暂时无法保存进度，请检查是否禁用了网站存储。");
    }
  }, [progress, ready]);

  useEffect(() => {
    if (!startedAt || result) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [startedAt, result]);

  useEffect(() => {
    if (!dailyStartedAt || dailyResult) return;
    const timer = window.setInterval(() => setDailyNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [dailyStartedAt, dailyResult]);

  const playTone = useCallback((kind: "ok" | "bad" | "done") => {
    if (!progress.soundOn) return;
    try {
      const AudioCtor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      const ctx = soundContextRef.current || new AudioCtor();
      soundContextRef.current = ctx;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = kind === "bad" ? "square" : "sine";
      oscillator.frequency.value = kind === "ok" ? 520 : kind === "bad" ? 150 : 720;
      gain.gain.setValueAtTime(0.035, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (kind === "done" ? 0.28 : 0.08));
      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + (kind === "done" ? 0.28 : 0.08));
    } catch {
      // Audio feedback is optional; typing must keep working without it.
    }
  }, [progress.soundOn]);

  const resetRound = useCallback((nextDrill = drillIndex) => {
    setDrillIndex(nextDrill);
    setTyped("");
    setAttempts(0);
    setCorrect(0);
    setMistakes({});
    setStartedAt(null);
    setResult(null);
    setIsFocused(false);
    window.setTimeout(() => practiceRef.current?.focus(), 50);
  }, [drillIndex]);

  const openLesson = (index: number) => {
    if (index > progress.unlockedIndex) {
      setNotice("先完成前一关并拿到 70 分，就能解锁这里啦。");
      window.setTimeout(() => setNotice(""), 2400);
      return;
    }
    setActiveLessonIndex(index);
    setView("practice");
    setDrillIndex(0);
    setTyped("");
    setAttempts(0);
    setCorrect(0);
    setMistakes({});
    setStartedAt(null);
    setResult(null);
    window.setTimeout(() => practiceRef.current?.focus(), 100);
  };

  const resetDailyPractice = () => {
    dailyCommittedInputRef.current = "";
    dailyAttemptsRef.current = 0;
    dailyCorrectRef.current = 0;
    dailyStartedAtRef.current = null;
    dailyIsComposingRef.current = false;
    setDailyInput("");
    setDailyCommittedInput("");
    setDailyAttempts(0);
    setDailyCorrect(0);
    setDailyStartedAt(null);
    setDailyResult(null);
    window.setTimeout(() => dailyInputRef.current?.focus(), 60);
  };

  const openDailyPractice = (text: DailyText) => {
    dailyCommittedInputRef.current = "";
    dailyAttemptsRef.current = 0;
    dailyCorrectRef.current = 0;
    dailyStartedAtRef.current = null;
    dailyIsComposingRef.current = false;
    setActiveDailyTextId(text.id);
    setView("reading");
    setDailyInput("");
    setDailyCommittedInput("");
    setDailyAttempts(0);
    setDailyCorrect(0);
    setDailyStartedAt(null);
    setDailyResult(null);
    window.setTimeout(() => dailyInputRef.current?.focus(), 100);
  };

  const finishDailyPractice = (finalAttempts: number, finalCorrect: number, beganAt: number) => {
    const duration = Math.max(1, (Date.now() - beganAt) / 1000);
    const accuracy = Math.round((finalCorrect / Math.max(finalAttempts, 1)) * 100);
    const characterUnits = dailyText.language === "zh"
      ? dailyText.content.replace(/\s/g, "").length
      : dailyText.content.length / 5;
    const speed = Math.max(1, Math.round(characterUnits / (duration / 60)));
    const session: DailySession = {
      id: `${Date.now()}-${dailyText.id}`,
      textId: dailyText.id,
      title: dailyText.title,
      language: dailyText.language,
      date: new Date().toISOString(),
      speed,
      accuracy,
      duration: Math.round(duration),
    };
    setDailyResult(session);
    setProgress((old) => ({
      ...old,
      dailySessions: [session, ...old.dailySessions].slice(0, 200),
    }));
    playTone("done");
  };

  const commitDailyInput = (rawValue: string) => {
    if (dailyResult) return;
    const nextValue = rawValue.slice(0, dailyText.content.length);
    const previousValue = dailyCommittedInputRef.current;
    const beganAt = dailyStartedAtRef.current || Date.now();
    if (!dailyStartedAtRef.current && nextValue.length > 0) {
      dailyStartedAtRef.current = beganAt;
      setDailyStartedAt(beganAt);
      setDailyNow(beganAt);
    }

    let commonPrefixLength = 0;
    while (
      commonPrefixLength < previousValue.length &&
      commonPrefixLength < nextValue.length &&
      previousValue[commonPrefixLength] === nextValue[commonPrefixLength]
    ) {
      commonPrefixLength += 1;
    }

    let addedAttempts = 0;
    let addedCorrect = 0;
    if (nextValue.length >= previousValue.length) {
      for (let index = commonPrefixLength; index < nextValue.length; index += 1) {
        addedAttempts += 1;
        if (nextValue[index] === dailyText.content[index]) addedCorrect += 1;
      }
    }

    const nextAttempts = dailyAttemptsRef.current + addedAttempts;
    const nextCorrect = dailyCorrectRef.current + addedCorrect;
    dailyCommittedInputRef.current = nextValue;
    dailyAttemptsRef.current = nextAttempts;
    dailyCorrectRef.current = nextCorrect;
    setDailyInput(nextValue);
    setDailyCommittedInput(nextValue);
    setDailyAttempts(nextAttempts);
    setDailyCorrect(nextCorrect);
    if (nextValue === dailyText.content) {
      finishDailyPractice(nextAttempts, nextCorrect, beganAt);
    }
  };

  const onDailyInputChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    const rawValue = event.target.value;
    setDailyInput(rawValue);
    if (!dailyIsComposingRef.current) commitDailyInput(rawValue);
  };

  const onDailyCompositionStart = () => {
    dailyIsComposingRef.current = true;
  };

  const onDailyCompositionEnd = (event: React.CompositionEvent<HTMLTextAreaElement>) => {
    dailyIsComposingRef.current = false;
    commitDailyInput(event.currentTarget.value);
  };

  const finishRound = useCallback((finalCorrect: number, finalAttempts: number, finalMistakes: Record<string, number>, beganAt: number) => {
    const duration = Math.max(1, (Date.now() - beganAt) / 1000);
    const accuracy = Math.round((finalCorrect / Math.max(finalAttempts, 1)) * 100);
    const wpm = Math.max(1, Math.round((finalCorrect / 5) / (duration / 60)));
    const score = scoreResult(accuracy, wpm, lesson.targetWpm);
    const session: Session = {
      id: `${Date.now()}-${lesson.id}`,
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      date: new Date().toISOString(),
      wpm,
      accuracy,
      score,
      duration: Math.round(duration),
      mistakes: finalMistakes,
    };
    setResult(session);
    setProgress((old) => ({
      ...old,
      unlockedIndex: score >= 70 ? Math.max(old.unlockedIndex, Math.min(activeLessonIndex + 1, lessons.length - 1)) : old.unlockedIndex,
      bestScores: { ...old.bestScores, [lesson.id]: Math.max(old.bestScores[lesson.id] || 0, score) },
      sessions: [session, ...old.sessions].slice(0, 200),
    }));
    playTone("done");
  }, [activeLessonIndex, lesson, playTone]);

  const onPracticeKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (result) return;
    if (event.key === "Tab" || event.key === "Escape") return;
    if (event.key === "Backspace") {
      event.preventDefault();
      if (typed.length > 0) setTyped((value) => value.slice(0, -1));
      return;
    }
    if (event.key.length !== 1) return;
    event.preventDefault();
    const beganAt = startedAt || Date.now();
    if (!startedAt) {
      setStartedAt(beganAt);
      setNow(beganAt);
    }
    const expected = target[typed.length];
    const isCorrect = event.key === expected;
    const nextAttempts = attempts + 1;
    const nextCorrect = correct + (isCorrect ? 1 : 0);
    const nextMistakes = isCorrect ? mistakes : { ...mistakes, [expected === " " ? "空格" : expected]: (mistakes[expected === " " ? "空格" : expected] || 0) + 1 };
    setAttempts(nextAttempts);
    setCorrect(nextCorrect);
    if (!isCorrect) {
      setMistakes(nextMistakes);
      playTone("bad");
      return;
    }
    playTone("ok");
    const nextTyped = typed + event.key;
    setTyped(nextTyped);
    if (nextTyped.length === target.length) {
      finishRound(nextCorrect, nextAttempts, nextMistakes, beganAt);
    }
  };

  const completeOnboarding = () => {
    setProgress((old) => ({ ...old, onboardingDone: true }));
    setOnboardingStep(0);
    setShowGuide(false);
    openLesson(0);
  };

  const recentSessions = progress.sessions.slice(0, 8).reverse();
  const stats = useMemo(() => {
    const sessions = progress.sessions;
    const totalMinutes = Math.round(sessions.reduce((sum, item) => sum + item.duration, 0) / 60);
    const bestWpm = sessions.length ? Math.max(...sessions.map((item) => item.wpm)) : 0;
    const avgAccuracy = sessions.length ? Math.round(sessions.reduce((sum, item) => sum + item.accuracy, 0) / sessions.length) : 0;
    const completed = Object.values(progress.bestScores).filter((score) => score >= 70).length;
    return { totalMinutes, bestWpm, avgAccuracy, completed, streak: activeDays(sessions) };
  }, [progress]);

  const filteredDailyTexts = useMemo(() => dailyTexts.filter((text) => (
    text.language === dailyLanguage && (dailyDifficulty === "all" || text.difficulty === dailyDifficulty)
  )), [dailyDifficulty, dailyLanguage]);

  const dailyStats = useMemo(() => {
    const sessions = progress.dailySessions;
    return {
      completed: new Set(sessions.map((session) => session.textId)).size,
      sessions: sessions.length,
      totalMinutes: Math.round(sessions.reduce((sum, session) => sum + session.duration, 0) / 60),
    };
  }, [progress.dailySessions]);

  const weakestKeys = useMemo(() => {
    const totals: Record<string, number> = {};
    progress.sessions.forEach((session) => {
      Object.entries(session.mistakes).forEach(([key, count]) => {
        totals[key] = (totals[key] || 0) + count;
      });
    });
    return Object.entries(totals).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [progress.sessions]);

  const toggleSound = () => setProgress((old) => ({ ...old, soundOn: !old.soundOn }));

  const exportProgress = () => {
    const payload = {
      app: "xiaoya-typing",
      exportedAt: new Date().toISOString(),
      progress,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `小芽打字进度-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    setNotice("完整学习记录已导出。请在 Vercel 网站的成长记录中导入这个文件。");
    window.setTimeout(() => setNotice(""), 4200);
  };

  const importProgress = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const parsed = JSON.parse(await file.text()) as unknown;
      const source = parsed && typeof parsed === "object" && "progress" in parsed
        ? (parsed as { progress: unknown }).progress
        : parsed;
      if (!source || typeof source !== "object") throw new Error("Invalid progress file");
      const incoming = normalizeProgress(source);
      setProgress((current) => mergeProgress(current, incoming));
      setNotice(`同步完成：已合并 ${incoming.sessions.length} 条主线记录、${incoming.dailySessions.length} 条长文记录和全部最好成绩。`);
      window.setTimeout(() => setNotice(""), 4200);
    } catch {
      setNotice("这个文件不是有效的小芽打字进度，请重新选择导出的 JSON 文件。");
      window.setTimeout(() => setNotice(""), 4200);
    }
  };

  const resetProgress = () => {
    if (!resetArmed) {
      setResetArmed(true);
      window.setTimeout(() => setResetArmed(false), 4000);
      return;
    }
    setProgress(defaultProgress);
    setResetArmed(false);
    setNotice("学习记录已清空，可以重新出发了。");
    window.setTimeout(() => setNotice(""), 2400);
  };

  if (!ready) {
    return <main className="loading-screen"><div className="sprout-loader">芽</div><p>正在铺好练习地图…</p></main>;
  }

  const onboardingVisible = !progress.onboardingDone || showGuide;
  const onboarding = [
    {
      eyebrow: "欢迎来到小芽打字",
      title: "先学准确，再慢慢变快",
      body: "这里没有倒计时催促，也不会因为按错而扣掉进度。每天练 10 分钟，就能让十个手指记住自己的位置。",
      visual: <div className="mini-goal"><span>今日小目标</span><strong>10</strong><em>分钟</em></div>,
    },
    {
      eyebrow: "第一件重要的事",
      title: "摸到 F 和 J 的小凸点",
      body: "两根食指放在 F、J 上，其他手指自然落在中排。按完任何键，都回到这个“家”。眼睛尽量看屏幕。",
      visual: <div className="home-key-demo"><kbd>F<small>左食指</small></kbd><kbd>J<small>右食指</small></kbd></div>,
    },
    {
      eyebrow: "闯关规则",
      title: "70 分解锁下一关",
      body: "准确率占大头，速度只占一小部分。拿到 70 分就过关，80 分有两颗星，92 分以上是三颗星。随时可以重练刷新最好成绩。",
      visual: <div className="score-demo"><span>准确率 90%</span><strong>84</strong><div>★ ★ <i>★</i></div></div>,
    },
  ];

  return (
    <main className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={() => setView("map")} aria-label="回到课程地图">
          <span className="brand-mark">芽</span>
          <span><strong>小芽打字</strong><small>从零开始的指法课</small></span>
        </button>
        <nav aria-label="主导航">
          <button className={view === "map" ? "active" : ""} onClick={() => setView("map")}><span>⌘</span>课程地图</button>
          <button className={view === "library" || view === "reading" ? "active" : ""} onClick={() => setView("library")}><span>📖</span>每日长文</button>
          <button className={view === "stats" ? "active" : ""} onClick={() => setView("stats")}><span>↗</span>成长记录</button>
        </nav>
        <div className="header-actions">
          <button className="icon-button" onClick={toggleSound} aria-label={progress.soundOn ? "关闭按键声音" : "打开按键声音"}>{progress.soundOn ? "♪" : "♩"}</button>
          <button className="guide-button" onClick={() => setShowGuide(true)}>新手指南</button>
          <div className="level-pill"><span>Lv.</span><strong>{Math.floor(stats.completed / 4) + 1}</strong></div>
        </div>
      </header>

      {notice && <div className="toast" role="status">{notice}</div>}

      {view === "map" && (
        <section className="map-view">
          <div className="map-intro">
            <div>
              <p className="eyebrow">你的学习旅程</p>
              <h1>{stats.completed === 0 ? "从两根食指，开始第一次盲打" : `已经点亮 ${stats.completed} 个练习点`}</h1>
              <p>沿着路线逐关练习。绿色路线是已完成，发光圆点是下一关。</p>
            </div>
            <div className="today-card">
              <div className="today-ring" style={{ "--pct": `${Math.min(stats.totalMinutes % 10, 10) * 10}%` } as React.CSSProperties}>
                <strong>{Math.min(stats.totalMinutes % 10, 10)}</strong><span>/ 10 分钟</span>
              </div>
              <div><small>今日建议</small><strong>{progress.sessions.length ? "再练一小关" : "完成第一关"}</strong><p>短一点，天天练</p></div>
            </div>
          </div>

          <div className="journey">
            <div className="journey-line" />
            {stages.map((stage) => {
              const stageProgress = lessonStageProgress(stage.id, progress);
              const firstIndex = lessons.findIndex((item) => item.stage === stage.id);
              const unlocked = firstIndex <= progress.unlockedIndex;
              return (
                <article className={`stage-card ${unlocked ? "unlocked" : "locked"}`} key={stage.id} style={{ "--stage": stage.color } as React.CSSProperties}>
                  <div className="stage-top">
                    <span className="stage-number">{String(stage.id).padStart(2, "0")}</span>
                    <div><p>{stage.short}</p><h2>{stage.name}</h2><small>{stage.note}</small></div>
                    <span className="stage-count">{unlocked ? `${stageProgress.completed}/${stageProgress.total}` : "锁定"}</span>
                  </div>
                  <div className="stage-lessons">
                    {lessons.map((item, index) => {
                      if (item.stage !== stage.id) return null;
                      const score = progress.bestScores[item.id] || 0;
                      const isUnlocked = index <= progress.unlockedIndex;
                      const isNext = index === progress.unlockedIndex && score < 70;
                      return (
                        <button
                          key={item.id}
                          className={`lesson-node ${score >= 70 ? "complete" : ""} ${isNext ? "next" : ""}`}
                          disabled={!isUnlocked}
                          onClick={() => openLesson(index)}
                          aria-label={`${item.title}${!isUnlocked ? "，未解锁" : score ? `，最好成绩 ${score} 分` : "，开始练习"}`}
                        >
                          <span className="node-dot">{score >= 70 ? "✓" : isUnlocked ? "▶" : "•"}</span>
                          <span className="node-copy"><strong>{item.title}</strong><small>{item.subtitle}</small></span>
                          <span className="node-stars" aria-label={`${starsFor(score)} 颗星`}>
                            {[1, 2, 3].map((star) => <i key={star} className={star <= starsFor(score) ? "on" : ""}>★</i>)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>

          <aside className="map-sidecard">
            <p className="eyebrow">手指备忘</p>
            <h3>永远从这里回家</h3>
            <div className="tiny-keys"><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><kbd className="bump">F</kbd><span /><kbd className="bump">J</kbd><kbd>K</kbd><kbd>L</kbd><kbd>;</kbd></div>
            <p>食指摸住 F、J 的凸点，手腕放平，肩膀放松。</p>
          </aside>
        </section>
      )}

      {view === "library" && (
        <section className="daily-library">
          <div className="daily-hero">
            <div>
              <p className="eyebrow">独立日常练习</p>
              <h1>每天读一个小故事，练一段长文字</h1>
              <p>这里不影响主线解锁。可以自由选择中文或英文，从简单句子慢慢练到完整童话。</p>
            </div>
            <div className="daily-summary">
              <div><strong>{dailyStats.completed}</strong><span>/ {dailyTexts.length}</span><small>读过的文章</small></div>
              <div><strong>{dailyStats.sessions}</strong><span>次</span><small>长文练习</small></div>
              <div><strong>{dailyStats.totalMinutes}</strong><span>分钟</span><small>累计时间</small></div>
            </div>
          </div>

          <div className="daily-toolbar">
            <div className="language-tabs" aria-label="文章语言">
              <button className={dailyLanguage === "zh" ? "active" : ""} onClick={() => setDailyLanguage("zh")}>中文故事</button>
              <button className={dailyLanguage === "en" ? "active" : ""} onClick={() => setDailyLanguage("en")}>English Stories</button>
            </div>
            <div className="difficulty-tabs" aria-label="文章难度">
              <button className={dailyDifficulty === "all" ? "active" : ""} onClick={() => setDailyDifficulty("all")}>全部</button>
              {([1, 2, 3, 4] as DailyDifficulty[]).map((level) => (
                <button key={level} className={dailyDifficulty === level ? "active" : ""} onClick={() => setDailyDifficulty(level)}>{level} 级</button>
              ))}
            </div>
          </div>

          <div className="daily-grid">
            {filteredDailyTexts.map((text) => {
              const records = progress.dailySessions.filter((session) => session.textId === text.id);
              const bestSpeed = records.length ? Math.max(...records.map((session) => session.speed)) : 0;
              const bestAccuracy = records.length ? Math.max(...records.map((session) => session.accuracy)) : 0;
              const length = text.language === "zh"
                ? text.content.replace(/\s/g, "").length
                : text.content.trim().split(/\s+/).length;
              return (
                <article className={`daily-card level-${text.difficulty}`} key={text.id}>
                  <div className="daily-card-top">
                    <span className="daily-kind">{text.kind}</span>
                    <span className="daily-level">{difficultyLabels[text.difficulty]}</span>
                  </div>
                  <div className="story-mark">{text.language === "zh" ? "文" : "Aa"}</div>
                  <h2>{text.title}</h2>
                  <p>{text.subtitle}</p>
                  <div className="daily-meta">
                    <span>约 {text.minutes} 分钟</span>
                    <span>{length} {text.language === "zh" ? "字" : "词"}</span>
                    <span>目标 {text.targetSpeed} {text.language === "zh" ? "字/分" : "WPM"}</span>
                  </div>
                  {records.length ? (
                    <div className="daily-best"><span>已练 {records.length} 次</span><strong>{bestSpeed} {text.language === "zh" ? "字/分" : "WPM"}</strong><small>最高准确率 {bestAccuracy}%</small></div>
                  ) : <div className="daily-best empty"><span>还没有练过</span><small>随时开始，不需要解锁</small></div>}
                  <button onClick={() => openDailyPractice(text)}>{records.length ? "再读一次 →" : "开始练习 →"}</button>
                </article>
              );
            })}
          </div>

          <article className="daily-history">
            <div className="card-title"><div><p className="eyebrow">独立记录</p><h2>最近的长文练习</h2></div><span>不会影响主线星级</span></div>
            {progress.dailySessions.length ? (
              <div className="daily-history-list">
                {progress.dailySessions.slice(0, 6).map((session) => (
                  <div key={session.id}>
                    <span className="history-language">{session.language === "zh" ? "中" : "EN"}</span>
                    <span><strong>{session.title}</strong><small>{new Date(session.date).toLocaleString("zh-CN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</small></span>
                    <span><strong>{session.speed}</strong><small>{session.language === "zh" ? "字/分" : "WPM"}</small></span>
                    <span><strong>{session.accuracy}%</strong><small>准确率</small></span>
                  </div>
                ))}
              </div>
            ) : <p className="history-empty">完成第一篇长文后，这里会保存独立的练习记录。</p>}
          </article>
        </section>
      )}

      {view === "reading" && (
        <section className="reading-view">
          <div className="reading-head">
            <button className="back-button" onClick={() => setView("library")}>← 返回故事书架</button>
            <div className="reading-title">
              <span>{dailyText.language === "zh" ? "中文" : "English"} · {difficultyLabels[dailyText.difficulty]}</span>
              <h1>{dailyText.title}</h1>
              <p>{dailyText.subtitle}</p>
            </div>
            <div className="reading-metrics">
              <div><small>速度</small><strong>{dailyLiveSpeed}</strong><span>{dailyText.language === "zh" ? "字/分" : "WPM"}</span></div>
              <div><small>准确率</small><strong className={dailyLiveAccuracy < 85 ? "warn" : ""}>{dailyLiveAccuracy}</strong><span>%</span></div>
              <div><small>完成</small><strong>{dailyProgressPercent}</strong><span>%</span></div>
            </div>
          </div>

          <div className="reading-layout">
            <article className="reading-paper">
              <div className="reading-paper-head">
                <span>{dailyText.kind}</span>
                <span>禁止粘贴 · 可以退格修改</span>
              </div>
              <p className={`reading-copy ${dailyText.language}`} lang={dailyText.language === "zh" ? "zh-CN" : "en"}>
                {Array.from(dailyText.content).map((character, index) => (
                  <span key={`${index}-${character}`} className={
                    index < dailyCommittedInput.length
                      ? dailyCommittedInput[index] === character ? "typed-correct" : "typed-wrong"
                      : index === dailyCommittedInput.length ? "typing-caret" : ""
                  }>{character}</span>
                ))}
              </p>
              <div className="reading-progress"><span style={{ width: `${dailyProgressPercent}%` }} /></div>
            </article>

            <aside className="reading-input-card">
              <p className="eyebrow">在这里输入</p>
              <h2>{dailyText.language === "zh" ? "使用中文输入法，照着上文输入" : "Type the story exactly as shown"}</h2>
              <p>{dailyText.language === "zh" ? "标点也要一致。输入法组词时不用着急。" : "Capital letters, spaces, and punctuation all count."}</p>
              <textarea
                ref={dailyInputRef}
                value={dailyInput}
                onChange={onDailyInputChange}
                onCompositionStart={onDailyCompositionStart}
                onCompositionEnd={onDailyCompositionEnd}
                onPaste={(event) => {
                  event.preventDefault();
                  setNotice("长文练习不能粘贴，请慢慢输入。");
                  window.setTimeout(() => setNotice(""), 2400);
                }}
                placeholder={dailyText.language === "zh" ? "从第一句话开始输入…" : "Start with the first sentence…"}
                aria-label={`${dailyText.title}输入区`}
                spellCheck={false}
                disabled={Boolean(dailyResult)}
              />
              <div className="reading-actions">
                <span>{dailyCommittedInput.length} / {dailyText.content.length}</span>
                <button onClick={resetDailyPractice}>重新开始</button>
                <button onClick={() => openDailyPractice(nextDailyText)}>换一篇</button>
              </div>
            </aside>
          </div>

          {dailyResult && (
            <div className="result-overlay" role="dialog" aria-modal="true" aria-label="长文练习结果">
              <div className="result-card daily-result-card">
                <span className="result-badge">长文练习完成</span>
                <p className="eyebrow">{dailyText.title}</p>
                <h2>{dailyResult.speed}<small>{dailyText.language === "zh" ? "字/分" : "WPM"}</small></h2>
                <p className="daily-result-message">完整输入了一篇故事。主线进度没有变化，这次成绩已经单独保存。</p>
                <div className="result-grid">
                  <div><span>准确率</span><strong>{dailyResult.accuracy}%</strong><small>越稳越好</small></div>
                  <div><span>练习时长</span><strong>{Math.max(1, Math.round(dailyResult.duration / 60))}</strong><small>分钟</small></div>
                  <div><span>完成字数</span><strong>{dailyText.content.length}</strong><small>{dailyText.language === "zh" ? "字符" : "characters"}</small></div>
                </div>
                <div className="result-actions">
                  <button onClick={resetDailyPractice} className="secondary">再练一次</button>
                  <button onClick={() => setView("library")} className="secondary">返回书架</button>
                  <button onClick={() => openDailyPractice(nextDailyText)} className="primary">下一篇 →</button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {view === "practice" && (
        <section className="practice-view">
          <div className="practice-head">
            <button className="back-button" onClick={() => setView("map")}>← 返回地图</button>
            <div className="lesson-crumb"><span>第 {activeLessonIndex + 1} 关</span><strong>{lesson.title}</strong><small>{lesson.subtitle}</small></div>
            <div className="practice-metrics">
              <div><small>速度</small><strong>{liveWpm}</strong><span>WPM</span></div>
              <div><small>准确率</small><strong className={liveAccuracy < 85 ? "warn" : ""}>{liveAccuracy}</strong><span>%</span></div>
              <div><small>用时</small><strong>{Math.round(elapsedSeconds)}</strong><span>秒</span></div>
            </div>
          </div>

          <div className="practice-layout">
            <aside className="coach-card">
              <div className="coach-avatar">芽</div>
              <p className="eyebrow">小芽提醒你</p>
              <h2>{currentChar === " " ? "按一下空格" : currentChar ? `找到 ${currentChar.toUpperCase()}` : "准备好了吗？"}</h2>
              <p>{lesson.tip}</p>
              <div className="finger-chip"><span className={`finger-dot ${currentFingerClass}`} />{currentFingerName}</div>
              <div className="coach-rule"><span>过关目标</span><strong>70 分</strong><small>准确率至少 80% 更稳</small></div>
            </aside>

            <div className="practice-center">
              <div
                ref={practiceRef}
                className={`typing-board ${isFocused ? "focused" : ""}`}
                tabIndex={0}
                role="textbox"
                aria-label="打字练习区"
                aria-multiline="false"
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onKeyDown={onPracticeKeyDown}
                onClick={() => practiceRef.current?.focus()}
              >
                <div className="typing-progress"><span style={{ width: `${(typed.length / target.length) * 100}%` }} /></div>
                <div className="target-line" aria-label={`练习内容：${target}`}>
                  {target.split("").map((char, index) => (
                    <span key={`${index}-${char}`} className={index < typed.length ? "typed" : index === typed.length ? "current" : "upcoming"}>{char === " " ? "·" : char}</span>
                  ))}
                </div>
                <div className="focus-hint">{isFocused ? (startedAt ? "保持节奏，按错时再按正确键继续" : "直接开始打字，计时会自动开始") : "点击这里，让练习区接收键盘输入"}</div>
              </div>

              <div className="keyboard" aria-label="指法提示键盘">
                {keyboardRows.map((row, rowIndex) => (
                  <div className={`key-row row-${rowIndex}`} key={row.join("")}>
                    {row.map((key) => (
                      <kbd key={key} className={`${fingerForKey[key]} ${currentBaseKey === key ? "target-key" : ""} ${key === "f" || key === "j" ? "home-key" : ""}`}>
                        {keyLabels[key] || key.toUpperCase()}
                        {(key === "f" || key === "j") && <i />}
                      </kbd>
                    ))}
                  </div>
                ))}
                <div className="key-row"><kbd className={`space-key ${currentChar === " " ? "target-key" : ""}`}>SPACE</kbd></div>
              </div>

              <div className="practice-actions">
                <span>练习 {drillIndex + 1} / {lesson.drills.length}</span>
                <button onClick={() => resetRound(drillIndex)}>重新开始</button>
                <button onClick={() => resetRound((drillIndex + 1) % lesson.drills.length)}>换一组</button>
              </div>
            </div>
          </div>

          {result && (
            <div className="result-overlay" role="dialog" aria-modal="true" aria-labelledby="result-title">
              <div className="result-card">
                <div className="result-badge">{result.score >= 92 ? "太棒了" : result.score >= 70 ? "顺利过关" : "再稳一点"}</div>
                <p className="eyebrow">本次得分</p>
                <h2 id="result-title">{result.score}<small>分</small></h2>
                <div className="big-stars">{[1, 2, 3].map((star) => <span key={star} className={star <= starsFor(result.score) ? "on" : ""}>★</span>)}</div>
                <div className="result-grid">
                  <div><span>准确率</span><strong>{result.accuracy}%</strong><small>{result.accuracy >= 90 ? "很稳定" : "准确优先"}</small></div>
                  <div><span>速度</span><strong>{result.wpm}</strong><small>WPM</small></div>
                  <div><span>本关最好</span><strong>{Math.max(progress.bestScores[lesson.id] || 0, result.score)}</strong><small>分</small></div>
                </div>
                {result.score < 70 && <p className="result-advice">这次还差一点点。放慢速度，把准确率保持在 80% 以上，很快就能过关。</p>}
                {result.score >= 70 && activeLessonIndex < lessons.length - 1 && <p className="result-advice success">下一关已解锁。也可以留在这里，把这关练到三颗星。</p>}
                <div className="result-actions">
                  <button onClick={() => resetRound(drillIndex)} className="secondary">再练一次</button>
                  <button onClick={() => setView("map")} className="secondary">查看地图</button>
                  {result.score >= 70 && activeLessonIndex < lessons.length - 1 && <button onClick={() => openLesson(activeLessonIndex + 1)} className="primary">进入下一关 →</button>}
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {view === "stats" && (
        <section className="stats-view">
          <div className="stats-heading">
            <div><p className="eyebrow">成长记录</p><h1>每一次慢慢变好，都算数</h1><p>数据保存在当前浏览器；可以用进度文件在 localhost、Vercel 和其他设备之间迁移。</p></div>
            <button className={`reset-button ${resetArmed ? "armed" : ""}`} onClick={resetProgress}>{resetArmed ? "再点一次确认清空" : "清空学习记录"}</button>
          </div>
          <article className="transfer-card">
            <span className="transfer-icon">↔</span>
            <div>
              <p className="eyebrow">进度迁移</p>
              <h2>把 localhost 的完整记录带到 Vercel</h2>
              <p>先在本地网站导出，再到线上网站导入。课程成绩、解锁进度、练习次数和易错键都会合并，不会覆盖更好的成绩。</p>
            </div>
            <div className="transfer-actions">
              <button className="secondary" onClick={exportProgress}>导出完整记录</button>
              <button className="primary" onClick={() => importProgressRef.current?.click()}>导入并合并</button>
              <input ref={importProgressRef} className="file-input" type="file" accept="application/json,.json" onChange={importProgress} aria-label="选择小芽打字进度文件" />
            </div>
          </article>
          <div className="stat-cards">
            <article><span className="stat-icon orange">◷</span><small>累计练习</small><strong>{stats.totalMinutes}</strong><em>分钟</em><p>短时高频最有效</p></article>
            <article><span className="stat-icon green">⌁</span><small>最好速度</small><strong>{stats.bestWpm}</strong><em>WPM</em><p>先稳，再快</p></article>
            <article><span className="stat-icon blue">✓</span><small>平均准确率</small><strong>{stats.avgAccuracy}</strong><em>%</em><p>{stats.avgAccuracy >= 90 ? "手感很稳定" : "目标是 90%"}</p></article>
            <article><span className="stat-icon pink">◇</span><small>已过关</small><strong>{stats.completed}</strong><em>/ {lessons.length}</em><p>连续 {stats.streak} 天练习</p></article>
          </div>

          <div className="stats-grid">
            <article className="chart-card">
              <div className="card-title"><div><p className="eyebrow">最近 8 次</p><h2>速度与准确率</h2></div><span>柱高 = WPM</span></div>
              {recentSessions.length ? (
                <div className="chart">
                  <div className="chart-lines"><i /><i /><i /><i /></div>
                  {recentSessions.map((session) => {
                    const maxWpm = Math.max(...recentSessions.map((item) => item.wpm), 25);
                    return (
                      <div className="bar-group" key={session.id} title={`${session.lessonTitle}：${session.wpm} WPM，准确率 ${session.accuracy}%`}>
                        <span className="bar-value">{session.wpm}</span>
                        <div className="bar" style={{ height: `${Math.max(12, (session.wpm / maxWpm) * 150)}px` }}><i style={{ height: `${session.accuracy}%` }} /></div>
                        <small>{new Date(session.date).toLocaleDateString("zh-CN", { month: "numeric", day: "numeric" })}</small>
                      </div>
                    );
                  })}
                </div>
              ) : <div className="empty-state"><span>⌨</span><h3>完成第一关后，这里会长出趋势图</h3><p>系统会记录每次的速度、准确率、得分和薄弱按键。</p><button onClick={() => openLesson(0)}>开始第一关</button></div>}
            </article>

            <article className="weak-card">
              <div className="card-title"><div><p className="eyebrow">重点复习</p><h2>容易按错的键</h2></div></div>
              {weakestKeys.length ? (
                <div className="weak-list">
                  {weakestKeys.map(([key, count], index) => (
                    <div key={key}><kbd>{key === "空格" ? "SPACE" : key.toUpperCase()}</kbd><span><i style={{ width: `${Math.max(12, (count / weakestKeys[0][1]) * 100)}%` }} /></span><strong>{count} 次</strong><em>{index === 0 ? "优先练" : "再熟悉"}</em></div>
                  ))}
                </div>
              ) : <div className="empty-weak"><div className="tiny-keys"><kbd>F</kbd><kbd>J</kbd></div><h3>暂时没有薄弱键</h3><p>练习几次后，这里会自动帮你找到需要多练的按键。</p></div>}
            </article>
          </div>

          <article className="history-card">
            <div className="card-title"><div><p className="eyebrow">练习明细</p><h2>最近的成绩单</h2></div></div>
            {progress.sessions.length ? (
              <div className="history-table">
                <div className="history-row head"><span>课程</span><span>日期</span><span>速度</span><span>准确率</span><span>得分</span></div>
                {progress.sessions.slice(0, 10).map((session) => (
                  <div className="history-row" key={session.id}><span><strong>{session.lessonTitle}</strong><small>{lessons.find((item) => item.id === session.lessonId)?.subtitle}</small></span><span>{new Date(session.date).toLocaleString("zh-CN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span><span>{session.wpm} WPM</span><span>{session.accuracy}%</span><span><b>{session.score}</b> {"★".repeat(starsFor(session.score))}</span></div>
                ))}
              </div>
            ) : <p className="history-empty">还没有练习记录。</p>}
          </article>
        </section>
      )}

      {onboardingVisible && (
        <div className="onboarding-overlay" role="dialog" aria-modal="true" aria-labelledby="onboarding-title">
          <div className="onboarding-card">
            {progress.onboardingDone && <button className="close-guide" onClick={() => setShowGuide(false)} aria-label="关闭新手指南">×</button>}
            <div className="onboarding-copy">
              <div className="step-dots">{onboarding.map((_, index) => <span key={index} className={index === onboardingStep ? "active" : index < onboardingStep ? "done" : ""}>{index < onboardingStep ? "✓" : index + 1}</span>)}</div>
              <p className="eyebrow">{onboarding[onboardingStep].eyebrow}</p>
              <h2 id="onboarding-title">{onboarding[onboardingStep].title}</h2>
              <p>{onboarding[onboardingStep].body}</p>
              <div className="onboarding-actions">
                {onboardingStep > 0 && <button className="text-button" onClick={() => setOnboardingStep((step) => step - 1)}>上一步</button>}
                <button className="primary" onClick={() => onboardingStep < onboarding.length - 1 ? setOnboardingStep((step) => step + 1) : completeOnboarding()}>{onboardingStep < onboarding.length - 1 ? "继续" : "开始第一关 →"}</button>
              </div>
            </div>
            <div className={`onboarding-visual visual-${onboardingStep}`}>{onboarding[onboardingStep].visual}<span className="visual-caption">{onboardingStep === 0 ? "每天一点点" : onboardingStep === 1 ? "这里有小凸点" : "准确率更重要"}</span></div>
          </div>
        </div>
      )}
    </main>
  );
}
