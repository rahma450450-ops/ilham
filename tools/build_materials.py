#!/usr/bin/env python3
"""Bangun pustaka material dunia dari Poly Haven (CC0).
Keluaran per material: assets/mat/NN_a.webp (albedo + AO) dan NN_n.webp (R,G = normal, B = roughness).
Pakai: python tools/build_materials.py <folder-cache>"""
import json, os, sys, urllib.request, concurrent.futures as cf
import numpy as np
from PIL import Image
BASE = 'https://huggingface.co/datasets/hanshuo123i/polyhaven-textures-1k/resolve/main/'
# (kunci game, id Poly Haven, ukuran ubin dalam meter)
MATS = [
 ('asphalt', 'asphalt_02', 5.0), ('asphalt2', 'clean_asphalt', 4.0), ('pavers', 'concrete_pavers', 2.4), ('concrete', 'concrete_wall_007', 3.0),
 ('concreteDirty', 'concrete_wall_006', 3.2), ('plaster', 'painted_plaster_wall', 2.6), ('plasterMold', 'concrete_wall_003', 3.4), ('plasterBroken', 'damaged_plaster', 3.0),
 ('brick', 'red_brick_03', 2.0), ('corrugated', 'corrugated_iron', 2.4), ('shutter', 'painted_metal_shutter', 2.4), ('rooftile', 'clay_roof_tiles_03', 2.6),
 ('laminate', 'laminate_floor_02', 2.4), ('parquet', 'herringbone_parquet', 2.0), ('tile', 'interior_tiles', 1.8), ('tileWhite', 'long_white_tiles', 1.4),
 ('marble', 'marble_01', 3.0), ('carpet', 'dirty_carpet', 2.0), ('ceiling', 'ceiling_interior', 2.4), ('concreteFloor', 'concrete_floor_worn_001', 3.0),
 ('grass', 'leafy_grass', 3.0), ('dirt', 'park_dirt', 3.0), ('forest', 'brown_mud_leaves_01', 3.0), ('sand', 'coast_sand_01', 3.0),
 ('rock', 'rock_face_03', 5.0), ('rust', 'rusty_metal_02', 2.0), ('metalPaint', 'blue_metal_plate', 2.2), ('planks', 'brown_planks_03', 2.0),
 ('bark', 'bark_brown_02', 1.6), ('wallpaper', 'decrepit_wallpaper', 2.4), ('veneer', 'oak_veneer_01', 1.6), ('gravel', 'gravel_floor', 2.0),
 ('facadeTile', 'concrete_tile_facade', 3.0), ('linen', 'rough_linen', 0.8),
]
def main(cache, out='assets/mat', size=1024):
    os.makedirs(cache, exist_ok=True); os.makedirs(out, exist_ok=True)
    def dl(p):
        f = os.path.join(cache, p)
        if not os.path.exists(f):
            os.makedirs(os.path.dirname(f), exist_ok=True)
            for _ in range(4):
                try: d = urllib.request.urlopen(BASE + p, timeout=60).read(); break
                except Exception as e: err = e
            else: raise err
            open(f, 'wb').write(d)
        return f
    idx = {x['id']: x for x in map(json.loads, open(dl('material-index.jsonl'), encoding='utf-8'))}
    def one(a):
        k, (key, pid, tile) = a; t = idx[pid]['textures']
        im = lambda n: np.asarray(Image.open(dl(t[n][0])).convert('RGB').resize((size, size), Image.LANCZOS), np.float32) / 255
        alb = im('baseColor'); nor = im('normalOpenGL')
        if 'packedARM' in t: arm = im('packedARM'); ao, ro = arm[..., 0:1], arm[..., 1:2]
        else: ro = im('roughness')[..., :1]; ao = im('ambientOcclusion')[..., :1] if 'ambientOcclusion' in t else np.ones_like(ro)
        alb = alb * (0.35 + 0.65 * ao)
        lin = np.where(alb <= .04045, alb / 12.92, ((alb + .055) / 1.055) ** 2.4)
        n = np.concatenate([nor[..., :2], ro], -1)
        Image.fromarray((alb * 255 + .5).clip(0, 255).astype(np.uint8)).save(f'{out}/{k:02d}_a.webp', quality=80, method=6)
        Image.fromarray((n * 255 + .5).clip(0, 255).astype(np.uint8)).save(f'{out}/{k:02d}_n.webp', quality=84, method=6)
        return dict(key=key, src=pid, tile=tile, avg=[round(float(v), 4) for v in lin.reshape(-1, 3).mean(0)], rough=round(float(ro.mean()), 3))
    with cf.ThreadPoolExecutor(4) as ex: r = list(ex.map(one, enumerate(MATS)))
    json.dump(r, open(f'{out}/mats.json', 'w'), indent=0)
    tot = sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)); print(len(r), 'material', round(tot / 1e6, 1), 'MB')
if __name__ == '__main__': main(sys.argv[1])
