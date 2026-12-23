const scene = {
  "width": 750,
  "height": 1334,
  "level": 1001,
  "mapId": 10002,
  "worldOrigin": [
    375,
    1284
  ],
  "pixelsPerUnit": 100,
  "ground": [
    {
      "name": "地图中景",
      "file": "assets/map/ZDCJ_10002.png",
      "rect": [
        0,
        -295,
        750,
        1624
      ]
    },
    {
      "name": "地图左景",
      "file": "assets/map/ZDCJ_10002_left.png",
      "rect": [
        0,
        -295,
        750,
        1624
      ]
    },
    {
      "name": "地图右景",
      "file": "assets/map/ZDCJ_10002_right.png",
      "rect": [
        0,
        -295,
        750,
        1624
      ]
    }
  ],
  "wall": [
    {
      "name": "城墙",
      "file": "assets/wall/w_001_cq1001-idle_01.png",
      "rect": [
        0,
        894,
        750,
        480
      ]
    }
  ],
  "hero": {
    "name": "主角",
    "model": "p_001_chushi_nan",
    "x": 375,
    "y": 1209,
    "dy": 10,
    "idle": {
      "file": "assets/hero/idle1-native.png",
      "frame": [
        96,
        144
      ],
      "columns": 8,
      "count": 40,
      "pivot": [
        36,
        129
      ],
      "fps": 30
    }
  },
  "shadow": "assets/common/zd_img_shadow.png",
  "models": {
    "bird": {
      "model": "m_004_lfs",
      "pivotUnity": [
        0.51,
        0.07
      ],
      "scale": 0.5,
      "width": 392,
      "height": 512,
      "fps": 12
    },
    "guard": {
      "model": "m_005_hjxs",
      "pivotUnity": [
        0.53,
        0.18
      ],
      "scale": 0.8,
      "width": 210,
      "height": 323,
      "fps": 12
    },
    "pot": {
      "model": "m_012_dt",
      "pivotUnity": [
        0.49,
        0.25
      ],
      "scale": 0.5,
      "width": 315,
      "height": 338,
      "fps": 12
    }
  },
  "fonts": {
    "main": "assets/hud/main.ttf",
    "energy": "assets/hud/energy.otf"
  },
  "hud": [
    {
      "name": "energyBase",
      "rect": [
        22.3,
        131.3,
        49,
        49
      ],
      "file": "assets/hud/zhandou_gongneng_bg.png"
    },
    {
      "name": "energyFill",
      "rect": [
        12.3,
        121.3,
        69,
        69
      ],
      "fraction": 0.198,
      "fill": "clockwise-from-bottom",
      "file": "assets/hud/zhandou_xianfeng_bar.png"
    },
    {
      "name": "energyIcon",
      "rect": [
        31.5,
        139,
        32,
        37
      ],
      "file": "assets/hud/zhandou_icon_nengliang.png"
    },
    {
      "name": "energy",
      "rect": [
        4.8,
        163,
        84,
        24
      ],
      "font": "energy",
      "size": 18,
      "align": "center",
      "color": "#ece4d9",
      "text": "198/1000"
    },
    {
      "name": "fadeTop",
      "rect": [
        0.0,
        0.0,
        750.0,
        194.0
      ],
      "file": "assets/hud/zd_mask_bg.png"
    },
    {
      "name": "weaponBase",
      "rect": [
        561.0,
        114.0,
        158.0,
        77.0
      ],
      "file": "assets/hud/zd_qiangxie_img.png"
    },
    {
      "name": "weaponIcon",
      "rect": [
        561.0,
        114.0,
        158.0,
        77.0
      ],
      "file": "assets/hud/zd_qiangxie_icon.png"
    },
    {
      "name": "weaponLevel",
      "rect": [
        576.0,
        159.0,
        38.0,
        24.0
      ],
      "font": "main",
      "size": 28,
      "align": "left",
      "color": "#ffffff",
      "text": "1级"
    },
    {
      "name": "namePlate",
      "rect": [
        245.0,
        10.0,
        278.0,
        74.0
      ],
      "file": "assets/hud/zd_biaoti_bar.png"
    },
    {
      "name": "levelName",
      "rect": [
        292.1,
        31.0,
        168.8,
        33.0
      ],
      "font": "main",
      "size": 28,
      "align": "center",
      "color": "#000000",
      "text": "1.宗门演武"
    },
    {
      "name": "xpBase",
      "rect": [
        29.0,
        81.0,
        691.0,
        26.0
      ],
      "leftRight": 17,
      "file": "assets/hud/zd_jdt_frame_bg.png"
    },
    {
      "name": "xpFill",
      "rect": [
        32.53,
        84.6,
        13.05,
        19.86
      ],
      "leftRight": 10,
      "maxWidth": 683.62,
      "file": "assets/hud/zd_jdt_frame_lan.png"
    },
    {
      "name": "xpLevel",
      "rect": [
        332.35,
        109.0,
        81.3,
        32.0
      ],
      "font": "main",
      "size": 28,
      "align": "center",
      "color": "#ffffff",
      "text": "0级"
    },
    {
      "name": "waveBase",
      "rect": [
        552.0,
        26.0,
        166.0,
        41.0
      ],
      "file": "assets/hud/zd_ty_bar.png"
    },
    {
      "name": "wave",
      "rect": [
        567.4,
        33.0,
        134.2,
        28.0
      ],
      "font": "main",
      "size": 24,
      "align": "center",
      "color": "#ffffff",
      "text": "波次：14/20"
    },
    {
      "name": "pauseBase",
      "rect": [
        32.0,
        18.0,
        165.0,
        56.0
      ],
      "file": "assets/hud/zd_time_bar.png"
    },
    {
      "name": "pauseIcon",
      "rect": [
        50.0,
        35.0,
        20.0,
        24.0
      ],
      "file": "assets/hud/zd_zt_icon.png"
    },
    {
      "name": "time",
      "rect": [
        93.2,
        30.5,
        84.6,
        32.0
      ],
      "font": "main",
      "size": 24,
      "align": "center",
      "color": "#ffffff",
      "text": "01 : 39"
    },
    {
      "name": "slot1",
      "rect": [
        634,
        208,
        80,
        80
      ],
      "file": "assets/hud/zd_mr_skill_icon_nomal.png"
    },
    {
      "name": "skill1",
      "rect": [
        634,
        208,
        80,
        80
      ],
      "cooldownDegreesCCWFromTop": 37.5,
      "cooldownAlpha": 0.4,
      "file": "assets/hud/zd_hqs_skill_icon.png"
    },
    {
      "name": "skillBar1",
      "rect": [
        631.5,
        275,
        83,
        21
      ],
      "file": "assets/hud/zd_ty_bar.png"
    },
    {
      "name": "skillLevel1",
      "rect": [
        645.95,
        272,
        54.1,
        25
      ],
      "font": "main",
      "size": 20,
      "align": "center",
      "color": "#ffffff",
      "text": "2级"
    },
    {
      "name": "slot2",
      "rect": [
        634,
        303,
        80,
        80
      ],
      "file": "assets/hud/zd_mr_skill_icon_nomal.png"
    },
    {
      "name": "skill2",
      "rect": [
        634,
        303,
        80,
        80
      ],
      "cooldownDegreesCCWFromTop": 168,
      "cooldownAlpha": 0.4,
      "file": "assets/hud/zd_hbs_skill_icon.png"
    },
    {
      "name": "skillBar2",
      "rect": [
        631.5,
        370,
        83,
        21
      ],
      "file": "assets/hud/zd_ty_bar.png"
    },
    {
      "name": "skillLevel2",
      "rect": [
        645.95,
        367,
        54.1,
        25
      ],
      "font": "main",
      "size": 20,
      "align": "center",
      "color": "#ffffff",
      "text": "2级"
    },
    {
      "name": "slot3",
      "rect": [
        634,
        398,
        80,
        80
      ],
      "file": "assets/hud/zd_mr_skill_icon_nomal.png"
    },
    {
      "name": "skill3",
      "rect": [
        634,
        398,
        80,
        80
      ],
      "cooldownDegreesCCWFromTop": 334,
      "cooldownAlpha": 0.4,
      "file": "assets/hud/zd_lds_skill_icon.png"
    },
    {
      "name": "skillBar3",
      "rect": [
        631.5,
        465,
        83,
        21
      ],
      "file": "assets/hud/zd_ty_bar.png"
    },
    {
      "name": "skillLevel3",
      "rect": [
        645.95,
        462,
        54.1,
        25
      ],
      "font": "main",
      "size": 20,
      "align": "center",
      "color": "#ffffff",
      "text": "1级"
    },
    {
      "name": "slot4",
      "rect": [
        634,
        493,
        80,
        80
      ],
      "file": "assets/hud/zd_mr_skill_icon_nomal.png"
    },
    {
      "name": "activeRim",
      "rect": [
        646.54,
        910.48,
        106.0,
        107.0
      ],
      "file": "assets/hud/zmzg_xcjn_bian_junei.png"
    },
    {
      "name": "activeBase",
      "rect": [
        647.04,
        910.98,
        106.0,
        107.0
      ],
      "file": "assets/hud/zmzg_xcjn_di_junei.png"
    },
    {
      "name": "activeIcon",
      "rect": [
        654.04,
        918.48,
        92.0,
        92.0
      ],
      "file": "assets/hud/st_tq_skill_icon.png"
    },
    {
      "name": "cost",
      "rect": [
        699.54,
        995.48,
        22.0,
        16.0
      ],
      "font": "main",
      "size": 20,
      "align": "left",
      "color": "#ffffff",
      "text": "100"
    },
    {
      "name": "costIcon",
      "rect": [
        678.54,
        991.98,
        18.0,
        26.0
      ],
      "file": "assets/hud/zmzg_jn_tl.png"
    },
    {
      "name": "fadeBottom",
      "rect": [
        0.0,
        1140.0,
        750.0,
        194.0
      ],
      "rotate": 180,
      "file": "assets/hud/zd_mask_bg.png"
    },
    {
      "name": "hpBase",
      "rect": [
        29.0,
        1223.0,
        691.0,
        26.0
      ],
      "leftRight": 17,
      "file": "assets/hud/zd_jdt_frame_bg.png"
    },
    {
      "name": "hpFill",
      "rect": [
        32.53,
        1226.6,
        683.62,
        19.86
      ],
      "leftRight": 20,
      "maxWidth": 683.62,
      "file": "assets/hud/zd_jdt_frame_lv.png"
    },
    {
      "name": "statsPlate",
      "rect": [
        171.0,
        1269.0,
        407.0,
        47.0
      ],
      "file": "assets/hud/zd_dibu_bar_bg.png"
    },
    {
      "name": "hpIcon",
      "rect": [
        197.0,
        1263.0,
        56.0,
        56.0
      ],
      "file": "assets/hud/zd_shengming_icon.png"
    },
    {
      "name": "hp",
      "rect": [
        256.005,
        1278.5,
        66.63,
        25.0
      ],
      "font": "main",
      "size": 20,
      "align": "left",
      "color": "#ffffff",
      "text": "3000"
    },
    {
      "name": "shieldIcon",
      "rect": [
        323.0,
        1263.0,
        56.0,
        56.0
      ],
      "file": "assets/hud/zd_hudun_icon.png"
    },
    {
      "name": "shield",
      "rect": [
        385.005,
        1279.0,
        66.51,
        25.0
      ],
      "font": "main",
      "size": 20,
      "align": "left",
      "color": "#ffffff",
      "text": "0"
    },
    {
      "name": "blocksIcon",
      "rect": [
        460.0,
        1263.0,
        56.0,
        56.0
      ],
      "file": "assets/hud/zd_fangyu_icon.png"
    },
    {
      "name": "blocks",
      "rect": [
        519.0,
        1278.5,
        66.04,
        25.0
      ],
      "font": "main",
      "size": 20,
      "align": "left",
      "color": "#ffffff",
      "text": "0"
    }
  ]
};
