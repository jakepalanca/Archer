"use client";

import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { changePassword } from "@/lib/auth-actions";

type Account = {
  name: string;
  email: string;
  password: string;
};

export default function Settings() {
  const { data: session } = useSession();

  const [userInfo, setUserInfo] = useState<Account>({
    name: session?.user?.name ?? "",
    email: session?.user?.email ?? "",
    password: "",
  });

  const handlePasswordChange = async (e: any) => {
    e.preventDefault();
    
    const form = e.target;
    const currpass = form.elements.currpass?.value ?? "";
    const newpass = form.elements.newpass?.value ?? "";
    const confirmpass = form.elements.confirmpass?.value ?? "";

    if (!currpass || !newpass || !confirmpass) {
      alert("Please fill in all password fields");
      return;
    }

    if (newpass !== confirmpass) {
      alert("New passwords do not match");
      return;
    }

    // Call server action to update password
    try {
      await changePassword(currpass, newpass);
      alert("Successfully updated password");
      form.reset();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to update password";
      alert(errorMessage);
      console.error("Failed to update password:", err);
    }
  };

  const exportJSON = () => {
    const fileName = "mydata.json";
    const data = new Blob([JSON.stringify(userInfo)], { type: "text/json" });
    const jsonURL = window.URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = jsonURL;
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete your account? This cannot be undone."
    );
    if (!confirmed) return;

    try {
      const res = await fetch("/api/user", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });

      if (res.ok) {
        alert("Account deleted successfully");
        // Sign out and redirect to login
        await signOut({ redirect: true, callbackUrl: "/login" });
      } else {
        alert("Failed to delete account");
      }
    } catch (err) {
      console.error("Failed to delete account:", err);
      alert("Failed to delete account");
    }
  };
  return (
    <main className="max-w-3xl mx-auto text-neutral-700 px-4 py-4">
      <h1 className="text-2xl md:text-3xl font-semibold">Settings</h1>
      <section className="space-y-4 py-4">
        <h2 className="text-xl md:text-2xl font-medium">Profile</h2>
        <div className="w-25 h-25 text-4xl flex items-center justify-center rounded-full border border-neutral-300">
          <span>{userInfo.name.slice(0, 1)}</span>
        </div>
        <div>
          <label>Display Name</label>
          <div
            className="w-full py-2.5 px-6 border border-neutral-300 rounded-xl"
          >{userInfo.name}</div>
        </div>
        <div>
          <label>Email</label>
          <div
            className="w-full py-2.5 px-6 border border-neutral-300 rounded-xl"
          >{userInfo.email}</div>
        </div>
      </section>

      <section className="space-y-4 py-4">
        <h2 className="text-xl md:text-2xl font-medium">Change Password</h2>
        <form onSubmit={handlePasswordChange}>
          <div>
            <label>Current Password</label>
            <input type="password" className="w-full py-2.5 px-6 border border-neutral-300 rounded-xl" name="currpass"></input>
          </div>
          <div>
            <label>New Password</label>
            <input type="password" className="w-full py-2.5 px-6 border border-neutral-300 rounded-xl" name="newpass"></input>
          </div>
          <div>
            <label>Confirm New Password</label>
            <input type="password" className="w-full py-2.5 px-6 border border-neutral-300 rounded-xl" name="confirmpass"></input>
          </div>
          <button type="submit" className="cursor-pointer w-full mt-4 bg-[#554F47] text-white font-medium py-3 px-6 rounded-xl hover:opacity-80 transition-opacity">
            Change Password
          </button>
        </form>
      </section>

      <section className="space-y-4 py-4">
        <h2 className="text-xl md:text-2xl font-medium">Manage Data</h2>
        <div className="gap-3 flex md:flex-row flex-col ">
          <button className="cursor-pointer flex-1 shrink-0 basis-auto bg-[#554F47] text-white font-medium py-3 px-6 rounded-xl hover:opacity-80 transition-opacity"
            onClick={exportJSON}>
            Export Data
          </button>
        </div>
        <button className="cursor-pointer w-full mt-4 bg-[#F93039] text-white font-medium py-3 px-6 rounded-xl hover:opacity-80 transition-opacity"
          onClick={handleDeleteAccount}>
          Delete Account
        </button>
      </section>
    </main>
  );
}
