"""Generate mating educational models of the lower left first molar (FDI 36).

Usage:
    python generate_fdi36.py --size 60
    python generate_fdi36.py --size 22
    python generate_fdi36.py --size 22 --out ./prototype

Reference environment: Python 3.12, numpy 2.3.5, vtk 9.3.1,
manifold3d 4.0.0 and trimesh 5.2.5. STL coordinates and the manufacturing
parameters below use millimetres. Z is axial (crown up), -X is mesial and
+Y is buccal. The 22 mm and 60 mm profiles share a master morphology but
have separate manufacturing dimensions. The wax STL describes the void.

After changing morphology or tolerances, verify the axial insertion sweep,
mesh topology, material thicknesses and all three fluid paths again.
"""

import argparse
import json
from pathlib import Path

import manifold3d as mf
import numpy as np
import trimesh
import vtk
from vtk.util.numpy_support import numpy_to_vtk, vtk_to_numpy

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument(
    "--size",
    type=int,
    choices=[22, 60],
    default=60,
    help="nominal assembled height in mm",
)
parser.add_argument(
    "--out", type=Path, help="destination for three STLs and model.json"
)
args = parser.parse_args()
print_dir = Path(__file__).resolve().parent.parent / "print"
dest = args.out or (print_dir / "22" if args.size == 22 else print_dir)
dest.mkdir(parents=True, exist_ok=True)

# Input units are millimetres at the specified final size.
profiles = {
    22: {
        "radial_clearance": 0.14,
        "roof_clearance": 0.19,
        "inlet_diameter": 2.04,
        "runner_diameter": 1.56,
        "vent_diameter": 0.92,
    },
    60: {
        "radial_clearance": 0.25,
        "roof_clearance": 0.35,
        "inlet_diameter": 4.2,
        "runner_diameter": 3.4,
        "vent_diameter": 2.0,
    },
}
profile = profiles[args.size]
scale = args.size / 60
small = args.size == 22
step = 0.19  # sampling pitch in the 60 mm master coordinate system
gc = profile["radial_clearance"] / scale
gt = profile["roof_clearance"] / scale
shoulder = 39.0
sv = lambda a: np.clip(a, 0, 1)


def ease(a):
    t = sv(a)
    return t * t * (3 - 2 * t)


def softmin(a, b, k):
    return np.minimum(a, b) - np.maximum(k - np.abs(a - b), 0) ** 2 / (4 * k)


def softmax(a, b, k):
    return -softmin(-a, -b, k)


def radial(x, y, wx, wy, p, neck=False):
    """Signed radial distance to an asymmetric superelliptic cross-section."""
    r = np.maximum(1e-8, np.hypot(x, y))
    dx = x / r
    dy = y / r
    den = (abs(dx / wx) ** p + abs(dy / wy) ** p) ** (1 / p)
    rb = 1 / np.maximum(0.000001, den)
    # mesiodistal asymmetry and a gently flattened distolingual facet are the rotational key.
    angle = np.arctan2(dy, dx)
    return np.where(
        r <= 0.001,
        -np.minimum(wx, wy),
        r
        - rb
        * (
            1
            - 0.055 * dx
            + 0.023 * dy
            + 0.019 * np.cos(3 * angle + 0.2)
            - (0.055 if neck else 0.015) * np.exp(-(((angle + 0.60) / 0.4) ** 2))
        ),
    )


def axis(z):
    """Centre lines of the mesial and distal roots in the XZ plane."""
    t = sv(z / 37)
    m = -12 + 5.8 * (t**1.54) + 0.70 * np.sin(t * np.pi) ** 2
    d = 11.8 - 6.0 * (t**1.4) - 0.64 * np.sin(t * np.pi)
    return m, d


