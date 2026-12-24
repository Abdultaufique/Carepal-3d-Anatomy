import { CalendarCheck, PhoneCall, ShieldCheck, Video } from 'lucide-react';

const SERVICES = [
  {
    title: 'Telehealth Video Consultation',
    subtitle: 'Connect with primary care & specialists (Simulated UI)',
    badge: 'Available 24/7',
    icon: Video,
  },
  {
    title: 'Home Nursing & Elder Care',
    subtitle: 'CarePal certified nursing visits & vitals check-ins',
    badge: 'CarePal Core',
    icon: ShieldCheck,
  },
  {
    title: 'Lab Diagnostics at Home',
    subtitle: 'CBC, Lipid Panel, HbA1c & Renal Function kits',
    badge: 'Same-Day',
    icon: CalendarCheck,
  },
  {
    title: 'Urgent Care Escalation',
    subtitle: 'Guided red-flag triage & emergency contact card',
    badge: 'Safety',
    icon: PhoneCall,
  },
];

export function ServicesPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-5 px-3 pb-24 pt-4 sm:px-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
          CarePal Services
        </h1>
        <p className="text-xs text-slate-400">
          Prototype care coordination directory matching CarePal&apos;s service flow
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {SERVICES.map((srv) => {
          const Icon = srv.icon;
          return (
            <div key={srv.title} className="glass-card glass-card-hover rounded-3xl p-5">
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1E88FF]/20 text-[#1E88FF]">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-sky-300">
                  {srv.badge}
                </span>
              </div>
              <h2 className="mt-3 text-base font-bold text-white">{srv.title}</h2>
              <p className="mt-1 text-xs text-slate-300">{srv.subtitle}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
