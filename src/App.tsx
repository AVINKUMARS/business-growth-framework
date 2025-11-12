import { useState } from "react";
import Welcome from "./components/Welcome";
import OtpVerify from "./components/OtpVerify";
import Topics from "./components/Topics";
import { updateUserDetails } from "./api";

function App() {
  const [step, setStep] = useState<"welcome" | "otp" | "topics">("welcome");
  const [phone, setPhone] = useState("");
  const [sessionToken, setSessionToken] = useState("");
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [turnover, setTurnover] = useState("");

  switch (step) {
    case "welcome":
      return (
        <Welcome
          phone={phone}
          setPhone={setPhone}
          name={name}
          setName={setName}
          businessName={businessName}
          setBusinessName={setBusinessName}
          turnover={turnover}
          setTurnover={setTurnover}
          onNext={() => setStep("otp")}
        />
      );
    case "otp":
      return (
        <OtpVerify
          phone={phone}
          onVerified={async (token) => {
            setSessionToken(token);
            // Now, save the user details with the new session token
            await updateUserDetails(token, {
              name,
              business_name: businessName,
              turnover,
            });

            // Send user details to the telegram API
            try {
              const telegramUrl = import.meta.env.VITE_TELEGRAM_WEBHOOK_URL;
              if (telegramUrl) {
                await fetch(telegramUrl, {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    name,
                    business_name: businessName,
                    turnover,
                    phone_number: phone,
                  }),
                });
              }
            } catch (error) {
              console.error("Failed to send details to Telegram:", error);
            }
            setStep("topics");
          }}
        />
      );
    case "topics":
      return <Topics token={sessionToken} />;
    default:
      return null;
  }
}

export default App;
