"""K2F-39 Android smoke; removes all fixture data on success or failure."""
import argparse

from helpers.android_ui import adb, fill, open_route, scroll_to, snapshot, tap, wait_for
from helpers.workout_sandbox import smoke_title, workout_sandbox


def main(base_url):
    def route(path):
        open_route(path, base_url)

    title = smoke_title("Assignment")
    print("Fixture: " + title, flush=True)
    route("coach/workouts/editor?clientId=2")
    fill("Workout name", title)
    tap("Add exercise")
    tap("Choose Bench Press")
    # Duration and notes deliberately stay blank.
    tap("Assign workout · 1 selected")
    wait_for("Confirm workout assignment?")
    wait_for("Workout: " + title)
    wait_for("Alex Morgan")
    tap("Cancel assignment")
    scroll_to("Assign workout · 1 selected")
    tap("Assign workout · 1 selected")
    adb("shell", "input", "keyevent", "4")
    scroll_to("Assign workout · 1 selected")
    tap("Assign workout · 1 selected")
    tap("Use today")
    tap("Confirm assignment")
    wait_for("Workout Library")
    fill("Search workouts and templates", title)
    tap("Assign or manage " + title)
    scroll_to("Assigned to Alex Morgan")
    tap("Hide actions for " + title)
    for client_id, name in [("2", "Alex Morgan"), ("1", "Spencer"), ("2", "Alex Morgan")]:
        route("coach/workouts?clientId=" + client_id)
        fill("Search workouts and templates", title)
        tap("Assign or manage " + title)
        assert scroll_to("Assign to " + name).get("checked") == "true"
        tap("Hide actions for " + title)
    print("PASS: changing client context refreshes the retained library selection", flush=True)
    route("coach-client/2/workouts")
    scroll_to(title)
    tap("Preview " + title + " as Alex Morgan")
    wait_for(title)
    wait_for("Bench Press")
    print("PASS: editor cancel, Android Back, confirm, coach status and opening as Alex", flush=True)

    route("client/home")
    tap("Change demo workout client")
    tap("Preview workouts for Spencer")
    scroll_to("Demo workout client: Spencer")
    route("client/home/calendar")
    tap("Upcoming")
    assert not any(n.get("text") == title for n in snapshot()), "Alex's workout appeared for Spencer"
    route("client/home")
    tap("Change demo workout client")
    tap("Preview workouts for Alex Morgan")
    scroll_to(title)
    print("PASS: assignment appears for Alex and not Spencer", flush=True)

    route("coach/workouts?clientId=2")
    fill("Search workouts and templates", title)
    tap("View template details for " + title)
    wait_for("Edit template")
    adb("shell", "input", "keyevent", "4")
    assert scroll_to("Search workouts and templates", editable=True).get("text") == title
    tap("Assign or manage " + title)
    tap("Assign workout · 1 selected")
    wait_for("Workout: " + title)
    tap("Cancel assignment")
    tap("Assign workout · 1 selected")
    tap("Confirm assignment")
    scroll_to("Assigned " + title + " to Alex Morgan.")
    route("client/home/calendar")
    # Same title, two independent copies: the first is scheduled for today, the second is undated.
    tap("Upcoming")
    scroll_to(title)
    tap("Unscheduled")
    tap("View workout details for " + title + ", No date set · Unscheduled")
    wait_for("Start Workout")
    wait_for(title)
    adb("shell", "am", "force-stop", "host.exp.exponent")
    route("coach-client/2/workouts")
    route("coach-client/2/workouts")
    scroll_to(title)
    print("PASS: library cancellation/confirmation, repeated assignments and restart persistence", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="exp://127.0.0.1:8081", help="URL of the open Expo Go project")
    args = parser.parse_args()
    with workout_sandbox():
        main(args.base_url)
