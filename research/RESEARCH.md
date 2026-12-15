# Research summary — Haas China Trek

Goal: ~10 Haas MBA students with zero Mandarin get useful *survival* Mandarin in ~95 days (15 Dec 2026 → 20 Mar 2027), 15 min/day.

## 1. Learning principles (evidence → design rule)

| Principle | Evidence (short) | Design rule in the app |
|---|---|---|
| Spaced repetition | Spacing + retrieval is the most robust memory effect (Karpicke & Roediger 2008, *Science*: testing beat extra study for foreign vocab). FSRS predicts recall better than SM-2 on large Anki benchmarks, but needs review history to personalise. | Per-user, per-item SRS. Use **SM-2 style** (ease, interval, due date) — simple, transparent, and a 3-month horizon with ~700 items does not need FSRS personalisation. Cap the interval at 30 days so everything is still fresh on 20 Mar. |
| Retrieval practice | Recall/recognition tests beat re-reading. | Every new item is shown once (intro card), then immediately tested in a different format in the same lesson. |
| Interleaving | Mixing item types and units improves discrimination. | A lesson mixes ~5 new items with due reviews from older units and 4–6 exercise types. |
| Chunks over grammar | Travellers need fixed phrases ("我要这个", "多少钱?") more than grammar. | ~60% of items are full phrases with a literal gloss; grammar appears only as short tips. |
| Tones need explicit perceptual training | High-variability phonetic training (HVPT) improves tone perception for American beginners (Wang et al.); results on talker variability are mixed (Dong et al. 2019). T2 vs T3 is the hardest contrast for English speakers. | A "tone picker" exercise (hear it → pick the tone) with consistent tone colours; extra weight on T2/T3. Normal + slow audio. |
| Listening first | Comprehension precedes production. | Audio plays automatically on intro cards; "listen → pick meaning" is a core exercise; speaking is lenient and optional. |
| Motivation for small groups | Streaks, daily goals and a visible group create accountability; big anonymous leagues do not matter for a group of 10 friends. | Streak flame, daily XP ring, weekly group leaderboard, countdown to departure. No punishment beyond a broken streak. |

## 2. How existing apps structure beginner Mandarin
- Duolingo / HelloChinese / Yoyo / CLI courses all **start with pinyin + four tones**, then short themed units with words → phrases → mini-dialogues; characters are introduced gradually.
- Pimsleur: audio-first, graduated-interval recall, every lesson re-uses earlier material.
- Our adaptation: no character writing at all. Pinyin with tone marks is the main script. ~40 characters for **recognition only** (signs, menus: 出口, 入口, 男, 女, 辣, 牛肉…).

## 3. Travel-critical content for China, March 2027
- **Payments**: Alipay and WeChat Pay accept foreign Visa/Mastercard; set up both *before* departure (SMS verification can fail on roaming). Cash is still legal but rare — useful phrase: 可以用支付宝吗?
- **Transport**: DiDi (international app or WeChat/Alipay mini-program). High-speed rail via 12306 (English app), passport is the ticket. Phrases: 高铁, 火车站, 几号车厢, 检票口.
- **Hotel**: check-in always needs the passport (护照). Some smaller hotels cannot register foreigners.
- **Food**: Sichuan/Chongqing hotpot — 鸳鸯锅 (half spicy/half plain), 微辣/中辣/特辣, 不要香菜, allergies (我对花生过敏).
- **Connectivity**: buy an eSIM; Google/WhatsApp blocked without roaming data/VPN — note only, no advice on circumvention beyond "roaming eSIM data works".
- **Zhangjiajie**: 索道 (cable car), 电梯 (Bailong elevator), 门票, 天门山, 玻璃栈道 (glass skywalk).
- **Regional flavour (tips only)**: Beijing 儿化 (一点儿, 哪儿); Sichuanese 巴适 (bāshì, "great/comfy"), 要得 (yàodé, "OK!").

## 4. Browser audio
- `speechSynthesis` exists on iOS Safari and Android Chrome, but Chinese voice availability depends on the device → **pre-generated MP3** is the main path; Web Speech is the fallback.
- `webkitSpeechRecognition` with `lang = 'zh-CN'` works reliably only in Chrome (desktop/Android); Safari support is partial or absent → feature-detect, and auto-skip the speaking exercise when absent.
- iOS needs a user gesture to unlock audio → play audio only from tap handlers; first tap unlocks.
- `edge-tts` 7.x with `zh-CN-XiaoxiaoNeural` works from this machine; slow version with `--rate=-30%`.

## 5. Design rules (summary)
1. 15-minute sessions: ~5 new items + reviews per lesson, 2 lessons ≈ daily goal (50 XP).
2. Everything is phrase-first, pinyin-first, audio-first.
3. SM-2 SRS per user, interval cap 30 days, failed items come back in the same lesson.
4. Tone colours everywhere: 1 red, 2 orange, 3 green, 4 blue, neutral grey.
5. Progress offline-first (IndexedDB/localStorage), synced to Supabase.
6. Survival kit works without login and offline.

## Sources
- [Migaku — Spaced repetition in 2026](https://migaku.com/blog/language-fun/spaced-repetition-in-2026-how-it-actually-works)
- [FSRS vs SM-2 (mindomax)](https://www.mindomax.com/fsrs-vs-sm2-spaced-repetition-algorithm)
- [Cognitive Science Society — spacing study](https://journalpub.escholarship.org/cognitivesciencesociety/article/49545/galley/37507/download)
- [Dong et al. 2019 — talker variability and Mandarin tones (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC6690337)
- [Sadakata & McQueen 2014 (UvA)](https://pure.uva.nl/ws/files/25836804/fpsyg_05_01318.pdf)
- [Chinese Language Institute free course](https://studycli.org/free-chinese-course/)
- [MDN — Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)
- [caniuse — SpeechSynthesis](https://caniuse.com/mdn-api_speechsynthesis)
- [Trip.com — How to pay in China](https://www.trip.com/guide/phone/how-to-pay-in-china.html)
- [Trip.com — China travel tips 2026](https://www.trip.com/guide/info/china-travel-tips.html)
- [Wander in China — transport guide 2026](https://www.wanderinchina.com/transport/comprehensive-guide/)
- [edge-tts on PyPI](https://pypi.python.org/pypi/edge-tts)
