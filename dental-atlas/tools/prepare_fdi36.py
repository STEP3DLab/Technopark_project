"""Prepare oriented single-part STL/3MF geometry for resin slicing of the FDI 36 kits.
Run with Python 3.9+ and NumPy. Source meshes remain untouched. No support geometry
or exposure profile is generated. Coordinates and distances are in millimetres.
"""
import hashlib
import json
import math
import struct
import zipfile
from pathlib import Path

import numpy as np


PRINT_DIR = Path(__file__).resolve().parents[1] / 'print'
OUT = PRINT_DIR / 'prep'
# Rx tips the enamel pocket sideways and presents the outer lingual flank for
# supports. The shallower dentin tilt keeps all three apical ports near the plate.
ANGLES = {'enamel': 83, 'dentin': 35}
STANDOFF = 5.0
BINARY_TRIANGLE = np.dtype([('normal', '<f4', (3,)), ('vertices', '<f4', (3, 3)), ('attribute', '<u2')])
OPC_TYPES = '''<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
</Types>'''
OPC_RELS = '''<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="model" Target="/3D/3dmodel.model" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>
</Relationships>'''


def read_stl(path):
    raw = path.read_bytes()
    count = struct.unpack_from('<I', raw, 80)[0]
    if not count or len(raw) != 84 + 50 * count:
        raise ValueError(f'Invalid binary STL: {path}')
    triangles = np.frombuffer(raw, dtype=BINARY_TRIANGLE, offset=84)['vertices']
    vertices, inverse = np.unique(triangles.reshape(-1, 3), axis=0, return_inverse=True)
    return vertices.astype(np.float64), inverse.reshape(-1, 3)


def write_stl(path, vertices, indices):
    triangles = vertices[indices]
    vec = triangles.astype(np.float64)
    normals = np.cross(vec[:, 1] - vec[:, 0], vec[:, 2] - vec[:, 0])
    mag = np.linalg.norm(normals, axis=1)
    if np.any(mag == 0):
        raise ValueError('Rotation/rounding produced a degenerate triangle')
    records = np.zeros(len(triangles), dtype=BINARY_TRIANGLE)
    records['normal'] = normals / mag[:, None]
    records['vertices'] = triangles
    header = ('DentaAtlas ' + path.stem + ' / mm').encode('ascii').ljust(80, b'\0')
    path.write_bytes(header + struct.pack('<I', len(indices)) + records.tobytes())


def write_3mf(path, vertices, indices):
    # Unique float32 values roundtrip through nine significant decimal digits.
    verts = '\n'.join('<vertex x="%.9g" y="%.9g" z="%.9g"/>' % tuple(p) for p in vertices)
    faces = '\n'.join('<triangle v1="%d" v2="%d" v3="%d"/>' % tuple(f) for f in indices)
    xml = (f'<?xml version="1.0" encoding="UTF-8"?>\n'
           f'<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">'
           f'<metadata name="Title">{path.stem}</metadata>'
           f'<resources><object id="1" type="model" name="{path.stem}"><mesh><vertices>{verts}</vertices>'
           f'<triangles>{faces}</triangles></mesh></object></resources><build><item objectid="1"/></build></model>')
    with zipfile.ZipFile(path, 'w') as archive:
        for name, content in [('[Content_Types].xml', OPC_TYPES), ('_rels/.rels', OPC_RELS), ('3D/3dmodel.model', xml)]:
            info = zipfile.ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, content, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def mm(numbers):
    return np.round(np.asarray(numbers), 6).tolist()


def prepare(size, part):
    source_dir = PRINT_DIR / '22' if size == 22 else PRINT_DIR
    source = source_dir / f'FDI36_{part}.stl'
    model = json.loads((source_dir / 'model.json').read_text(encoding='utf-8'))
    original, faces = read_stl(source)
    angle = math.radians(ANGLES[part])
    c, s = math.cos(angle), math.sin(angle)
    rotation = np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
    rotated = original @ rotation.T
    # A slicer can centre this positive-XY placement for its own build plate.
    translation = np.array([10., 10., STANDOFF]) - rotated.min(axis=0)
    transformed = (rotated + translation).astype('<f4')
    if len(np.unique(transformed, axis=0)) != len(original):
        raise ValueError('Distinct source vertices merged after the rigid placement')

    name = f'FDI36_{size}mm_{part}_oriented'
    stl, three_mf = OUT / (name + '.stl'), OUT / (name + '.3mf')
    write_stl(stl, transformed, faces)
    write_3mf(three_mf, transformed, faces)

    # Each source port is circular in the original XY plane. Under Rx the lowest
    # and highest rim heights differ from the centre by r * abs(sin(angle)).
    ports = []
    if part == 'dentin':
        for port in model['ports']:
            center = rotation @ port['centerMm'] + translation
            z_radius = 0.5 * port['diameterMm'] * abs(s)
            ports.append({'type': port['type'], 'centerMm': mm(center), 'diameterMm': port['diameterMm'],
                          'zSpanMm': mm([center[2] - z_radius, center[2] + z_radius])})

    return {'sizeMm': size, 'part': part, 'rotationXDeg': ANGLES[part],
            'rotationMatrix': rotation.tolist(), 'translationMm': translation.tolist(),
            'boundsMm': {'min': mm(transformed.min(axis=0)), 'max': mm(transformed.max(axis=0))},
            'extentsMm': mm(np.ptp(transformed.astype(np.float64), axis=0)), 'ports': ports,
            'sourceFirstContactMm': mm(original[rotated[:, 2].argmin()]),
            'triangles': len(faces), 'vertices': len(original), 'sourceSha256': digest(source),
            'files': {p.suffix[1:]: {'name': p.name, 'bytes': p.stat().st_size, 'sha256': digest(p)}
                      for p in [three_mf, stl]}}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    parts = [prepare(size, part) for size in [22, 60] for part in ['enamel', 'dentin']]
    summary = {'version': 1, 'units': 'mm', 'clearanceUnderPartMm': STANDOFF,
               'supportsIncluded': False, 'parts': parts}
    (OUT / 'prep.json').write_text(json.dumps(summary, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