def shape(x, y, z):
    """Return implicit fields for the crown cap, roots, seat and fillable void."""
    t = sv(z / 39)
    me, di = axis(z)
    # Outer roots: flattened mesial root and a narrower oval distal root.
    mradx = 3.40 + 3.2 * t**0.82
    mrady = 5.46 + 3.38 * t**0.77
    dradx = 3.92 + 3.19 * t**0.83
    drady = 4.38 + 3.23 * t**0.76
    if small:
        mradx += 0.35 * (1 - t)
        mrady += 0.52 * (1 - t)
        dradx += 0.63 * (1 - t)
        drady += 0.50 * (1 - t)
    mside = radial(x - me, y - 0.50 * np.sin(np.pi * t), mradx, mrady, 2.18)
    dside = radial(x - di, y + 0.40 * np.sin(np.pi * t), dradx, drady, 2.15)
    mside += (
        0.55
        * np.exp(-(((y - 0.30) / 2.4) ** 2))
        * np.clip((x - me) / 4, -0.18, 1)
        * ease((z - 1) / 7)
    )
    root = softmin(mside, dside, 0.85)
    root = np.maximum(root, z - 37.2)
    neckW, neckD = 13.8, 12.50
    trunk_side = radial(
        x,
        y,
        neckW + 2.15 * np.minimum(0, (z - 39) / 12),
        neckD + 3.25 * np.minimum(0, (z - 39) / 12),
        3.03,
    )
    trunk_floor = 31.3 - 2.5 * (x / 12) ** 2 - 1.55 * (y / 9.5) ** 2
    trunk = softmax(trunk_side, trunk_floor - z, 3.9)
    root = softmin(root, trunk, 0.85)
    # Exact horizontal shoulder plane serves as axial datum for both STL pieces.
    root = np.maximum(np.maximum(root, z - (shoulder + 0.80)), -0.65 - z)
    h = sv((z - 39) / 11)
    flank = radial(x, y, neckW + 1.98 * ease(h), neckD + 1.58 * ease(h), 3.03)
    # 3 buccal (mesiobuccal, distobuccal, distal) and 2 lingual cusps;
    # graded ridges and central developmental groove.
    cusps = [
        (-7.4, 5.7, 5.70, 5.75, 5.65),
        (2.8, 6.9, 5.18, 5.40, 5.65),
        (10.10, 2.60, 3.92, 4.4, 5.0),
        (-6.40, -5.90, 6.12, 5.50, 5.70),
        (5.8, -5.75, 5.55, 5.55, 5.75),
    ]
    roof = 53.85 + 0.25 * np.exp(-((x + 1) ** 2 + y**2) / 100)
    for cx, cy, amp, wx, wy in cusps:
        roof += amp * np.exp(-(((x - cx) / wx) ** 2) - ((y - cy) / wy) ** 2)
    roof -= (
        0.5
        * np.exp(-(((y - 0.28 * np.sin(x * 0.65)) / 0.87) ** 2))
        * np.exp(-((x / 10.3) ** 4))
    )
    crown = softmax(flank, z - roof, 3.45)
    # Monotonically tapered cemented cap seat. The pocket is laterally offset at
    # matching z; its roof is raised independently of the lateral clearance.
    taper = sv((z - 39) / 17)
    seatW = 11.73 - 2.05 * taper
    seatD = 10.39 - 1.90 * taper
    if small:
        seatW -= 0.25
        seatD -= 0.25
    seatside = radial(x, y, seatW, seatD, 3.10, True)
    top = 52.10 - 0.006 * (x * x + y * y)
    for cx, cy, _, wx, wy in cusps:
        top += 1.38 * np.exp(
            -(((x - cx) / (wx * 0.9)) ** 2) - ((y - cy) / (wy * 0.9)) ** 2
        )
    peg = softmax(seatside, z - top, 1.50)
    pocket = softmax(seatside - gc, z - top - gt, 1.50)
    enamel = np.maximum.reduce(np.broadcast_arrays(crown, 38.30 - z, -pocket))
    # Extend male into neck well below the shoulder without creating walls within the core.
    peg = np.maximum(peg, 37.2 - z)
    # Distal sprue: broad circular inlet, smoothly transitions to the larger distal canal.
    # Mesial conduits are independent through the root and merge in the coronal chamber.
    fillR = profile["inlet_diameter"] / (2 * scale)
    distalR = profile["runner_diameter"] / (2 * scale)
    ventR = profile["vent_diameter"] / (2 * scale)
    bell = ease((z - 26) / 16)
    mx = me + 1.65 * bell
    dx = di - 1.94 * bell
    mcy = 0.50 * np.sin(np.pi * t)
    dcy = -0.40 * np.sin(np.pi * t)
    radD = distalR + (fillR - distalR) * (1 - ease((z - 0.75) / 3.75))
    caD = radial(
        x - dx,
        y - dcy,
        radD + (4.68 - distalR) * bell,
        radD + (5.62 - distalR) * bell,
        2.0,
    )
    caM = []
    for sign in [-1, 1]:
        cy = mcy + sign * (2.30 + 0.55 * ease((z - 3) / 24))
        caM.append(
            radial(
                x - mx,
                y - cy,
                ventR + (4.65 - ventR) * bell,
                ventR + (3.20 - ventR) * bell,
                2.0,
            )
        )
    cavity = softmin(softmin(caM[0], caM[1], 0.7), caD, 1.4)
    chamber_roof = 46.9 + 0 * x + 0 * y
    for cx, cy, _, wx, wy in cusps:
        chamber_roof += 2.40 * np.exp(
            -(((x - cx * 0.82) / (wx * 0.62)) ** 2)
            - ((y - cy * 0.78) / (wy * 0.65)) ** 2
        )
    # Fill the developmental junction of the three flaring branches to avoid a
    # non-anatomical isolated dentin pillar between the root canal lumens.
    center = softmax(radial(x, y, 5.9, 3.75, 2.2), 35.9 - z, 1.3)
    cavity = softmin(cavity, center, 1.22)
    cavity = softmax(cavity, z - chamber_roof, 0.87)
    wax = np.maximum(cavity, -1.30 - z)
    return enamel, root, peg, wax


