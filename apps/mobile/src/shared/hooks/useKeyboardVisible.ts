import { useEffect, useState } from "react";
import { Keyboard, Platform } from "react-native";

/**
 * Tracks whether the software keyboard is currently open so fixed bottom bars
 * and tab bars can hide cleanly without overlapping inputs.
 */
export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      setHeight(e.endCoordinates?.height ?? 300);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  return height;
}

export function useKeyboardVisible(): boolean {
  return useKeyboardHeight() > 0;
}
