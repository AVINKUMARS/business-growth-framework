import { useState } from "react";
import Poster from "./components/Poster";
import PhoneInput from "./components/PhoneInput";
import OtpVerify from "./components/OtpVerify";
import Topics from "./components/Topics";
import { updateUserDetails } from "./api";

function App() {
  const [step, setStep] = useState<"poster" | "phone" | "otp" | "topics">("poster");
  const [phone, setPhone] = useState("");
  const [sessionToken, setSessionToken] = useState("");
  const [name, setName] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [turnover, setTurnover] = useState("");

  switch (step) {
    case "poster":
      return <Poster onContinue={() => setStep("phone")} />;
    case "phone":
      return (
        <PhoneInput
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
