"""Package the existing oriented STL files and calibration gauges for a first print.

Run from any directory with Python 3.9+. Regenerate inputs with prepare_fdi36.py
and generate_fdi36_coupon.py when the source models or gauges change.
"""

import hashlib
import io
import json
import os
import tempfile
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


PRINT = Path(__file__).resolve().parents[1] / "print"
PREP = PRINT / "prep"
CALIBRATION = PRINT / "calibration"
PARTS = ("enamel", "dentin")


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def number(value):
    return f"{value:g}".replace(".", ",")


def instructions(size, parts, standoff, calibration, model):
    socket = next(s for s in calibration["sockets"] if s["modelMm"] == size)
    gaps = socket["clearancePerSideMm"], model["clearanceRadialMm"]
    if gaps[0] != gaps[1]:
        raise ValueError(f"Calibration gauge and tooth clearances differ: {size} mm")
    coupon_ports = {p["type"]: p["diameterMm"] for p in calibration["ports"] if p["modelMm"] == size}
    port_diameters = [(p["type"], p["diameterMm"]) for p in parts["dentin"]["ports"]]
    if sorted(port_diameters) != sorted([("inlet", coupon_ports["inlet"])] + [("vent", coupon_ports["vent"])] * 2):
        raise ValueError(f"Calibration openings and tooth ports differ: {size} mm")

    side = {1: "одной краевой выемкой", 2: "двумя краевыми выемками"}[socket["edgeNotches"]]
    purpose = "тренажёр" if size == 22 else "демонстрационная модель"
    enamel, dentin = (parts[key]["files"]["stl"]["name"] for key in PARTS)
    test_enamel, test_dentin = (calibration["parts"][key]["file"] for key in PARTS)
    return f"""DentaAtlas • Первая печать зуба 36 • {size} мм
Нижний левый первый постоянный моляр, {purpose}. Высота собранного зуба по модели {number(model['heightMm'])} мм.

1. Сначала напечатайте пробники

{test_enamel} — планка с двумя гнёздами. Используйте смолу для эмали.
{test_dentin} — планка со штифтом и четырьмя сквозными отверстиями. Используйте смолу для дентина.
Обе планки имеют длину 23 мм и ширину 10 мм. Импортируйте все STL в миллиметрах, в масштабе 100 %. Подготовьте отдельное задание под каждую смолу. Для пробников и соответствующих деталей используйте одинаковые настройки смолы и обработки. По возможности воспроизведите наклон посадочных поверхностей. Оставьте штифт, стенки гнёзд и отверстия свободными от опор.

На пробнике сторону вашего размера отмечают {side}. После промывки, высыхания и окончательной засветки по инструкции к смоле наденьте гнездо с этой стороны на общий овальный штифт до прилегания планок. Снимите его рукой. Проверьте, легко ли разъединяются детали и есть ли заметный люфт. Проектный зазор на сторону {number(socket['clearancePerSideMm'])} мм. На дентиновой планке со стороны той же метки проверьте проход жидкости через оба отверстия. Ближнее к метке отверстие соответствует выпуску Ø{number(coupon_ports['vent'])} мм, второе — входу Ø{number(coupon_ports['inlet'])} мм. Если посадка заедает или отверстие закрыто, проверьте профиль, опоры и обработку, затем повторите пробу. Масштабирование изменит также размер зуба и его каналов.

2. Подготовьте детали в слайсере

{enamel} — полая эмалевая коронка, поворот вокруг оси X уже составляет {parts['enamel']['rotationXDeg']}°.
{dentin} — дентин с камерой пульпы, каналами и тремя наружными отверстиями, поворот вокруг оси X уже составляет {parts['dentin']['rotationXDeg']}°.

В Photon Workshop откройте STL одной детали через Import Model. В Machine выберите свой принтер (например, Photon Mono M7), в Resin — профиль конкретной смолы. Сохраните исходный наклон. Между платформой и нижней точкой детали в файле оставлено {number(standoff)} мм для опор. Проверьте зазор после импорта и восстановите его, если слайсер опустил деталь на платформу.

В меню Support добавьте опоры. Ставьте точки контакта на доступных наружных поверхностях, оставляя свободными внутреннюю поверхность коронки, уступ дентина и три устья. В коронке оставьте путь для стока смолы. Нажмите Slice, просмотрите слои от первых точек контакта до верхней части коронки и запустите проверку изолированных участков. Проверьте опоры, доступ к отверстиям и непрерывность просветов. После проверки сохраните файл печати для выбранного принтера. Повторите для второй детали и её смолы.

Официальное руководство Photon Workshop по опорам и нарезке
https://store.anycubic.com/blogs/3d-printing-guides/quick-start-guide-for-anycubic-photon-workshop

3. Проверьте каналы самого зуба

Диаметр дистального входа по модели {number(coupon_ports['inlet'])} мм. Два выпуска в мезиальном корне имеют диаметр {number(coupon_ports['vent'])} мм каждый. При промывке дентина пропустите разрешённую для его смолы жидкость через одиночный вход и убедитесь, что она выходит из каждого из двух выпусков. Дайте жидкости полностью стечь, высушите и выполните окончательную засветку по инструкции к смоле. Перед заливкой проверьте проходимость после обработки. При закупорке отложите заливку.

4. Соберите модель и залейте воск

Держите дентин корнями вниз. Совместите асимметричные контуры и опустите коронку до уступа без усилия. Проверьте сухую посадку. Для заливки закрепите сборку коронкой вниз, корнями вверх. Медленно подавайте текучий воск через одиночный дистальный вход. Оба мезиальных выпуска оставьте открытыми и проследите за появлением воска из каждого. Температура должна подходить для воска и обеих отверждённых смол. Ориентировочный объём полости с каналами {number(model['waxVolumeMl'])} мл.

Предпросмотр показывает геометрию слоёв. Короткие отверстия пробника позволяют проверить печать выбранных диаметров. Проходимость длинных каналов, посадку коронки после усадки и заполнение воском проверяют на самой напечатанной модели. Запишите материал и профиль каждой детали вместе с результатом.

Интерактивная сборка и разрез зуба
https://step3dlab.github.io/Technopark_project/dental-atlas/#print/36/{size}
"""


