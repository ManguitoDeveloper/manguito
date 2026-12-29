import os
import sys
from io import BytesIO

try:
    import pikepdf
    from PIL import Image
except ImportError as missing:
    requirements = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "brand", "font", "requirements.txt")
    sys.exit(f"slim-pdf: the Python package {missing.name} is missing, so the PDF was not written. Install it with: {sys.executable} -m pip install -r {os.path.normpath(requirements)}")

with pikepdf.open(sys.argv[1], allow_overwriting_input=True) as pdf:
    for stream in pdf.objects:
        if not isinstance(stream, pikepdf.Stream) or stream.get("/Subtype") != "/Image" or stream.get("/Filter") != "/FlateDecode" or stream.get("/ColorSpace") == pikepdf.Name.DeviceGray:
            continue
        size, raw = (int(stream.Width), int(stream.Height)), stream.read_bytes()
        if len(raw) != size[0] * size[1] * 3:
            continue
        out = BytesIO()
        Image.frombytes("RGB", size, raw).save(out, "JPEG", quality=85, subsampling=0, optimize=True)
        if len(out.getvalue()) < len(stream.read_raw_bytes()):
            stream.write(out.getvalue(), filter=pikepdf.Name.DCTDecode)
    pdf.save(sys.argv[1])
