"""
"Cutaway": the phone of the FinTrack case. It opens into four layers (screen, logic, API,
data) and closes again. Frames 1-125 are a thick closed slab opening up; the page only plays
150 (apart) to 200 (closed phone), see src/components/scene/timeline.ts.

  blender -b -P scripts/blender/cutaway.py -- --glb public/models/cutaway.glb
  blender -b -P scripts/blender/cutaway.py -- --stills out/ [--frames 1,140,240] [--samples 64]

Blender axes: X width, Z height, -Y towards the viewer (glTF turns that into +Z).
Each layer is an empty (Layer_*) that carries the animation; meshes hang below it, joined by
material, so the page can light every layer on its own (material "Accent").
"""
import math
import random
import sys

import bpy
import bmesh
from mathutils import Vector

W, H, R = 1.5, 3.16, 0.21  # phone footprint and corner radius
T = 0.2  # thickness of one layer
LAYERS = ["Screen", "Logic", "Api", "Data"]  # front to back
# frame -> distance between layer centres, thickness scale. Closed, seams open, exploded, phone.
KEYS = [(1, 0.232, 1.0), (30, 0.232, 1.0), (60, 0.34, 1.0), (125, 1.15, 1.0), (150, 1.15, 1.0), (200, 0.05, 0.235), (240, 0.05, 0.235)]

random.seed(16)


def args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    return {argv[i][2:]: argv[i + 1] for i in range(0, len(argv) - 1, 2)}