def pack(size, prep, calibration):
    parts = {p["part"]: p for p in prep["parts"] if p["sizeMm"] == size}
    standoff = prep["clearanceUnderPartMm"]
    items = {}
    for part in PARTS:
        record = parts[part]
        if record["boundsMm"]["min"][2] != standoff or prep["supportsIncluded"]:
            raise ValueError("Update the instructions for the new plate setup")
        source = record["files"]["stl"]
        content = (PREP / source["name"]).read_bytes()
        if len(content) != source["bytes"] or hashlib.sha256(content).hexdigest() != source["sha256"]:
            raise ValueError(f"STL differs from prep.json: {source['name']}")
        items[source["name"]] = content
    for part in PARTS:
        coupon = calibration["parts"][part]
        content = (CALIBRATION / coupon["file"]).read_bytes()
        if len(content) != 84 + 50 * coupon["triangles"]:
            raise ValueError(f"STL size differs from calibration.json: {coupon['file']}")
        items[coupon["file"]] = content
    source_dir = PRINT / "22" if size == 22 else PRINT
    guide = instructions(size, parts, standoff, calibration, read_json(source_dir / "model.json"))
    items["README.txt"] = guide.replace("\n", "\r\n").encode("utf-8-sig")

    output = PREP / f"FDI36_{size}mm_first_print.zip"
    buffer = io.BytesIO()
    with ZipFile(buffer, "w") as archive:
        for name, data in items.items():
            entry = ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    with tempfile.NamedTemporaryFile(dir=PREP, delete=False) as temporary:
        temp_path = Path(temporary.name)
    try:
        temp_path.write_bytes(buffer.getvalue())
        temp_path.chmod(0o644)
        os.replace(temp_path, output)
    finally:
        temp_path.unlink(missing_ok=True)
    print(output.name)


if __name__ == "__main__":
    prep = read_json(PREP / "prep.json")
    calibration = read_json(CALIBRATION / "calibration.json")
    for size in (22, 60):
        pack(size, prep, calibration)
