"""Generate the paired FDI 36 resin fit and opening gauges, dimensions in mm.

Run with Python 3.12 and the numpy, trimesh and manifold3d packages.
One post is fitted into each socket in turn, so the two clearances are tested
independently. The through-holes are short surrogates for the root openings.
"""

import json
import zipfile
from pathlib import Path

import manifold3d as mf
import trimesh

ROOT = Path(__file__).resolve().parents[1] / "print" / "calibration"
N = 128
PIN_RADIUS = 2.
PIN_CENTER_OFFSET = 1.4
BASE_HEIGHT = 2.4
SLEEVE_HEIGHT = 3.2
PIN_STRAIGHT = 3.95
PIN_LEAD = .45
HOLES = [
    (22, "vent", (-7.5, -1.90), .92), (22, "inlet", (-7.5, 1.60), 2.04),
    (60, "vent", (7.5, -2.35), 2.00), (60, "inlet", (7.5, 1.45), 4.20),
]
SOCKETS = [(22, -5.7, .14), (60, 5.7, .25)]


def circle(radius, xy):
    return mf.CrossSection.circle(radius, N).translate(xy)


def stadium(clearance=0):
    radius = PIN_RADIUS + clearance
    left = circle(radius, (-PIN_CENTER_OFFSET, 0))
    right = circle(radius, (PIN_CENTER_OFFSET, 0))
    return (left + right).hull()


def outline():
    # Rounded 23 x 10 plate. One / two rim notches identify the two tests
    # from either face, after different colours and finishing operations.
    shape = mf.CrossSection.square((21.2, 8.2), center=True).offset(.9, quality=N)
    for x in (-7.5, 6.6, 8.4):
        shape -= circle(.62, (x, -5.))
    return shape


def print_mesh(part):
    if part == "enamel":
        ring = outline()
        for _, x, gap in SOCKETS:
            ring -= stadium(gap).translate((x, 0))
        return ring.extrude(SLEEVE_HEIGHT)
    base = outline()
    for _, _, xy, diameter in HOLES:
        base -= circle(diameter / 2, xy)
    pin = stadium()
    lead = pin.extrude(PIN_LEAD, scale_top=(.90, .85)).translate(
        (0, 0, BASE_HEIGHT + PIN_STRAIGHT))
    return base.extrude(BASE_HEIGHT) + pin.extrude(PIN_STRAIGHT).translate((0, 0, BASE_HEIGHT)) + lead


def export(part):
    solid = print_mesh(part)
    data = solid.to_mesh()
    mesh = trimesh.Trimesh(vertices=data.vert_properties[:, :3], faces=data.tri_verts, process=True)
    assert mesh.is_volume and mesh.body_count == 1 and mesh.is_winding_consistent
    name = f"FDI36_test_{part}.stl"
    (ROOT / name).write_bytes(mesh.export(file_type="stl"))
    loaded = trimesh.load_mesh(ROOT / name, process=True)
    assert loaded.is_volume and loaded.body_count == 1
    return {"file": name, "boundsMm": loaded.bounds.round(3).tolist(),
            "volumeMl": round(float(loaded.volume) / 1000, 4), "triangles": len(loaded.faces)}


def main():
    ROOT.mkdir(parents=True, exist_ok=True)
    info = {
        "units": "mm", "parts": {part: export(part) for part in ("enamel", "dentin")},
        "pin": {"widthMm": 6.8, "depthMm": 4., "protrusionMm": 4.4, "leadInMm": PIN_LEAD},
        "sockets": [{"modelMm": size, "edgeNotches": i + 1, "clearancePerSideMm": gap,
                     "widthMm": round(6.8 + 2 * gap, 2), "depthMm": round(4 + 2 * gap, 2),
                     "centerXYMm": [x, 0], "seatTranslationMm": [-x, 0, BASE_HEIGHT]}
                    for i, (size, x, gap) in enumerate(SOCKETS)],
        "ports": [{"modelMm": size, "type": role, "centerXYMm": xy,
                   "diameterMm": diameter, "lengthMm": BASE_HEIGHT}
                  for size, role, xy, diameter in HOLES],
    }
    (ROOT / "calibration.json").write_text(json.dumps(info, indent=2) + "\n", encoding="utf-8")
    instructions = """FDI 36 • Проба двух смол до печати зуба

1. FDI36_test_dentin.stl — планка со штифтом, напечатайте смолой для дентина. FDI36_test_enamel.stl — планка с двумя гнёздами, напечатайте смолой для эмали. Единицы STL — миллиметры. Импортируйте при масштабе 100%. Каждая планка имеет длину 23 мм и ширину 10 мм.

2. Используйте выбранный для каждой детали режим печати и обработки. По возможности сохраните наклон сопрягаемых поверхностей, который будет у модели зуба. Располагайте опоры на наружной части планки, оставляйте стенки штифта, гнёзда и четыре отверстия свободными. После промывки, просушки и окончательной засветки по инструкции к смоле проверьте пробу.

3. Сначала совместите общий штифт с левым гнездом (одна краевая выемка, модель 22 мм). Затем тем же штифтом проверьте правое гнездо (две выемки, модель 60 мм). Прямой участок овального штифта — 6,80×4,00 мм. Первое гнездо — 7,08×4,28 мм, зазор 0,14 мм на сторону. Второе — 7,30×4,50 мм, зазор 0,25 мм на сторону. Проверяйте каждое гнездо отдельно: наденьте эмалевую планку плоской стороной на штифт до прилегания и снимите рукой. Отметьте, на какой посадке возникли заедание или заметный люфт.

4. В дентиновой планке со стороны одной выемки расположены короткие отверстия Ø0,92 мм (ближе к выемке) и Ø2,04 мм. Со стороны двух выемок — Ø2,00 мм (ближе к выемкам) и Ø4,20 мм. Убедитесь в прохождении жидкости через каждое отверстие. Это образцы выпусков и входов длиной 2,4 мм. После печати самого зуба отдельно пропустите промывочную жидкость, разрешённую для вашей смолы, через его канал и проконтролируйте выход из обоих ответвлений. Изменение масштаба STL зуба меняет одновременно наружные размеры, зазоры и отверстия.

5. Запишите названия смол, высоту слоя, экспозицию и режим окончательной засветки вместе с результатом. Проверка образца относится к выбранной паре материалов, принтеру и настройкам. Перед фиксацией эмали на зубе проверьте реальную сухую посадку.

Модели и порядок сборки:
https://step3dlab.github.io/Technopark_project/dental-atlas/#print/36/22
"""
    with zipfile.ZipFile(ROOT / "FDI36_calibration.zip", "w", compression=zipfile.ZIP_DEFLATED,
                         compresslevel=9) as package:
        files = [(p["file"], (ROOT / p["file"]).read_bytes()) for p in info["parts"].values()]
        files.append(("README.txt", instructions.replace("\n", "\r\n").encode("utf-8-sig")))
        for name, content in files:
            entry = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))
            entry.external_attr = 0o644 << 16
            package.writestr(entry, content, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)


if __name__ == "__main__":
    main()
