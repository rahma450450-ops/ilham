// Fungsi kecil + klasifikasi blok
export const D2R = Math.PI / 180;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const norm360 = (a) => ((a % 360) + 360) % 360;
export const wrap = (a) => { a = norm360(a); return a > 180 ? a - 360 : a; };
/** arah hadap mendatar dari yaw Minecraft */
export const fwd = (yaw) => ({ x: -Math.sin(yaw * D2R), z: Math.cos(yaw * D2R) });
/** arah kiri dari yaw */
export const left = (yaw) => ({ x: Math.cos(yaw * D2R), z: Math.sin(yaw * D2R) });
export const yawOf = (dx, dz) => norm360(Math.atan2(-dx, dz) / D2R);

const PASS = /(^|:|_)(air|water|lava|flowing_water|flowing_lava|fire|soul_fire|snow_layer|vine|vines|web|sapling|torch|rail|tripwire|trip_wire|roots|sprouts|fungus|carpet|button|lever|ladder|wheat|carrots|potatoes|beetroot|reeds|bush|flower|tulip|orchid|allium|bluet|daisy|cornflower|lily_of_the_valley|dandelion|poppy|fern|short_grass|tallgrass|tall_grass|seagrass|kelp|lichen|petals|litter|sunflower|lilac|rose_bush|peony|wither_rose|torchflower|propagule|redstone_wire|wildflowers|eyeblossom|golden_rail|waterlily|mushroom|light_block(_\d+)?|structure_void|bubble_column|double_plant|yellow_flower|red_flower|crop|stem|dripleaf_stem|coral|coral_fan|hanging_roots|sugar_cane|frame|sign|dry_grass|firefly_bush)$/;
const UNBREAKABLE = /(bedrock|barrier|command_block|structure_block|jigsaw|end_portal|end_portal_frame|end_gateway|minecraft:portal|:allow|:deny|:border_block|obsidian|reinforced_deepslate|light_block|unknown|moving_block|piston_arm)/;
const CONTAINER = /(chest|shulker_box|barrel|furnace|smoker|hopper|dropper|dispenser|brewing_stand|beacon|spawner|vault|lectern|jukebox|crafter|_shelf|decorated_pot|:bed$|_bed|enchanting_table|anvil|respawn_anchor|lodestone|sign|banner|skull|_head|item_frame|campfire|cauldron|conduit|beehive|bee_nest)/;
// Medan alami: hanya ini yang boleh dipotong mode Jalan / Ratakan, bangunan pemain aman
const NATURAL = /(^|:|_)(dirt|grass|grass_block|podzol|mycelium|farmland|grass_path|dirt_path|rooted_dirt|mud|clay|sand|red_sand|gravel|suspicious_sand|suspicious_gravel|stone|andesite|diorite|granite|deepslate|tuff|calcite|dripstone_block|pointed_dripstone|cobblestone|mossy_cobblestone|sandstone|red_sandstone|terracotta|hardened_clay|stained_hardened_clay|snow|snow_layer|ice|packed_ice|blue_ice|log|wood|leaves|leaves2|log2|ore|moss_block|moss_carpet|azalea|netherrack|nylium|soul_sand|soul_soil|basalt|blackstone|magma|glowstone|end_stone|cactus|bamboo|pumpkin|melon_block|mushroom_block|mushroom_stem|mangrove_roots|muddy_mangrove_roots|dripleaf|sculk|resin_clump|cinnabar|sulfur|raw_[a-z]+_block)$/;
const memo = new Map();
function info(id) {
  let r = memo.get(id);
  if (!r) {
    const pass = PASS.test(id);
    const terr = /^minecraft:(white|orange|magenta|light_blue|yellow|lime|pink|gray|light_gray|cyan|purple|blue|brown|green|red|black)_glazed_terracotta$/.test(id);
    r = {
      pass, locked: UNBREAKABLE.test(id) && !pass, container: CONTAINER.test(id),
      natural: pass || (NATURAL.test(id) && !terr && !/smooth_|polished_|chiseled_|cut_|_bricks?$|stripped_/.test(id)),
      road: id.startsWith("ilham:asphalt"), slab: /slab$/.test(id) && !/double/.test(id),
    };
    memo.set(id, r);
  }
  return r;
}
export const isPass = (id) => info(id).pass;
export const isLocked = (id) => info(id).locked;
export const isContainer = (id) => info(id).container;
export const isNatural = (id) => info(id).natural;
export const isRoad = (id) => info(id).road;
export const isSlab = (id) => info(id).slab;
export const isLiquid = (id) => /water|lava/.test(id);

const COLORS = [
  [/grass|dirt|podzol|farmland|mud|root|path|mycelium/, [0.42, 0.30, 0.19]], [/red_sand|terracotta|clay_/, [0.68, 0.38, 0.2]], [/sand|end_stone/, [0.84, 0.77, 0.56]],
  [/snow|ice|calcite|quartz/, [0.92, 0.94, 0.97]], [/log|wood|plank|leaves/, [0.45, 0.34, 0.2]], [/nether|crimson/, [0.4, 0.14, 0.14]], [/deepslate|basalt|black|asphalt|coal/, [0.26, 0.26, 0.28]], [/clay/, [0.6, 0.63, 0.68]],
];
export function dustColor(id) { for (const [r, c] of COLORS) if (r.test(id)) return c; return [0.52, 0.51, 0.5]; }
