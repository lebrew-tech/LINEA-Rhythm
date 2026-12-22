# LEBREW · LINEA RHYTHM

> **在线游玩（GitHub Pages）**：使用桌面版 Chrome / Edge 直接打开 **[https://lebrew-tech.github.io/LINEA-Rhythm/](https://lebrew-tech.github.io/LINEA-Rhythm/)**，插上 Linea USB 数据线即可游玩（HTTPS 原生支持 Web Serial，无需本地启动服务）。

在 Windows 上双击 **start_game.bat** 启动本地服务，即可试听全部内置曲目，连接 Linea 后可演奏。直接用 `file://` 打开 `index.html` 时，浏览器会拦截内置 MP3 的加载，仍可拖入本地音频试听和自动制谱。

启动器使用已安装的 Python 3 和默认浏览器，默认地址为 `http://127.0.0.1:8765/index.html`。请使用桌面版 Chrome 或 Edge。游戏运行期间保留命令窗口，退出后按 Ctrl+C 停止服务。音乐和图形均从本机读取，无需联网。

## 内置曲目

10 首全长原曲共约 25 分 47 秒，包含 6,562 个音符和 153 个障碍。双轨谱面参考 Muse Dash 的 Lv.3–Lv.10+ 难度曲线设计，从《复古放克》Lv.3 到《激光满压》Lv.10，每秒平均音符数从 2.39 逐曲升到 6.48，默认流速随星级提高。

点击「试听」从头播放，再点一次可取消加载或停止播放。切歌会停止试听。浏览器按需解码，最多缓存 3 首内置曲，本地导入的曲目单独保留。

| 序号 | 曲名 | 原名 | 难度 | 时长 | BPM | 音符 | 障碍 | 舞台 |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | --- |
| 01 | 复古放克 | Funkorama | ★ 简单 Lv.3 | 03:21 | 101 | 482 | 8 | V60 手冲 |
| 02 | 咖啡电音 | Electro Cabello | ★ 简单 Lv.4 | 03:10 | 117 | 558 | 10 | 双臂天平 |
| 03 | 像素革命 | Voxel Revolution | ★★ 轻快 Lv.5 | 02:09 | 122 | 444 | 12 | PG1353D 双轴 |
| 04 | 红轴律动 | Werq | ★★ 轻快 Lv.6 | 02:42 | 125 | 595 | 14 | PG1353D 双轴 |
| 05 | 微光脉冲 | Blippy Trance | ★★★ 普通 Lv.6 | 02:00 | 100 | 496 | 14 | 双臂天平 |
| 06 | 午夜驰骋 | Midnight Drive | ★★★ 普通 Lv.7 | 03:23 | 160.365 | 951 | 19 | V60 手冲 |
| 07 | 衔尾蛇 | Ouroboros | ★★★★ 困难 Lv.8 | 02:41 | 107 | 805 | 20 | PG1353D 双轴 |
| 08 | 赛博月光 | Cyberpunk Moonlight Sonata | ★★★★ 困难 Lv.9 | 01:56 | 144 | 616 | 18 | PG1353D 双轴 |
| 09 | 像素魔王 | Retro Game Level 3 | ★★★★★ 魔王 Lv.9+ | 01:21 | 105.5 | 458 | 13 | 9 BAR 压力表 |
| 10 | 激光满压 | Neon Laser Horizon | ★★★★★ 魔王 Lv.10 | 02:58 | 160 | 1157 | 25 | 9 BAR 压力表 |

时长与游戏一致，显示到整秒。表中列出谱面使用的精确 BPM，选歌页和舞台显示四舍五入后的整数。

## 音乐来源与商用署名

随游戏分发的全长音频已统一响度、柔限幅并编码为 44.1 kHz 立体声 MP3。游戏另配中文标题和双轨谱面。分发时请保留下列曲名、作者、来源、许可链接及处理说明。

| 原曲 | 作者 | 官方来源 | 许可 |
| --- | --- | --- | --- |
| Funkorama | Kevin MacLeod (incompetech.com) | [USUAN1100234](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100234) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Electro Cabello | Kevin MacLeod (incompetech.com) | [USUAN1400048](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400048) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Voxel Revolution | Kevin MacLeod (incompetech.com) | [USUAN2000025](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2000025) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Werq | Kevin MacLeod (incompetech.com) | [USUAN1800005](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1800005) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Blippy Trance | Kevin MacLeod (incompetech.com) | [USUAN1900015](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1900015) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Midnight Drive | congusbongus | [OpenGameArt](https://opengameart.org/content/midnight-drive) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Ouroboros | Kevin MacLeod (incompetech.com) | [USUAN1400006](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400006) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Cyberpunk Moonlight Sonata | Joth | [OpenGameArt](https://opengameart.org/content/cyberpunk-moonlight-sonata) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Neon Laser Horizon | Kevin MacLeod (incompetech.com) | [USUAN2000023](https://incompetech.com/music/royalty-free/index.html?isrc=USUAN2000023) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Retro Game Music Pack – Level 3 | Juhani Junkala | [OpenGameArt · 5 Chiptunes (Action)](https://opengameart.org/content/5-chiptunes-action) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

## 通过 USB 连接 Linea

用 USB 数据线接好 Linea，在选歌页点「连接 USB」，从浏览器列表中选择秤的串口。每次只连接一台。看到连接状态和「开始演奏」后，即可按秤上的双键试音、演奏、校准或录谱。键盘和鼠标无法击打音符。

- **量产 v1.4.0** 可直接游玩。手柄请求返回不支持（`0x43 status=1`）后，网页会用 `0x34 READ_INFO` 核对设备信息，再接收 `0x3A KEY_EVENT`。兼容模式下，单击和长按各记为一次短按，延迟较高，无法维持长按音符。按键仍会触发秤本体功能。状态栏显示设备回报的型号和版本。
- **v1.4.1-rhythm-pad 测试固件（r1 / r2）** 通过 `0x43` 进入手柄模式，用 `0x44` 上报按键边沿。支持按下和松开、长按、双押及连打，采用 4 ms 消抖，暂停普通按键功能并静音。双键持续按住 3 秒仍会关机。页面的「1.4.1 协议」指适配的手柄协议，握手不返回固件版本字符串。
- 拔线会暂停演奏、录谱或校准并保留进度。插回数据线，点「连接 USB」重新选秤，再点「继续」，倒数 3、2、1 后恢复。也可以返回选歌。
- 退出前可点「断开连接」。关闭或刷新页面时会尝试退出手柄模式。若退出消息未送达，手柄租约在最后一次成功续租后 15 秒到期。

网页每 5 秒续租手柄模式或查询量产固件信息。打开「演奏设置」可查看往返时间（RTT）、按键计数和手柄事件序号。发生断开时会保留上次断开原因，直到刷新页面。

## 演奏

| 操作 | 使用方法 |
| --- | --- |
| 选曲 | ← / ↑ 上一首，→ / ↓ 下一首，也可滚动歌单并点击曲名 |
| 开始 | 连接后点「开始演奏」 |
| 上轨紫圈 · 紫色菱形 | 物理左 / 上键 |
| 下轨橙圈 · 琥珀色胶囊 | 物理右 / 下键 |
| 暂停 / 继续 | Esc 或界面按钮 |
| 重开 | 暂停后点「重新开始」 |

- 紫色菱形对准上轨紫圈时按物理左 / 上键，琥珀色胶囊对准下轨橙圈时按物理右 / 下键。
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
