// 这一份由 tools/sync.mjs 从插件的数据（06-插件源码/data/designers.json）生成，不要手改：改了卡就重新组卡（build_all.py 会顺手同步）。
export default {
  "schema": 1,
  "catalogBuild": "80a91df267ba",
  "designers": [
    {
      "id": "species",
      "name": "种族",
      "adopt": "应用到这一局",
      "focus": "生物特征",
      "brief": "这个种族的生物特征：耳朵、眼睛、角、尾、翼、手、肤纹、体格各长成什么样。各处从买到过的进化部件里挑定，颜色从起源环境的色域里选；应用之后叙事照它描写这个种族的人。",
      "blueprint": {
        "image": "species",
        "points": {
          "ear": [
            55.4,
            20.75
          ],
          "eye": [
            44.5,
            20.5
          ],
          "horn": [
            50,
            12.5
          ],
          "tail": [
            56,
            43.5
          ],
          "wing": [
            56.5,
            31
          ],
          "hand": [
            69.3,
            50.3
          ],
          "skin": [
            33.2,
            28.5
          ],
          "build": [
            50,
            37.5
          ],
          "hand_web": [
            37,
            52
          ],
          "neck_gill": [
            55.4,
            25.5
          ],
          "head_plumage": [
            55.4,
            15.9
          ]
        },
        "sides": {
          "horn": "top",
          "head_plumage": "right",
          "ear": "right",
          "eye": "left",
          "neck_gill": "right",
          "wing": "right",
          "build": "right",
          "skin": "left",
          "tail": "right",
          "hand": "right",
          "hand_web": "top"
        }
      },
      "slots": [
        {
          "id": "ear",
          "name": "耳",
          "optional": true,
          "default": "人耳",
          "look": "耳",
          "styles": [
            {
              "id": "ear_fox",
              "name": "狐耳",
              "text": "狐耳",
              "parent": "ear_beast",
              "requires": [
                "bio_ear_1"
              ]
            },
            {
              "id": "ear_cat",
              "name": "猫耳",
              "text": "猫耳",
              "parent": "ear_beast",
              "requires": [
                "bio_ear_1"
              ]
            },
            {
              "id": "ear_rabbit",
              "name": "兔耳",
              "text": "兔耳",
              "parent": "ear_beast",
              "requires": [
                "bio_ear_1"
              ]
            },
            {
              "id": "ear_deer",
              "name": "鹿耳",
              "text": "鹿耳",
              "parent": "ear_beast",
              "requires": [
                "bio_ear_1"
              ]
            },
            {
              "id": "ear_dog",
              "name": "犬耳",
              "text": "犬耳",
              "parent": "ear_beast",
              "requires": [
                "bio_ear_1"
              ]
            },
            {
              "id": "ear_bear",
              "name": "熊耳",
              "text": "熊耳",
              "parent": "ear_beast",
              "requires": [
                "bio_ear_1"
              ]
            },
            {
              "id": "ear_fin",
              "name": "鳍耳",
              "text": "鳍耳",
              "requires": [
                "bio_web_2"
              ]
            },
            {
              "id": "ear_wide",
              "name": "大耳廓",
              "text": "大耳廓",
              "requires": [
                "bio_adapt_echo"
              ]
            }
          ]
        },
        {
          "id": "eye",
          "name": "眼",
          "optional": true,
          "default": "圆瞳、普通大小",
          "look": "眼",
          "styles": [
            {
              "id": "eye_big",
              "name": "大眼",
              "text": "大眼",
              "requires": [
                "bio_eye_1"
              ]
            },
            {
              "id": "eye_slit",
              "name": "竖瞳",
              "text": "竖瞳",
              "requires": [
                "bio_eye_2"
              ]
            },
            {
              "id": "eye_star",
              "name": "星瞳",
              "text": "星瞳",
              "requires": [
                "bio_eye_3"
              ]
            }
          ]
        },
        {
          "id": "horn",
          "name": "角",
          "optional": true,
          "default": "无",
          "look": "角",
          "styles": [
            {
              "id": "horn_bud",
              "name": "小角",
              "text": "小角",
              "requires": [
                "bio_horn_1"
              ]
            },
            {
              "id": "horn_curve",
              "name": "弯角",
              "text": "弯角",
              "requires": [
                "bio_horn_2"
              ]
            },
            {
              "id": "horn_branch",
              "name": "枝角",
              "text": "枝角",
              "requires": [
                "bio_horn_3"
              ]
            }
          ]
        },
        {
          "id": "tail",
          "name": "尾",
          "optional": true,
          "default": "无",
          "look": "尾",
          "styles": [
            {
              "id": "tail_long",
              "name": "长尾",
              "text": "长尾",
              "requires": [
                "bio_tail_1"
              ]
            },
            {
              "id": "tail_fluffy",
              "name": "蓬尾",
              "text": "蓬尾",
              "requires": [
                "bio_tail_3"
              ]
            },
            {
              "id": "tail_feather",
              "name": "羽尾",
              "text": "羽尾",
              "requires": [
                "bio_adapt_plumage"
              ]
            }
          ]
        },
        {
          "id": "wing",
          "name": "翼",
          "optional": true,
          "default": "无",
          "look": "翼",
          "styles": [
            {
              "id": "wing_small",
              "name": "小翼",
              "text": "小翼",
              "requires": [
                "bio_wing_1"
              ]
            },
            {
              "id": "wing_feather",
              "name": "羽翼",
              "text": "羽翼",
              "parent": "wing_true",
              "requires": [
                "bio_wing_2"
              ]
            },
            {
              "id": "wing_bat",
              "name": "蝠翼",
              "text": "蝠翼",
              "parent": "wing_true",
              "requires": [
                "bio_wing_2"
              ]
            },
            {
              "id": "wing_dragon",
              "name": "龙翼",
              "text": "龙翼",
              "parent": "wing_true",
              "requires": [
                "bio_wing_2"
              ]
            }
          ]
        },
        {
          "id": "hand",
          "name": "手",
          "optional": true,
          "default": "普通的手",
          "look": "手",
          "styles": [
            {
              "id": "hand_claw",
              "name": "爪形的指甲",
              "text": "爪形的指甲",
              "requires": [
                "bio_claw_1"
              ]
            },
            {
              "id": "hand_retract",
              "name": "可伸缩的利爪",
              "text": "可伸缩的利爪",
              "requires": [
                "bio_claw_3"
              ]
            }
          ]
        },
        {
          "id": "skin",
          "name": "肤与纹",
          "optional": true,
          "default": "光滑",
          "look": "肤纹",
          "styles": [
            {
              "id": "skin_mark",
              "name": "胎纹的部位与形状",
              "text": "胎纹",
              "requires": [
                "bio_skin_1"
              ]
            },
            {
              "id": "skin_scale_fine",
              "name": "细鳞的位置",
              "text": "细鳞",
              "requires": [
                "bio_skin_2"
              ]
            },
            {
              "id": "skin_scale_hard",
              "name": "硬鳞",
              "text": "硬鳞",
              "requires": [
                "bio_skin_3"
              ],
              "environments": [
                "reef",
                "isles",
                "desert",
                "caves",
                "marsh",
                "volcano"
              ]
            },
            {
              "id": "skin_fur",
              "name": "厚毛",
              "text": "厚毛",
              "requires": [
                "bio_skin_3"
              ],
              "environments": [
                "forest",
                "jungle",
                "steppe",
                "tundra",
                "highlands"
              ]
            },
            {
              "id": "skin_sand",
              "name": "沙色的纹",
              "text": "沙色的纹",
              "requires": [
                "bio_adapt_drought"
              ]
            }
          ]
        },
        {
          "id": "build",
          "name": "体格",
          "optional": true,
          "default": "匀称",
          "look": "体格",
          "styles": [
            {
              "id": "build_slim",
              "name": "修长",
              "text": "修长",
              "requires": [
                "bio_adapt_runner"
              ]
            },
            {
              "id": "build_light",
              "name": "轻盈",
              "text": "轻盈",
              "requires": [
                "bio_adapt_arboreal"
              ]
            },
            {
              "id": "build_longleg",
              "name": "长腿",
              "text": "长腿",
              "requires": [
                "bio_leg_1"
              ]
            },
            {
              "id": "build_strong",
              "name": "强健",
              "text": "强健",
              "requires": [
                "bio_metab_3"
              ]
            }
          ]
        },
        {
          "id": "hand_web",
          "name": "蹼指",
          "optional": true,
          "default": "",
          "toggle": true,
          "look": "手",
          "styles": [
            {
              "id": "hand_web",
              "name": "蹼指",
              "text": "蹼指",
              "requires": [
                "bio_web_1"
              ]
            }
          ]
        },
        {
          "id": "neck_gill",
          "name": "颈侧鳃裂",
          "optional": true,
          "default": "",
          "toggle": true,
          "look": "肤纹",
          "styles": [
            {
              "id": "neck_gill",
              "name": "颈侧鳃裂",
              "text": "颈侧有鳃裂",
              "requires": [
                "bio_adapt_gill"
              ]
            }
          ]
        },
        {
          "id": "head_plumage",
          "name": "彩羽",
          "optional": true,
          "default": "",
          "toggle": true,
          "look": "耳",
          "styles": [
            {
              "id": "head_plumage",
              "name": "彩羽",
              "text": "耳后或发间有彩色的羽毛",
              "requires": [
                "bio_adapt_plumage"
              ]
            }
          ]
        }
      ],
      "channels": [
        {
          "id": "fur",
          "name": "毛色"
        },
        {
          "id": "hair",
          "name": "发色"
        },
        {
          "id": "eye",
          "name": "瞳色"
        },
        {
          "id": "skin",
          "name": "肤色"
        }
      ],
      "colors": {
        "fur": [
          "珍珠白",
          "浅珊瑚",
          "银灰",
          "棕黑",
          "深栗",
          "沙金",
          "栗棕",
          "浅褐",
          "灰褐",
          "墨绿",
          "深褐",
          "蜜色",
          "小麦色",
          "浅金",
          "赭红",
          "雪白",
          "冷青",
          "苍白",
          "岩灰",
          "灰白",
          "极浅",
          "橄榄",
          "灰绿",
          "玄黑",
          "绯红",
          "炭灰"
        ],
        "hair": [
          "海蓝",
          "青黑",
          "月白",
          "乌黑",
          "深棕",
          "亚麻",
          "黑",
          "栗",
          "赤褐",
          "深褐",
          "墨绿",
          "小麦色",
          "沙金",
          "赭红",
          "雪白",
          "银灰",
          "冷青",
          "墨黑",
          "灰白",
          "浅银",
          "橄榄",
          "灰黑",
          "玄黑",
          "绯红",
          "暗紫"
        ],
        "eye": [
          "海蓝",
          "青",
          "琥珀",
          "深棕",
          "墨黑",
          "海绿",
          "榛",
          "墨绿",
          "灰",
          "碧绿",
          "金",
          "天青",
          "赭",
          "冰蓝",
          "银",
          "淡紫",
          "鹰金",
          "灰蓝",
          "乳白",
          "淡红",
          "银灰",
          "灰绿",
          "橄榄",
          "烟灰",
          "绯红",
          "熔橙"
        ],
        "skin": [
          "浅褐",
          "暖白",
          "古铜",
          "深褐",
          "小麦",
          "白皙",
          "蜜色",
          "日晒褐",
          "赭红",
          "苍白",
          "冷白",
          "浅粉",
          "灰白",
          "极浅",
          "橄榄",
          "灰绿",
          "暗红",
          "玄黑"
        ]
      },
      "palettes": [
        {
          "id": "reef",
          "name": "暖海礁域",
          "colors": {
            "fur": [
              "珍珠白",
              "浅珊瑚",
              "银灰"
            ],
            "hair": [
              "海蓝",
              "青黑",
              "月白"
            ],
            "eye": [
              "海蓝",
              "青",
              "琥珀"
            ],
            "skin": [
              "浅褐",
              "暖白",
              "古铜"
            ]
          }
        },
        {
          "id": "isles",
          "name": "海岛群礁",
          "colors": {
            "fur": [
              "棕黑",
              "深栗",
              "沙金"
            ],
            "hair": [
              "乌黑",
              "深棕",
              "亚麻"
            ],
            "eye": [
              "深棕",
              "墨黑",
              "海绿"
            ],
            "skin": [
              "古铜",
              "深褐",
              "小麦"
            ]
          }
        },
        {
          "id": "forest",
          "name": "温带森林",
          "colors": {
            "fur": [
              "栗棕",
              "浅褐",
              "灰褐"
            ],
            "hair": [
              "黑",
              "深棕",
              "栗",
              "亚麻",
              "赤褐"
            ],
            "eye": [
              "深棕",
              "榛",
              "墨绿",
              "灰"
            ],
            "skin": [
              "白皙",
              "浅褐",
              "小麦"
            ]
          }
        },
        {
          "id": "jungle",
          "name": "热带雨林",
          "colors": {
            "fur": [
              "墨绿",
              "深褐",
              "蜜色"
            ],
            "hair": [
              "乌黑",
              "深褐",
              "墨绿"
            ],
            "eye": [
              "琥珀",
              "碧绿",
              "金"
            ],
            "skin": [
              "蜜色",
              "深褐",
              "古铜"
            ]
          }
        },
        {
          "id": "steppe",
          "name": "温带草原",
          "colors": {
            "fur": [
              "小麦色",
              "栗棕",
              "浅金"
            ],
            "hair": [
              "栗",
              "黑",
              "小麦色"
            ],
            "eye": [
              "琥珀",
              "天青",
              "深棕"
            ],
            "skin": [
              "小麦",
              "古铜",
              "日晒褐"
            ]
          }
        },
        {
          "id": "desert",
          "name": "荒漠",
          "colors": {
            "fur": [
              "沙金",
              "赭红",
              "浅褐"
            ],
            "hair": [
              "沙金",
              "赭红",
              "乌黑"
            ],
            "eye": [
              "金",
              "琥珀",
              "赭"
            ],
            "skin": [
              "赭红",
              "古铜",
              "深褐"
            ]
          }
        },
        {
          "id": "tundra",
          "name": "苔原冰原",
          "colors": {
            "fur": [
              "雪白",
              "冷青",
              "银灰"
            ],
            "hair": [
              "雪白",
              "银灰",
              "冷青",
              "墨黑"
            ],
            "eye": [
              "冰蓝",
              "银",
              "淡紫"
            ],
            "skin": [
              "苍白",
              "冷白",
              "浅粉"
            ]
          }
        },
        {
          "id": "highlands",
          "name": "高山峡谷",
          "colors": {
            "fur": [
              "苍白",
              "赭红",
              "岩灰"
            ],
            "hair": [
              "墨黑",
              "赭红",
              "灰白"
            ],
            "eye": [
              "赭",
              "鹰金",
              "灰蓝"
            ],
            "skin": [
              "苍白",
              "赭红",
              "日晒褐"
            ]
          }
        },
        {
          "id": "caves",
          "name": "地底洞窟",
          "colors": {
            "fur": [
              "灰白",
              "极浅",
              "银灰"
            ],
            "hair": [
              "灰白",
              "雪白",
              "浅银"
            ],
            "eye": [
              "乳白",
              "淡红",
              "银灰"
            ],
            "skin": [
              "灰白",
              "极浅",
              "苍白"
            ]
          }
        },
        {
          "id": "marsh",
          "name": "湿地雾泽",
          "colors": {
            "fur": [
              "橄榄",
              "灰绿",
              "深褐"
            ],
            "hair": [
              "橄榄",
              "墨绿",
              "灰黑"
            ],
            "eye": [
              "灰绿",
              "橄榄",
              "烟灰"
            ],
            "skin": [
              "橄榄",
              "灰绿",
              "浅褐"
            ]
          }
        },
        {
          "id": "volcano",
          "name": "火山地热",
          "colors": {
            "fur": [
              "玄黑",
              "绯红",
              "炭灰"
            ],
            "hair": [
              "玄黑",
              "绯红",
              "暗紫"
            ],
            "eye": [
              "绯红",
              "金",
              "熔橙"
            ],
            "skin": [
              "暗红",
              "古铜",
              "玄黑"
            ]
          }
        }
      ],
      "text": [
        {
          "id": "voice",
          "name": "声香",
          "max": 60,
          "note": "声音与气味，一句话"
        }
      ],
      "subjects": [],
      "description": false,
      "effects": null
    },
    {
      "id": "building",
      "name": "建筑",
      "adopt": "编入本局",
      "focus": "建筑风格",
      "brief": "这个种族普适的建筑风格：他们的房子普遍长什么样。挑几处打眼的形制，写清取材与做法、规矩与禁忌；编入本局之后，叙事照它写这个文明的城镇与居所。",
      "blueprint": {
        "image": "building",
        "points": {
          "base": [
            21.3,
            71.5
          ],
          "frame": [
            39.5,
            57.5
          ],
          "roof": [
            79.6,
            33.9
          ],
          "porch": [
            66,
            54.9
          ],
          "court": [
            20.2,
            59.5
          ],
          "deco": [
            50,
            43
          ],
          "scene": [
            27,
            32.5
          ]
        },
        "sides": {
          "base": "left",
          "frame": "left",
          "roof": "right",
          "porch": "right",
          "court": "bottom",
          "deco": "right",
          "scene": "right"
        }
      },
      "slots": [
        {
          "id": "base",
          "name": "基座",
          "optional": false,
          "note": "屋子怎么落在地上",
          "styles": [
            {
              "id": "base_earth",
              "name": "素土台基",
              "summary": "整平的地面垫一层夯实的土，屋子直接坐在地上。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "base_stilt",
              "name": "吊脚高架",
              "summary": "柱子把屋子架离地面，楼下敞空，通风防潮，就是吊脚楼的做法。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "base_rammed",
              "name": "夯土台",
              "summary": "一层层夯实的土台，不怕水浸。",
              "era": "settled",
              "requires": [
                "tech_masonry"
              ]
            },
            {
              "id": "base_stone",
              "name": "条石台",
              "summary": "条石垒起的台基，厚重耐久。",
              "era": "classical",
              "requires": [
                "tech_construction"
              ]
            },
            {
              "id": "base_steps",
              "name": "大台阶",
              "summary": "整面台阶把屋子抬高，气派而庄严。",
              "era": "classical",
              "requires": [
                "tech_engineering"
              ]
            },
            {
              "id": "base_pile",
              "name": "桩基高架",
              "summary": "混凝土桩打进地里，整片街区架在稳固的桩基上。",
              "era": "industrial",
              "requires": [
                "civic_civil_engineering"
              ]
            },
            {
              "id": "base_plinth",
              "name": "悬浮基座",
              "summary": "整栋建筑离地悬停，底下是流动的场地。",
              "era": "future",
              "requires": [
                "tech_smart_materials"
              ]
            }
          ]
        },
        {
          "id": "frame",
          "name": "构架",
          "optional": false,
          "note": "靠什么立起来",
          "styles": [
            {
              "id": "frame_timber",
              "name": "榫卯木构",
              "summary": "柱梁用榫卯咬合，不用一根钉子。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "frame_rammed",
              "name": "夯土墙",
              "summary": "木板夹土层层夯实成墙，冬暖夏凉。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "frame_brick",
              "name": "砖木混砌",
              "summary": "砖墙承重，木架上盖瓦顶。",
              "era": "settled",
              "requires": [
                "tech_masonry"
              ]
            },
            {
              "id": "frame_dougong",
              "name": "斗拱木构",
              "summary": "斗上拱、拱上斗，层层挑出，把屋檐挑得又远又轻。",
              "era": "classical",
              "requires": [
                "tech_engineering"
              ]
            },
            {
              "id": "frame_stone",
              "name": "石砌拱券",
              "summary": "石块砌成拱券，靠彼此挤压立住。",
              "era": "classical",
              "requires": [
                "tech_construction"
              ]
            },
            {
              "id": "frame_castle",
              "name": "城石垒砌",
              "summary": "粗石厚墙，窗小洞深。",
              "era": "medieval",
              "requires": [
                "tech_castles"
              ]
            },
            {
              "id": "frame_dome",
              "name": "砖石穹窿",
              "summary": "砖石砌出的穹窿与拱顶，内部开阔无柱。",
              "era": "renaissance",
              "requires": [
                "civic_humanism"
              ]
            },
            {
              "id": "frame_castiron",
              "name": "铸铁桁架",
              "summary": "铸铁与玻璃，厂房与集市的大跨度顶棚。",
              "era": "industrial",
              "requires": [
                "tech_steam_power"
              ]
            },
            {
              "id": "frame_steel",
              "name": "钢骨框架",
              "summary": "钢梁钢柱撑起楼体，墙只是皮。",
              "era": "modern",
              "requires": [
                "tech_steel"
              ]
            },
            {
              "id": "frame_glass",
              "name": "玻璃幕墙",
              "summary": "整面墙都是玻璃，楼里楼外互相看得见。",
              "era": "information",
              "requires": [
                "tech_telecommunications"
              ]
            },
            {
              "id": "frame_smart",
              "name": "智能材料",
              "summary": "会自我修补、随需要变形的材料。",
              "era": "future",
              "requires": [
                "tech_smart_materials"
              ]
            },
            {
              "id": "frame_steam",
              "name": "蒸汽铸铁",
              "summary": "外露的铸铁骨架与铜管，齿轮带动电梯。",
              "era": "steampunk",
              "requires": [
                "punk_high_pressure_boiler"
              ]
            },
            {
              "id": "frame_diesel",
              "name": "钢筋混凝土",
              "summary": "流水线预制的混凝土构件，一块块拼装成巨厦。",
              "era": "dieselpunk",
              "requires": [
                "punk_assembly_line"
              ]
            },
            {
              "id": "frame_cyber",
              "name": "模块化舱体",
              "summary": "住宅是一个个叠起来的舱体，随时可以换位置。",
              "era": "cyberpunk",
              "requires": [
                "punk_cyberware"
              ]
            }
          ]
        },
        {
          "id": "roof",
          "name": "屋顶",
          "optional": false,
          "note": "顶上盖成什么样",
          "styles": [
            {
              "id": "roof_thatch",
              "name": "茅顶",
              "summary": "茅草或树皮铺成的尖顶，排水快。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "roof_gable",
              "name": "坡顶",
              "summary": "两坡水的木架瓦顶。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "roof_flat",
              "name": "平顶",
              "summary": "夯土平顶，可以晒谷乘凉。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "roof_eave",
              "name": "飞檐",
              "summary": "屋檐向上翘起，檐角轻盈地挑向天空。",
              "era": "classical",
              "requires": [
                "tech_construction"
              ]
            },
            {
              "id": "roof_dome",
              "name": "穹顶",
              "summary": "圆顶压住正中，天光从顶上下来。",
              "era": "classical",
              "requires": [
                "tech_mathematics"
              ]
            },
            {
              "id": "roof_spire",
              "name": "尖顶",
              "summary": "高耸的尖顶指向天。",
              "era": "medieval",
              "requires": [
                "civic_divine_right"
              ]
            },
            {
              "id": "roof_antenna",
              "name": "天线塔",
              "summary": "楼顶竖着天线塔，整座城靠它通话。",
              "era": "modern",
              "requires": [
                "tech_radio"
              ]
            },
            {
              "id": "roof_shell",
              "name": "薄壳顶",
              "summary": "薄薄的曲面壳体，跨得极远。",
              "era": "atomic",
              "requires": [
                "tech_synthetic_materials"
              ]
            },
            {
              "id": "roof_glass",
              "name": "玻璃穹顶",
              "summary": "透光的穹顶罩住中庭，四季如春。",
              "era": "information",
              "requires": [
                "tech_composites"
              ]
            },
            {
              "id": "roof_gear",
              "name": "齿轮顶",
              "summary": "屋顶上转着巨大的齿轮与排气管。",
              "era": "steampunk",
              "requires": [
                "punk_high_pressure_boiler"
              ]
            }
          ]
        },
        {
          "id": "porch",
          "name": "门廊",
          "optional": true,
          "note": "从哪儿进、进门先看见什么",
          "styles": [
            {
              "id": "porch_door",
              "name": "门洞",
              "summary": "简单的门洞，挂一幅门帘。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "porch_veranda",
              "name": "檐廊",
              "summary": "屋檐下伸出一段廊子，雨天也能串门。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "porch_arch",
              "name": "拱门",
              "summary": "砖石砌成的拱门。",
              "era": "classical",
              "requires": [
                "tech_construction"
              ]
            },
            {
              "id": "porch_columns",
              "name": "柱廊",
              "summary": "一排柱子撑起门面。",
              "era": "classical",
              "requires": [
                "tech_engineering"
              ]
            },
            {
              "id": "porch_gateway",
              "name": "门楼",
              "summary": "门上起楼，题着名字，是全家的脸面。",
              "era": "classical",
              "requires": [
                "civic_political_philosophy"
              ]
            },
            {
              "id": "porch_lobby",
              "name": "玻璃门厅",
              "summary": "通明的玻璃门厅，迎面是整面屏。",
              "era": "information",
              "requires": [
                "tech_telecommunications"
              ]
            }
          ]
        },
        {
          "id": "court",
          "name": "院落与附属",
          "optional": true,
          "note": "主屋之外还带着什么",
          "styles": [
            {
              "id": "court_yard",
              "name": "厢房合院",
              "summary": "正房带两厢，围出一方院子。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "court_wall",
              "name": "围墙庭院",
              "summary": "高墙围起的内院，外面看不见里面。",
              "era": "settled",
              "requires": [
                "civic_early_empire"
              ]
            },
            {
              "id": "court_tower",
              "name": "单塔",
              "summary": "院角立一座塔楼，瞭望也镇宅。",
              "era": "settled",
              "requires": [
                "tech_masonry"
              ]
            },
            {
              "id": "court_dome",
              "name": "侧穹顶",
              "summary": "主屋旁带一座小穹顶的祭室。",
              "era": "classical",
              "requires": [
                "civic_theology"
              ]
            },
            {
              "id": "court_twin",
              "name": "双塔",
              "summary": "大门两侧各一座塔。",
              "era": "medieval",
              "requires": [
                "tech_castles"
              ]
            },
            {
              "id": "court_pipes",
              "name": "烟囱管廊",
              "summary": "烟囱与管廊顺着院墙走。",
              "era": "industrial",
              "requires": [
                "tech_steam_power"
              ]
            },
            {
              "id": "court_pad",
              "name": "停机坪",
              "summary": "屋顶或院里留一方停机坪。",
              "era": "modern",
              "requires": [
                "tech_flight"
              ]
            }
          ]
        },
        {
          "id": "deco",
          "name": "装饰",
          "optional": true,
          "note": "点缀在屋子上的东西",
          "styles": [
            {
              "id": "deco_banner",
              "name": "旌旗",
              "summary": "门前挂着旗。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "deco_lantern",
              "name": "灯笼串",
              "summary": "檐下挂一串灯笼，夜里一路亮过去。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "deco_paint",
              "name": "雕梁画栋",
              "summary": "梁枋上有木雕和彩画。",
              "era": "classical",
              "requires": [
                "civic_drama_poetry"
              ]
            },
            {
              "id": "deco_statue",
              "name": "雕像",
              "summary": "门前立着雕像。",
              "era": "classical",
              "requires": [
                "civic_drama_poetry"
              ]
            },
            {
              "id": "deco_tiles",
              "name": "彩窗花砖",
              "summary": "窗上嵌彩玻璃，墙上拼花砖。",
              "era": "classical",
              "requires": [
                "civic_theology"
              ]
            },
            {
              "id": "deco_gears",
              "name": "外露齿轮铜管",
              "summary": "齿轮、铜管与压力表明晃晃装在墙上。",
              "era": "steampunk",
              "requires": [
                "punk_high_pressure_boiler"
              ]
            },
            {
              "id": "deco_neon",
              "name": "霓虹招牌",
              "summary": "层层叠叠的霓虹招牌。",
              "era": "cyberpunk",
              "requires": [
                "punk_cyberware"
              ]
            },
            {
              "id": "deco_holo",
              "name": "全息影像",
              "summary": "墙面上流动着全息影像。",
              "era": "future",
              "requires": [
                "tech_advanced_ai"
              ]
            }
          ]
        },
        {
          "id": "scene",
          "name": "选址与环境",
          "optional": true,
          "note": "这种房子多半建在什么地方",
          "styles": [
            {
              "id": "scene_plain",
              "name": "平野",
              "summary": "建在开阔的平地上，横平竖直。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "scene_hill",
              "name": "依山",
              "summary": "顺着山坡层层叠上去。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "scene_forest",
              "name": "林间",
              "summary": "木头多，房子散在林间空地上。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "scene_snow",
              "name": "雪原",
              "summary": "压雪的厚顶、朝南的窄窗，抵御长冬。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "scene_water",
              "name": "临水",
              "summary": "沿河临海，码头接着街巷。",
              "era": "settled",
              "requires": [
                "tech_sailing"
              ]
            },
            {
              "id": "scene_stars",
              "name": "星空",
              "summary": "穹顶罩着街区，外面是星空。",
              "era": "information",
              "requires": [
                "tech_satellites"
              ]
            }
          ]
        }
      ],
      "channels": [
        {
          "id": "wall",
          "name": "墙身"
        },
        {
          "id": "roof",
          "name": "屋面"
        },
        {
          "id": "trim",
          "name": "门窗饰件"
        },
        {
          "id": "light",
          "name": "灯火"
        }
      ],
      "colors": {
        "wall": [
          "土黄",
          "赭石",
          "米色",
          "青灰",
          "砖红",
          "石灰白",
          "大理石白",
          "暖沙",
          "水泥灰",
          "银白",
          "木色",
          "墨黑"
        ],
        "roof": [
          "深褐",
          "茅黄",
          "墨青",
          "黛黑",
          "青蓝",
          "墨绿",
          "铅灰",
          "铜绿",
          "石墨黑",
          "镜面蓝"
        ],
        "trim": [
          "木色",
          "朱红",
          "深木",
          "赭",
          "金",
          "青铜",
          "紫铜",
          "铬银",
          "玄黑"
        ],
        "light": [
          "暖黄",
          "橙",
          "灯笼红",
          "烛光",
          "白",
          "淡蓝",
          "青白",
          "霓虹粉",
          "霓虹青"
        ]
      },
      "text": [
        {
          "id": "craft",
          "name": "取材与做法",
          "max": 120,
          "required": true,
          "note": "主要用什么材料、怎么修造"
        },
        {
          "id": "rule",
          "name": "规矩与禁忌",
          "max": 120,
          "note": "营造上讲究什么、忌讳什么"
        }
      ],
      "subjects": [],
      "description": false,
      "effects": null
    },
    {
      "id": "wonder",
      "name": "奇观",
      "adopt": "编入本局",
      "focus": "整体描述与加成",
      "brief": "一件独一无二的奇观。写清它整体是什么样子、对文明有什么加成，形制上的几处可以顺手挑一挑。题目可以取自已知的奇观，也可以自拟；编入本局之后，叙事照它写这座奇观与来看它的人，加成并进这一局的文明修正。",
      "blueprint": {
        "image": "wonder",
        "points": {
          "plinth": [
            26.6,
            83.9
          ],
          "form": [
            30.5,
            52
          ],
          "crown": [
            71.8,
            22.2
          ],
          "portal": [
            56,
            66
          ],
          "flank": [
            81,
            64
          ],
          "carve": [
            77.5,
            44.7
          ]
        },
        "sides": {
          "plinth": "left",
          "form": "left",
          "crown": "right",
          "portal": "right",
          "flank": "bottom",
          "carve": "right"
        }
      },
      "slots": [
        {
          "id": "plinth",
          "name": "基座",
          "optional": true,
          "note": "整座奇观立在什么上面",
          "styles": [
            {
              "id": "plinth_earth",
              "name": "夯土高台",
              "summary": "一层层夯土垒起的高台。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "plinth_stone",
              "name": "条石高台",
              "summary": "条石砌成的高大基座。",
              "era": "settled",
              "requires": [
                "tech_masonry"
              ]
            },
            {
              "id": "plinth_steps",
              "name": "大台阶",
              "summary": "整面宽大的台阶层层而上。",
              "era": "classical",
              "requires": [
                "tech_engineering"
              ]
            },
            {
              "id": "plinth_water",
              "name": "水上基座",
              "summary": "打桩沉箱，把基座落在水上。",
              "era": "renaissance",
              "requires": [
                "tech_mass_production"
              ]
            },
            {
              "id": "plinth_steel",
              "name": "钢桁架座",
              "summary": "钢桁架托起整座建筑。",
              "era": "modern",
              "requires": [
                "tech_steel"
              ]
            },
            {
              "id": "plinth_float",
              "name": "悬浮基座",
              "summary": "整座奇观离地悬停。",
              "era": "future",
              "requires": [
                "tech_smart_materials"
              ]
            }
          ]
        },
        {
          "id": "form",
          "name": "主体",
          "optional": true,
          "note": "它本质上是一座什么",
          "styles": [
            {
              "id": "form_altar",
              "name": "土木高坛",
              "summary": "垒土成坛，上圆下方。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "form_stone",
              "name": "石砌巨殿",
              "summary": "大块条石垒起的殿堂。",
              "era": "settled",
              "requires": [
                "tech_masonry"
              ]
            },
            {
              "id": "form_garden",
              "name": "空中花园",
              "summary": "层层叠起的台地上种满花木。",
              "era": "settled",
              "requires": [
                "tech_irrigation"
              ]
            },
            {
              "id": "form_tomb",
              "name": "王陵",
              "summary": "为一位死者建起的陵墓。",
              "era": "settled",
              "requires": [
                "tech_masonry"
              ]
            },
            {
              "id": "form_colossus",
              "name": "巨像",
              "summary": "一尊立着的巨像，俯视海港。",
              "era": "classical",
              "requires": [
                "tech_bronze_working"
              ]
            },
            {
              "id": "form_temple",
              "name": "柱廊神殿",
              "summary": "一圈柱子围出殿堂。",
              "era": "classical",
              "requires": [
                "tech_engineering"
              ]
            },
            {
              "id": "form_arena",
              "name": "竞技场",
              "summary": "环形的看台围出一块场地。",
              "era": "classical",
              "requires": [
                "civic_games_recreation"
              ]
            },
            {
              "id": "form_lighthouse",
              "name": "灯塔",
              "summary": "塔顶的火光给船指路。",
              "era": "classical",
              "requires": [
                "tech_celestial_navigation"
              ]
            },
            {
              "id": "form_castle",
              "name": "城堡",
              "summary": "塔楼与城墙围成的堡垒。",
              "era": "medieval",
              "requires": [
                "tech_castles"
              ]
            },
            {
              "id": "form_cathedral",
              "name": "主教座堂",
              "summary": "扶壁与尖拱撑起的高耸殿堂。",
              "era": "medieval",
              "requires": [
                "tech_buttress"
              ]
            },
            {
              "id": "form_palace",
              "name": "宫殿",
              "summary": "一进又一进的殿宇与庭院。",
              "era": "renaissance",
              "requires": [
                "civic_humanism"
              ]
            },
            {
              "id": "form_tower",
              "name": "高塔",
              "summary": "铁塔直上云霄。",
              "era": "modern",
              "requires": [
                "tech_steel"
              ]
            },
            {
              "id": "form_bridge",
              "name": "大桥",
              "summary": "一道跨过海峡的大桥。",
              "era": "modern",
              "requires": [
                "tech_combustion"
              ]
            },
            {
              "id": "form_opera",
              "name": "歌剧院",
              "summary": "薄壳拼出的白色屋面。",
              "era": "atomic",
              "requires": [
                "tech_synthetic_materials"
              ]
            },
            {
              "id": "form_steam",
              "name": "蒸汽机关塔",
              "summary": "整座塔是一台轰鸣的机器。",
              "era": "steampunk",
              "requires": [
                "punk_high_pressure_boiler"
              ]
            },
            {
              "id": "form_diesel",
              "name": "柴油巨构",
              "summary": "黑铁与铆钉拼出的巨物。",
              "era": "dieselpunk",
              "requires": [
                "punk_assembly_line"
              ]
            },
            {
              "id": "form_cyber",
              "name": "赛博巨塔",
              "summary": "通体是屏与光缆的单体巨塔。",
              "era": "cyberpunk",
              "requires": [
                "punk_cyberware"
              ]
            },
            {
              "id": "form_orbit",
              "name": "太空地标",
              "summary": "射向太空的地标。",
              "era": "future",
              "requires": [
                "tech_offworld_mission"
              ]
            }
          ]
        },
        {
          "id": "crown",
          "name": "顶饰",
          "optional": true,
          "note": "顶上最打眼的那样东西",
          "styles": [
            {
              "id": "crown_dome",
              "name": "穹顶",
              "summary": "圆顶压住整座建筑。",
              "era": "classical",
              "requires": [
                "tech_mathematics"
              ]
            },
            {
              "id": "crown_statue",
              "name": "顶上立像",
              "summary": "顶上立着一尊雕像。",
              "era": "classical",
              "requires": [
                "civic_military_training"
              ]
            },
            {
              "id": "crown_beacon",
              "name": "塔顶之光",
              "summary": "夜里塔顶点着不灭的火。",
              "era": "classical",
              "requires": [
                "tech_celestial_navigation"
              ]
            },
            {
              "id": "crown_spire",
              "name": "尖顶",
              "summary": "高耸的尖顶直指天。",
              "era": "medieval",
              "requires": [
                "civic_divine_right"
              ]
            },
            {
              "id": "crown_gold",
              "name": "鎏金宝顶",
              "summary": "顶上包金，远远就看见一片亮。",
              "era": "renaissance",
              "requires": [
                "civic_humanism"
              ]
            },
            {
              "id": "crown_antenna",
              "name": "天线尖塔",
              "summary": "尖塔上收发着整座城的信号。",
              "era": "modern",
              "requires": [
                "tech_radio"
              ]
            },
            {
              "id": "crown_gear",
              "name": "齿轮冠",
              "summary": "顶上一圈缓缓转动的巨齿轮。",
              "era": "steampunk",
              "requires": [
                "punk_high_pressure_boiler"
              ]
            },
            {
              "id": "crown_holo",
              "name": "全息冠",
              "summary": "顶上浮着随人变化的影像。",
              "era": "future",
              "requires": [
                "tech_advanced_ai"
              ]
            }
          ]
        },
        {
          "id": "portal",
          "name": "入口",
          "optional": true,
          "note": "人从哪里走进去",
          "styles": [
            {
              "id": "portal_door",
              "name": "门洞",
              "summary": "一道幽深的门洞。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "portal_arch",
              "name": "大拱门",
              "summary": "一孔跨过整条路的大拱。",
              "era": "classical",
              "requires": [
                "tech_construction"
              ]
            },
            {
              "id": "portal_columns",
              "name": "巨柱列",
              "summary": "一排几人合抱的柱子。",
              "era": "classical",
              "requires": [
                "tech_engineering"
              ]
            },
            {
              "id": "portal_gate",
              "name": "门楼",
              "summary": "题着铭文的门楼。",
              "era": "classical",
              "requires": [
                "civic_political_philosophy"
              ]
            },
            {
              "id": "portal_lobby",
              "name": "玻璃门厅",
              "summary": "通明的玻璃门厅。",
              "era": "information",
              "requires": [
                "tech_telecommunications"
              ]
            },
            {
              "id": "portal_airlock",
              "name": "密闭气闸",
              "summary": "进去先过一道风淋。",
              "era": "future",
              "requires": [
                "tech_offworld_mission"
              ]
            }
          ]
        },
        {
          "id": "flank",
          "name": "两翼",
          "optional": true,
          "note": "主体两侧陪着什么",
          "styles": [
            {
              "id": "flank_gardens",
              "name": "花园水渠",
              "summary": "两侧是花园与水渠。",
              "era": "settled",
              "requires": [
                "tech_irrigation"
              ]
            },
            {
              "id": "flank_halls",
              "name": "配殿",
              "summary": "主体两侧各有一座配殿。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "flank_colonnade",
              "name": "列柱廊",
              "summary": "柱廊一路排过去。",
              "era": "classical",
              "requires": [
                "tech_engineering"
              ]
            },
            {
              "id": "flank_statues",
              "name": "雕像列",
              "summary": "道旁立着一列雕像。",
              "era": "classical",
              "requires": [
                "civic_drama_poetry"
              ]
            },
            {
              "id": "flank_towers",
              "name": "双塔",
              "summary": "两侧各一座塔。",
              "era": "medieval",
              "requires": [
                "tech_castles"
              ]
            },
            {
              "id": "flank_docks",
              "name": "船坞",
              "summary": "一侧是船坞与船台。",
              "era": "renaissance",
              "requires": [
                "tech_mass_production"
              ]
            }
          ]
        },
        {
          "id": "carve",
          "name": "雕饰",
          "optional": true,
          "note": "墙上刻着、画着什么",
          "styles": [
            {
              "id": "carve_script",
              "name": "铭文",
              "summary": "刻满铭文的石碑与门楣。",
              "era": "settled",
              "requires": [
                "tech_writing"
              ]
            },
            {
              "id": "carve_reliefs",
              "name": "浮雕带",
              "summary": "墙上一圈叙事的浮雕。",
              "era": "settled",
              "requires": [
                "tech_masonry"
              ]
            },
            {
              "id": "carve_laws",
              "name": "法典石",
              "summary": "把法律一条条刻在石上。",
              "era": "settled",
              "requires": [
                "civic_code_of_laws"
              ]
            },
            {
              "id": "carve_mural",
              "name": "壁画",
              "summary": "整面墙的壁画。",
              "era": "classical",
              "requires": [
                "civic_drama_poetry"
              ]
            },
            {
              "id": "carve_glass",
              "name": "彩窗",
              "summary": "高窗上嵌着彩玻璃。",
              "era": "classical",
              "requires": [
                "civic_theology"
              ]
            },
            {
              "id": "carve_gold",
              "name": "鎏金饰",
              "summary": "金箔与宝石镶出的装饰。",
              "era": "renaissance",
              "requires": [
                "tech_banking"
              ]
            },
            {
              "id": "carve_light",
              "name": "灯光秀",
              "summary": "入夜后整面墙都在变色。",
              "era": "modern",
              "requires": [
                "tech_electricity"
              ]
            },
            {
              "id": "carve_holo",
              "name": "全息影像",
              "summary": "墙面上流动着影像。",
              "era": "future",
              "requires": [
                "tech_advanced_ai"
              ]
            }
          ]
        }
      ],
      "channels": [
        {
          "id": "wall",
          "name": "墙身"
        },
        {
          "id": "roof",
          "name": "屋面"
        },
        {
          "id": "trim",
          "name": "饰件"
        },
        {
          "id": "light",
          "name": "灯火"
        }
      ],
      "colors": {
        "wall": [
          "土黄",
          "赭石",
          "青灰",
          "砖红",
          "石灰白",
          "大理石白",
          "暖沙",
          "水泥灰",
          "银白",
          "墨黑",
          "鎏金"
        ],
        "roof": [
          "深褐",
          "墨青",
          "黛黑",
          "青蓝",
          "墨绿",
          "铅灰",
          "铜绿",
          "石墨黑",
          "镜面蓝",
          "鎏金"
        ],
        "trim": [
          "木色",
          "朱红",
          "赭",
          "金",
          "青铜",
          "紫铜",
          "铬银",
          "玄黑",
          "象牙白"
        ],
        "light": [
          "暖黄",
          "橙",
          "灯笼红",
          "烛光",
          "白",
          "淡蓝",
          "青白",
          "霓虹粉",
          "霓虹青"
        ]
      },
      "text": [
        {
          "id": "inscription",
          "name": "铭文",
          "max": 60,
          "note": "刻在门楣或石碑上的一句"
        },
        {
          "id": "origin",
          "name": "由来",
          "max": 120,
          "note": "为什么建它、为谁而建"
        }
      ],
      "subjects": [
        {
          "name": "埃特曼安吉神庙",
          "era": "settled",
          "unlock": [
            "tech_writing"
          ]
        },
        {
          "name": "大浴场",
          "era": "settled",
          "unlock": [
            "tech_pottery"
          ]
        },
        {
          "name": "巨石阵",
          "era": "settled",
          "unlock": [
            "tech_astrology"
          ]
        },
        {
          "name": "神谕",
          "era": "settled",
          "unlock": [
            "civic_mysticism"
          ]
        },
        {
          "name": "空中花园",
          "era": "settled",
          "unlock": [
            "tech_irrigation"
          ]
        },
        {
          "name": "金字塔",
          "era": "settled",
          "unlock": [
            "tech_masonry"
          ]
        },
        {
          "name": "阿耳忒弥斯神庙",
          "era": "settled",
          "unlock": [
            "tech_archery"
          ]
        },
        {
          "name": "佩特拉古城",
          "era": "classical",
          "unlock": [
            "tech_mathematics"
          ]
        },
        {
          "name": "兵马俑",
          "era": "classical",
          "unlock": [
            "tech_construction"
          ]
        },
        {
          "name": "博尔戈尔山",
          "era": "classical",
          "unlock": [
            "tech_iron_working"
          ]
        },
        {
          "name": "大图书馆",
          "era": "classical",
          "unlock": [
            "civic_recorded_history"
          ]
        },
        {
          "name": "大灯塔",
          "era": "classical",
          "unlock": [
            "tech_celestial_navigation"
          ]
        },
        {
          "name": "宙斯像",
          "era": "classical",
          "unlock": [
            "civic_military_training"
          ]
        },
        {
          "name": "巨像",
          "era": "classical",
          "unlock": [
            "tech_shipbuilding"
          ]
        },
        {
          "name": "摩索拉斯王陵墓",
          "era": "classical",
          "unlock": [
            "civic_defensive_tactics"
          ]
        },
        {
          "name": "摩诃菩提寺",
          "era": "classical",
          "unlock": [
            "civic_theology"
          ]
        },
        {
          "name": "罗马斗兽场",
          "era": "classical",
          "unlock": [
            "civic_games_recreation"
          ]
        },
        {
          "name": "阿帕达纳宫",
          "era": "classical",
          "unlock": [
            "civic_political_philosophy"
          ]
        },
        {
          "name": "马丘比丘",
          "era": "classical",
          "unlock": [
            "tech_engineering"
          ]
        },
        {
          "name": "休伊神庙",
          "era": "medieval",
          "unlock": [
            "tech_military_tactics"
          ]
        },
        {
          "name": "吴哥窟",
          "era": "medieval",
          "unlock": [
            "civic_medieval_faires"
          ]
        },
        {
          "name": "圣米歇尔山",
          "era": "medieval",
          "unlock": [
            "civic_divine_right"
          ]
        },
        {
          "name": "圣索菲亚大教堂",
          "era": "medieval",
          "unlock": [
            "tech_buttress"
          ]
        },
        {
          "name": "基尔瓦基斯瓦尼",
          "era": "medieval",
          "unlock": [
            "tech_machinery"
          ]
        },
        {
          "name": "奇琴伊察",
          "era": "medieval",
          "unlock": [
            "civic_guilds"
          ]
        },
        {
          "name": "桑科雷大学",
          "era": "medieval",
          "unlock": [
            "tech_education"
          ]
        },
        {
          "name": "米纳克希神庙",
          "era": "medieval",
          "unlock": [
            "civic_civil_service"
          ]
        },
        {
          "name": "阿尔罕布拉宫",
          "era": "medieval",
          "unlock": [
            "tech_castles"
          ]
        },
        {
          "name": "高德院",
          "era": "medieval",
          "unlock": [
            "civic_divine_right"
          ]
        },
        {
          "name": "圣瓦西里主教座堂",
          "era": "renaissance",
          "unlock": [
            "civic_reformed_church"
          ]
        },
        {
          "name": "大津巴布韦",
          "era": "renaissance",
          "unlock": [
            "tech_banking"
          ]
        },
        {
          "name": "威尼斯军械库",
          "era": "renaissance",
          "unlock": [
            "tech_mass_production"
          ]
        },
        {
          "name": "布达拉宫",
          "era": "renaissance",
          "unlock": [
            "tech_astronomy"
          ]
        },
        {
          "name": "泰姬陵",
          "era": "renaissance",
          "unlock": [
            "civic_humanism"
          ]
        },
        {
          "name": "紫禁城",
          "era": "renaissance",
          "unlock": [
            "tech_printing"
          ]
        },
        {
          "name": "西印度交易所",
          "era": "renaissance",
          "unlock": [
            "tech_cartography"
          ]
        },
        {
          "name": "贝伦塔",
          "era": "renaissance",
          "unlock": [
            "civic_mercantilism"
          ]
        },
        {
          "name": "匈牙利议会大厦",
          "era": "industrial",
          "unlock": [
            "tech_sanitation"
          ]
        },
        {
          "name": "大本钟",
          "era": "industrial",
          "unlock": [
            "tech_economics"
          ]
        },
        {
          "name": "巴拿马运河",
          "era": "industrial",
          "unlock": [
            "tech_steam_power"
          ]
        },
        {
          "name": "牛津大学",
          "era": "industrial",
          "unlock": [
            "tech_scientific_theory"
          ]
        },
        {
          "name": "自由女神像",
          "era": "industrial",
          "unlock": [
            "civic_civil_engineering"
          ]
        },
        {
          "name": "艾尔米塔什博物馆",
          "era": "industrial",
          "unlock": [
            "civic_natural_history"
          ]
        },
        {
          "name": "莫斯科大剧院",
          "era": "industrial",
          "unlock": [
            "civic_opera_ballet"
          ]
        },
        {
          "name": "鲁尔山谷",
          "era": "industrial",
          "unlock": [
            "tech_industrialization"
          ]
        },
        {
          "name": "埃菲尔铁塔",
          "era": "modern",
          "unlock": [
            "tech_steel"
          ]
        },
        {
          "name": "救世基督像",
          "era": "modern",
          "unlock": [
            "civic_mass_media"
          ]
        },
        {
          "name": "百老汇",
          "era": "modern",
          "unlock": [
            "civic_mass_media"
          ]
        },
        {
          "name": "金门大桥",
          "era": "modern",
          "unlock": [
            "tech_combustion"
          ]
        },
        {
          "name": "悉尼歌剧院",
          "era": "atomic",
          "unlock": [
            "civic_cultural_heritage"
          ]
        },
        {
          "name": "生物圈",
          "era": "atomic",
          "unlock": [
            "tech_synthetic_materials"
          ]
        },
        {
          "name": "阿蒙森-斯科特南极站",
          "era": "atomic",
          "unlock": [
            "civic_rapid_deployment"
          ]
        },
        {
          "name": "马拉卡纳体育场",
          "era": "atomic",
          "unlock": [
            "civic_professional_sports"
          ]
        },
        {
          "name": "地面激光站",
          "era": "future",
          "unlock": [
            "tech_offworld_mission"
          ]
        },
        {
          "name": "拉格朗日激光站",
          "era": "future",
          "unlock": [
            "tech_offworld_mission"
          ]
        },
        {
          "name": "碳捕集",
          "era": "future",
          "unlock": [
            "civic_global_warming_mitigation"
          ]
        },
        {
          "name": "系外行星探索",
          "era": "future",
          "unlock": [
            "tech_smart_materials"
          ]
        }
      ],
      "description": true,
      "effects": {
        "grades": {
          "小": 1,
          "中": 2,
          "大": 4
        },
        "budget": 4,
        "max": 3,
        "cap": 6,
        "unit": 5,
        "terms": [
          {
            "name": "科研",
            "scope": "civil",
            "desc": "每轮的研究产出"
          },
          {
            "name": "生产力",
            "scope": "civil",
            "desc": "造物与建造的进度"
          },
          {
            "name": "文化",
            "scope": "civil",
            "desc": "市政研究的进度与思想的辐射"
          },
          {
            "name": "信仰",
            "scope": "civil",
            "desc": "宗教与共同体"
          },
          {
            "name": "经济指数",
            "scope": "civil",
            "desc": "通商、产业与财政的景气"
          },
          {
            "name": "食物",
            "scope": "civil",
            "desc": "每轮的产出"
          },
          {
            "name": "人口增长",
            "scope": "civil",
            "desc": "人口增速"
          },
          {
            "name": "能量",
            "scope": "stars",
            "desc": "星海每轮的产出"
          },
          {
            "name": "矿物",
            "scope": "stars",
            "desc": "星海每轮的产出"
          },
          {
            "name": "合金",
            "scope": "stars",
            "desc": "舰队与巨构的原料"
          },
          {
            "name": "研究",
            "scope": "stars",
            "desc": "物理、社会、工程三大领域的研究产出"
          },
          {
            "name": "凝聚力",
            "scope": "stars",
            "desc": "向心力"
          }
        ]
      }
    },
    {
      "id": "festival",
      "name": "节日",
      "adopt": "编入本局",
      "focus": "时日、来历与习俗",
      "brief": "这个文明的一个节日。写清它在什么时候、为什么有、这天人们做什么，场地上的几处可以顺手挑一挑；编入本局之后，叙事照它写过节的日子。",
      "blueprint": {
        "image": "festival",
        "points": {
          "place": [
            78.8,
            49.1
          ],
          "season": [
            27,
            29.5
          ],
          "event": [
            64.8,
            67
          ],
          "decor": [
            76.8,
            31.1
          ],
          "crowd": [
            20.6,
            48.4
          ],
          "offering": [
            57.7,
            42.5
          ]
        },
        "sides": {
          "place": "left",
          "event": "right",
          "crowd": "left",
          "offering": "left",
          "decor": "top",
          "season": "right"
        }
      },
      "slots": [
        {
          "id": "place",
          "name": "场所",
          "optional": true,
          "note": "在什么地方办",
          "styles": [
            {
              "id": "place_clearing",
              "name": "村中空地",
              "summary": "寨子中央踩得结实的空地。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "place_shrine",
              "name": "神庙前",
              "summary": "神庙前的广场，香火与人群在一起。",
              "era": "settled",
              "requires": [
                "civic_mysticism"
              ]
            },
            {
              "id": "place_riverbank",
              "name": "河岸",
              "summary": "开阔的河岸，水边点灯。",
              "era": "settled",
              "requires": [
                "tech_sailing"
              ]
            },
            {
              "id": "place_snowfield",
              "name": "雪原",
              "summary": "雪原上踩出的场子，火与雪相映。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "place_square",
              "name": "城门广场",
              "summary": "城里的广场，四面都是楼。",
              "era": "industrial",
              "requires": [
                "civic_urbanization"
              ]
            },
            {
              "id": "place_starport",
              "name": "星港平台",
              "summary": "星港的平台上，头顶是船。",
              "era": "future",
              "requires": [
                "tech_offworld_mission"
              ]
            }
          ]
        },
        {
          "id": "season",
          "name": "时令",
          "optional": true,
          "note": "大约在什么时候",
          "styles": [
            {
              "id": "season_blossom",
              "name": "春樱",
              "summary": "花落成雨的时节。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "season_stars",
              "name": "夏夜星",
              "summary": "星河最亮的那一夜。",
              "era": "settled",
              "requires": [
                "tech_astrology"
              ]
            },
            {
              "id": "season_leaves",
              "name": "秋叶",
              "summary": "层林尽染的时节。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "season_snow",
              "name": "冬雪",
              "summary": "长夜与初雪。",
              "era": "settled",
              "requires": []
            }
          ]
        },
        {
          "id": "event",
          "name": "主活动",
          "optional": true,
          "note": "这天最要紧的那件事",
          "styles": [
            {
              "id": "event_bonfire",
              "name": "篝火",
              "summary": "当空燃起一堆大火，人围着它转。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "event_feast",
              "name": "长桌宴",
              "summary": "长桌摆到街尾，谁都能坐下吃。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "event_altar",
              "name": "祭台",
              "summary": "献祭与祝祷在台上轮番进行。",
              "era": "settled",
              "requires": [
                "civic_mysticism"
              ]
            },
            {
              "id": "event_lanterns",
              "name": "放河灯",
              "summary": "万盏灯顺水漂走。",
              "era": "settled",
              "requires": [
                "tech_sailing"
              ]
            },
            {
              "id": "event_parade",
              "name": "游行花车",
              "summary": "装点过的车在街上走一整天。",
              "era": "settled",
              "requires": [
                "tech_the_wheel"
              ]
            },
            {
              "id": "event_dance",
              "name": "舞龙舞狮",
              "summary": "长龙与狮子里外翻腾。",
              "era": "classical",
              "requires": [
                "civic_games_recreation"
              ]
            },
            {
              "id": "event_race",
              "name": "龙舟竞渡",
              "summary": "船桨齐落，岸上喊成一片。",
              "era": "classical",
              "requires": [
                "tech_shipbuilding"
              ]
            },
            {
              "id": "event_fireworks",
              "name": "烟花",
              "summary": "火药升上夜空开花。",
              "era": "renaissance",
              "requires": [
                "tech_gunpowder"
              ]
            }
          ]
        },
        {
          "id": "decor",
          "name": "装饰主件",
          "optional": true,
          "note": "场地上最显眼的装点",
          "styles": [
            {
              "id": "decor_canopy",
              "name": "彩棚",
              "summary": "布幔与彩绳搭起的棚子。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "decor_totem",
              "name": "图腾柱",
              "summary": "刻满祖灵的柱子立在场地中央。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "decor_screens",
              "name": "屏风影壁",
              "summary": "屏风与影壁隔出内外。",
              "era": "settled",
              "requires": [
                "civic_code_of_laws"
              ]
            },
            {
              "id": "decor_gates",
              "name": "灯门",
              "summary": "一道道扎起的灯门，走过去算一年。",
              "era": "settled",
              "requires": [
                "tech_astrology"
              ]
            },
            {
              "id": "decor_arch",
              "name": "花拱",
              "summary": "花与藤扎成的拱门。",
              "era": "classical",
              "requires": [
                "civic_drama_poetry"
              ]
            }
          ]
        },
        {
          "id": "crowd",
          "name": "人群",
          "optional": true,
          "note": "来的人怎么聚在一起",
          "styles": [
            {
              "id": "crowd_far",
              "name": "远处的人影",
              "summary": "来的人站得远远的，看客多过参与者。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "crowd_ring",
              "name": "围坐的人影",
              "summary": "一圈圈围坐，老人在里、孩子在外。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "crowd_dancers",
              "name": "起舞的人影",
              "summary": "人人都下场跳。",
              "era": "classical",
              "requires": [
                "civic_drama_poetry"
              ]
            }
          ]
        },
        {
          "id": "offering",
          "name": "供品",
          "optional": true,
          "note": "摆在最前面的东西",
          "styles": [
            {
              "id": "offering_table",
              "name": "供桌",
              "summary": "一张摆满的供桌。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "offering_jars",
              "name": "酒坛食堆",
              "summary": "酒坛排开，吃食堆成小山。",
              "era": "settled",
              "requires": []
            },
            {
              "id": "offering_incense",
              "name": "香炉青烟",
              "summary": "香炉里的青烟不断。",
              "era": "settled",
              "requires": [
                "civic_mysticism"
              ]
            }
          ]
        }
      ],
      "channels": [
        {
          "id": "light",
          "name": "灯火"
        },
        {
          "id": "cloth",
          "name": "布帛"
        },
        {
          "id": "accent",
          "name": "点缀"
        }
      ],
      "colors": {
        "light": [
          "灯笼红",
          "暖黄",
          "青白",
          "烛光"
        ],
        "cloth": [
          "朱红",
          "靛蓝",
          "明黄",
          "桃粉",
          "素白",
          "藕紫"
        ],
        "accent": [
          "金",
          "银白",
          "翠绿"
        ]
      },
      "text": [
        {
          "id": "date",
          "name": "时日",
          "max": 24,
          "note": "哪一天、大约在什么时候"
        },
        {
          "id": "origin",
          "name": "来历",
          "max": 120,
          "note": "为什么有这个节"
        },
        {
          "id": "rites",
          "name": "习俗",
          "max": 120,
          "required": true,
          "note": "这天人们做什么、吃什么、忌什么"
        }
      ],
      "subjects": [],
      "description": false,
      "effects": null
    },
    {
      "id": "megastructure",
      "name": "巨构",
      "adopt": "编入本局",
      "focus": "整体描述与加成",
      "brief": "一件星际时代的巨构工程。写清它整体是什么样子、对文明有什么加成，形制上的几处可以顺手挑一挑。题目可以取自已知的巨构，也可以自拟；编入本局之后，叙事照它写它悬在那里做什么，加成并进这一局的文明修正。",
      "blueprint": {
        "image": "megastructure",
        "points": {
          "structure": [
            83.6,
            25.7
          ],
          "truss": [
            34.5,
            41.7
          ],
          "habitat": [
            19.8,
            73.6
          ],
          "array": [
            87,
            49
          ],
          "halo": [
            64,
            73
          ],
          "backdrop": [
            15,
            27
          ]
        },
        "sides": {
          "structure": "right",
          "truss": "left",
          "habitat": "left",
          "array": "left",
          "halo": "right",
          "backdrop": "right"
        }
      },
      "slots": [
        {
          "id": "structure",
          "name": "构架",
          "optional": true,
          "note": "整体的骨架子",
          "styles": [
            {
              "id": "structure_ring",
              "name": "环带",
              "summary": "一圈巨大的环带。",
              "era": "interstellar",
              "requires": [
                "mega_engineering"
              ]
            },
            {
              "id": "structure_sphere",
              "name": "球壳",
              "summary": "包住整颗恒星的球壳。",
              "era": "interstellar",
              "requires": [
                "dyson_sphere"
              ]
            },
            {
              "id": "structure_spoke",
              "name": "辐条轮",
              "summary": "轮毂与辐条撑起的巨环。",
              "era": "interstellar",
              "requires": [
                "ring_world"
              ]
            },
            {
              "id": "structure_spindle",
              "name": "轴塔",
              "summary": "沿着一根长轴生长的塔。",
              "era": "interstellar",
              "requires": [
                "mega_shipyard"
              ]
            },
            {
              "id": "structure_cluster",
              "name": "枢纽",
              "summary": "聚成一团的多个舱体。",
              "era": "interstellar",
              "requires": [
                "science_nexus"
              ]
            }
          ]
        },
        {
          "id": "truss",
          "name": "桁架",
          "optional": true,
          "note": "撑开整体的结构",
          "styles": [
            {
              "id": "truss_radiant",
              "name": "放射桁架",
              "summary": "从中心向四面放射的桁架。",
              "era": "interstellar",
              "requires": [
                "mega_engineering"
              ]
            },
            {
              "id": "truss_spiral",
              "name": "螺旋臂",
              "summary": "绕着主体盘旋的臂。",
              "era": "interstellar",
              "requires": [
                "strategic_coordination"
              ]
            },
            {
              "id": "truss_dock",
              "name": "对接塔",
              "summary": "伸出老远的对接塔。",
              "era": "interstellar",
              "requires": [
                "mega_shipyard"
              ]
            },
            {
              "id": "truss_lattice",
              "name": "格构框",
              "summary": "方格形的框架罩在外围。",
              "era": "interstellar",
              "requires": [
                "matter_decompressor"
              ]
            }
          ]
        },
        {
          "id": "habitat",
          "name": "舱段",
          "optional": true,
          "note": "人住在哪儿",
          "styles": [
            {
              "id": "habitat_cells",
              "name": "密布舱格",
              "summary": "一眼望不到头的舱格。",
              "era": "interstellar",
              "requires": [
                "habitat_1"
              ]
            },
            {
              "id": "habitat_bands",
              "name": "条带居住环",
              "summary": "一条条并排的居住环。",
              "era": "interstellar",
              "requires": [
                "orbital_ring_tier_1"
              ]
            },
            {
              "id": "habitat_bubbles",
              "name": "生态泡",
              "summary": "一个个封着生态的球泡。",
              "era": "interstellar",
              "requires": [
                "ring_world"
              ]
            },
            {
              "id": "habitat_towers",
              "name": "塔林",
              "summary": "从环面上长出的塔林。",
              "era": "interstellar",
              "requires": [
                "interstellar_assembly"
              ]
            }
          ]
        },
        {
          "id": "array",
          "name": "阵列",
          "optional": true,
          "note": "对外伸出去的东西",
          "styles": [
            {
              "id": "array_radiator",
              "name": "散热翼",
              "summary": "两面摊开的巨大散热翼。",
              "era": "interstellar",
              "requires": [
                "mega_engineering"
              ]
            },
            {
              "id": "array_solar",
              "name": "太阳能板阵",
              "summary": "层层叠叠的集能板。",
              "era": "interstellar",
              "requires": [
                "dyson_swarm"
              ]
            },
            {
              "id": "array_dish",
              "name": "传感器阵",
              "summary": "一排对准深空的碟形天线。",
              "era": "interstellar",
              "requires": [
                "sentry_array"
              ]
            },
            {
              "id": "array_gun",
              "name": "炮阵列",
              "summary": "沿着环身排开的炮口。",
              "era": "interstellar",
              "requires": [
                "dyson_gun"
              ]
            }
          ]
        },
        {
          "id": "halo",
          "name": "光环",
          "optional": true,
          "note": "远远就能看见的那圈光",
          "styles": [
            {
              "id": "halo_energy",
              "name": "能量环",
              "summary": "环绕整体的能量光环。",
              "era": "interstellar",
              "requires": [
                "dyson_sphere"
              ]
            },
            {
              "id": "halo_bands",
              "name": "光带",
              "summary": "流动的彩色光带。",
              "era": "interstellar",
              "requires": [
                "mega_art"
              ]
            },
            {
              "id": "halo_particles",
              "name": "粒子流",
              "summary": "绕行的粒子流泛着微光。",
              "era": "interstellar",
              "requires": [
                "matter_decompressor"
              ]
            }
          ]
        },
        {
          "id": "backdrop",
          "name": "背景",
          "optional": true,
          "note": "它悬在什么前面",
          "styles": [
            {
              "id": "backdrop_stars",
              "name": "深空星野",
              "summary": "背后是稀疏的星。",
              "era": "interstellar",
              "requires": []
            },
            {
              "id": "backdrop_sun",
              "name": "恒星",
              "summary": "背后是一颗燃烧的恒星。",
              "era": "interstellar",
              "requires": []
            },
            {
              "id": "backdrop_planet",
              "name": "行星",
              "summary": "悬在一颗行星的轨道上。",
              "era": "interstellar",
              "requires": []
            },
            {
              "id": "backdrop_nebula",
              "name": "星云",
              "summary": "背后是一片发光的星云。",
              "era": "interstellar",
              "requires": []
            }
          ]
        }
      ],
      "channels": [
        {
          "id": "structure",
          "name": "构架"
        },
        {
          "id": "light",
          "name": "灯窗"
        },
        {
          "id": "energy",
          "name": "能量"
        }
      ],
      "colors": {
        "structure": [
          "钢青",
          "钛白",
          "暗灰",
          "鎏金",
          "古铜",
          "墨黑"
        ],
        "light": [
          "冷白",
          "暖橙",
          "青蓝",
          "翠绿",
          "玫红"
        ],
        "energy": [
          "等离子青",
          "炽白",
          "金黄",
          "紫辉",
          "翠绿"
        ]
      },
      "text": [
        {
          "id": "purpose",
          "name": "用途",
          "max": 120,
          "note": "它是做什么用的、里面是什么样子"
        }
      ],
      "subjects": [
        {
          "name": "L-星门",
          "era": "interstellar",
          "unlock": [
            "lgate_activation"
          ]
        },
        {
          "name": "S.U.C.C.",
          "era": "interstellar",
          "unlock": [
            "succ"
          ]
        },
        {
          "name": "世界树之兰",
          "era": "interstellar",
          "unlock": [
            "yggdrasil_orchid"
          ]
        },
        {
          "name": "中子锻炉尼德威阿尔",
          "era": "interstellar",
          "unlock": [
            "nidavellir_hyperforge"
          ]
        },
        {
          "name": "以太相引擎",
          "era": "interstellar",
          "unlock": []
        },
        {
          "name": "千兆零素锻造厂",
          "era": "interstellar",
          "unlock": [
            "neutronium_gigaforge"
          ]
        },
        {
          "name": "博物天枢",
          "era": "interstellar",
          "unlock": [
            "galactic_archivism"
          ]
        },
        {
          "name": "哨兵阵列",
          "era": "interstellar",
          "unlock": [
            "mega_engineering",
            "sentry_array"
          ]
        },
        {
          "name": "噬天巨兽卵",
          "era": "interstellar",
          "unlock": []
        },
        {
          "name": "噬天巨兽蛹",
          "era": "interstellar",
          "unlock": []
        },
        {
          "name": "坠星天矛",
          "era": "interstellar",
          "unlock": [
            "stellar_spear"
          ]
        },
        {
          "name": "大型轨道站",
          "era": "interstellar",
          "unlock": []
        },
        {
          "name": "天枢圣盾",
          "era": "interstellar",
          "unlock": [
            "system_aegis"
          ]
        },
        {
          "name": "套娃脑",
          "era": "interstellar",
          "unlock": [
            "matrioshka_brain"
          ]
        },
        {
          "name": "套娃脑现实模拟器",
          "era": "interstellar",
          "unlock": []
        },
        {
          "name": "小型轨道站",
          "era": "interstellar",
          "unlock": []
        },
        {
          "name": "居住站中心复合体",
          "era": "interstellar",
          "unlock": [
            "habitat_1"
          ]
        },
        {
          "name": "巨型船坞",
          "era": "interstellar",
          "unlock": [
            "mega_engineering",
            "mega_shipyard"
          ]
        },
        {
          "name": "巨型艺术设施",
          "era": "interstellar",
          "unlock": [
            "mega_engineering",
            "mega_art"
          ]
        },
        {
          "name": "战略指挥中心",
          "era": "interstellar",
          "unlock": [
            "mega_engineering",
            "strategic_coordination"
          ]
        },
        {
          "name": "戴森云",
          "era": "interstellar",
          "unlock": [
            "dyson_swarm"
          ]
        },
        {
          "name": "戴森球",
          "era": "interstellar",
          "unlock": [
            "mega_engineering",
            "dyson_sphere"
          ]
        },
        {
          "name": "方舟（军事）",
          "era": "interstellar",
          "unlock": [
            "arkship_construction",
            "military_arkship",
            "arkship_tier_2",
            "arkship_tier_3"
          ]
        },
        {
          "name": "方舟（民用）",
          "era": "interstellar",
          "unlock": [
            "arkship_construction",
            "civilian_arkship",
            "arkship_tier_2",
            "arkship_tier_3"
          ]
        },
        {
          "name": "方舟（科研）",
          "era": "interstellar",
          "unlock": [
            "arkship_construction",
            "science_arkship",
            "arkship_tier_2",
            "arkship_tier_3"
          ]
        },
        {
          "name": "星环基地",
          "era": "interstellar",
          "unlock": [
            "orbital_ring_tier_1",
            "starbase_4",
            "starbase_5"
          ]
        },
        {
          "name": "星系熔炉",
          "era": "interstellar",
          "unlock": []
        },
        {
          "name": "星门",
          "era": "interstellar",
          "unlock": [
            "gateway_activation",
            "gateway_construction"
          ]
        },
        {
          "name": "星际大炮",
          "era": "interstellar",
          "unlock": [
            "dyson_gun",
            "mega_engineering"
          ]
        },
        {
          "name": "星际集会",
          "era": "interstellar",
          "unlock": [
            "mega_engineering",
            "interstellar_assembly"
          ]
        },
        {
          "name": "桦世界",
          "era": "interstellar",
          "unlock": [
            "birch_world"
          ]
        },
        {
          "name": "深空擎天堡",
          "era": "interstellar",
          "unlock": [
            "deep_space_citadel"
          ]
        },
        {
          "name": "熵导管",
          "era": "interstellar",
          "unlock": []
        },
        {
          "name": "物质解压器",
          "era": "interstellar",
          "unlock": [
            "mega_engineering",
            "matter_decompressor"
          ]
        },
        {
          "name": "环形世界",
          "era": "interstellar",
          "unlock": [
            "mega_engineering",
            "ring_world"
          ]
        },
        {
          "name": "电弧熔炉",
          "era": "interstellar",
          "unlock": [
            "orbital_arc_furnace"
          ]
        },
        {
          "name": "科学枢纽",
          "era": "interstellar",
          "unlock": [
            "mega_engineering",
            "science_nexus"
          ]
        },
        {
          "name": "突触凝练机",
          "era": "interstellar",
          "unlock": [
            "cosmogenesis_world"
          ]
        },
        {
          "name": "类星天陨",
          "era": "interstellar",
          "unlock": [
            "quasi_stellar_obliterator"
          ]
        },
        {
          "name": "葛洛亦克枢纽",
          "era": "interstellar",
          "unlock": [
            "science_nexus"
          ]
        },
        {
          "name": "虚境封印",
          "era": "interstellar",
          "unlock": [
            "psionic_suppression"
          ]
        },
        {
          "name": "视界刺针",
          "era": "interstellar",
          "unlock": [
            "cosmogenesis_crisis_5"
          ]
        },
        {
          "name": "赤道船坞",
          "era": "interstellar",
          "unlock": [
            "equatorial_shipyard"
          ]
        },
        {
          "name": "超空间中继器",
          "era": "interstellar",
          "unlock": [
            "hyper_drive_2",
            "hyper_relays"
          ]
        },
        {
          "name": "超结构装配厂",
          "era": "interstellar",
          "unlock": [
            "hyperstructural_assembly_yard"
          ]
        },
        {
          "name": "轨道人工生态系统",
          "era": "interstellar",
          "unlock": []
        },
        {
          "name": "遗弃方舟",
          "era": "interstellar",
          "unlock": []
        },
        {
          "name": "量子弹弓",
          "era": "interstellar",
          "unlock": [
            "quantum_catapult",
            "mega_engineering"
          ]
        },
        {
          "name": "驿站",
          "era": "interstellar",
          "unlock": [
            "waystation_1",
            "waystation_2",
            "waystation_3"
          ]
        }
      ],
      "description": true,
      "effects": {
        "grades": {
          "小": 1,
          "中": 2,
          "大": 4
        },
        "budget": 8,
        "max": 4,
        "cap": 3,
        "unit": 5,
        "terms": [
          {
            "name": "科研",
            "scope": "civil",
            "desc": "每轮的研究产出"
          },
          {
            "name": "生产力",
            "scope": "civil",
            "desc": "造物与建造的进度"
          },
          {
            "name": "文化",
            "scope": "civil",
            "desc": "市政研究的进度与思想的辐射"
          },
          {
            "name": "信仰",
            "scope": "civil",
            "desc": "宗教与共同体"
          },
          {
            "name": "经济指数",
            "scope": "civil",
            "desc": "通商、产业与财政的景气"
          },
          {
            "name": "食物",
            "scope": "civil",
            "desc": "每轮的产出"
          },
          {
            "name": "人口增长",
            "scope": "civil",
            "desc": "人口增速"
          },
          {
            "name": "能量",
            "scope": "stars",
            "desc": "星海每轮的产出"
          },
          {
            "name": "矿物",
            "scope": "stars",
            "desc": "星海每轮的产出"
          },
          {
            "name": "合金",
            "scope": "stars",
            "desc": "舰队与巨构的原料"
          },
          {
            "name": "研究",
            "scope": "stars",
            "desc": "物理、社会、工程三大领域的研究产出"
          },
          {
            "name": "凝聚力",
            "scope": "stars",
            "desc": "向心力"
          }
        ]
      }
    },
    {
      "id": "ship",
      "name": "舰船",
      "adopt": "服役",
      "focus": "自由度与组合度",
      "brief": "一型军舰：挑舰体，给五个系统配舰装。",
      "equipment": true,
      "blueprint": null,
      "slots": [],
      "channels": [],
      "colors": {},
      "palettes": [],
      "text": [],
      "subjects": [],
      "description": false,
      "effects": null
    }
  ],
  "build": "619ec0de009c"
};
