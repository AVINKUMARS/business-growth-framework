import { useState } from "react";
import Poster from "./components/Poster";
import PhoneInput from "./components/PhoneInput";
import OtpVerify from "./components/OtpVerify";
import Topics from "./components/Topics";

function App() {
  const [step, setStep] = useState<"poster" | "phone" | "otp" | "topics">("poster");
  const [phone, setPhone] = useState("");
  const [sessionToken, setSessionToken] = useState("");

  switch (step) {
    case "poster":
      return <Poster onContinue={() => setStep("phone")} />;
    case "phone":
      return <PhoneInput phone={phone} setPhone={setPhone} onNext={() => setStep("otp")} />;
    case "otp":
      return <OtpVerify phone={phone} onVerified={(token) => {
        setSessionToken(token);
        setStep("topics");
      }} />;
    case "topics":
      return <Topics token={sessionToken} />;
    default:
      return null;
  }
}

export default App;
