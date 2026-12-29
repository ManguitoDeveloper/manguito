import pathlib
import re
import sys

body_path, style_dir, out_path, lang = sys.argv[1:5]
extra = sys.argv[5:]

TITLE_BY_LANG = {"en": "Daniel Hernández, resume", "es": "Daniel Hernández, currículum"}
HEADING = re.compile(r'<h3>(.*?)<span class="spacer"></span>(.*?)</h3>', re.S)


def heading(match):
    role, dates = match.group(1).strip(), match.group(2).strip()
    job, dash, company = role.rpartition(" – ")
    title = f'<span>{job}{dash}<span class="company">{company}</span></span>' if dash else f"<span>{role}</span>"
    return f'<h3>{title}<span class="spacer"></span> <span class="dates">{dates}</span></h3>'


css = "\n".join(pathlib.Path(style_dir, name).read_text() for name in ("resume.css", *extra))
body = pathlib.Path(body_path).read_text()
body = HEADING.sub(heading, body)
body = re.sub(r"(<h1>.*?</h1>.*?</div>)", r'<header><img src="../../../brand/logo/svg/d-color.svg" alt="">\1</header>', body, count=1, flags=re.S)
pathlib.Path(out_path).write_text(
    f'<!doctype html><html lang="{lang}"><head><meta charset="utf-8">'
    f"<title>{TITLE_BY_LANG[lang]}</title><style>{css}</style></head><body>{body}</body></html>"
)
