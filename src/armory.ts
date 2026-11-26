type PowerEffect =
  | "burn"
  | "guard"
  | "summon"
  | "burst"
  | "heal"
  | "mana"
  | "stamina"
  | "sunder"
  | "drain"
  | "ward";
export interface Power {
  name: string;
  effect: PowerEffect;
  amount: number;
  detail: string;
}
const schools: [PowerEffect, string, string[]][] = [
  [
    "burn",
    "turns of burning",
    [
      "Ember lance",
      "Cinder comet",
      "Phoenix wake",
      "Ashen halo",
      "Sunspike",
      "Furnace breath",
      "Scarlet pyre",
      "Magma thread",
      "Torch serpent",
      "Solar brand",
    ],
  ],
  [
    "guard",
    "damage blocked",
    [
      "Frost bind",
      "Iron skin",
      "Crystal rampart",
      "Prism shell",
      "Mirror veil",
      "Stone cocoon",
      "Tidal wall",
      "Glacier ribs",
      "Gravity mantle",
      "Obsidian aegis",
    ],
  ],
  [
    "summon",
    "turns of companion damage",
    [
      "Spirit wolf",
      "Paper crane",
      "Astral lynx",
      "Storm rook",
      "Lantern fox",
      "Grove colossus",
      "Cloud serpent",
      "Echo stag",
      "Shadow moth",
      "Pearl leviathan",
    ],
  ],
  [
    "burst",
    "bonus damage",
    [
      "Thunderclap",
      "Gravity shear",
      "Meteor palm",
      "Glass nova",
      "Horizon cut",
      "Vacuum fang",
      "Tectonic pulse",
      "Starfall",
      "Pressure bloom",
      "Sonic needle",
    ],
  ],
  [
    "heal",
    "health restored",
    [
      "Life siphon",
      "Lotus touch",
      "Spring tide",
      "Verdant echo",
      "Soul stitch",
      "Silver renewal",
      "Healing rain",
      "Amber pulse",
      "Dawn chorus",
      "Heart lantern",
    ],
  ],
  [
    "mana",
    "mana restored",
    [
      "Moonwell",
      "Dream harvest",
      "Wellspring",
      "Memory pearl",
      "Aether current",
      "Night distillery",
      "Arcane reflux",
      "Astral conduit",
      "Spirit reservoir",
      "Leyline tap",
    ],
  ],
  [
    "stamina",
    "stamina restored",
    [
      "Second wind",
      "Lightning step",
      "Quickening",
      "Momentum shift",
      "Flash stride",
      "River gait",
      "Comet sprint",
      "Wind rider",
      "Sparrow dash",
      "Thunder foot",
    ],
  ],
  [
    "sunder",
    "bonus damage against guardians",
    [
      "Titan breaker",
      "Fault reader",
      "Crown shatter",
      "Mountain split",
      "Colossus mark",
      "Iron eclipse",
      "Pillar fracture",
      "Throne piercer",
      "Giantfall",
      "Siege chorus",
    ],
  ],
  [
    "drain",
    "damage and healing on low health",
    [
      "Sanguine thread",
      "Ghost hunger",
      "Night blossom",
      "Crimson mirror",
      "Hollow flame",
      "Red moon",
      "Wraith kiss",
      "Blood orchid",
      "Soul tether",
      "Twilight feast",
    ],
  ],
  [
    "ward",
    "guard and stamina restored",
    [
      "Anchor stance",
      "Bastion step",
      "Stone breath",
      "Cedar ward",
      "Jade fortress",
      "Quartz weave",
      "Mist armor",
      "Bronze bulwark",
      "Earth hymn",
      "Reed barrier",
    ],
  ],
];
export const powerList: Power[] = schools.flatMap(([effect, unit, names]) =>
  names.map((name, i) => {
    const amount =
      name === "Iron skin"
        ? 12
        : name === "Frost bind"
          ? 8
          : name === "Life siphon"
            ? 5
            : name === "Thunderclap"
              ? 4
              : ["burn", "summon"].includes(effect)
                ? 3 + (i % 2)
                : 3 + (i % 4);
    return { name, effect, amount, detail: amount + " " + unit + "." };
  }),
);
export const powerByName = new Map(powerList.map((p) => [p.name, p]));
type WeaponStat = "attack" | "magic" | "critical" | "dodge" | "armor";
const families: [WeaponStat, string[]][] = [
  [
    "attack",
    [
      "Iron glaive",
      "Partisan",
      "War scythe",
      "Boar spear",
      "Trident",
      "Guisarme",
      "Billhook",
      "Ranseur",
      "Pike",
      "Halberd",
    ],
  ],
  [
    "attack",
    [
      "Claymore",
      "Greatsword",
      "Battle axe",
      "Maul",
      "War hammer",
      "Flanged mace",
      "Morning star",
      "Poleaxe",
      "Longsword",
      "Falchion",
    ],
  ],
  [
    "critical",
    [
      "Moonblade",
      "Rapier",
      "Estoc",
      "Stiletto",
      "Kris",
      "Katar",
      "Tanto",
      "Sai",
      "Parrying dagger",
      "Kukri",
    ],
  ],
  [
    "critical",
    [
      "Meteor chain",
      "Rope dart",
      "Chain sickle",
      "Chakram",
      "Hook sword",
      "Twin sabers",
      "Claw gauntlets",
      "Needle fan",
      "Crescent knife",
      "Whip sword",
    ],
  ],
  [
    "dodge",
    [
      "Ash bow",
      "Recurve bow",
      "Longbow",
      "Flatbow",
      "Horn bow",
      "Sling",
      "Throwing spear",
      "Blowpipe",
      "Boomerang",
      "Wrist crossbow",
    ],
  ],
  [
    "dodge",
    [
      "Quarterstaff",
      "Tonfa",
      "Threefold staff",
      "Bamboo blade",
      "Steel fan",
      "Ribbon blade",
      "River oar",
      "Shepherd crook",
      "Wicker flail",
      "Dueling cane",
    ],
  ],
  [
    "magic",
    [
      "Star wand",
      "Moon scepter",
      "Rune chalk",
      "Oracle bell",
      "Prism orb",
      "Spellbook",
      "Crystal rod",
      "Dreamcatcher",
      "Spirit lantern",
      "Hex needle",
    ],
  ],
  [
    "magic",
    [
      "Ember censer",
      "Thunder drum",
      "Glass flute",
      "Echo harp",
      "Sun mirror",
      "Astral compass",
      "Tide conch",
      "Seal brush",
      "Bone whistle",
      "Storm tuning fork",
    ],
  ],
  [
    "armor",
    [
      "Tower shield",
      "Buckler",
      "Kite shield",
      "Pavise",
      "Spiked targe",
      "Iron knuckles",
      "Stone gauntlet",
      "Guardian fork",
      "Shield lance",
      "Shell mallet",
    ],
  ],
  [
    "attack",
    [
      "Harpoon",
      "Anchor axe",
      "Siege pick",
      "Cavalry saber",
      "Breaching ram",
      "Stone club",
      "Antler fork",
      "Dwarven mattock",
      "Talon cleaver",
      "Obsidian saw",
    ],
  ],
];
export const weapons = families.flatMap(([stat, names]) =>
  names.map((name, i) => ({
    name,
    stat,
    bonus: stat === "critical" || name === "Ash bow" ? 1 : 2 + (i % 2),
  })),
);
export const weaponByName = new Map(weapons.map((w) => [w.name, w]));
