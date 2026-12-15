import { useState } from "react";
import { login } from "../../api/admin";
import { input, primary } from "./ui";

export default function LoginForm({ onSignedIn }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onSignedIn(await login(email, password));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mx-auto mt-4 w-full max-w-sm space-y-3 rounded-[28px] bg-white p-5 md:p-6">
      <h1 className="font-display text-3xl font-extrabold">Admin sign in</h1>
      <label className="block text-sm font-semibold">
        Email
        <input
          type="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={`${input} mt-1 font-normal`}
        />
      </label>
      <label className="block text-sm font-semibold">
        Password
        <input
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={`${input} mt-1 font-normal`}
        />
      </label>
      {error && <p role="alert" className="rounded-2xl bg-[#FDECEE] px-4 py-2 text-sm">{error}</p>}
      <button disabled={busy} className={`${primary} w-full`}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
