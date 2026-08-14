"use client";

import React from "react";
import Image from "next/image";

export default function SettingsPage() {
  return (
    <div className="relative h-full">
      {/* Page Header */}
      <header className="mb-8 flex justify-between items-end border-b-4 border-black-border pb-4 relative z-10">
        <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg font-black text-on-background -skew-x-2 uppercase">SYSTEM CONFIG</h2>
        <div className="hidden md:flex gap-2">
          <span className="px-3 py-1 bg-tertiary text-on-tertiary font-label-mono text-label-mono border-2 border-black-border uppercase -skew-x-2 shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">V.2.4</span>
        </div>
      </header>

      {/* Settings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-5xl mx-auto pb-32">
        {/* In-page Navigation (Category Menu) */}
        <aside className="lg:col-span-3">
          <div className="bg-surface border-4 border-black-border brutal-shadow p-2 flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-visible sticky top-8">
            <button className="flex-shrink-0 px-4 py-3 bg-primary text-on-primary font-label-mono text-label-mono text-left border-2 border-black-border -skew-x-2 shadow-[2px_2px_0px_0px_rgba(20,20,20,1)] active:translate-x-1 active:translate-y-1 active:shadow-none transition-all flex items-center justify-between">
              <span>PROFILE</span>
              <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[8px] border-l-on-primary border-b-[6px] border-b-transparent animate-pulse"></div>
            </button>
            <button className="flex-shrink-0 px-4 py-3 bg-surface text-on-surface font-label-mono text-label-mono text-left hover:bg-surface-container-highest transition-colors flex items-center gap-2">
              <span>APPEARANCE</span>
            </button>
            <button className="flex-shrink-0 px-4 py-3 bg-surface text-on-surface font-label-mono text-label-mono text-left hover:bg-surface-container-highest transition-colors flex items-center gap-2">
              <span>API CONFIG</span>
            </button>
          </div>
        </aside>

        {/* Settings Content Forms */}
        <div className="lg:col-span-9 flex flex-col gap-8">
          {/* Section 1: User Profile */}
          <section className="bg-surface border-4 border-black-border p-6 md:p-8 brutal-shadow relative">
            <div className="absolute -top-4 -left-4 bg-tertiary text-on-tertiary px-3 py-1 font-label-mono text-label-mono border-2 border-black-border -rotate-3 z-10 shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">01. PROFILE</div>
            
            <div className="flex flex-col md:flex-row gap-8 mt-4">
              {/* Avatar Selection */}
              <div className="w-full md:w-1/3 flex flex-col items-center gap-4">
                <div className="w-32 h-32 border-4 border-black-border shadow-[6px_6px_0px_0px_rgba(20,20,20,1)] bg-white relative overflow-hidden group">
                  <div className="w-full h-full bg-secondary-container" />
                  <button className="absolute inset-0 bg-primary/80 text-on-primary font-label-mono text-label-mono flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="material-symbols-outlined text-3xl mb-1">change_circle</span>
                    CHANGE
                  </button>
                </div>
                <div className="flex flex-col w-full">
                  <label className="font-label-mono text-label-mono mb-2 uppercase">Avatar ID</label>
                  <input className="w-full bg-surface-container border-4 border-black-border px-4 py-3 font-body-lg text-body-lg text-on-surface focus:outline-none transition-all cursor-not-allowed opacity-70" readOnly type="text" value="AV-9924-X" />
                </div>
              </div>

              {/* Text Fields */}
              <div className="w-full md:w-2/3 flex flex-col gap-6">
                <div className="flex flex-col">
                  <label className="font-label-mono text-label-mono mb-2 uppercase flex items-center gap-2" htmlFor="heroName">
                    <span className="material-symbols-outlined text-[18px]">badge</span>
                    Hero Name
                  </label>
                  <input className="w-full bg-white border-4 border-black-border px-4 py-3 font-body-lg text-body-lg text-on-surface transition-all shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] focus:outline-none focus:border-[#FF2E93] focus:skew-x-[-1deg]" id="heroName" type="text" defaultValue="Kaito Scholar" />
                </div>
                <div className="flex flex-col">
                  <label className="font-label-mono text-label-mono mb-2 uppercase flex items-center gap-2" htmlFor="bio">
                    <span className="material-symbols-outlined text-[18px]">history_edu</span>
                    Class Title / Bio
                  </label>
                  <textarea className="w-full bg-white border-4 border-black-border px-4 py-3 font-body-md text-body-md text-on-surface transition-all shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] resize-none focus:outline-none focus:border-[#FF2E93] focus:skew-x-[-1deg]" id="bio" rows={3} defaultValue="Seeking the ultimate truth through rigorous study and endless quests." />
                </div>
              </div>
            </div>
          </section>

          {/* Section 2: Appearance */}
          <section className="bg-surface border-4 border-black-border p-6 md:p-8 brutal-shadow relative">
            <div className="absolute -top-4 -left-4 bg-secondary text-on-secondary px-3 py-1 font-label-mono text-label-mono border-2 border-black-border -rotate-2 z-10 shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">02. VISUALS</div>
            
            <div className="mt-4">
              <label className="font-label-mono text-label-mono mb-4 block uppercase">System Theme</label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Light Mode Toggle */}
                <label className="cursor-pointer relative">
                  <input defaultChecked className="peer sr-only" name="theme" type="radio" value="light" />
                  <div className="bg-white border-4 border-black-border p-4 flex items-center gap-4 brutal-shadow peer-checked:bg-primary-container peer-checked:text-on-primary-container peer-checked:shadow-[2px_2px_0px_0px_rgba(20,20,20,1)] peer-checked:translate-x-[4px] peer-checked:translate-y-[4px] transition-all">
                    <div className="w-12 h-12 bg-surface-container rounded-full border-2 border-black-border flex items-center justify-center">
                      <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>light_mode</span>
                    </div>
                    <div>
                      <h4 className="font-headline-md text-headline-md text-lg">LIGHT MODE</h4>
                      <p className="font-body-md text-sm opacity-80">Kinetic Ink Active</p>
                    </div>
                  </div>
                </label>
                
                {/* Dark Mode Toggle */}
                <label className="cursor-pointer relative">
                  <input className="peer sr-only" name="theme" type="radio" value="dark" />
                  <div className="bg-surface-container-high border-4 border-black-border p-4 flex items-center gap-4 shadow-[6px_6px_0px_0px_rgba(20,20,20,1)] peer-checked:bg-primary-container peer-checked:text-on-primary-container peer-checked:shadow-[2px_2px_0px_0px_rgba(20,20,20,1)] peer-checked:translate-x-[4px] peer-checked:translate-y-[4px] transition-all hover:bg-surface-container-highest">
                    <div className="w-12 h-12 bg-inverse-surface text-inverse-on-surface rounded-full border-2 border-black-border flex items-center justify-center">
                      <span className="material-symbols-outlined text-3xl">dark_mode</span>
                    </div>
                    <div>
                      <h4 className="font-headline-md text-headline-md text-lg text-on-surface">DARK MODE</h4>
                      <p className="font-body-md text-sm text-on-surface-variant">Midnight Quest</p>
                    </div>
                  </div>
                </label>
              </div>
            </div>
          </section>

          {/* Section 3: API Config */}
          <section className="bg-surface border-4 border-black-border p-6 md:p-8 brutal-shadow relative">
            <div className="absolute -top-4 -left-4 bg-[#FF2E93] text-white px-3 py-1 font-label-mono text-label-mono border-2 border-black-border rotate-1 z-10 shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">03. NETWORK</div>
            
            <div className="mt-4 flex flex-col gap-6">
              <div className="bg-error-container text-on-error-container p-4 border-4 border-black-border flex items-start gap-3 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] -skew-x-1">
                <span className="material-symbols-outlined mt-1">warning</span>
                <div>
                  <h4 className="font-label-mono text-label-mono uppercase mb-1">High Level Magic Required</h4>
                  <p className="font-body-md text-sm">Modifying API keys alters the core mana flow of the Mentor AI. Proceed with extreme caution.</p>
                </div>
              </div>
              
              <div className="flex flex-col">
                <label className="font-label-mono text-label-mono mb-2 uppercase flex items-center gap-2" htmlFor="apiKey">
                  <span className="material-symbols-outlined text-[18px]">key</span>
                  AI Mentor Key
                </label>
                <div className="relative">
                  <input className="w-full bg-white border-4 border-black-border px-4 py-4 pr-12 font-label-mono text-label-mono text-on-surface transition-all shadow-[4px_4px_0px_0px_rgba(20,20,20,1)] tracking-widest focus:outline-none focus:border-[#FF2E93] focus:skew-x-[-1deg]" id="apiKey" type="password" defaultValue="sk-xxxxxxxxxxxxxxxxxxxxxxxx" />
                  <button className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary transition-colors">
                    <span className="material-symbols-outlined">visibility_off</span>
                  </button>
                </div>
                <p className="font-body-md text-sm text-on-surface-variant mt-2">Required for advanced dialogue generation and custom quest writing.</p>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Save Button Action Area */}
      <div className="fixed bottom-8 right-8 z-30">
        <button className="sticker-hover bg-[#39FF14] text-on-background font-headline-md text-headline-md font-black uppercase px-8 py-4 border-4 border-black-border brutal-shadow transition-all -skew-x-3 flex items-center gap-3">
          <span>SAVE CONFIG</span>
          <span className="material-symbols-outlined font-black text-[28px]">save</span>
        </button>
      </div>

      {/* Dialog Box overlay decoration */}
      <div className="fixed bottom-0 right-0 p-8 pointer-events-none hidden lg:block z-50">
        <div className="bg-surface border-4 border-black-border p-4 shadow-[8px_8px_0px_0px_rgba(20,20,20,1)] max-w-xs relative pointer-events-auto mr-56 mb-8">
          <p className="font-body-md text-on-surface leading-tight">"Be sure to save your changes before embarking on your next study session, Hero!"</p>
          <div className="absolute -top-6 -left-4 w-12 h-12 bg-secondary-container border-2 border-black-border rounded-full overflow-hidden">
          </div>
          <div className="w-0 h-0 border-t-[8px] border-t-transparent border-l-[12px] border-l-primary border-b-[8px] border-b-transparent absolute bottom-4 right-4 animate-bounce"></div>
        </div>
      </div>
    </div>
  );
}