x = np.arange(-20.035, 19, step, dtype=np.float32)
y = np.arange(-17.045, 17, step, dtype=np.float32)
z = np.arange(-2.387, 62, step, dtype=np.float32)
vol = [np.zeros((len(z), len(y), len(x)), dtype=np.float32) for _ in range(4)]
X = x[None, None, :]
Y = y[None, :, None]
for i in range(0, len(z), 12):
    for arr, v in zip(vol, shape(X, Y, z[i : i + 12, None, None])):
        arr[i : i + 12] = v


def object_from_field(arr):
    img = vtk.vtkImageData()
    img.SetDimensions(len(x), len(y), len(z))
    img.SetOrigin(*map(float, (x[0], y[0], z[0])))
    img.SetSpacing(step, step, step)
    img.GetPointData().SetScalars(numpy_to_vtk(arr.ravel(), deep=False))
    mc = vtk.vtkFlyingEdges3D()
    mc.SetInputData(img)
    mc.SetValue(0, 0)
    mc.ComputeNormalsOff()
    mc.ComputeGradientsOff()
    mc.Update()
    surf = mc.GetOutput()
    v = vtk_to_numpy(surf.GetPoints().GetData())
    f = vtk_to_numpy(surf.GetPolys().GetConnectivityArray()).reshape(-1, 3)
    # VTK FlyingEdges convention differs from positive enclosed-volume winding.
    if trimesh.triangles.mass_properties(v[f]).volume < 0:
        f = f[:, ::-1]
    mesh = mf.Mesh(
        np.ascontiguousarray(v, np.float32), np.ascontiguousarray(f, np.uint32)
    )
    mesh.merge()
    solid = mf.Manifold(mesh)
    if solid.status() != mf.Error.NoError:
        raise ValueError(str(solid.status()))
    result = solid.simplify(0.036)
    print(
        "field simplified",
        solid.num_tri(),
        result.num_tri(),
        result.genus(),
        flush=True,
    )
    return result


