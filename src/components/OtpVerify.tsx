import { useState } from "react";
import { verifyOtp } from "../api";
import { ShieldCheck, KeyRound, Loader2 } from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import logo from "../assets/logo.png"

interface OtpVerifyProps {
  phone: string;
  onVerified: (token: string) => void;
}

export default function OtpVerify({ phone, onVerified }: OtpVerifyProps) {
  const [otp, setOtp] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleVerify() {
    setLoading(true);
    setMsg("");
    try {
      const res = await verifyOtp(phone, otp);
      if (res.ok && res.session_token) {
        setMsg("Verified ✅ Saving details...");
        onVerified(res.session_token);
      } else {
        setMsg(res.error || "Invalid OTP");
      }
    } catch (error) {
      setMsg("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 px-6">
      <div className="max-w-md w-full bg-white shadow-lg rounded-2xl p-8 text-center">
        <img src={logo} alt="Logo" className="mx-auto mb-4 w-24 h-24" />
        <h2 className="text-xl font-semibold mb-4">Enter OTP sent to WhatsApp</h2>

        <Input
          type="text"
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          placeholder="Enter OTP"
          className="text-center mb-4"
        />

        <Button
          onClick={handleVerify}
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700"
        >
          {loading ? (
            <>
              <Loader2 className="animate-spin mr-2" size={16} />
              Verifying...
            </>
          ) : (
            <>
              <KeyRound className="mr-2" size={16} />
              Verify OTP
            </>
          )}
        </Button>

        {msg && <p className="mt-3 text-gray-700">{msg}</p>}
      </div>
    </div>
  );
}
