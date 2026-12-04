import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState } from "react-native";
import { localDateString } from "@/utils/calendarDate";

// Both the dashboard assignment and calendar highlight follow the device's local midnight.
export function useLocalDay() {
  const [today, setToday] = useState(localDateString);
  useFocusEffect(useCallback(() => {
    let timer: ReturnType<typeof setTimeout>;
    function refresh() {
      clearTimeout(timer);
      const now = new Date(); setToday(localDateString(now));
      const midnight = new Date(now); midnight.setHours(24, 0, 0, 0);
      timer = setTimeout(refresh, midnight.getTime() - now.getTime());
    }
    refresh();
    const sub = AppState.addEventListener("change", (state) => { if (state === "active") refresh(); });
    return () => { clearTimeout(timer); sub.remove(); };
  }, []));
  return today;
}