def write(solid, key):
    # Remove tiny Boolean slivers before conversion to the final-size float32 STL.
    solid = solid.simplify(0.0007).scale((scale, scale, scale))
    if solid.status() != mf.Error.NoError:
        raise ValueError(str(solid.status()))
    msh = solid.to_mesh()
    verts = np.array(msh.vert_properties[:, :3])
    f = np.array(msh.tri_verts)
    mesh = trimesh.Trimesh(vertices=verts, faces=f, process=False)
    fn = "FDI36_" + key + ".stl"
    mesh.export(dest / fn)
    vvolume = float(mesh.volume)
    b = np.round(mesh.bounds.T.ravel(), 3).tolist()
    print(
        key,
        len(f),
        mesh.euler_number,
        mesh.is_watertight,
        mesh.is_winding_consistent,
        round(vvolume, 3),
        flush=True,
    )
    return {
        "triangles": len(f),
        "boundsMm": b,
        "volumeMm3": round(vvolume, 2),
        "file": fn,
        "bytes": (dest / fn).stat().st_size,
    }


cap_blank, root_blank, seat_blank, void_blank = [object_from_field(v) for v in vol]
up = (0.0, 0.0, 1.0)
down = (0.0, 0.0, -1.0)
enamel = cap_blank.trim_by_plane(up, shoulder)
wax = void_blank.trim_by_plane(up, 0.0)
dentin = (
    root_blank.trim_by_plane(down, -shoulder) + seat_blank - void_blank
).trim_by_plane(up, 0.0)
stats = {
    name: write(solid, name)
    for name, solid in [("enamel", enamel), ("dentin", dentin), ("wax", wax)]
}
b = stats["dentin"]["boundsMm"]
e = stats["enamel"]["boundsMm"]
dims = [
    round(max(b[2 * i + 1], e[2 * i + 1]) - min(b[2 * i], e[2 * i]), 2)
    for i in range(3)
]
meta = {
    "fdi": 36,
    "units": "mm",
    "dimensionsMm": {"x": dims[0], "y": dims[1], "z": dims[2]},
    "heightMm": dims[2],
    "seatZMm": 39 * scale,
    "clearanceRadialMm": gc * scale,
    "clearanceRoofMm": gt * scale,
    "fillInletDiameterMm": profile["inlet_diameter"],
    "distalCanalDiameterMm": profile["runner_diameter"],
    "ventDiameterMm": profile["vent_diameter"],
    "ports": [
        {
            "type": "inlet",
            "centerMm": [11.8 * scale, 0, 0],
            "diameterMm": profile["inlet_diameter"],
        },
        {
            "type": "vent",
            "centerMm": [-12 * scale, -2.3 * scale, 0],
            "diameterMm": profile["vent_diameter"],
        },
        {
            "type": "vent",
            "centerMm": [-12 * scale, 2.3 * scale, 0],
            "diameterMm": profile["vent_diameter"],
        },
    ],
    "waxVolumeMl": round(stats["wax"]["volumeMm3"] / 1000, 3),
    "parts": stats,
    "axes": {"Z+": "occlusal", "Y+": "buccal", "X-": "mesial"},
}
meta.update(
    {
        "dimensions_mm": dims,
        "radial_clearance_mm": meta["clearanceRadialMm"],
        "roof_clearance_mm": meta["clearanceRoofMm"],
        "fill_diameter_mm": meta["fillInletDiameterMm"],
        "runner_diameter_mm": meta["distalCanalDiameterMm"],
        "vent_diameter_mm": meta["ventDiameterMm"],
        "vent_count": 2,
        "wax_volume_ml": meta["waxVolumeMl"],
    }
)
(dest / "model.json").write_text(json.dumps(meta, indent=2, ensure_ascii=False) + "\n")
