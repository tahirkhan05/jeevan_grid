import { useState } from "react";

export interface AuthUser {
  id: string;        // MongoDB ObjectId (24-char hex) — used as patientId for online API
  name: string;
  phone: string;
  email?: string;
  role: "PATIENT" | "AGENT" | "DOCTOR" | "ADMIN";
}

const USER_KEY = "jeevan_user";
const ACCOUNTS_KEY = "jeevan_accounts";

function simpleHash(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  }
  return h.toString(36);
}

/** Generate a 24-char hex string that looks like a MongoDB ObjectId */
function mongoLikeId(): string {
  const timestamp = Math.floor(Date.now() / 1000).toString(16).padStart(8, "0");
  const random = Array.from({ length: 16 }, () =>
    Math.floor(Math.random() * 16).toString(16),
  ).join("");
  return timestamp + random;
}

type AccountRecord = {
  id: string;
  name: string;
  phone: string;
  email: string;
  hash: string;
  role: AuthUser["role"];
};

function getAccounts(): Record<string, AccountRecord> {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function saveAccounts(accounts: Record<string, AccountRecord>) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  const login = (u: AuthUser) => {
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
  };

  const logout = () => {
    localStorage.removeItem(USER_KEY);
    setUser(null);
  };

  const register = (
    name: string,
    email: string,
    phone: string,
    password: string,
  ): string | null => {
    if (!name.trim() || !email.trim() || !password.trim())
      return "Please fill in all required fields.";
    if (password.length < 6) return "Password must be at least 6 characters.";

    const accounts = getAccounts();
    const key = email.toLowerCase().trim();
    if (accounts[key])
      return "An account with this email already exists. Sign in instead.";

    const id = mongoLikeId(); // 24-char hex — valid as mock ObjectId
    accounts[key] = {
      id,
      name: name.trim(),
      phone: phone.trim(),
      email: key,
      hash: simpleHash(password),
      role: "PATIENT",
    };
    saveAccounts(accounts);
    login({ id, name: name.trim(), phone: phone.trim(), email: key, role: "PATIENT" });
    return null;
  };

  const signIn = (email: string, password: string): string | null => {
    const accounts = getAccounts();
    const key = email.toLowerCase().trim();
    const account = accounts[key];

    if (!account)
      return "No account found with this email. Create an account first.";
    if (account.hash !== simpleHash(password))
      return "Incorrect password. Please try again.";

    login({
      id: account.id,
      name: account.name,
      phone: account.phone,
      email: key,
      role: account.role ?? "PATIENT",
    });
    return null;
  };

  return { user, login, logout, register, signIn, isLoggedIn: !!user };
}
