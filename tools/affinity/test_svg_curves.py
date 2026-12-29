import sys
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import svg_curves as sc

REPO = Path(__file__).resolve().parents[2]


class TestShapesAndTransforms(unittest.TestCase):
    def test_basic_shapes(self):
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100">
            <rect x="10" y="10" width="40" height="20" rx="4" fill="#f56f0b"/>
            <circle cx="80" cy="20" r="10" fill="white"/>
            <ellipse cx="120" cy="20" rx="15" ry="8" fill="rgb(10, 20, 30)"/>
            <polygon points="10,60 30,60 20,80" fill="#053a26"/>
            <polyline points="50,60 70,80 90,60" fill="none" stroke="#1d0b00" stroke-width="4"/>
            <line x1="110" y1="60" x2="150" y2="80" stroke="#0b6b45" stroke-width="3" stroke-linecap="round"/>
        </svg>"""
        curves = sc.svg_to_curves(svg)
        self.assertIsNotNone(curves)
        self.assertEqual(len(curves), 6)
        self.assertEqual(curves[0]["fill"], [245, 111, 11, 255])
        self.assertEqual(curves[1]["fill"], [255, 255, 255, 255])
        self.assertEqual(curves[2]["fill"], [10, 20, 30, 255])
        self.assertEqual(curves[3]["fill"], [5, 58, 38, 255])
        self.assertEqual(curves[4]["fill"], [29, 11, 0, 255])
        self.assertEqual(curves[5]["fill"], [11, 107, 69, 255])
        for c in curves:
            self.assertTrue(c["d"].startswith("M"))

    def test_transforms_flip_and_rotate_3arg(self):
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -100 200 200">
            <g transform="scale(-1 1)"><rect x="10" y="0" width="20" height="10" fill="#000"/></g>
            <rect x="10" y="0" width="20" height="10" transform="rotate(90 10 0)" fill="#f00"/>
        </svg>"""
        curves = sc.svg_to_curves(svg)
        self.assertEqual(len(curves), 2)
        p_flip = sc.path_from_d(curves[0]["d"])
        x0, y0, x1, y1 = p_flip.bounds
        self.assertAlmostEqual(x0, -30.0, delta=0.2)
        self.assertAlmostEqual(x1, -10.0, delta=0.2)
        p_rot = sc.path_from_d(curves[1]["d"])
        rx0, ry0, rx1, ry1 = p_rot.bounds
        self.assertAlmostEqual(rx0, 0.0, delta=0.2)
        self.assertAlmostEqual(rx1, 10.0, delta=0.2)
        self.assertAlmostEqual(ry0, 0.0, delta=0.2)
        self.assertAlmostEqual(ry1, 20.0, delta=0.2)

    def test_invert_colors(self):
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
            <rect width="20" height="20" fill="#000000" fill-opacity="0.5"/>
            <rect x="5" y="5" width="10" height="10" fill="#102030"/>
        </svg>"""
        curves = sc.svg_to_curves(svg, invert=True)
        self.assertEqual(curves[0]["fill"], [255, 255, 255, 128])
        self.assertEqual(curves[1]["fill"], [239, 223, 207, 255])


class TestWindingStrokesAndOrder(unittest.TestCase):
    def test_evenodd_donut_cutout(self):
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
            <g fill-rule="evenodd">
                <path d="M10 10H90V90H10ZM30 30H70V70H30Z" fill="#000"/>
            </g>
        </svg>"""
        curves = sc.svg_to_curves(svg)
        self.assertEqual(len(curves), 1)
        p = sc.path_from_d(curves[0]["d"])
        self.assertTrue(p.contains((20.0, 20.0)))
        self.assertFalse(p.contains((50.0, 50.0)))

    def test_paint_order_stroke_vs_default(self):
        svg_stroke_first = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
            <rect x="20" y="20" width="60" height="60" fill="#ffe22e" stroke="#1d0b00" stroke-width="10" paint-order="stroke"/>
        </svg>"""
        curves_sf = sc.svg_to_curves(svg_stroke_first)
        self.assertEqual(len(curves_sf), 2)
        self.assertEqual(curves_sf[0]["fill"], [29, 11, 0, 255])
        self.assertEqual(curves_sf[1]["fill"], [255, 226, 46, 255])

        svg_default = svg_stroke_first.replace('paint-order="stroke"', "")
        curves_def = sc.svg_to_curves(svg_default)
        self.assertEqual(len(curves_def), 2)
        self.assertEqual(curves_def[0]["fill"], [255, 226, 46, 255])
        self.assertEqual(curves_def[1]["fill"], [29, 11, 0, 255])

    def test_stroke_dasharray_and_caps(self):
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120">
            <path d="M50 0V108" fill="none" stroke="#1d0b00" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 11"/>
            <path d="M10 10H40" fill="none" stroke="#f00" stroke-width="8" style="stroke-linecap:butt"/>
            <path d="M10 30H40" fill="none" stroke="#0f0" stroke-width="0"/>
        </svg>"""
        curves = sc.svg_to_curves(svg)
        self.assertEqual(len(curves), 2)
        p_dash = sc.path_from_d(curves[0]["d"])
        self.assertGreaterEqual(len(list(p_dash.contours)), 8)
        p_butt = sc.path_from_d(curves[1]["d"])
        bx0, _, bx1, _ = p_butt.bounds
        self.assertAlmostEqual(bx0, 10.0, delta=0.2)
        self.assertAlmostEqual(bx1, 40.0, delta=0.2)


