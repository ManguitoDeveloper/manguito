import pathlib
import re
import sys

src = pathlib.Path(sys.argv[1])
out_md = pathlib.Path(sys.argv[2])

variables = {}
body = []
for line in src.read_text().split("\n"):
    match = re.match(r"@([A-Z]+)=(.*)$", line)
    if match and not body:
        variables[match.group(1)] = match.group(2)
        continue
    body.append(line)

redacted = variables.get("REDACTED", "false").strip() == "true"
text = "\n".join(body)
for key, value in variables.items():
    parts = value.split("||")
    shown = parts[1] if redacted and len(parts) > 1 else parts[0]
    text = text.replace("{" + key + "}", shown)

out_md.write_text(text)
