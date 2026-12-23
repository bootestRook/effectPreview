# T8 · 技能特效预演

<!-- impeccable:product-schema 1 -->

## Platform
web

## Stack
HTML / Canvas 2D / JavaScript / file://

## Product Purpose
供技能策划和特效制作人员在同一战场对照核心技能、飞剑子弹和主角施法动作。通过逐帧查看挂点位置，选择适合施法特效的绑定位置。

## Capabilities and Constraints
默认 750 × 1334，单个 HTML 离线运行。战场沿用宗门演武，怪物原地待机。技能库可按名称与编号筛选，冷却按技能独立保存。战场外的预演设置只影响本地回放。挂点可视化和试挂须与技能默认画面分开。控制区支持窄屏、键盘、触控，操作说明直接显示，不设悬停提示。

## Evidence on Hand
源工程 `D:\project\T8game_client`。关卡 1001、地图 10002、初始男主角 11000。技能参数见 [parameters.json](parameters.json)，挂点见 [hero/anchors.json](hero/anchors.json)。工程资源映射见 [scene/sources.json](scene/sources.json)。
