"""Play the release preview without connecting to Codex or opening network access."""
from __future__ import annotations

import json
import os
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
PREVIEW = ROOT / "dist" / "naiwa-pond-preview.html"
STATE = "naiwa.pond.preview.v1"


def play(page):
    find = page.locator

    def action(name: str):
        find(f'[data-op="{name}"]').first.click()

    def progress():
        return page.evaluate("key => JSON.parse(localStorage.getItem(key))", STATE)

    def pose(name):
        page.wait_for_function(
            "n => document.querySelector('[data-naifrog-pond]').shadowRoot"
            ".querySelector('.pet').dataset.pose === n", arg=name
        )

    def hold_mood(name):
        page.wait_for_function(
            "n => document.querySelector('#frog').dataset.nfMood === n",
            arg=name, timeout=4500
        )

    def completed(name):
        find("#game .end").wait_for(timeout=4600)
        assert progress()["records"][name]["wins"] == 1
        find("#game .end button").click()
        assert find(".level").inner_text().startswith("0 /")
        action("back")
        print("Pass", name, flush=True)

    page.goto(PREVIEW.as_uri())
    find("#door").wait_for()
    mouse = page.mouse
    rect = find("#avatar").bounding_box()
    x = rect["x"] + rect["width"] / 2
    y = rect["y"] + rect["height"] * 0.6
    mouse.click(x, y)
    pose("laugh")
    mouse.click(x, rect["y"] + rect["height"] * 0.15)
    pose("wave")
    find("#palm").click()
    pose("clap")
    assert progress()["claps"] == 1
    fruit = find("#fruit").bounding_box()
    mouse.move(fruit["x"] + 9, fruit["y"] + 9)
    mouse.down()
    mouse.move(x, y, steps=7)
    mouse.up()
    pose("feed")
    page.wait_for_timeout(700)
    assert progress()["snacks"] == 1
    find("#door").click()
    action("wear")
    action("style-crown")
    action("back")
    action("weather")
    action("style-rain")
    hold_mood("leaf")
    action("style-sun")
    action("back")
    action("feelings")
    xp = progress()["xp"]
    for name in ("waiting", "hug", "sleepy", "pout", "shy", "full", "proud", "welcome", "leaf"):
        action("mood-" + name)
        hold_mood(name)
        assert find("#frog").evaluate("e=>getComputedStyle(e).backgroundSize") == "600% 900%"
    assert progress()["xp"] == xp
    print("Pass gestures, feeding, hats and nine moods", flush=True)

    # Advance only the test fixture's local timestamp, never the user's clock.
    for minutes, emotion in [(3.1, "waiting"), (12.1, "hug"), (31, "sleepy")]:
        data = progress()
        data["mood"]["careAt"] = int(time.time() * 1000 - minutes * 60000)
        page.evaluate("([key,value]) => localStorage.setItem(key,value)", [STATE, json.dumps(data)])
        mouse.move(30, 30)
        page.reload()
        hold_mood(emotion)
        mouse.click(x, y)
        hold_mood("welcome")
    print("Pass inactivity and return", flush=True)
    find("#door").click()
    action("play")
    action("game-highfive")
    for _ in range(3):
        find(".hand").click(timeout=3400)
    completed("highfive")

    for name, selector in [("bubbles", ".bubble"), ("firefly", ".bug")]:
        action("game-" + name)
        for _ in range(12):
            if find(".end").count():
                break
            obj = find(selector).first
            obj.wait_for(state="visible")
            box = obj.bounding_box()
            mouse.click(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
            page.wait_for_timeout(92)
        completed(name)

    action("game-berry")
    deadline = time.monotonic() + 22
    while not find(".end").count() and time.monotonic() < deadline:
        box = find(".berry").bounding_box()
        if box:
            mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        page.wait_for_timeout(70)
    completed("berry")

    action("game-leap")
    for _ in range(3):
        goal = float(find(".meter i").evaluate("e=>e.style.left.slice(0,-1)")) / 100 + .125
        box = find("#game").bounding_box()
        mouse.move(box["x"] + 34, box["y"] + 67)
        mouse.down()
        page.wait_for_timeout(goal * 1290)
        mouse.up()
        page.wait_for_timeout(1440)
    completed("leap")

    action("game-rhythm")
    for count in (3, 4, 5):
        sequence, last = [], -1
        deadline = time.monotonic() + 9
        while time.monotonic() < deadline:
            if "轮到你" in find("#description").inner_text():
                break
            key = find(".beats button").evaluate_all(
                "xs=>xs.findIndex(x=>x.classList.contains('lit'))"
            )
            if key >= 0 and key != last:
                sequence.append(key)
            last = key
            page.wait_for_timeout(45)
        assert len(sequence) == count
        for key in sequence:
            find(".beats button").nth(key).click()
    completed("rhythm")
    assert progress()["wins"] == 6 and progress()["xp"] >= 30
    before = progress()
    page.reload()
    find("#door").wait_for()
    assert before == progress()
    print("Pass scores and persistence", flush=True)


def main():
    if not PREVIEW.exists():
        raise SystemExit("Build the preview first with node tools/build.mjs")
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("POND_BROWSER") or None, headless=True,
            args=["--disable-background-networking", "--no-first-run"],
        )
        page = browser.new_page(offline=True, viewport={"width": 1080, "height": 720})
        page.set_default_timeout(3400)
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        page.on("request", lambda req: errors.append("External request")
                if req.url.startswith(("http:", "https:")) else None)
        try:
            play(page)
            assert not errors, errors
        finally:
            browser.close()


if __name__ == "__main__":
    main()
