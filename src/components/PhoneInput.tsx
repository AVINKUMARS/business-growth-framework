import { useState } from "react";
import { requestOtp } from "../api";
import { Loader2, MessageCircle } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";

interface PhoneInputProps {
  phone: string;
  setPhone: (val: string) => void;
  onNext: () => void;
}

export default function PhoneInput({ phone, setPhone, onNext }: PhoneInputProps) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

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
        <MessageCircle className="mx-auto text-green-600 mb-4" size={48} />
        <h2 className="text-xl font-semibold mb-4">Enter your WhatsApp Number</h2>

        <Input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="91XXXXXXXXXX"
          className="text-center mb-4"
        />

        <Button
          onClick={sendOtp}
          disabled={loading}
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
