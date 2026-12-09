"""Оновлює копії коду у сховку Obsidian (мапа контексту для Claude і Codex).

Запуск:  python -I tools/obsidian-sync.py
Джерело істини — код у C:/Projekt/slav-autochess, нотатки лише копії.
"""
import hashlib, io, os, sys

SRC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VAULT = os.environ.get("OBSIDIAN_VAULT", r"C:/Projekt/chees/автошахмати")
OUT = os.path.join(VAULT, "Slav Auto Chess", "Source code")
LANG = {".js": "js", ".css": "css", ".html": "html"}
FILES = ["index.html", "css/style.css"] + sorted(
    "js/" + f for f in os.listdir(os.path.join(SRC, "js")) if f.endswith(".js")) + sorted(
    "js/defs/" + f for f in os.listdir(os.path.join(SRC, "js", "defs")) if f.endswith(".js"))
# документи копіюються як звичайні нотатки, без обгортки коду
DOCS = ["gdd.md", "journal.md"]

def note_name(rel):
    return rel.replace("/", " - ") + ".md"

def main():
    if not os.path.isdir(OUT):
        print("немає теки сховку:", OUT); return 1
    changed = []
    for rel in FILES:
        path = os.path.join(SRC, rel)
        code = io.open(path, encoding="utf-8").read()
        digest = hashlib.sha256(code.encode("utf-8")).hexdigest()
        dest = os.path.join(OUT, note_name(rel))
        old = io.open(dest, encoding="utf-8").read() if os.path.exists(dest) else ""
        if "source_hash: " + digest in old:
            continue
        lang = LANG.get(os.path.splitext(rel)[1], "")
        note = (
            "---\n"
            "source_file: %s\n"
            "source_hash: %s\n"
            "type: code_snapshot\n"
            "tags:\n  - project/slav-autochess\n"
            "---\n\n"
            "Source snapshot from %s. The source file is the canonical copy.\n\n"
            "````%s\n%s\n````\n" % (rel, digest, SRC.replace("\\", "/"), lang, code.rstrip("\n"))
        )
        io.open(dest, "w", encoding="utf-8", newline="\n").write(note)
        changed.append(rel)
    for rel in DOCS:
        text = io.open(os.path.join(SRC, rel), encoding="utf-8").read()
        digest = hashlib.sha256(text.encode("utf-8")).hexdigest()
        dest = os.path.join(OUT, "..", rel.replace("/", " - "))
        old = io.open(dest, encoding="utf-8").read() if os.path.exists(dest) else ""
        if "source_hash: " + digest in old:
            continue
        head = [
            "---",
            "source_file: " + rel,
            "source_hash: " + digest,
            "type: design_doc",
            "tags:",
            "  - project/slav-autochess",
            "---",
            "",
            "",
        ]
        note = "\n".join(head) + text.rstrip("\n") + "\n"
        io.open(dest, "w", encoding="utf-8", newline="\n").write(note)
        changed.append(rel)
    print("оновлено: " + (", ".join(changed) if changed else "нічого, усе свіже"))
    return 0

if __name__ == "__main__":
    sys.exit(main())
