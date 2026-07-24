import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";

const SplashScreen = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate("/login", { replace: true });
    }, 2500);

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "#ffffff",
      }}
    >
      <img
        src="/logo.png"
        alt="App Logo"
        style={{
          width: "160px",
          height: "160px",
          borderRadius: "30px",
          boxShadow: "0 10px 30px rgba(0,0,0,.25)",
        }}
      />
    </div>
  );
};

export default SplashScreen;