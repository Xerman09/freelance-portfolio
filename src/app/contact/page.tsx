"use client";
import { useState } from "react";
import { portfolioData } from "@/data/portfolio";

const fieldClass =
  "w-full bg-transparent border-0 border-b border-rule-strong px-0 py-2 text-lg text-foreground placeholder:text-slate-400 focus:outline-none focus:border-accent transition-colors";

export default function Contact() {
  const { bio } = portfolioData;
  const [form, setForm] = useState({ name: "", email: "", message: "" });

  // No backend: open the visitor's mail client with the message pre-filled.
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(`Portfolio inquiry from ${form.name}`);
    const body = encodeURIComponent(`${form.message}\n\n— ${form.name} (${form.email})`);
    window.location.href = `mailto:${bio.email}?subject=${subject}&body=${body}`;
  };

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 pt-28 md:pt-36 pb-12">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_1.2fr] gap-14 md:gap-20">
        <div>
          <h1 className="font-display text-4xl md:text-6xl leading-[1.02]">Contact</h1>
          <p className="mt-6 text-lg text-slate-400 leading-relaxed max-w-md">
            For project work, server problems, or just to say hello.
          </p>

          <dl className="mt-12 space-y-5">
            <div>
              <dt className="font-mono text-xs text-slate-500">Email</dt>
              <dd className="mt-1 text-lg"><a href={`mailto:${bio.email}`} className="ink-link break-all">{bio.email}</a></dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-slate-500">Phone</dt>
              <dd className="mt-1 text-lg"><a href={`tel:${bio.phone.replace(/\s/g, "")}`} className="ink-link">{bio.phone}</a></dd>
            </div>
            <div>
              <dt className="font-mono text-xs text-slate-500">Based in</dt>
              <dd className="mt-1 text-lg">Rosales, Pangasinan, Philippines</dd>
            </div>
          </dl>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 md:pt-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="name" className="font-mono text-xs text-slate-400">Your name</label>
            <input id="name" required type="text" placeholder="e.g. Erman Ace Cerujano" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldClass} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="font-mono text-xs text-slate-400">Your email</label>
            <input id="email" required type="email" placeholder="you@company.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={fieldClass} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="message" className="font-mono text-xs text-slate-400">Message</label>
            <textarea id="message" required rows={4} placeholder="Tell me about the project or server issue..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className={`${fieldClass} resize-none`} />
          </div>
          <button
            type="submit"
            className="min-h-[44px] bg-foreground text-background px-6 py-3 text-sm font-medium hover:bg-accent transition-colors cursor-pointer"
          >
            Send message →
          </button>
          <p className="text-xs text-slate-400">This opens your email app with the message filled in.</p>
        </form>
      </div>
    </div>
  );
}
