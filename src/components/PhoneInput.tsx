import { useEffect, useState } from "react";
import { requestOtp } from "../api";
import { Loader2, MessageCircle } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import logo from "../assets/logo.png"

interface PhoneInputProps {
  phone: string;
  setPhone: (val: string) => void;
  name: string;
  setName: (val: string) => void;
  businessName: string;
  setBusinessName: (val: string) => void;
  turnover: string;
  setTurnover: (val: string) => void;
  onNext: () => void;
}

export default function PhoneInput({
  phone,
  setPhone,
  name,
  setName,
  businessName,
  setBusinessName,
  turnover,
  setTurnover,
  onNext,
}: PhoneInputProps) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [countryCode, setCountryCode] = useState("91");
  const [nationalNumber, setNationalNumber] = useState("");

  useEffect(() => {
    // Combine country code and national number to update the parent state
    setPhone(`${countryCode}${nationalNumber}`);
  }, [countryCode, nationalNumber, setPhone]);

  const isFormValid = () =>
    nationalNumber.length === 10 && name && businessName && turnover;

  async function sendOtp() {
    setLoading(true);
    setMessage("");
    try {
      const res = await requestOtp(phone);
      if (res.ok) {
        setMessage("OTP sent via WhatsApp!");
        setTimeout(onNext, 1000);
      } else {
        setMessage(res.error || "Failed to send OTP");
      }
    } catch (error) {
      setMessage("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-white px-6">
      <div className="max-w-md w-full bg-gray-50 shadow-lg p-8 rounded-2xl text-center">
        <img src={logo} alt="Logo" className="mx-auto mb-4 w-24 h-24" />
        <h2 className="text-xl font-semibold mb-4">Enter your WhatsApp Number</h2>

        <Input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your Name"
          className="text-center mb-4"
        />
        <Input
          type="text"
          value={businessName}
          onChange={(e) => setBusinessName(e.target.value)}
          placeholder="Business Name"
          className="text-center mb-4"
        />
        <select
          value={turnover}
          onChange={(e) => setTurnover(e.target.value)}
          className="w-full border border-gray-300 rounded-lg p-2 mb-4 text-center focus:ring-2 focus:ring-blue-500 outline-none bg-white"
        >
          <option value="" disabled>
            Select Annual Turnover
          </option>
          <option value="0-10L">0 - 10 Lakhs</option>
          <option value="10L-50L">10 Lakhs - 50 Lakhs</option>
          <option value="50L-1Cr">50 Lakhs - 1 Crore</option>
          <option value="1Cr-5Cr">1 Crore - 5 Crores</option>
          <option value="5Cr+">5 Crores+</option>
        </select>

        <div className="flex gap-2 mb-4">
          <select
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            className="w-auto border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none bg-white"
          >
            <option value="91">+91</option>
            <option value="1">+1</option>
            <option value="44">+44</option>
            <option value="61">+61</option>
          </select>
          <Input
            type="tel"
            value={nationalNumber}
            onChange={(e) => {
              const value = e.target.value.replace(/\D/g, "");
              // For India, allow 10 digits, or 12 if it starts with 91.
              // For others, allow a flexible length up to 11.
              const maxLength =
                countryCode === "91" && value.startsWith("91") ? 12 : 10;
              if (value.length <= maxLength) {
                setNationalNumber(value);
              }
            }}
            placeholder="Your number"
            className="text-center"
          />
        </div>

        <Button
          onClick={sendOtp}
          disabled={loading || !isFormValid()}
          className="w-full bg-green-600 hover:bg-green-700"
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin mr-2" size={16} />
              Sending...
            </>
          ) : (
            "Send OTP"
          )}
        </Button>

        {message && <p className="mt-3 text-gray-700">{message}</p>}
      </div>
    </div>
  );
}
