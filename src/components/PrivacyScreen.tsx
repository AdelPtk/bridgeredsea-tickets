import { useEffect, useState } from "react";

export default function PrivacyScreen() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 500);
    return () => clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div className="fixed inset-0 bg-white z-[9999] flex items-center justify-center transition-opacity duration-500 opacity-0 pointer-events-none">
      <div className="text-2xl text-gray-400">Loading...</div>
    </div>
  );
}
