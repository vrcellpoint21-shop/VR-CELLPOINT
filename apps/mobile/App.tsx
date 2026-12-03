import { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { MobileUser } from "./src/lib/auth";
import { HomeScreen } from "./src/screens/HomeScreen";
import { LoginScreen } from "./src/screens/LoginScreen";
import { SplashScreen } from "./src/screens/SplashScreen";

type ScreenState = "splash" | "login" | "home";

export default function App() {
  const [screen, setScreen] = useState<ScreenState>("splash");
  const [currentUser, setCurrentUser] = useState<MobileUser | null>(null);

  useEffect(() => {
    if (screen !== "splash") return;
    const timer = setTimeout(() => {
      setScreen("login");
    }, 1500);
    return () => clearTimeout(timer);
  }, [screen]);

  const handleLoginSuccess = (user: MobileUser) => {
    setCurrentUser(user);
    setScreen("home");
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setScreen("login");
  };

  return (
    <>
      <StatusBar style="dark" />
      {screen === "splash" && <SplashScreen />}
      {screen === "login" && <LoginScreen onLoginSuccess={handleLoginSuccess} />}
      {screen === "home" && currentUser && (
        <HomeScreen user={currentUser} onLogout={handleLogout} />
      )}
    </>
  );
}
