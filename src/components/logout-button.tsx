"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";

export default function LogoutButton() {
  const [loading, setLoading] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        setLoading(true);
        signOut({ callbackUrl: "/login" });
      }}
      disabled={loading}
      className="btn-secondary"
    >
      {loading ? "Keluar..." : "Keluar"}
    </button>
  );
}
