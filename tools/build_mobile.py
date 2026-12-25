#!/usr/bin/env python3
"""สร้างชุดหน้าสำหรับมือถือ m/*.html จาก pages/*.html

รันใหม่ทุกครั้งที่แก้/เพิ่มไฟล์ใน pages/ :
    python -I tools/build_mobile.py

- คัดลอก pages/*.html (ไม่รวม pages/auth/ ที่ต้องอยู่ที่เดิมเพราะเป็น OAuth/Email redirect URL)
- ใส่ class="is-mobile" + m/mobile.css + viewport/theme-color
- ใส่สคริปต์ redirect ตามอุปกรณ์ที่ต้น <head> ทั้งของ pages/ และ m/
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
REDIRECT = '  <script src="../lib/device-redirect.js"></script>\n'
MOBILE_HEAD = ('  <meta name="theme-color" content="#F2F6F9">\n'
               '  <link rel="stylesheet" href="./mobile.css">\n'
               '  <script src="./mobile.js" defer></script>\n')

def with_redirect(html: str) -> str:
    if 'device-redirect.js' in html:
        return html
    return re.sub(r'(<head[^>]*>\s*)', lambda m: m.group(1) + REDIRECT.lstrip(), html, count=1, flags=re.I)

def to_mobile(html: str) -> str:
    html = re.sub(r'<html([^>]*)>', lambda m: '<html' + m.group(1) + ' class="is-mobile">'
                  if 'class=' not in m.group(1) else m.group(0), html, count=1, flags=re.I)
    # viewport-fit=cover → ให้ env(safe-area-inset-*) ทำงานบน iPhone ที่มีรอยบาก
    html = re.sub(r'<meta\s+name="viewport"[^>]*>',
                  '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">', html, count=1)
    html = re.sub(r'(<link[^>]+href="\.\./style\.css"[^>]*>\s*)', lambda m: m.group(1) + MOBILE_HEAD, html, count=1)
    return html

def main() -> int:
    src, dst = ROOT / 'pages', ROOT / 'm'
    dst.mkdir(exist_ok=True)
    n = 0
    for f in sorted(src.glob('*.html')):
        if f.name.startswith('_'):
            continue
        base = with_redirect(f.read_text(encoding='utf-8'))
        f.write_text(base, encoding='utf-8')                       # pages/ ได้ redirect ด้วย
        (dst / f.name).write_text(to_mobile(base), encoding='utf-8')
        n += 1
    print(f'built {n} mobile pages -> {dst}')
    return 0

if __name__ == '__main__':
    sys.exit(main())