# ---------- materials ----------
def material(name, color, metallic=0.0, roughness=0.5, emission=None, strength=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = roughness
    if coat:
        b.inputs["Coat Weight"].default_value = coat
        b.inputs["Coat Roughness"].default_value = 0.04
    if emission:
        b.inputs["Emission Color"].default_value = (*emission, 1)
        b.inputs["Emission Strength"].default_value = strength
    return m


# ---------- geometry ----------
def outline(w, h, r, seg=10):
    pts = []
    for cx, cz, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return pts


def add(bm_fn, mat, parent, bevel=0.0):
    bm = bmesh.new()
    bm_fn(bm)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new("m")
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new("m", me)
    bpy.context.collection.objects.link(ob)
    ob.parent = parent
    me.materials.append(mat)
    if bevel:
        mod = ob.modifiers.new("b", "BEVEL")
        mod.width, mod.segments, mod.limit_method, mod.angle_limit = bevel, (2 if bevel >= 0.008 else 1), "ANGLE", math.radians(50)
        mod.harden_normals = True
    return ob


def plate(w, h, r, y0, y1, mat, parent, bevel=0.0, x=0.0, z=0.0, seg=10):
    """Rounded plate between depths y0 (front) and y1 (back)."""
    def build(bm):
        pts = outline(w, h, r, seg)
        a = [bm.verts.new((x + px, y0, z + pz)) for px, pz in pts]
        b = [bm.verts.new((x + px, y1, z + pz)) for px, pz in pts]
        bm.faces.new(a)
        bm.faces.new(b)
        for i in range(len(pts)):
            j = (i + 1) % len(pts)
            bm.faces.new((a[i], a[j], b[j], b[i]))
    return add(build, mat, parent, bevel)


def ring(w, h, r, wall, y0, y1, mat, parent, bevel=0.0, x=0.0, z=0.0, seg=10):
    def build(bm):
        o = outline(w, h, r, seg)
        i_ = outline(w - 2 * wall, h - 2 * wall, max(r - wall, 0.004), seg)
        loops = [[bm.verts.new((x + px, y, z + pz)) for px, pz in pts] for pts, y in ((o, y0), (i_, y0), (i_, y1), (o, y1))]
        n = len(o)
        for k in range(4):
            a, b = loops[k], loops[(k + 1) % 4]
            for i in range(n):
                j = (i + 1) % n
                bm.faces.new((a[i], a[j], b[j], b[i]))
    return add(build, mat, parent, bevel)


def box(w, h, y0, y1, mat, parent, x, z, bevel=0.0, r=0.012):
    return plate(w, h, r, y0, y1, mat, parent, bevel, x, z, seg=2)


def trace(points, mat, parent, y, width=0.010):
    """Flat circuit trace through right-angle points."""
    for (x0, z0), (x1, z1) in zip(points, points[1:]):
        w, h = abs(x1 - x0) + width, abs(z1 - z0) + width
        box(w, h, y - 0.004, y + 0.004, mat, parent, (x0 + x1) / 2, (z0 + z1) / 2, r=0.002)


# ---------- scene ----------
def build(accent=(1, 1, 1), strength=6.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = {
        "metal": material("Metal", (0.052, 0.056, 0.064), 1.0, 0.34),
        "edge": material("Edge", (0.30, 0.315, 0.34), 1.0, 0.22),
        "board": material("Board", (0.022, 0.025, 0.031), 0.35, 0.5),
        "chip": material("Chip", (0.075, 0.080, 0.092), 0.7, 0.36),
        "glass": material("Glass", (0.004, 0.005, 0.007), 0.0, 0.06, coat=1.0),
    }
    root = bpy.data.objects.new("Cutaway", None)
    bpy.context.collection.objects.link(root)
    empties = {}
    f, b = -T / 2, T / 2
    for name in LAYERS:
        e = bpy.data.objects.new(f"Layer_{name}", None)
        bpy.context.collection.objects.link(e)
        e.parent = root
        empties[name] = e
        # One accent material per layer, so each can be lit on its own.
        mats[f"accent_{name}"] = material(f"Accent_{name}", (0, 0, 0), 0, 1, accent, strength)
        # Shared body: brushed frame with a polished front edge, and light in the seam behind.
        ring(W, H, R, 0.045, f + 0.012, b, mats["metal"], e, 0.008, seg=14)
        ring(W - 0.004, H - 0.004, R, 0.016, f, f + 0.014, mats["edge"], e, 0.003, seg=14)
        plate(W - 0.07, H - 0.07, R - 0.035, b - 0.02, b, mats["board"], e)
        ring(W - 0.014, H - 0.014, R - 0.007, 0.012, b, b + 0.03, mats[f"accent_{name}"], e, seg=14)

    # 1. Screen: black glass; the picture itself is a texture set by the page.
    e = empties["Screen"]
    plate(W - 0.03, H - 0.03, R - 0.015, f + 0.004, f + 0.05, mats["glass"], e, 0.004, seg=14)
    sw, sh = W - 0.09, H - 0.09
    s = plate(sw, sh, R - 0.045, f + 0.0025, f + 0.0032, material("ScreenImage", (0, 0, 0), 0, 0.3), e, seg=14)
    s.name = "ScreenImage"
    uv = s.data.uv_layers.new(name="UVMap")
    for loop in s.data.loops:
        v = s.data.vertices[loop.vertex_index].co
        uv.data[loop.index].uv = (v.x / sw + 0.5, v.z / sh + 0.5)

    # 2. Logic: a board with one processor, memory around it and traces between them.
    e, ac = empties["Logic"], mats["accent_Logic"]
    y = b - 0.075
    plate(W - 0.1, H - 0.1, R - 0.05, y, b - 0.02, mats["board"], e, 0.004)
    box(0.56, 0.56, y - 0.075, y, mats["chip"], e, 0, 0.42, 0.012, 0.03)
    ring(0.64, 0.64, 0.05, 0.012, y - 0.012, y, ac, e, x=0, z=0.42, seg=4)
    box(0.30, 0.30, y - 0.088, y - 0.07, mats["edge"], e, 0, 0.42, 0.006, 0.02)
    chips = [(-0.47, 0.98, 0.26, 0.40), (0.47, 0.98, 0.26, 0.40), (0, 1.16, 0.44, 0.20), (-0.49, 0.36, 0.20, 0.34), (0.49, 0.36, 0.20, 0.34),
             (-0.36, -0.36, 0.46, 0.30), (0.34, -0.30, 0.34, 0.20), (0.44, -0.62, 0.20, 0.26), (-0.44, -0.86, 0.28, 0.44), (0.12, -0.92, 0.50, 0.24), (0.46, -1.16, 0.22, 0.34), (-0.10, -1.28, 0.56, 0.18)]
    for x, z, w, h in chips:
        box(w, h, y - random.choice((0.035, 0.05, 0.062)), y, mats["chip"], e, x, z, 0.007, 0.012)
    ty = y - 0.004
    for i in range(6):
        d = -0.20 + i * 0.08
        trace([(d, 0.10), (d, -0.06 - i * 0.022), (d * 2.2, -0.06 - i * 0.022), (d * 2.2, -0.18)], ac, e, ty, 0.008)
        trace([(d * 0.8, 0.74), (d * 0.8, 1.05)], ac, e, ty, 0.008)
    for i in range(4):
        z = 0.30 + i * 0.075
        trace([(-0.32, z), (-0.39, z)], ac, e, ty, 0.008)
        trace([(0.32, z), (0.39, z)], ac, e, ty, 0.008)
    for i in range(5):
        x = -0.12 + i * 0.05
        trace([(x, -0.52 - i * 0.02), (x, -0.80)], ac, e, ty, 0.006)
    for _ in range(46):  # passives
        x, z = random.uniform(-0.62, 0.62), random.uniform(-1.42, 1.42)
        if all(abs(x - cx) > w / 2 + 0.035 or abs(z - cz) > h / 2 + 0.03 for cx, cz, w, h in chips + [(0, 0.42, 0.66, 0.66)]):
            box(0.035, 0.018, y - 0.02, y, mats["edge"], e, x, z, r=0.003)

    # 3. API: rows of connectors; every row is a channel with contacts and a status light.
    e, ac = empties["Api"], mats["accent_Api"]
    plate(W - 0.1, H - 0.1, R - 0.05, y, b - 0.02, mats["board"], e, 0.004)
    rows = 8
    for i in range(rows):
        z = 1.22 - i * (2.44 / (rows - 1))
        ring(1.16, 0.20, 0.03, 0.022, y - 0.085, y, mats["chip"], e, 0.005, z=z, seg=3)
        box(1.06, 0.05, y - 0.05, y, mats["chip"], e, 0, z, 0.004, 0.01)
        for k in range(18):
            box(0.026, 0.036, y - 0.062, y, mats["edge"], e, -0.476 + k * 0.056, z + 0.052, r=0.003)
            box(0.026, 0.036, y - 0.062, y, mats["edge"], e, -0.476 + k * 0.056, z - 0.052, r=0.003)
        lit = [1.0, 0.72, 0.9, 0.46, 1.0, 0.6, 0.82, 0.36][i]
        w = 1.04 * lit
        box(w, 0.012, y - 0.057, y - 0.048, ac, e, -0.52 + w / 2, z, r=0.003)
        if i < rows - 1:
            for x in (-0.44, 0.44):
                trace([(x, z - 0.11), (x, z - 0.24)], ac, e, ty, 0.008)

    # 4. Data: a field of cells; raised lit cells are the records being read.
    e, ac = empties["Data"], mats["accent_Data"]
    plate(W - 0.1, H - 0.1, R - 0.05, y, b - 0.02, mats["board"], e, 0.004)
    cols, rws, p = 9, 20, 0.142
    for i in range(cols):
        for j in range(rws):
            x, z = (i - (cols - 1) / 2) * p, (j - (rws - 1) / 2) * p
            if abs(x) > 0.5 and abs(z) > 1.3:
                continue
            wave = 0.5 + 0.5 * math.sin(i * 0.9 + j * 0.55) * math.cos(j * 0.35 - i * 0.4)
            hgt = 0.018 + 0.066 * wave
            box(p - 0.022, p - 0.022, y - hgt, y, mats["chip"], e, x, z, 0.005, 0.014)
            if wave > 0.72 or random.random() < 0.06:
                box(p - 0.075, p - 0.075, y - hgt - 0.004, y - hgt + 0.002, ac, e, x, z, r=0.008)

    # Join by material inside every layer: about a dozen draw calls in total.
    bpy.context.view_layer.update()
    for name, e in empties.items():
        groups = {}
        for ob in e.children:
            if ob.name.startswith("ScreenImage"):
                continue
            groups.setdefault(ob.data.materials[0].name, []).append(ob)
        for mat_name, obs in groups.items():
            bpy.ops.object.select_all(action="DESELECT")
            for ob in obs:
                ob.select_set(True)
            bpy.context.view_layer.objects.active = obs[0]
            bpy.ops.object.convert(target="MESH")
            if len(obs) > 1:
                bpy.ops.object.join()
            bpy.context.view_layer.objects.active.name = f"{name}_{mat_name}"

    animate(empties)
    return root, empties, mats


def animate(empties):
    sc = bpy.context.scene
    sc.frame_start, sc.frame_end, sc.render.fps = 1, 240, 24
    for i, name in enumerate(LAYERS):
        e = empties[name]
        for frame, pitch, thin in KEYS:
            # Layers leave one after another while opening: the front one first.
            shift = (i - 1.5) * 5 if frame in (60, 125) else 0
            e.location = (0, (i - 1.5) * pitch, 0)
            e.scale = (1, thin, 1)
            e.keyframe_insert("location", frame=frame + shift)
            e.keyframe_insert("scale", frame=frame + shift)


# ---------- output ----------
def export(path):
    bpy.ops.export_scene.gltf(filepath=bpy.path.abspath(path) if path.startswith("//") else path, export_format="GLB", export_apply=True, export_animations=True,
                              export_force_sampling=True, export_optimize_animation_size=True, export_yup=True, export_texcoords=True, export_cameras=False, export_lights=False)
    tris = sum(len(o.data.polygons) and sum(len(p.vertices) - 2 for p in o.data.polygons) for o in bpy.data.objects if o.type == "MESH")
    print("TRIANGLES", tris, "MESHES", sum(o.type == "MESH" for o in bpy.data.objects))


# frame -> yaw, pitch of the object (degrees) and camera distance.
VIEWS = {1: (-34, 7, 9.0), 140: (-50, 14, 11.5), 240: (-20, 5, 8.2)}


def stills(out, frames, samples, screen):
    sc = bpy.context.scene
    root = bpy.data.objects["Cutaway"]
    if screen:
        m = bpy.data.materials["ScreenImage"]
        n = m.node_tree
        tex = n.nodes.new("ShaderNodeTexImage")
        tex.image = bpy.data.images.load(screen)
        bs = n.nodes["Principled BSDF"]
        n.links.new(tex.outputs[0], bs.inputs["Emission Color"])
    world = bpy.data.worlds.new("w")
    sc.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.01, 0.011, 0.014, 1)

    def area(loc, size, size_y, power, color=(1, 1, 1)):
        d = bpy.data.lights.new("a", "AREA")
        d.shape, d.size, d.size_y, d.energy, d.color = "RECTANGLE", size, size_y, power, color
        o = bpy.data.objects.new("a", d)
        o.location = loc
        o.rotation_euler = (Vector((0, 0, 0)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        sc.collection.objects.link(o)

    area((-5, -3, 4), 1.2, 6, 520)
    area((5.5, -1, 2), 0.7, 6, 420)
    area((0, -6, 6), 5, 1, 260)
    area((2, 5, 3), 3, 3, 500)
    area((-3, -7, 1), 4, 4, 240)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.lens = 60
    sc.collection.objects.link(cam)
    cam.rotation_euler = (math.radians(90), 0, 0)
    sc.camera = cam
    sc.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in ("OPTIX", "CUDA"):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
            for d in prefs.devices:
                d.use = True
            sc.cycles.device = "GPU"
            break
        except TypeError:
            continue
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = 1400, 1400
    sc.view_settings.view_transform = "AgX"
    for fr in frames:
        sc.frame_set(fr)
        yaw, pitch, dist = VIEWS[min(VIEWS, key=lambda k: abs(k - fr))]
        root.rotation_mode = "ZYX"  # turn first, then tilt towards the viewer
        root.rotation_euler = (math.radians(pitch), 0, math.radians(yaw))
        cam.location = (0, -dist, 0)
        if screen:
            bpy.data.materials["ScreenImage"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 1.0 if fr >= 200 else 0.0
        sc.view_settings.view_transform = "Standard" if fr >= 200 else "AgX"  # AgX greys out the screenshot
        sc.render.filepath = f"{out}/cutaway-{fr}.png"
        bpy.ops.render.render(write_still=True)


a = args()
accent = tuple(float(v) for v in a["accent"].split(",")) if "accent" in a else (1, 1, 1)
build(accent, float(a.get("strength", 6)))
if "glb" in a:
    export(a["glb"])
if "stills" in a:
    stills(a["stills"], [int(v) for v in a.get("frames", "1,140,240").split(",")], int(a.get("samples", 64)), a.get("screen"))
