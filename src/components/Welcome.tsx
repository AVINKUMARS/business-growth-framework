import { useEffect, useState } from "react";
import img from "../assets/999 poster.png";
import img1 from "../assets/999poster.png";
import { Button } from "../components/ui/button";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import { requestOtp } from "../api";
import { Input } from "./ui/input";
import logo from "../assets/logo.png"

interface WelcomeProps {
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

export default function Welcome({
  phone,
  setPhone,
  name,
  setName,
  businessName,
  setBusinessName,
  turnover,
  setTurnover,
  onNext,
}: WelcomeProps) {
  const poster = Math.random() < 0.5 ? img : img1;
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [countryCode, setCountryCode] = useState("91");
  const [nationalNumber, setNationalNumber] = useState("");

  useEffect(() => {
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
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 p-6 text-center">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="max-w-sm w-full bg-white shadow-lg p-6 rounded-2xl mb-8">
        <img src={logo} alt="Logo" className="w-24 mx-auto mb-4" />
        <h2 className="text-xl font-semibold mb-4">
          Get Your Free <span className="text-blue-600">Business Framework</span>
        </h2>
        <Input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Name" className="text-center mb-4" />
        <Input type="text" value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Business Name" className="text-center mb-4" />
        <select value={turnover} onChange={(e) => setTurnover(e.target.value)} className="w-full border border-gray-300 rounded-lg p-2 mb-4 text-center focus:ring-2 focus:ring-blue-500 outline-none bg-white">
          <option value="" disabled>Select Annual Turnover</option>
          <option value="0-10L">0 - 10 Lakhs</option>
          <option value="10L-50L">10 Lakhs - 50 Lakhs</option>
          <option value="50L-1Cr">50 Lakhs - 1 Crore</option>
          <option value="1Cr-5Cr">1 Crore - 5 Crores</option>
          <option value="5Cr+">5 Crores+</option>
        </select>
        <div className="flex gap-2 mb-4">
          <select value={countryCode} onChange={(e) => setCountryCode(e.target.value)} className="w-auto border border-gray-300 rounded-lg p-2 focus:ring-2 focus:ring-blue-500 outline-none bg-white">
            <option value="91">+91</option>
            <option value="1">+1</option>
            <option value="44">+44</option>
            <option value="61">+61</option>
          </select>
          <Input type="tel" value={nationalNumber} onChange={(e) => { const value = e.target.value.replace(/\D/g, ""); if (value.length <= 10) { setNationalNumber(value); } }} placeholder="WhatsApp Number" className="text-center" />
        </div>
        <Button onClick={sendOtp} disabled={loading || !isFormValid()} className="w-full bg-green-600 hover:bg-green-700">
          {loading ? (<><Loader2 className="animate-spin mr-2" size={16} /> Sending...</>) : ("Get Started")}
        </Button>
        {message && <p className="mt-3 text-sm text-gray-700">{message}</p>}
      </motion.div>

      <motion.img
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, delay: 0.2 }}
        src={poster}
        alt="Poster"
        className="max-w-sm w-full rounded-2xl shadow-lg"
      />
    </div>
  );
}