class TestClipMaskAndUse(unittest.TestCase):
    def test_clip_path_fragile_stripes(self):
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
            <clipPath id="tape"><rect x="20" y="20" width="60" height="20"/></clipPath>
            <g clip-path="url(#tape)">
                <rect x="0" y="0" width="100" height="100" fill="#1d0b00"/>
            </g>
        </svg>"""
        curves = sc.svg_to_curves(svg)
        self.assertEqual(len(curves), 1)
        x0, y0, x1, y1 = sc.path_from_d(curves[0]["d"]).bounds
        self.assertAlmostEqual(x0, 20.0, delta=0.2)
        self.assertAlmostEqual(y0, 20.0, delta=0.2)
        self.assertAlmostEqual(x1, 80.0, delta=0.2)
        self.assertAlmostEqual(y1, 40.0, delta=0.2)

    def test_mask_stamp_holes(self):
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 25 30">
            <mask id="holes">
                <rect width="25" height="30" fill="#fff"/>
                <circle cx="0" cy="15" r="2"/>
                <circle cx="25" cy="15" r="2"/>
            </mask>
            <rect width="25" height="30" fill="#0b6b45" mask="url(#holes)"/>
        </svg>"""
        curves = sc.svg_to_curves(svg)
        self.assertEqual(len(curves), 1)
        p = sc.path_from_d(curves[0]["d"])
        self.assertTrue(p.contains((12.5, 15.0)))
        self.assertFalse(p.contains((0.5, 15.0)))
        self.assertFalse(p.contains((24.5, 15.0)))

    def test_use_expansion(self):
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
            <defs><circle id="dot" cx="5" cy="5" r="5"/></defs>
            <use href="#dot" x="20" y="30" fill="#f56f0b"/>
        </svg>"""
        curves = sc.svg_to_curves(svg)
        self.assertEqual(len(curves), 1)
        self.assertEqual(curves[0]["fill"], [245, 111, 11, 255])
        x0, y0, x1, y1 = sc.path_from_d(curves[0]["d"]).bounds
        self.assertAlmostEqual(x0, 20.0, delta=0.2)
        self.assertAlmostEqual(y0, 30.0, delta=0.2)
        self.assertAlmostEqual(x1, 30.0, delta=0.2)
        self.assertAlmostEqual(y1, 40.0, delta=0.2)


class TestTextAndGradients(unittest.TestCase):
    def test_text_tspan_and_hand_letters_stay_apart(self):
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100">
            <text x="100" y="40" text-anchor="middle" font-family="Manguito" font-weight="900" font-size="24" fill="#1d0b00"><tspan fill="#f56f0b">#</tspan> LUNES</text>
            <text x="100" y="80" text-anchor="middle" font-family="Manguito Hand" font-size="30" fill="#053a26">chévere</text>
        </svg>"""
        curves = sc.svg_to_curves(svg)
        self.assertEqual(len(curves), 2 + len("chévere"))
        self.assertEqual(curves[0]["fill"], [245, 111, 11, 255])
        self.assertEqual(curves[1]["fill"], [29, 11, 0, 255])
        self.assertEqual(curves[2]["fill"], [5, 58, 38, 255])
        for c in curves:
            self.assertGreater(len(c["d"]), 20)

    def test_textpath_curved_glyphs(self):
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="-150 -100 300 200">
            <path id="arc" fill="none" d="M-100 0A100 60 0 0 1 100 0"/>
            <text font-family="Manguito" font-weight="900" font-size="24" fill="#fff" text-anchor="middle"><textPath href="#arc" startOffset="50%">MANGUITO</textPath></text>
        </svg>"""
        curves = sc.svg_to_curves(svg)
        self.assertEqual(len(curves), 1)
        x0, y0, x1, y1 = sc.path_from_d(curves[0]["d"]).bounds
        self.assertLess(x0, -10.0)
        self.assertGreater(x1, 10.0)
        self.assertLess(y0, -50.0)

    def test_hand_letters_paint_every_stroke_before_any_fill(self):
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
            <text x="10" y="100" font-family="Manguito Hand" font-size="60" fill="#fff" stroke="#f56f0b" stroke-width="4" paint-order="stroke">Dale</text></svg>"""
        self.assertEqual([c["fill"][2] for c in sc.svg_to_curves(svg)], [11] * 4 + [255] * 4)
        paths = [p for p in ET.fromstring(sc.outline_svg_text(svg)).iter() if p.tag.endswith("path")]
        self.assertEqual([p.get("fill") for p in paths], ["none"] * 4 + ["#fff"] * 4)
        self.assertEqual([p.get("stroke") for p in paths], [None] * 4 + ["none"] * 4)

    def test_live_curved_text_never_longer_than_its_curve(self):
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220"><path id="arc" fill="none" d="M39 110A71 71 0 0 1 181 110"/>
            <text font-family="Manguito" font-weight="900" font-size="25.5" fill="#fff" text-anchor="middle"><textPath href="#arc" startOffset="50%">CLUB DEL DEPLOY</textPath></text></svg>"""
        said = next(c["text"] for c in sc.svg_to_curves(svg, live=True) if "text" in c)
        long = sc._shape_run("CLUB DEL DEPLOY", "Manguito", 900, 25.5)[1]
        self.assertGreater(sc._build_arc_table(sc.path_from_d(said["on"]))[1], long)

    def test_outline_svg_text_helper(self):
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100">
            <rect width="200" height="100" fill="#053a26"/>
            <text x="100" y="60" text-anchor="middle" font-family="Manguito" font-weight="900" font-size="32" fill="#ffe22e">HOLA</text>
        </svg>"""
        outlined = sc.outline_svg_text(svg)
        root = ET.fromstring(outlined)
        tags = [sc.tag_of(e) for e in root.iter()]
        self.assertNotIn("text", tags)
        self.assertIn("path", tags)
        self.assertIn("rect", tags)

    def test_linear_radial_gradients_and_pattern(self):
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
            <defs>
                <linearGradient id="lg" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stop-color="#f56f0b"/>
                    <stop offset="100%" stop-color="#ffe22e" stop-opacity="0.5"/>
                </linearGradient>
                <radialGradient id="rg" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#fff"/>
                    <stop offset="100%" stop-color="#000" stop-opacity="0"/>
                </radialGradient>
                <pattern id="dots" width="10" height="10" patternUnits="userSpaceOnUse">
                    <circle cx="5" cy="5" r="2" fill="#363b55"/>
                </pattern>
            </defs>
            <rect x="0" y="0" width="50" height="50" fill="url(#lg)"/>
            <circle cx="75" cy="25" r="20" fill="url(#rg)"/>
            <rect x="0" y="50" width="40" height="40" fill="url(#dots)"/>
        </svg>"""
        curves = sc.svg_to_curves(svg)
        self.assertEqual(len(curves), 3)
        self.assertIn("stops", curves[0])
        self.assertNotIn("radial", curves[0])
        self.assertEqual(curves[0]["stops"][1][1], [255, 226, 46, 128])
        self.assertTrue(curves[1].get("radial"))
        self.assertEqual(curves[1]["stops"][1][1][3], 0)
        self.assertEqual(curves[2]["fill"], [54, 59, 85, 255])
        self.assertGreaterEqual(len(list(sc.path_from_d(curves[2]["d"]).contours)), 12)

    def test_pattern_dots_are_cut_at_the_edge(self):
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
            <defs><pattern id="dots" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="5" cy="5" r="2" fill="#363b55"/></pattern></defs>
            <rect x="4" y="16" width="40" height="40" fill="url(#dots)"/>
        </svg>"""
        x0, y0, x1, y1 = sc.path_from_d(sc.svg_to_curves(svg)[0]["d"]).bounds
        self.assertAlmostEqual(x0, 4, delta=0.01)
        self.assertAlmostEqual(y0, 16, delta=0.01)
        self.assertLessEqual(x1, 44.01)
        self.assertLessEqual(y1, 56.01)

    def test_elliptical_radial_gradient_object_bbox(self):
        svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 60">
            <defs>
                <radialGradient id="eg" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stop-color="#fff"/>
                    <stop offset="100%" stop-color="#000"/>
                </radialGradient>
            </defs>
            <ellipse cx="60" cy="30" rx="50" ry="20" fill="url(#eg)"/>
        </svg>"""
        curves = sc.svg_to_curves(svg)
        self.assertEqual(len(curves), 1)
        c = curves[0]
        self.assertTrue(c.get("radial"))
        self.assertAlmostEqual(c["from"][0], 60.0, delta=0.2)
        self.assertAlmostEqual(c["from"][1], 30.0, delta=0.2)
        self.assertAlmostEqual(c["to"][0], 110.0, delta=0.2)
        self.assertAlmostEqual(c["to"][1], 30.0, delta=0.2)
        self.assertAlmostEqual(c["toY"][0], 60.0, delta=0.2)
        self.assertAlmostEqual(c["toY"][1], 50.0, delta=0.2)

    def test_returns_none_on_image_or_filter(self):
        img_svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><image width="10" height="10" href="x.png"/></svg>'
        flt_svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><defs><filter id="b"><feGaussianBlur stdDeviation="2"/></filter></defs><rect width="10" height="10" filter="url(#b)"/></svg>'
        self.assertIsNone(sc.svg_to_curves(img_svg))
        self.assertIsNone(sc.svg_to_curves(flt_svg))


class TestRealWorldAssets(unittest.TestCase):
    def test_icons_pattern_first_five_figures(self):
        root = ET.parse(REPO / "brand/patterns/svg/icons.svg").getroot()
        w, h = map(float, root.get("viewBox").split()[2:])
        defs = [e for e in root if sc.tag_of(e) == "defs"]
        figures = [e for e in root if sc.tag_of(e) != "defs"][:5]
        self.assertEqual(len(figures), 5)
        for fig in figures:
            alone = ET.Element(root.tag, root.attrib)
            alone.extend([*defs, fig])
            curves = sc.svg_to_curves(alone, at=(0, 0, w, h))
            self.assertIsNotNone(curves)
            self.assertGreater(len(curves), 0)

    def test_landing_logos(self):
        logos = REPO / "landing/logos"
        self.assertIsNone(sc.svg_to_curves((logos / "antigravity.svg").read_text(encoding="utf-8")))
        self.assertIsNone(sc.svg_to_curves((logos / "unistyles.svg").read_text(encoding="utf-8")))
        for name in ("next-js.svg", "zod.svg", "php.svg", "affinity.svg"):
            curves = sc.svg_to_curves((logos / name).read_text(encoding="utf-8"), at=(0, 0, 64, 64))
            self.assertIsNotNone(curves, name)
            self.assertGreater(len(curves), 0, name)
        php_curves = sc.svg_to_curves((logos / "php.svg").read_text(encoding="utf-8"), at=(0, 0, 64, 34))
        self.assertTrue(any(c.get("radial") for c in php_curves))


if __name__ == "__main__":
    unittest.main()
