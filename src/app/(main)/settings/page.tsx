"use client";

import { useState, useRef, useEffect } from "react";
import { useTheme } from "next-themes";
import { Panel } from "@/components/comic/Panel";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("/default_avatar.jpg");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [showAdvanced, setShowAdvanced] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then(res => res.json())
      .then(data => {
        if (data.name) setName(data.name);
        if (data.bio) setBio(data.bio);
        if (data.avatarUrl) setAvatarUrl(data.avatarUrl);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setAvatarFile(file);
      setAvatarUrl(URL.createObjectURL(file));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("bio", bio);
      if (avatarFile) formData.append("avatar", avatarFile);

      const res = await fetch("/api/settings", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        setAvatarUrl(data.avatarUrl);
        alert("Profile saved successfully!");
      } else {
        alert("Failed to save profile.");
      }
    } catch (e) {
      console.error(e);
      alert("Error saving profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center font-headline-md animate-pulse">Loading Config...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <div className="mb-12">
        <h1 className="font-display-xl text-4xl text-primary -skew-x-4 uppercase tracking-tighter">Configuration</h1>
      </div>

      <div className="space-y-8">
        <Panel color="var(--paper)" className="border-4 border-black-border brutal-shadow p-6">
          <h2 className="font-headline-lg text-2xl uppercase text-on-surface mb-6 border-b-4 border-black-border pb-2">
            Student Profile
          </h2>
          <form onSubmit={handleSave} className="space-y-6">
            <div className="flex flex-col md:flex-row gap-8 items-start">
              <div className="flex flex-col items-center gap-4">
                <div 
                  className="w-32 h-32 border-4 border-black-border bg-surface-container-high rounded-full overflow-hidden flex items-center justify-center cursor-pointer hover:opacity-80 transition-opacity relative group"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/50 hidden group-hover:flex items-center justify-center">
                    <span className="material-symbols-outlined text-white">edit</span>
                  </div>
                </div>
                <input type="file" ref={fileInputRef} onChange={handleAvatarChange} accept="image/*" className="hidden" />
                <button type="button" onClick={() => fileInputRef.current?.click()} className="font-label-mono text-xs uppercase font-bold text-primary hover:underline">
                  Change Photo
                </button>
              </div>

              <div className="flex-1 space-y-4 w-full">
                <div className="space-y-2">
                  <label className="block text-sm font-label-mono font-bold uppercase text-on-surface-variant">Display Name</label>
                  <input 
                    type="text" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full border-4 border-black-border p-3 text-lg font-bold outline-none focus:ring-4 ring-primary bg-surface" 
                  />
                </div>
                <div className="space-y-2">
                  <label className="block text-sm font-label-mono font-bold uppercase text-on-surface-variant">Student Bio</label>
                  <textarea 
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={3}
                    className="w-full border-4 border-black-border p-3 text-lg font-bold outline-none focus:ring-4 ring-primary bg-surface" 
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end pt-4">
              <button 
                type="submit" 
                disabled={saving}
                className="bg-primary text-white font-headline-md text-xl py-3 px-8 border-4 border-black-border brutal-shadow sticker-hover transition-all uppercase -skew-x-2 disabled:opacity-50"
              >
                {saving ? "SAVING..." : "SAVE PROFILE"}
              </button>
            </div>
          </form>
        </Panel>

        <Panel color="var(--paper)" className="border-4 border-black-border brutal-shadow p-6">
          <h2 className="font-headline-lg text-2xl uppercase text-on-surface mb-6 border-b-4 border-black-border pb-2">
            Appearance
          </h2>
          <div className="flex gap-4">
            <button
              onClick={() => setTheme("light")}
              className={`flex-1 py-4 border-4 border-black-border font-headline-md uppercase text-lg transition-transform -skew-x-2 ${
                theme === "light" ? "bg-primary text-white scale-105 brutal-shadow" : "bg-surface text-on-surface hover:bg-surface-variant"
              }`}
            >
              Light Mode
            </button>
            <button
              onClick={() => setTheme("dark")}
              className={`flex-1 py-4 border-4 border-black-border font-headline-md uppercase text-lg transition-transform -skew-x-2 ${
                theme === "dark" ? "bg-primary text-white scale-105 brutal-shadow" : "bg-surface text-on-surface hover:bg-surface-variant"
              }`}
            >
              Dark Mode
            </button>
          </div>
        </Panel>

        <div className="border-4 border-black-border bg-surface brutal-shadow">
          <button 
            type="button" 
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full p-4 flex justify-between items-center bg-surface-container-high hover:bg-surface-variant transition-colors"
          >
            <span className="font-headline-md text-xl uppercase font-bold text-on-surface flex items-center gap-2">
              <span className="material-symbols-outlined">settings_suggest</span>
              Advanced Options
            </span>
            <span className="material-symbols-outlined font-bold text-2xl transition-transform" style={{ transform: showAdvanced ? "rotate(180deg)" : "rotate(0deg)" }}>
              expand_more
            </span>
          </button>
          
          {showAdvanced && (
            <div className="p-6 border-t-4 border-black-border space-y-4">
              <div className="bg-error-container text-on-error-container p-4 border-2 border-error mb-4 font-label-mono text-sm">
                <strong>Important:</strong> The Google Gemini API key is configured securely on the backend (`.env.local`). It is used to power intelligent Study Plan generation and the AI Study Mentor. 
              </div>
              <div className="space-y-2 opacity-50 pointer-events-none">
                <label className="block text-sm font-label-mono font-bold uppercase text-on-surface-variant">Google Gemini API Key</label>
                <div className="w-full border-4 border-black-border p-3 text-lg font-bold bg-surface-variant flex items-center justify-between">
                  <span>••••••••••••••••••••••••••••••••</span>
                  <span className="material-symbols-outlined text-success">check_circle</span>
                </div>
                <p className="text-xs font-label-mono text-on-surface-variant">Managed by Server Environment</p>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
