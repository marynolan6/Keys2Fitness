"""Check the floating menu and scroll through a corner of the resting bar on Nutrition."""
import argparse
import re
import time

from helpers.android_ui import adb, bounds, snapshot, tap_node, wait_for


def focused_window():
    focus = re.search(r"mCurrentFocus=Window\{(\S+)", adb("shell", "dumpsys", "window", "displays"))
    assert focus, "Could not identify the focused Android window"
    return focus.group(1)


def check(base_url):
    adb("shell", "am", "start", "-W", "-a", "android.intent.action.VIEW", "-d",
        base_url.rstrip("/") + "/--/client/home/nutrition", "-p", "host.exp.exponent")
    # Opening the current route a second time can preserve the scroll position.
    nodes = wait_for("Open quick access menu")
    if any(n.get("content-desc") == "Change demo nutrition client" for n in nodes):
        scroll = next(n for n in nodes if n.get("class") == "android.widget.ScrollView")
        _, start, _, end = bounds(scroll)
        for _ in range(6):
            if any(n.get("content-desc") == "Previous day" for n in nodes):
                break
            adb("shell", "input", "swipe", "100", str(start + 120), "100", str(end - 250), "240")
            nodes = snapshot()
    nodes = wait_for("Previous day")
    bar = next(n for n in nodes if n.get("resource-id") == "k2f-tab-bar")
    scroll = next(n for n in nodes if n.get("class") == "android.widget.ScrollView")
    left, top, right, bottom = bounds(bar)
    assert bounds(scroll)[3] > bottom, "The scroll viewport stops at the navigation footer"

    plus = next(n for n in nodes if n.get("content-desc") == "Open quick access menu")
    # The old menu matched the final bounds but the bar blinked during the window change.
    window = focused_window()
    tap_node(plus)
    nodes = wait_for("Close quick access menu")
    assert focused_window() == window, "Opening quick access switched Android windows"
    close = next(n for n in nodes if n.get("content-desc") == "Close quick access menu")
    opened = next(n for n in nodes if n.get("resource-id") == "k2f-tab-bar")
    panel = next(n for n in nodes if n.get("resource-id") == "k2f-quick-menu")
    assert bounds(opened) == bounds(bar) and bounds(close) == bounds(plus), "Opening the menu moved the bar or toggle"
    x1, _, x2, y2 = bounds(panel)
    density = int(adb("shell", "wm", "density").split()[-1])
    assert abs(top - y2 - 8 * density / 160) <= 1, "Expected an 8 dp gap above the bar"
    assert min(x1 - left, right - x2) >= (bottom - top) / 2 - 1, "The menu covers a rounded end"
    tap_node(close)
    nodes = wait_for("Open quick access menu")
    assert focused_window() == window, "Closing quick access switched Android windows"

    summary = next(n for n in nodes if n.get("content-desc") == "Daily targets & intake")
    tap_node(summary)
    expanded = wait_for("Current targets and intake logged for this day.")
    summary_open = next(n for n in expanded if n.get("content-desc") == "Daily targets & intake")
    assert bounds(summary_open)[1] == bounds(summary)[1], "Showing nutrition details moved the summary"
    tap_node(next(n for n in expanded if n.get("content-desc") == "Open quick access menu"))
    wait_for("Close quick access menu")
    adb("shell", "input", "keyevent", "4")
    nodes = wait_for("Open quick access menu")
    assert any(n.get("text") == "Current targets and intake logged for this day." for n in nodes), "Back closed the summary behind the menu"
    adb("shell", "input", "keyevent", "4")
    nodes = wait_for("Previous day")
    assert not any(n.get("text") == "Current targets and intake logged for this day." for n in nodes)

    # Start in the transparent corner, inside the bar's rectangular layout bounds.
    x, y = left + (bottom - top) // 4, top + 1
    for _ in range(20):
        button = next((n for n in nodes if n.get("content-desc") == "Change demo nutrition client"), None)
        if button is not None and bounds(button)[3] <= top:
            tap_node(button)
            wait_for("Close demo client picker")
            adb("shell", "input", "keyevent", "4")
            wait_for("Change demo nutrition client")
            return
        adb("shell", "input", "swipe", str(x), str(y), str(x), str(top // 2), "450")
        time.sleep(.4)
        nodes = snapshot()
    raise AssertionError("Swiping outside the oval did not bring the final action above the bar")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", required=True, help="Expo Go URL for this checkout")
    check(parser.parse_args().base_url)
    print("PASS: The menu leaves the oval in place, its corner passes swipes, and the final button opens.")
