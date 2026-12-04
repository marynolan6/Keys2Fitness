"""Check that Nutrition scrolls behind the floating bar and its final button is reachable."""
import argparse
import time

from helpers.android_ui import adb, bounds, snapshot, tap_node, wait_for


def check(base_url):
    adb("shell", "am", "start", "-W", "-a", "android.intent.action.VIEW", "-d",
        base_url.rstrip("/") + "/--/client/home/nutrition", "-p", "host.exp.exponent")
    nodes = wait_for("Previous day")
    bar = next(n for n in nodes if n.get("resource-id") == "k2f-tab-bar")
    scroll = next(n for n in nodes if n.get("class") == "android.widget.ScrollView")
    left, top, _, bottom = bounds(bar)
    assert bounds(scroll)[3] > bottom, "The scroll viewport stops at the navigation footer"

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
    print("PASS: Nutrition scrolls beneath the bar, its corner passes swipes, and the final button opens.")
