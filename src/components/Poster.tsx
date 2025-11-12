import img from "../assets/999 poster.png";
import img1 from "../assets/999poster.png";
import { Button } from "../components/ui/button";
import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";

interface PosterProps {
  onContinue: () => void;
}

export default function Poster({ onContinue }: PosterProps) {
  const poster = Math.random() < 0.5 ? img : img1;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-b from-gray-50 to-gray-100 p-6">
      <motion.img
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
        src={poster}
        alt="Poster"
        className="max-w-sm rounded-2xl shadow-lg mb-8"
      />

      <Button
        onClick={onContinue}
        className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition"
      >
        <Sparkles size={18} />
        Get Started
      </Button>
    </div>
  );
}
