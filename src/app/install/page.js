"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Smartphone, Download, Share, MoreVertical, CheckCircle2, ArrowRight, Shirt } from "lucide-react";

export default function InstallPage() {
  const [canPrompt, setCanPrompt] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [isIos, setIsIos] = useState(false);

  useEffect(() => {
    setIsIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setInstalled(true);
    }
    if (window.__pwaPrompt) setCanPrompt(true);
    const onReady = () => setCanPrompt(true);
    const onInstalled = () => setInstalled(true);
    window.addEventListener("pwa-prompt-ready", onReady);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("pwa-prompt-ready", onReady);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const installNow = async () => {
    const prompt = window.__pwaPrompt;
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    if (outcome === "accepted") setInstalled(true);
    window.__pwaPrompt = null;
    setCanPrompt(false);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-4 py-10 text-white">
      <div className="w-full max-w-md space-y-6 rounded-3xl border border-white/10 bg-white/10 p-6 shadow-2xl backdrop-blur-lg sm:p-8">
        <div className="flex items-center gap-3.5">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white text-slate-900 shadow-lg">
            <Shirt size={28} />
          </span>
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight">StockMate App</h1>
            <p className="text-xs text-slate-300">Install on your phone for instant access</p>
          </div>
        </div>

        {installed ? (
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/20 p-4 text-sm text-emerald-100">
            <p className="flex items-center gap-2 font-bold">
              <CheckCircle2 size={18} /> App is installed!
            </p>
            <p className="mt-1 text-xs opacity-90">Open StockMate from your phone home screen anytime.</p>
          </div>
        ) : canPrompt ? (
          <button
            type="button"
            onClick={installNow}
            className="btn w-full bg-white py-3.5 text-base font-bold text-slate-900 shadow-lg hover:bg-slate-100"
          >
            <Download size={20} /> Install App Now
          </button>
        ) : isIos ? (
          <div className="space-y-3 rounded-2xl border border-white/15 bg-white/5 p-4 text-sm">
            <p className="font-bold text-indigo-200">iPhone / iPad (Safari) Install Guide:</p>
            <ol className="list-decimal space-y-2 pl-4 text-xs text-slate-200">
              <li>
                Tap the <Share size={14} className="mx-1 inline text-sky-300" /> <b>Share</b> button at the bottom of Safari.
              </li>
              <li>
                Scroll down and tap <b>&ldquo;Add to Home Screen&rdquo;</b>.
              </li>
              <li>Tap <b>Add</b> — StockMate will appear like a native app!</li>
            </ol>
          </div>
        ) : (
          <div className="space-y-3 rounded-2xl border border-white/15 bg-white/5 p-4 text-sm">
            <p className="font-bold text-indigo-200">Android (Chrome / Edge) Install Guide:</p>
            <ol className="list-decimal space-y-2 pl-4 text-xs text-slate-200">
              <li>
                Tap the <MoreVertical size={14} className="mx-0.5 inline text-sky-300" /> <b>Menu</b> icon at the top right of your browser.
              </li>
              <li>
                Tap <b>&ldquo;Install app&rdquo;</b> or <b>&ldquo;Add to Home screen&rdquo;</b>.
              </li>
              <li>Confirm <b>Install</b> — StockMate opens fullscreen like a mobile app!</li>
            </ol>
          </div>
        )}

        <div className="flex flex-col gap-2 pt-2">
          <Link href="/dashboard" className="btn btn-brand w-full py-3">
            <Smartphone size={17} /> Open Dashboard <ArrowRight size={16} />
          </Link>
          <Link href="/login" className="btn border border-white/20 bg-white/5 text-white hover:bg-white/10">
            Log in to your business
          </Link>
        </div>
      </div>
    </div>
  );
}
