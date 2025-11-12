import { useEffect, useState } from "react";
import { getTopics, selectTopic } from "../api";
import { FileText, Loader2, Download } from "lucide-react";
import { Button } from "../components/ui/button";
import logo from "../assets/logo.png"

interface Topic {
  id: number;
  name: string;
}

interface SelectedTopic {
  id: number;
  name: string;
  url: string;
}

interface TopicsProps {
  token: string;
}

export default function Topics({ token }: TopicsProps) {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selected, setSelected] = useState<SelectedTopic | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      const res = await getTopics(token);
      setLoading(false);

      if (res.ok && res.topics) {
        setTopics(res.topics);
        if (res.alreadySelected && res.selected) {
          setSelected(res.selected);
        }
      } else {
        setMessage(res.error || "Failed to load topics");
      }
    }

    load();
  }, [token]);

  async function chooseTopic(id: number) {
    setFetching(true);
    setMessage("");
    try {
      const res = await selectTopic(token, id);
      if (res.ok && res.url && res.topic) {
        // ✅ Fix: include URL in selected topic
        setSelected({ ...res.topic, url: res.url });
        window.open(res.url, "_blank");
      } else {
        setMessage(res.message || res.error || "Failed to select topic");
      }
    } finally {
      setFetching(false);
    }
  }

  // 🔄 Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen text-gray-500">
        <Loader2 className="animate-spin" size={28} />
        <span className="ml-2">Loading topics...</span>
      </div>
    );
  }

  // ✅ Selected topic view
  if (selected) {
    return (
      <div className="text-center mt-20">
        <img src={logo} alt="Logo" className="mx-auto mb-4 w-24 h-24" />
        <h2 className="text-2xl mb-4">You already selected:</h2>
        <p className="font-semibold mb-2">{selected.name}</p>

        <a
          href={selected.url}
          className="inline-flex items-center gap-2 text-blue-600 underline"
          target="_blank"
          rel="noreferrer"
        >
          <Download size={18} />
          Download PDF
        </a>

        <div className="mt-6">
          {/* ✅ Removed unsupported asChild prop */}
          <Button className="bg-green-600 hover:bg-green-700 text-white">
            <a href={import.meta.env.VITE_MEMBER_URL}>Become a Member to acess more 
            Frameworks 
            </a>
          </Button>
        </div>
      </div>
    );
  }

  // 📋 Topic list view
  return (
    <div className="max-w-3xl mx-auto mt-10 p-6">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-center">
          Choose Your Free Business Framework
        </h2>
        <p className="text-right text-green-600 font-bold">Credits: 1 Left</p>
      </div>

      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {topics.map((t) => (
          <li
            key={t.id}
            onClick={() => chooseTopic(t.id)}
            className={`flex items-center gap-3 border p-4 rounded-lg cursor-pointer hover:bg-gray-100 transition ${
              fetching ? "opacity-50 pointer-events-none" : ""
            }`}
          >
            <FileText size={20} className="text-gray-600" />
            {t.name}
          </li>
        ))}
      </ul>

      {message && (
        <p className="mt-6 text-center text-red-600 font-medium">{message}</p>
      )}
    </div>
  );
}
