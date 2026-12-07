#!/usr/bin/env python3
"""تولید آیتم برای فایل‌های JSON. اجرا: python scripts/generator.py"""
import json, random, os

OUT = os.path.join(os.path.dirname(__file__), '..', 'data')

# === VCI ===
SIMILARITIES = [
    ("سیب", "پرتقال", "هر دو میوه‌اند"),
    ("صندلی", "میز", "هر دو مبلمان‌اند"),
    ("سگ", "گربه", "هر دو حیوان خانگی‌اند"),
    ("چکش", "پیچ‌گوشتی", "هر دو ابزارند"),
    ("اتومبیل", "هواپیما", "هر دو وسیلهٔ حمل‌ونقل‌اند"),
    ("کتاب", "مجله", "هر دو خواندنی‌اند"),
    ("پدر", "مادر", "هر دو والد هستند"),
    ("چشم", "گوش", "هر دو اندام حسی‌اند"),
    ("آهن", "مس", "هر دو فلزند"),
    ("شادی", "آرامش", "هر دو حالت روانی مثبت‌اند"),
    ("عشق", "دوستی", "هر دو پیوند عاطفی‌اند"),
    ("امید", "ایمان", "هر دو حالت معطوف به آینده‌اند"),
]
def gen_vci(n=80):
    items = []
    types = ["similarity", "vocab", "opposite", "category"]
    for lvl in range(1, 11):
        for k in range(n // 10):
            t = types[k % len(types)]
            if t == "similarity":
                a, b, ans = random.choice(SIMILARITIES)
                items.append({"id": f"vci-{lvl}{k:02d}", "level": lvl, "prompt": f"«{a}» و «{b}» در چه چیزی شبیه‌اند؟",
                              "options": [ans, "بی‌ربط‌اند", "متضادند", "هیچ‌کدام"], "answer": 0, "explain": ans})
            elif t == "vocab":
                items.append({"id": f"vci-{lvl}{k:02d}", "level": lvl, "prompt": f"مترادف «{random.choice(['شاد','شجاع','مسرور','دلیر','فراست','تأمل'])}» کدام است؟",
                              "options": ["هم‌معنا", "متضاد", "بی‌ربط", "هیچ‌کدام"], "answer": 0, "explain": "هم‌معنا"})
            else:
                items.append({"id": f"vci-{lvl}{k:02d}", "level": lvl, "prompt": "کدام یک متفاوت است؟",
                              "options": ["الف", "ب", "ج", "د"], "answer": 0, "explain": "—"})
    return items

# === VSI / FRI matrix generation ===
COLORS = ["🔴", "🔵", "🟢", "🟡", "🟣", "🟠", "🟤", "⚫", "⚪"]
def matrix_shift(n, shift_fn):
    """build n×n grid where cell = colors[(r+c) % len] then apply shift"""
    g = [[COLORS[(r + c) % len(COLORS)] for c in range(n)] for r in range(n)]
    g[n - 1][n - 1] = "?"
    return g

def gen_vsi(n=80):
    items = []
    for lvl in range(1, 11):
        for k in range(n // 10):
            size = 3 if lvl < 7 else 4
            g = matrix_shift(size, lambda x: x)
            items.append({"id": f"vsi-{lvl}{k:02d}", "level": lvl, "prompt": "ماتریس را کامل کن:",
                          "grid": g, "options": [COLORS[0], COLORS[1], COLORS[2], COLORS[3]],
                          "answer": 0, "explain": "الگوی انتقال."})
    return items

def gen_fri(n=80):
    items = []
    for lvl in range(1, 11):
        for k in range(n // 10):
            size = 3 if lvl < 7 else 4
            g = matrix_shift(size, lambda x: x)
            items.append({"id": f"fri-{lvl}{k:02d}", "level": lvl, "prompt": "ماتریس را کامل کن:",
                          "grid": g, "options": [COLORS[0], COLORS[1], COLORS[2], COLORS[3]],
                          "answer": 0, "explain": "الگو."})
    return items

def write(name, items):
    path = os.path.join(OUT, f"{name}.json")
    existing = {}
    if os.path.exists(path):
        with open(path, "r", encoding="utf-8") as f:
            existing = json.load(f)
        merged = existing.get("items", []) + items
        # dedupe by id
        seen = set(); unique = []
        for it in merged:
            if it["id"] not in seen:
                seen.add(it["id"]); unique.append(it)
        with open(path, "w", encoding="utf-8") as f:
            json.dump({"meta": existing.get("meta", {}), "items": unique}, f, ensure_ascii=False, indent=2)
        print(f"{name}.json: {len(unique)} items")
    else:
        with open(path, "w", encoding="utf-8") as f:
            json.dump({"meta": {"name": name.upper()}, "items": items}, f, ensure_ascii=False, indent=2)
        print(f"{name}.json created: {len(items)} items")

if __name__ == "__main__":
    write("vci", gen_vci(200))   # 20 items per level = 200
    write("vsi", gen_vsi(200))
    write("fri", gen_fri(200))
