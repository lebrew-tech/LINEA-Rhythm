# LEBREW · LINEA RHYTHM

<p>
  <a href="https://lebrew-tech.github.io/LINEA-Rhythm/">
    <img src="assets/play-button.svg" width="280" height="50" alt="一键进入 · 立即在线游玩">
  </a>
</p>

在线地址：[https://lebrew-tech.github.io/LINEA-Rhythm/](https://lebrew-tech.github.io/LINEA-Rhythm/)（桌面 Chrome / Edge 支持 USB 与蓝牙，手机 Android Chrome 支持蓝牙 + 竖落）。

在 Windows 上双击 **start_game.bat** 也可启动本地离线服务，试听全部内置曲目，连接 Linea 后可演奏。直接用 `file://` 打开 `index.html` 时，浏览器会拦截内置 MP3 的加载，仍可拖入本地音频试听和自动制谱。

启动器使用已安装的 Python 3 和默认浏览器，默认地址为 `http://127.0.0.1:8765/index.html`。请使用桌面版 Chrome 或 Edge。游戏运行期间保留命令窗口，退出后按 Ctrl+C 停止服务。音乐和图形均从本机读取，无需联网。

## 内置曲目

10 首全长原曲共约 32 分 50 秒，包含 8,888 个音符和 154 个障碍。双轨谱面从《微光碎拍》Lv.3 到《极繁暴走》Lv.10，每秒平均音符数从 2.39 逐曲升到 6.82，默认流速随星级提高。

点击「试听」从头播放，再点一次可取消加载或停止播放。切歌会停止试听。浏览器按需解码，最多缓存 3 首内置曲，本地导入的曲目单独保留。

| 序号 | 曲名 | 原名 | 难度 | 时长 | BPM | 音符 | 障碍 | 舞台 |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| 01 | 微光碎拍 | Simple Things | ★ 简单 Lv.3 | 03:20 | 122 | 480 | 7 | V60 手冲 |
| 02 | 跃升律动 | Elevate | ★ 简单 Lv.4 | 02:41 | 174 | 455 | 9 | 双臂天平 |
| 03 | 深海掌控 | Control | ★★ 轻快 Lv.5 | 03:26 | 128 | 693 | 12 | PG1353D 双轴 |
| 04 | 黑钻碎拍 | Black Diamond | ★★ 轻快 Lv.6 | 03:21 | 143 | 750 | 13 | PG1353D 双轴 |
| 05 | 释压电音 | Just Release Me | ★★★ 普通 Lv.6 | 03:54 | 120 | 980 | 16 | 双臂天平 |
| 06 | 液态烈焰 | Liquid Flame | ★★★ 普通 Lv.7 | 03:42 | 125 | 1045 | 17 | V60 手冲 |
| 07 | 霓虹超频 | Action Synth | ★★★★ 困难 Lv.8 | 02:44 | 140 | 837 | 16 | PG1353D 双轴 |
| 08 | 第九深渊 | The 9th Circle | ★★★★ 困难 Lv.9 | 02:50 | 180 | 978 | 20 | PG1353D 双轴 |
| 09 | 赛博指套 | Music To Wear Fingerless Gloves To | ★★★★★ 魔王 Lv.9+ | 03:43 | 140 | 1415 | 21 | 9 BAR 压力表 |
| 10 | 极繁暴走 | Maximalism | ★★★★★ 魔王 Lv.10 | 03:04 | 180 | 1255 | 23 | 9 BAR 压力表 |

时长与游戏一致，显示到整秒。表中列出谱面使用的精确 BPM，选歌页和舞台显示四舍五入后的整数。

## 音乐来源与商用署名

随游戏分发的全长音频已统一响度、柔限幅并编码为 44.1 kHz 立体声 MP3。游戏另配中文标题和双轨谱面。分发时请保留下列曲名、作者、来源、许可链接及处理说明。

| 原曲 | 作者 | 官方来源 | 许可 |
| --- | --- | --- | --- |
| Simple Things | Sappheiros | [SoundCloud](https://soundcloud.com/sappheirosmusic/simple-things) | [CC BY 3.0 US](https://creativecommons.org/licenses/by/3.0/us/) |
| Elevate | Fupi | [OpenGameArt](https://opengameart.org/content/elevate-instrument-tracks) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Control | Of Far Different Nature | [OpenGameArt](https://opengameart.org/content/escape-album-14-tracks-deep-massive) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Black Diamond | Joth | [OpenGameArt](https://opengameart.org/content/black-diamond) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Just Release Me | Punch Deck | [SoundCloud](https://soundcloud.com/punch-deck/just-release-me) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Liquid Flame | glitchart（混音）、Of Far Different Nature（[Liquid Flame](https://opengameart.org/content/liquid-flame)，[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)）、tricksntraps（[Currents](https://opengameart.org/content/t-t-free-cyberpunk-pack)，[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)）、Snabisch（[No Without my Dice](https://opengameart.org/content/no-without-my-dice)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）、PetterTheSturgeon（[Digital slash](https://opengameart.org/content/digital-slash)，[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)）、DavidKBD（[Cosmic Pack 05 - Stellar Confrontation variation 5](https://davidkbd.itch.io/cosmic-journey-space-themed-music-pack)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)） | [OpenGameArt](https://opengameart.org/content/liquid-flame-of-far-different-nature-tricksntraps-snabisch-davidbkd) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Action Synth | PetterTheSturgeon | [OpenGameArt](https://opengameart.org/content/action-synth-track) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| The 9th Circle | Joth | [OpenGameArt](https://opengameart.org/content/the-9th-circle) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Music To Wear Fingerless Gloves To | Punch Deck | [SoundCloud](https://soundcloud.com/punch-deck/music-to-wear-fingerless-gloves-to) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| Maximalism | Punch Deck | [SoundCloud](https://soundcloud.com/punch-deck/maximalism) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) |

《Liquid Flame》由 [glitchart](https://opengameart.org/content/liquid-flame-of-far-different-nature-tricksntraps-snabisch-davidbkd) 混音，使用了以下作品。

- Of Far Different Nature（[Liquid Flame](https://opengameart.org/content/liquid-flame)，[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)）
- tricksntraps（[Currents](https://opengameart.org/content/t-t-free-cyberpunk-pack)，[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)）
- Snabisch（[No Without my Dice](https://opengameart.org/content/no-without-my-dice)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）
- PetterTheSturgeon（[Digital slash](https://opengameart.org/content/digital-slash)，[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)）
- DavidKBD（[Cosmic Pack 05 - Stellar Confrontation variation 5](https://davidkbd.itch.io/cosmic-journey-space-themed-music-pack)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）

## 连接 Linea（USB / 蓝牙双模）

每次只连接一台秤，USB 和蓝牙任选其一。看到「开始演奏」后，即可用秤上的双键试音、演奏、校准或录谱。键盘和鼠标无法击打音符。

- **USB**　用数据线接好 Linea，点「连接 USB」，选择秤的串口。Windows 上如遇蓝牙波动，建议优先使用 USB。
- **蓝牙（BLE）**　打开系统蓝牙，点「连接蓝牙」，在浏览器中选中自己的 `LEBREW-Linea-…`。切换连接方式前，先点「断开连接」。
- **手机竖屏**　在支持 Web Bluetooth 的浏览器（如 Android Chrome）中通过 HTTPS 打开游戏，连接蓝牙后切到「竖落」。左右轨分别对应秤的左右键。不支持的连接按钮会变灰。直接打开本地 HTML 文件时两种连接都不可用。

- **量产 v1.4.0** 可直接游玩。手柄请求返回不支持（`0x43 status=1`）后，网页会用 `0x34 READ_INFO` 核对设备信息，再接收 `0x3A KEY_EVENT`。兼容模式下，单击和长按各记为一次短按，延迟较高，无法维持长按音符。按键仍会触发秤本体功能。状态栏显示设备回报的型号和版本。
- **v1.4.1 手柄直控** 通过 `0x43` 进入手柄模式，用 `0x44` 上报按下和松开。支持长按、双押及连打，暂停普通按键功能并静音。双键持续按住 3 秒仍会关机。页面的「1.4.1 协议」指适配的手柄协议，握手不返回固件版本字符串。
- **断线恢复**　演奏、录谱或校准会暂停并保留进度。USB 拔线后需插回数据线重新选秤。蓝牙意外断开或写入卡住超过 5 秒时，会依次等待 0.8、1.8、2.8 秒尝试重连原秤，最多 3 次，期间不用重新选设备。可随时取消重连。若重连失败或连续请求失败，可手动选择 USB 或蓝牙。连接恢复后点「继续」，倒数 3、2、1 后恢复。
- 退出前可点「断开连接」。关闭或刷新页面时会尝试退出手柄模式。若退出消息未送达，手柄租约在最后一次成功续租后 15 秒到期。

手柄模式每 5 秒续租。兼容模式下，USB 每 5 秒查询设备信息，蓝牙每 4 秒检查一次，最近 10 秒收到过有效数据就跳过查询。打开「演奏设置」可查看往返时间（RTT）、按键计数、手柄事件序号及上次断开原因。蓝牙还会显示重试、自动重连次数和遥测活跃状态。

## 演奏

在选歌页点「横轨 / 竖落」，或在「演奏设置」里选择「轨道方向」。两处同步，浏览器会记住上次选择。默认**横轨（Muse Dash）**从右向左移动，**竖落（节奏大师）**从上往下落，左右两轨直接对应 Linea 的物理左、右键。

| 操作 | 使用方法 |
| --- | --- |
| 选曲 | ← / ↑ 上一首，→ / ↓ 下一首，也可滚动歌单并点击曲名 |
| 开始 | 连接后点「开始演奏」 |
| 紫色菱形 · 横轨上方 / 竖落左侧 | 物理左 / 上键 |
| 琥珀色胶囊 · 横轨下方 / 竖落右侧 | 物理右 / 下键 |
| 暂停 / 继续 | Esc 或界面按钮 |
| 重开 | 暂停后点「重新开始」 |

- 音符对准同色圆圈时按下对应的物理键。
- **红色旋转齿轮**经过时，别按对应轨道。自动闪避可得 500 基础分、1 连击和 3 点充能。前后 65 ms 内误按会触发 **TRAP**，普通模式扣 10 HP，连击清零，准确率计一次 MISS。
- PERFECT 亮起交叉斩光，GREAT 划出单道斜光，双押时电弧贯通两轨。光效用预绘光晕和加色叠加绘制，无需实时阴影模糊。
- **ROLL 轮指**按音符顺序交替敲击。**SYNC 双押**用白线连接两个音符，需同时按下两键。**POUR 长按**要按到光带末端圆环到达准星，每半拍加分、加连击。
- **MASH 高速连打**在圆表出现后交替敲两轨，连续敲同一轨只算第一次。数字显示累计命中次数，结束时按命中次数追加奖励。
- 标准判定为 PERFECT ±38 ms、GREAT ±75 ms、GOOD ±115 ms。超过窗口或长条提前松手过多会 MISS。宽松窗口为标准的 1.25 倍，严苛为 0.8 倍。
- 每 10 连击升一档，最高 4 倍。OVERDRIVE 充满后自动进入 16 拍 FEVER，得分再翻倍。结算准确率按音符和误撞次数计算，双押分两轨计算。闪避、长按奖励拍、连打及连打结束奖励计入得分与连击。
- 普通模式 HP 见底仍能打完。右上角设置可开启练习无敌、减少闪烁与震动、调整流速及打击音效。首次使用默认「机械轴咔哒」，已选过音效的浏览器保留原设置。顶栏音量控制总输出，打击音量可独立调节。
- 选歌页点「延迟校准」，戴好常用耳机，跟着 8 拍提示音敲击秤上的左键或右键。至少采到 4 拍后，向导给出中位偏移建议。正值补偿偏晚的输入，可在 ±150 ms 内微调。暂停时也能调偏移。
- 设置和最高分保存在当前浏览器、当前地址的 localStorage。默认端口被占用时会自动切换到空闲端口，对应独立的存档。

## 本地歌曲与录谱

拖入或点「导入音乐 / 录谱」选择浏览器能解码的 MP3、WAV、OGG。自动制谱会从音频能量变化中找出节拍，适合鼓点清楚的曲子。也可选「边听边录」，跟着音乐敲击，在手柄模式下按住至少 280 ms 可录长条。点「结束录制」后即可试玩。

**替换音频、重新制谱或刷新前，点「导出 JSON」保存谱面。** 音频和谱面只存在当前页面内存中。下次先导入同一份音频，再导入 JSON。文件沿用 `linea-1` 格式，时间与时长以秒为单位，轨道为 0 或 1，JSON 不包含音频。

## 协议测试

协议回归可在本目录执行 `node --test tests/test_protocol.mjs`。
