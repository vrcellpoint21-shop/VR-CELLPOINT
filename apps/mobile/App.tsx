import { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { MobileUser } from "./src/lib/auth";
import { B2BApplicationSummary } from "./src/lib/b2b";
import { B2BApplicationStatusScreen } from "./src/screens/B2BApplicationStatusScreen";
import { B2BRegistrationScreen } from "./src/screens/B2BRegistrationScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { LoginScreen } from "./src/screens/LoginScreen";
import { SplashScreen } from "./src/screens/SplashScreen";

type ScreenState = "splash" | "login" | "b2b_register" | "b2b_status" | "home";

export default function App() {
  const [screen, setScreen] = useState<ScreenState>("splash");
  const [currentUser, setCurrentUser] = useState<MobileUser | null>(null);
  const [b2bSummary, setB2bSummary] = useState<B2BApplicationSummary | null>(null);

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
      {screen === "login" && (
        <LoginScreen
          onLoginSuccess={handleLoginSuccess}
          onPressRegister={(mode) => {
            if (mode === "B2B") {
              setScreen("b2b_register");
            }
          }}
        />
      )}
      {screen === "b2b_register" && (
        <B2BRegistrationScreen
          onBack={() => setScreen("login")}
          onSubmitted={(summary) => {
            setB2bSummary(summary);
            setCurrentUser({
              id: "b2b-applicant-session",
              fullName: summary.businessName,
              email: "",
              mobileNumber: "",
              customerType: "B2B_APPLICANT",
              businessName: summary.businessName,
            });
            setScreen("b2b_status");
          }}
        />
      )}
      {screen === "b2b_status" && b2bSummary && (
        <B2BApplicationStatusScreen
          application={b2bSummary}
          onBrowseRetail={() => setScreen("home")}
          onUpdateDocuments={() => setScreen("b2b_register")}
        />
      )}
      {screen === "home" && currentUser && (
        <HomeScreen user={currentUser} onLogout={handleLogout} />
      )}
    </>
  );
}
