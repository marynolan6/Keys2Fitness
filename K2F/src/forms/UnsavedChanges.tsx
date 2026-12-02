import { useIsFocused, usePreventRemove } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type PropsWithChildren, type RefObject } from "react";
import { Keyboard, Text, View } from "react-native";
import { ActionButton } from "@/components/ActionButton";
import { MediaSheet } from "@/components/MediaSheet";
import { builderStyles } from "@/components/WorkoutBuilderControls";
import { textStyles } from "@/theme";

type Exit = (action: () => void) => void;
const ActiveEditor = createContext<RefObject<Exit | null> | null>(null);

// Tabs can hide a route without removing it. Only the focused editor handles those exits.
export function FormExitProvider({ children }: PropsWithChildren) {
  const editor = useRef<Exit | null>(null);
  return <ActiveEditor.Provider value={editor}>{children}</ActiveEditor.Provider>;
}

export function useGuardedNavigation(): Exit {
  const editorRef = useContext(ActiveEditor);
  return action => { if (editorRef?.current) editorRef.current(action); else action(); };
}

// Pass the editable fields in a stable order, excluding picker, error and loading state.
export function useDraftChanged(fields: unknown) {
  const current = JSON.stringify(fields);
  const [initial] = useState(current);
  return initial !== current;
}

export function UnsavedLabel() {
  return <Text accessibilityLiveRegion="polite" style={textStyles.label}>Unsaved changes</Text>;
}

export function useUnsavedChanges(dirty: boolean, discardDraft?: () => void, saving = false) {
  const editorRef = useContext(ActiveEditor);
  const focused = useIsFocused();
  const pending = useRef<(() => void) | null>(null);
  const [asking, setAsking] = useState(false);
  const ask = useCallback((action: () => void) => {
    if (pending.current) return;
    pending.current = action; Keyboard.dismiss(); setAsking(true);
  }, []);
  const clear = useCallback(() => { pending.current = null; setAsking(false); }, []);
  const disable = usePreventRemove(focused && (dirty || saving), ({ repeat }) => {
    if (!saving) ask(() => { discardDraft?.(); repeat(); });
  });
  const leave = useCallback((action: () => void) => {
    if (saving) return;
    if (dirty) ask(() => { disable(); action(); });
    else action();
  }, [ask, dirty, disable, saving]);
  useLayoutEffect(() => {
    if (!editorRef || !focused || (!dirty && !saving)) return;
    const guard: Exit = next => leave(() => { discardDraft?.(); next(); });
    editorRef.current = guard;
    return () => { if (editorRef.current === guard) editorRef.current = null; };
  }, [dirty, discardDraft, editorRef, focused, leave, saving]);
  useEffect(() => { if (focused && dirty) return clear; }, [clear, dirty, focused]);
  const confirmation = focused && asking && dirty ? <MediaSheet title="Discard unsaved changes?" onClose={clear} footer={<View style={builderStyles.field}>
    <ActionButton label="Keep Editing" onPress={clear} />
    <ActionButton label="Discard Changes" danger onPress={() => { const next = pending.current; clear(); next?.(); }} />
  </View>}>
    <Text style={textStyles.body}>Your edits haven’t been saved. Keep editing or leave without saving them.</Text>
  </MediaSheet> : null;
  return { leave, confirmation, markSaved: disable };
}
