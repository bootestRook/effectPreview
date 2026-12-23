---
name: "T8 · 技能特效预演"
description: "在宗门演武中对照技能、飞剑与角色挂点"
colors:
  base: "#131619"
  surface: "#202429"
  line: "#373e43"
  muted: "#afb6bb"
  ink: "#f3eee6"
  gold: "#f1cc88"
  input: "#1c2024"
  selection: "#373026"
  marker: "#ffda65"
  bone: "#8cfeea"
  fixed: "#f8f9fa"
  logic: "#fcaa78"
typography:
  display:
    fontFamily: 'main, "KaiTi", serif'
    fontSize: "32px"
    lineHeight: 1.25
  body:
    fontFamily: '"Microsoft YaHei UI", "PingFang SC", sans-serif'
    fontSize: "14px"
    lineHeight: 1.45
  chosen:
    fontSize: "23px"
    fontWeight: 600
    lineHeight: 1.35
  skill:
    fontSize: "16px"
    fontWeight: 600
  action:
    fontSize: "15px"
    fontWeight: 600
  label:
    fontSize: "13px"
  point:
    fontFamily: "Consolas, monospace"
    fontSize: "12px"
    lineHeight: 1.5
rounded:
  button: "7px"
  rate: "5px"
  library: "12px"
spacing:
  item: "8px"
  section: "24px"
components:
  search:
    backgroundColor: "{colors.input}"
    rounded: "{rounded.button}"
    padding: "0 10px"
  skill-selected:
    backgroundColor: "{colors.selection}"
    typography: "{typography.skill}"
    rounded: "{rounded.button}"
    padding: "11px 13px"
  replay:
    backgroundColor: "{colors.gold}"
    typography: "{typography.action}"
    rounded: "{rounded.button}"
    height: "46px"
  pause:
    typography: "{typography.action}"
    rounded: "{rounded.button}"
    height: "46px"
    width: "34%"
  rate:
    textColor: "{colors.muted}"
    typography: "{typography.label}"
    rounded: "{rounded.rate}"
    height: "30px"
  loop:
    size: "17px"
  progress:
    backgroundColor: "{colors.gold}"
    height: "5px"
  tab-selected:
    textColor: "{colors.gold}"
    height: "41px"
  cooldown:
    backgroundColor: "{colors.input}"
    rounded: "{rounded.button}"
    height: "44px"
  point-select:
    backgroundColor: "{colors.input}"
    rounded: "{rounded.button}"
    height: "38px"
  frame:
    textColor: "{colors.gold}"
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.button}"
    width: "40px"
    height: "34px"
---

## Overview

**宗门演武**

关卡 1001 沿用 T8 原版地图、城墙、主角、怪物和战斗 HUD。12 个目标原地待机，便于对照三种核心技能和飞剑普攻的轨迹与命中位置。

- 技能库按组检索，画内技能槽与画外选择同步。
- 每项技能独立设置冷却，时间轴标出当前技能的命中时刻。
- 角色挂点单独查看，试挂与逐帧共用战场时间轴。

## Colors

**暖金强调。** 深灰底配米白正文和浅灰说明。暖金突出重新施放、进度、当前页签和键盘焦点。技能选中行用暖褐底与金边，HUD 同步描金。核心技能的冷却遮罩呈扇形，飞剑的遮罩横向收缩。

**挂点识别。** 选中点用金色准星，角色骨骼用青色，固定挂点用白色，战斗逻辑点用橙色。深色描边保持标记在明亮特效上可见。

## Typography

标题沿用游戏字体。当前技能名大于列表技能名，阶段与操作按钮同级。时间使用等宽数字，保留两位小数。挂点标识用等宽字体，过长时换行。坐标保留一位小数。

## Layout

战场使用两层 750 × 1334 画布，等比显示。技能库独立滚动，播放控制位于设置页签上方。

| 视口宽度 | 技能库 | 操作区 |
|---|---|---|
| > 1020px | 左侧 256px | 右侧 342px，列间距 24–54px |
| 906–1020px | 左侧 215px | 右侧 306px，列间距 18px |
| 761–905px | 点击「切换技能」打开 | 右侧 326px |
| ≤ 760px | 按需打开 | 战场下方，最宽 520px，施放与暂停移到进度条上方 |

宽度至少 761px 且高度不超过 748px 时收紧间距，挂点特写高度缩至 116px。标题在宽度不超过 1020px 时缩至 29px，当前技能名在单列布局中缩至 18px。

## Elevation & Depth

操作区靠底色和细线分组。窄屏技能库居中显示，遮罩压暗背景，焦点进入搜索框。Unity 特效按每秒 30 帧烘焙，先绘制遮挡层，再叠加发光层。挂点特写从角色画布截取 330 × 153 区域，绘入 660 × 306 画布，避开 HUD。

## Components

**技能库**　按 / 搜索名称、分组、技能或词条编号。分组计数随筛选更新，隐藏空组。上下键移动焦点，搜索框内回车选首项。数字键 1–4 依次选择离火诀、玄冰刺、天雷引、飞剑。核心技能可同时释放飞剑普攻。

**冷却时间**　直接输入非负秒数，或用加减按钮、上下键按 0.1 秒调整。游戏默认值和实际施放间隔分列显示。非法输入在原位提示，切换页签或循环状态时保留提示。按技能编号本地保存，恢复默认仅影响当前技能。

**播放**　点击战场或按 R 重放。支持 0.25×、0.5×、1× 和循环施放。点击进度条定位并暂停。聚焦时间轴后，左右键逐帧移动，Home 和 End 定位首尾。系统开启减少动态效果时首帧暂停。

**角色挂点**　分组列出角色骨骼 5 项、固定挂点 6 项、战斗逻辑 5 项、Spine 骨骼 80 项和插槽 33 项。「显示全部挂点」标出前三组的 16 个位置。特写下方显示坐标、动作和帧号。上帧与下帧每次移动 1/30 秒并保持暂停。默认只看挂点，可试挂出手闪光、爆炸、碎冰、麻痹或落雷。绑定骨骼的点可跟随旋转。

## Do's and Don'ts

- 切换技能时保持阵型和画布坐标一致。
- 空格键优先触发已聚焦的按钮，在普通页面区域暂停或继续。
- 切回技能设置时移除挂点标记与试挂特效。
- 禁止用悬停文字、气泡或浮层解释操作。
