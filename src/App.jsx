import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Doughnut } from 'react-chartjs-2';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as ReTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from './api';

ChartJS.register(ArcElement, Tooltip, Legend);

const transition = {
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -18 },
  transition: { duration: 0.28 },
};

const navItems = [
  { key: 'dashboard', label: 'Dashboard', path: '/dashboard', accent: 'bg-violet-500' },
  { key: 'playground', label: 'API Playground', path: '/playground', accent: 'bg-cyan-500' },
  { key: 'analytics', label: 'Analytics', path: '/analytics', accent: 'bg-amber-500' },
  { key: 'requests', label: 'Requests', path: '/requests', accent: 'bg-emerald-500' },
  { key: 'keys', label: 'API Keys', path: '/api-keys', accent: 'bg-fuchsia-500' },
  { key: 'settings', label: 'Settings', path: '/settings', accent: 'bg-slate-400' },
];

const getStoredUser = () => {
  const raw = localStorage.getItem('auth_user');
  return raw ? JSON.parse(raw) : null;
};

const saveSession = (token, user) => {
  localStorage.setItem('auth_token', token);
  localStorage.setItem('auth_user', JSON.stringify(user));
};

const clearSession = () => {
  localStorage.removeItem('auth_token');
  localStorage.removeItem('auth_user');
};

const formatPercent = (value) => `${value >= 0 ? '+' : ''}${value.toFixed(1)}%`;

const statusRows = (summary) => [
  ['API Server', 'Healthy', 'bg-emerald-400'],
  ['Redis Layer', 'Memory Mode', 'bg-cyan-400'],
  ['Queue Worker', summary.queuedRequests > 0 ? 'Busy' : 'Idle', summary.queuedRequests > 0 ? 'bg-amber-400' : 'bg-emerald-400'],
  ['Rate Window', `${summary.remainingTokens.minute} left`, 'bg-violet-400'],
];

const buildUsageChart = (summary) => ({
  labels: ['Successful', 'Blocked'],
  datasets: [
    {
      data: [summary.successfulRequests, summary.blockedRequests],
      backgroundColor: ['#22c55e', '#ef4444'],
      borderWidth: 0,
      hoverOffset: 6,
    },
  ],
});

const buildRateLimitDial = (summary) => {
  const capacity = 20;
  const used = Math.min(capacity - summary.remainingTokens.minute, capacity);
  const percent = Math.round((used / capacity) * 100);

  return {
    used,
    percent,
    chart: {
      labels: ['Used', 'Available'],
      datasets: [
        {
          data: [used, Math.max(capacity - used, 0)],
          backgroundColor: ['#8b5cf6', 'rgba(148, 163, 184, 0.16)'],
          borderWidth: 0,
          cutout: '78%',
        },
      ],
    },
  };
};

const productShellClass =
  'min-h-screen bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.16),_transparent_26%),linear-gradient(180deg,#050816_0%,#081024_52%,#0c1630_100%)] text-slate-100';

const authShellClass =
  'min-h-screen bg-[radial-gradient(circle_at_top,_rgba(8,145,178,0.16),_transparent_30%),linear-gradient(135deg,#fff7ed_0%,#eff6ff_50%,#ecfeff_100%)] text-slate-900';

const LandingPage = () => (
  <div className={authShellClass}>
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <motion.header
        {...transition}
        className="rounded-[1.8rem] border border-white/80 bg-white/80 px-5 py-4 shadow-lg shadow-violet-950/5 backdrop-blur sm:px-7"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="rounded-2xl bg-slate-950 px-4 py-3 text-white shadow-lg shadow-slate-950/10">
            <p className="text-xl font-black tracking-tight">
              API<span className="font-semibold text-slate-300">platform</span>
            </p>
          </div>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-600 lg:flex">
            <a href="#features" className="transition hover:text-slate-950">
              Features
            </a>
            <a href="/docs" className="transition hover:text-slate-950">
              Docs
            </a>
            <a href="#pricing" className="transition hover:text-slate-950">
              Pricing
            </a>
            <a href="#about" className="transition hover:text-slate-950">
              About
            </a>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/login"
              className="rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:text-slate-950"
            >
              Log in
            </Link>
            <Link
              to="/signup"
              className="rounded-2xl border border-violet-200 bg-white px-5 py-3 text-sm font-semibold text-violet-700 shadow-lg shadow-violet-500/10 transition hover:border-violet-300 hover:bg-violet-50"
            >
              Get Started
            </Link>
          </div>
        </div>
      </motion.header>

      <motion.section
        {...transition}
        className="relative mt-8 overflow-hidden rounded-[2.5rem] border border-white/80 bg-white/82 px-6 py-10 shadow-2xl shadow-violet-950/10 backdrop-blur sm:px-8 lg:px-10 lg:py-14"
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(circle_at_top,_rgba(139,92,246,0.18),_transparent_62%)]" />
        <div className="pointer-events-none absolute right-12 top-12 hidden h-64 w-64 rounded-full bg-violet-200/25 blur-3xl lg:block" />

        <div className="relative grid gap-12 lg:grid-cols-[1.02fr_0.98fr] lg:items-center">
          <div>
            <span className="inline-flex rounded-full border border-violet-100 bg-violet-50 px-4 py-2 text-xs font-bold uppercase tracking-[0.24em] text-violet-700">
              Smart . Fast . Reliable
            </span>
            <h1 className="mt-9 max-w-3xl text-[2.55rem] font-black leading-[0.98] tracking-tight text-slate-950 sm:text-[3.45rem] lg:mt-7 lg:text-[4.6rem]">
              <span className="md:block">Protect your APIs</span>{' '}
              <span className="md:block">with intelligent</span>{' '}
              <span className="inline-block whitespace-nowrap text-slate-950">
                rate limiting
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600 sm:text-xl">
              Signup with JWT authentication, monitor live API traffic, block abuse, inspect rate limits, and manage protected
              requests from a professional dashboard.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to="/signup"
                className="rounded-2xl border border-slate-200 bg-white px-6 py-4 text-base font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50"
              >
                Get Started
              </Link>
              <a
                href="/docs"
                className="rounded-2xl border border-slate-200 bg-white px-6 py-4 text-base font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50"
              >
                View Docs
              </a>
            </div>
          </div>

          <div className="relative">
            <div className="absolute left-6 top-20 hidden h-56 w-56 rounded-full bg-violet-200/20 blur-3xl lg:block" />

            <div className="relative mx-auto max-w-xl rounded-[2.4rem] border border-white/80 bg-white/88 p-5 shadow-[0_30px_80px_rgba(109,40,217,0.14)]">
              <div className="overflow-hidden rounded-[2rem] border border-violet-200/70 bg-white shadow-[0_18px_50px_rgba(124,58,237,0.1)]">
                <div className="flex items-center rounded-t-[2rem] bg-gradient-to-r from-violet-400 via-violet-300 to-fuchsia-300 px-5 py-5">
                  <div className="flex gap-2">
                    <span className="h-3 w-3 rounded-full bg-white/90" />
                    <span className="h-3 w-3 rounded-full bg-white/70" />
                    <span className="h-3 w-3 rounded-full bg-white/50" />
                  </div>
                </div>

                <div className="space-y-8 px-6 py-6 sm:px-7 sm:py-7">
                  <div className="rounded-[1.4rem] border border-violet-100 bg-violet-50/75 px-5 py-5">
                    <div className="text-2xl font-bold tracking-tight text-violet-700 sm:text-3xl">POST /api/v1/task</div>
                  </div>

                  <div className="h-40 rounded-[1.6rem] bg-[linear-gradient(180deg,rgba(255,255,255,0.96)_0%,rgba(246,245,255,0.98)_100%)] p-4 sm:h-48">
                    <div className="relative h-full overflow-hidden rounded-[1.4rem] border border-slate-100 bg-white/60">
                      <div className="absolute inset-x-4 bottom-0 top-10 rounded-t-[2rem] bg-[linear-gradient(180deg,rgba(168,85,247,0.08)_0%,rgba(168,85,247,0.14)_100%)]" />
                      <svg viewBox="0 0 360 170" className="absolute inset-0 h-full w-full">
                        <path
                          d="M16 118 C68 124, 92 126, 130 116 S196 88, 236 84 S298 88, 344 78"
                          fill="none"
                          stroke="rgba(148,163,184,0.5)"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                        <circle cx="104" cy="120" r="6" fill="#b794f6" stroke="white" strokeWidth="3" />
                        <circle cx="196" cy="92" r="6" fill="#b794f6" stroke="white" strokeWidth="3" />
                        <circle cx="276" cy="82" r="6" fill="#b794f6" stroke="white" strokeWidth="3" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      <motion.section
        {...transition}
        id="features"
        className="mt-8 rounded-[2rem] border border-white/80 bg-white/80 p-4 shadow-xl shadow-violet-950/5 backdrop-blur sm:p-5"
      >
        <div className="grid gap-4 lg:grid-cols-4 lg:gap-0">
          {[
            ['Smart Rate Limiting', 'Protect your APIs with customizable limits and advanced throttling.', 'shield', 'bg-violet-100 text-violet-700'],
            ['Real-time Monitoring', 'Track API traffic, success rates, and blocked requests in real time.', 'bars', 'bg-indigo-100 text-indigo-700'],
            ['Queue Management', 'Automatically queue overflow requests and process efficiently.', 'stack', 'bg-fuchsia-100 text-fuchsia-700'],
            ['Developer Friendly', 'Clean APIs, simple integration, and comprehensive docs.', 'code', 'bg-cyan-100 text-cyan-700'],
          ].map(([title, body, icon, accent], index) => (
            <article
              key={title}
              className={`rounded-[1.4rem] bg-white/85 p-5 lg:rounded-none lg:bg-transparent lg:p-4 ${
                index < 3 ? 'lg:border-r lg:border-slate-200/80' : ''
              }`}
            >
              <div className="flex items-start gap-4">
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${accent}`}>
                  {icon === 'shield' ? (
                    <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
                      <path d="M12 2 5 5v6c0 5 3.4 9.4 7 11 3.6-1.6 7-6 7-11V5l-7-3Zm0 4.1 4 1.7v3.1c0 3.5-2.2 6.7-4 8-1.8-1.3-4-4.5-4-8V7.8l4-1.7Z" />
                    </svg>
                  ) : null}
                  {icon === 'bars' ? (
                    <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
                      <path d="M5 4a1 1 0 0 1 1 1v14a1 1 0 1 1-2 0V5a1 1 0 0 1 1-1Zm7 4a1 1 0 0 1 1 1v10a1 1 0 1 1-2 0V9a1 1 0 0 1 1-1Zm7-6a1 1 0 0 1 1 1v16a1 1 0 1 1-2 0V3a1 1 0 0 1 1-1Z" />
                    </svg>
                  ) : null}
                  {icon === 'stack' ? (
                    <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
                      <path d="M5 5.5A2.5 2.5 0 0 1 7.5 3h9A2.5 2.5 0 0 1 19 5.5v1A2.5 2.5 0 0 1 16.5 9h-9A2.5 2.5 0 0 1 5 6.5v-1Zm0 6A2.5 2.5 0 0 1 7.5 9h9a2.5 2.5 0 0 1 2.5 2.5v1A2.5 2.5 0 0 1 16.5 15h-9A2.5 2.5 0 0 1 5 12.5v-1Zm2.5 7.5A2.5 2.5 0 0 1 5 16.5v-1A2.5 2.5 0 0 1 7.5 13h9a2.5 2.5 0 0 1 2.5 2.5v1a2.5 2.5 0 0 1-2.5 2.5h-9Z" />
                    </svg>
                  ) : null}
                  {icon === 'code' ? (
                    <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
                      <path d="M9.7 16.9a1 1 0 0 1-1.4 0l-4.5-4.2a1 1 0 0 1 0-1.4l4.5-4.2a1 1 0 1 1 1.4 1.4L6 12l3.7 3.5a1 1 0 0 1 0 1.4Zm6 0a1 1 0 0 0 1.4 0l4.5-4.2a1 1 0 0 0 0-1.4l-4.5-4.2a1 1 0 1 0-1.4 1.4L19.4 12l-3.7 3.5a1 1 0 0 0 0 1.4Z" />
                    </svg>
                  ) : null}
                </div>

                <div>
                  <h2 className="text-base font-bold text-slate-950">{title}</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-500">{body}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </motion.section>

      <motion.section
        {...transition}
        id="pricing"
        className="mt-8 rounded-[2rem] border border-white/80 bg-white/80 p-6 shadow-xl shadow-violet-950/5 backdrop-blur sm:p-8"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex rounded-full border border-violet-100 bg-violet-50 px-4 py-2 text-xs font-bold uppercase tracking-[0.24em] text-violet-700">
              Pricing
            </span>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Simple plans for building and scaling</h2>
            <p className="mt-3 text-base leading-7 text-slate-600">
              Start locally in memory mode, move to Redis and MongoDB when you are ready, and keep the same product experience.
            </p>
          </div>
          <Link
            to="/signup"
            className="inline-flex rounded-2xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50"
          >
            Start Free
          </Link>
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-3">
          {[
            {
              name: 'Starter',
              note: 'Best for demos and local development.',
              price: 'Free',
              limit: 'Up to 10k requests/mo',
              badge: 'Local',
              cta: 'Get Started',
              ctaStyle: 'outline',
              items: [
                'Local memory-mode rate limiting',
                '1 Active API Key with basic scopes',
                'Live API testing playground',
                '24-Hour basic dashboard analytics',
              ],
            },
            {
              name: 'Growth',
              note: 'For teams validating real API traffic.',
              price: '$29',
              suffix: '/mo',
              limit: 'Up to 1 Million requests/mo',
              badge: 'Recommended',
              cta: 'Upgrade to Growth',
              ctaStyle: 'gradient',
              featured: true,
              items: [
                'Production-ready Redis rate limiting (Ultra-low latency)',
                'Up to 10 Active API Keys',
                'Advanced key scoping (Read / Write permissions)',
                'Smart queueing and request retry handling',
                'Advanced real-time traffic analytics & graphs',
              ],
            },
            {
              name: 'Scale',
              note: 'For high-throughput infrastructure requiring maximum uptime.',
              price: 'Custom',
              limit: 'Tailored throughput limits',
              badge: 'Advanced',
              cta: 'Contact Sales',
              ctaStyle: 'dark',
              items: [
                'Unlimited / Enterprise-grade request caps',
                'Dedicated Redis + MongoDB persistence clustering',
                'Custom rate-limiting windows (Token bucket / Sliding log)',
                'Deep security monitoring & blocked user insights',
                '24/7 Infrastructure uptime support',
              ],
            },
          ].map(({ name, note, price, suffix, limit, badge, cta, ctaStyle, featured, items }) => (
            <article
              key={name}
              className={`flex rounded-2xl border p-6 shadow-lg transition ${
                featured
                  ? 'border-slate-950 bg-slate-950 text-white shadow-slate-950/15'
                  : 'border-slate-200 bg-white text-slate-950 shadow-violet-950/5'
              } flex-col`}
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-xl font-bold">{name}</h3>
                  <p className={`mt-1.5 text-sm leading-6 ${featured ? 'text-slate-300' : 'text-slate-500'}`}>{note}</p>
                </div>
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-[0.16em] ${
                    featured ? 'border-white/20 bg-white/10 text-white' : 'border-slate-200 bg-slate-50 text-slate-500'
                  }`}
                >
                  {badge}
                </span>
              </div>

              <div className="mt-7 flex items-end gap-1">
                <span className="text-4xl font-black tracking-tight">{price}</span>
                {suffix ? <span className={`pb-1 text-sm font-semibold ${featured ? 'text-slate-300' : 'text-slate-500'}`}>{suffix}</span> : null}
              </div>
              <p className={`mt-2 text-sm font-semibold ${featured ? 'text-emerald-200' : 'text-slate-500'}`}>{limit}</p>

              <div className={`mt-6 flex-1 border-t pt-5 ${featured ? 'border-white/15' : 'border-slate-100'}`}>
                {items.map((item) => (
                  <div key={item} className={`flex items-center gap-3 py-2.5 text-sm ${featured ? 'text-slate-200' : 'text-slate-700'}`}>
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${featured ? 'bg-emerald-300' : 'bg-slate-950'}`} />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
              <Link
                to="/signup"
                className={`mt-6 inline-flex w-full items-center justify-center rounded-2xl px-4 py-3 text-sm font-bold transition ${
                  ctaStyle === 'gradient'
                    ? 'bg-gradient-to-r from-violet-400 via-violet-300 to-fuchsia-300 text-slate-950 hover:brightness-105'
                    : ctaStyle === 'dark'
                      ? 'bg-slate-950 text-white hover:bg-slate-800'
                      : 'border border-slate-300 bg-white text-slate-900 hover:border-slate-400 hover:bg-slate-50'
                }`}
              >
                {cta}
              </Link>
            </article>
          ))}
        </div>
      </motion.section>

      <motion.section
        {...transition}
        id="about"
        className="mt-8 rounded-[2rem] border border-white/80 bg-white/80 p-6 shadow-xl shadow-violet-950/5 backdrop-blur sm:p-8"
      >
        <div className="grid gap-7 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
          <div>
            <span className="inline-flex rounded-full border border-cyan-100 bg-cyan-50 px-4 py-2 text-xs font-bold uppercase tracking-[0.24em] text-cyan-700">
              About
            </span>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Built to keep APIs fast, fair, and protected</h2>
            <p className="mt-4 text-base leading-7 text-slate-600">
              RateShield gives teams a clean way to control API traffic before it becomes noisy, expensive, or unreliable. It combines
              secure authentication, smart rate limits, request tracking, and live analytics so you can see exactly how your protected
              routes are being used.
            </p>
            <p className="mt-4 text-base leading-7 text-slate-600">
              The dashboard is designed for quick decisions: spot blocked requests, review usage trends, test endpoints, and understand
              your system health from one focused workspace.
            </p>
          </div>

          <div className="rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-lg shadow-violet-950/5">
            <h3 className="text-xl font-bold text-slate-950">What this platform helps you do</h3>
            <div className="mt-5 space-y-4">
              {[
                ['Prevent abuse early', 'Limit repeated requests before they slow down your API or affect real users.'],
                ['Understand traffic clearly', 'Track successful, blocked, and queued requests with dashboard analytics that are easy to scan.'],
                ['Test protected flows faster', 'Use the built-in API playground to validate authentication, limits, and endpoint behavior.'],
                ['Grow with confidence', 'Start in local memory mode and move toward Redis or MongoDB when the project needs persistence and scale.'],
              ].map(([title, body]) => (
                <div key={title} className="border-b border-slate-100 pb-4 last:border-b-0 last:pb-0">
                  <h4 className="text-sm font-bold uppercase tracking-[0.16em] text-slate-900">{title}</h4>
                  <p className="mt-1.5 text-sm leading-6 text-slate-500">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </motion.section>
    </div>
  </div>
);

const AuthPage = ({ title, footer, mode, onAuth }) => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const payload = mode === 'signup' ? form : { email: form.email, password: form.password };
      const response = await api.post(endpoint, payload);
      saveSession(response.data.token, response.data.user);
      onAuth(response.data.user);
      navigate('/dashboard');
    } catch (requestError) {
      setError(requestError.response?.data?.error ?? 'Unable to authenticate');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={authShellClass}>
      <div className="mx-auto max-w-xl px-4 py-8 sm:px-6 lg:px-8">
        <motion.div
          {...transition}
          className="rounded-[2rem] border border-white/80 bg-white/88 p-8 shadow-2xl shadow-cyan-950/10 backdrop-blur"
        >
          <Link to="/" className="text-sm font-semibold text-teal-700">
            Back Home
          </Link>
          <h1 className="mt-4 font-serif text-5xl text-slate-950">{title}</h1>
          <p className="mt-3 text-slate-600">{footer}</p>
          <form className="mt-8 space-y-4" onSubmit={submit}>
            {mode === 'signup' && (
              <input
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900"
                placeholder="Full name"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            )}
            <input
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900"
              placeholder="Email"
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
            <input
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900"
              placeholder="Password"
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
            {error ? <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
            <button
              disabled={loading}
              className="w-full rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {loading ? 'Working...' : mode === 'signup' ? 'Create Account' : 'Login'}
            </button>
          </form>
        </motion.div>
      </div>
    </div>
  );
};

const OverviewCard = ({ title, value, delta, tone, subtitle }) => (
  <div className="rounded-2xl border border-slate-800 bg-slate-950/55 px-4 py-2.5 shadow-lg shadow-black/20">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">{title}</p>
        <p className="mt-1.5 text-[1.7rem] font-semibold leading-none text-white">{value}</p>
      </div>
      <span className={`rounded-xl px-2.5 py-1 text-xs font-semibold ${tone}`}>{delta}</span>
    </div>
    <p className="mt-2 text-[11px] leading-5 text-slate-500">{subtitle}</p>
  </div>
);

const chartTooltipStyle = {
  background: '#0f172a',
  border: '1px solid #1e293b',
  borderRadius: '16px',
  color: '#e2e8f0',
};

const demoApiKey = {
  name: 'Primary Client',
  value: 'rg_live_7J4kP9x2LmQ8vC1n',
  scope: 'tasks:read write analytics:view',
  createdAt: '2026-05-24',
};

const useOverviewData = (onAuthFailure) => {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = async () => {
    try {
      setError(null);
      const response = await api.get('/api/dashboard/overview');
      setOverview(response.data);
      return response.data;
    } catch (requestError) {
      setOverview(null);
      setError(requestError);

      if (requestError.response?.status === 401 || requestError.response?.status === 403) {
        onAuthFailure?.();
      }

      throw requestError;
    }
  };

  useEffect(() => {
    refresh().catch(() => null).finally(() => setLoading(false));
  }, [onAuthFailure]);

  return { overview, loading, refresh, error };
};

const AppSidebar = ({ user, onLogout }) => {
  const location = useLocation();

  return (
    <aside className="flex h-full flex-col rounded-[2rem] border border-slate-800 bg-[#07101f]/90 p-5 shadow-2xl shadow-black/25">
      <div className="border-b border-slate-800 pb-5">
        <div className="rounded-2xl bg-slate-950 px-4 py-3 text-white shadow-lg shadow-slate-950/10">
          <p className="text-xl font-black tracking-tight">
            API<span className="font-semibold text-slate-300">platform</span>
          </p>
        </div>
      </div>

      <nav className="mt-6 space-y-2">
        {navItems.map((item) => {
          const active = location.pathname === item.path;
          return (
            <Link
              key={item.key}
              to={item.path}
              className={`flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm transition ${
                active ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
              }`}
            >
              <span className={`h-2.5 w-2.5 rounded-full ${item.accent}`} />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm text-slate-400 transition hover:bg-slate-900 hover:text-slate-100"
        >
          <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
          <span>Logout</span>
        </button>
      </nav>

      <div className="mt-auto rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-amber-400 font-semibold text-white">
            {user.name.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user.name}</p>
            <p className="truncate text-xs text-slate-500">{user.email}</p>
          </div>
        </div>
      </div>
    </aside>
  );
};

const AppHeader = ({ user, title, subtitle }) => (
  <div className="flex flex-wrap items-center justify-between gap-4">
    <div>
      <h1 className="text-2xl font-semibold text-white">{title}</h1>
      <p className="mt-1 text-sm text-slate-400">{subtitle ?? `Welcome back ${user.name}. Here's what's happening with your APIs.`}</p>
    </div>
    <a href="/docs" className="rounded-2xl border border-slate-800 bg-slate-950/55 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-900">
      Docs
    </a>
  </div>
);

const AppLayout = ({ user, onLogout, title, subtitle, children }) => (
  <div className={productShellClass}>
    <div className="mx-auto max-w-[1440px] px-3 py-4 sm:px-4 lg:px-6">
      <motion.div {...transition} className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <AppSidebar user={user} onLogout={onLogout} />
        <main className="rounded-[2rem] border border-slate-800 bg-[#08111f]/88 p-5 shadow-2xl shadow-black/25">
          <AppHeader user={user} title={title} subtitle={subtitle} />
          {children}
        </main>
      </motion.div>
    </div>
  </div>
);

const DashboardHomePage = ({ overview }) => {
  const summary = overview.summary;
  const usageChart = buildUsageChart(summary);
  const rateLimitDial = buildRateLimitDial(summary);
  const totalCount = Math.max(summary.totalRequests, 1);

  const cards = [
    { title: 'Total Requests', value: summary.totalRequests.toLocaleString(), delta: formatPercent(summary.totalRequests ? 18.2 : 0), tone: 'bg-emerald-500/15 text-emerald-300', subtitle: 'vs last 24 hours' },
    { title: 'Blocked Requests', value: summary.blockedRequests.toLocaleString(), delta: formatPercent(summary.blockedRequests ? 12.5 : 0), tone: 'bg-rose-500/15 text-rose-300', subtitle: 'Requests that hit the limiter' },
    { title: 'Successful Requests', value: summary.successfulRequests.toLocaleString(), delta: formatPercent(summary.successfulRequests ? 20.1 : 0), tone: 'bg-emerald-500/15 text-emerald-300', subtitle: 'Protected calls that completed' },
    { title: 'Queue Size', value: summary.queuedRequests.toLocaleString(), delta: `${summary.remainingTokens.minute} left`, tone: 'bg-amber-500/15 text-amber-300', subtitle: 'Minute token reserve' },
  ];

  return (
    <>
      <section className="mt-5 grid grid-cols-2 gap-3.5">
        {cards.map((card) => (
          <OverviewCard key={card.title} {...card} />
        ))}
      </section>

      <section className="mt-4 grid gap-4 xl:grid-cols-[1.35fr_0.9fr_0.75fr]">
        <div className="rounded-2xl border border-slate-800 bg-slate-950/55 p-4">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Requests Over Time</h2>
              <p className="mt-1 text-xs text-slate-500">Last 24 hours of protected traffic</p>
            </div>
            <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-400">Last 24 Hours</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={overview.traffic}>
                <defs>
                  <linearGradient id="dashboardTrafficFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#18253d" />
                <XAxis dataKey="hour" stroke="#64748b" tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" tickLine={false} axisLine={false} />
                <ReTooltip contentStyle={chartTooltipStyle} />
                <Area type="monotone" dataKey="requests" stroke="#8b5cf6" strokeWidth={3} fill="url(#dashboardTrafficFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-950/55 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Requests Distribution</h2>
          <div className="mt-4 flex items-center justify-center">
            <div className="relative h-52 w-52">
              <Doughnut data={usageChart} options={{ plugins: { legend: { display: false } } }} />
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-3xl font-semibold text-white">{summary.totalRequests.toLocaleString()}</p>
                <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Total</p>
              </div>
            </div>
          </div>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                Successful
              </div>
              <span className="text-slate-400">{summary.successfulRequests} ({Math.round((summary.successfulRequests / totalCount) * 100)}%)</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                Blocked
              </div>
              <span className="text-slate-400">{summary.blockedRequests} ({Math.round((summary.blockedRequests / totalCount) * 100)}%)</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-950/55 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Rate Limit Overview</h2>
          <div className="mt-5 flex items-center justify-center">
            <div className="relative h-52 w-52">
              <Doughnut data={rateLimitDial.chart} options={{ plugins: { legend: { display: false } } }} />
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-4xl font-semibold text-violet-300">{rateLimitDial.percent}%</p>
                <p className="mt-1 text-sm text-slate-400">limit used</p>
                <p className="mt-2 text-xs text-slate-500">{rateLimitDial.used} / 20 requests</p>
              </div>
            </div>
          </div>
          <p className="mt-2 text-center text-xs text-slate-500">Remaining minute tokens: {summary.remainingTokens.minute}</p>
        </div>
      </section>
    </>
  );
};

const RequestsStandalonePage = ({ overview }) => (
  <section className="mt-5 grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
    <div className="rounded-2xl border border-slate-800 bg-slate-950/55 p-4">
      <div className="mb-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Recent Requests</h2>
        <p className="mt-1 text-xs text-slate-500">Latest authenticated traffic with live status codes.</p>
      </div>
      <div className="space-y-3">
        {overview.apiUsage.map((item) => (
          <div key={item.id} className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-3 rounded-xl border border-slate-800 bg-[#0b1426] px-3 py-3 text-xs">
            <span className={`rounded-full px-2 py-1 font-semibold ${item.method === 'POST' ? 'bg-fuchsia-500/15 text-fuchsia-300' : 'bg-cyan-500/15 text-cyan-300'}`}>{item.method}</span>
            <span className="truncate text-slate-300">{item.endpoint}</span>
            <span className={item.blocked ? 'text-rose-300' : 'text-emerald-300'}>{item.blocked ? `${item.statusCode} Too Many Requests` : `${item.statusCode} OK`}</span>
            <span className="text-slate-500">{new Date(item.createdAt).toLocaleTimeString()}</span>
          </div>
        ))}
      </div>
    </div>

    <div className="rounded-2xl border border-slate-800 bg-slate-950/55 p-4">
      <div className="mb-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Top Endpoints</h2>
        <p className="mt-1 text-xs text-slate-500">Most frequently requested routes across recent activity.</p>
      </div>
      <div className="space-y-4">
        {overview.topEndpoints.map((item) => (
          <div key={item.endpoint}>
            <div className="mb-2 flex items-center justify-between text-sm">
              <code className="text-slate-300">{item.endpoint}</code>
              <span className="text-slate-500">{item.count}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-800">
              <div className="h-2 rounded-full bg-gradient-to-r from-cyan-500 to-violet-500" style={{ width: `${Math.max((item.count / Math.max(overview.topEndpoints[0]?.count || 1, 1)) * 100, 10)}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

const AnalyticsStandalonePage = ({ overview }) => (
  <>
    <section className="mt-5 grid gap-4 xl:grid-cols-[1fr_1fr]">
      <div className="rounded-2xl border border-slate-800 bg-slate-950/55 p-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Blocked Users</h2>
        <p className="mt-1 text-xs text-slate-500">Who is getting rate-limited the most across the system.</p>
        <div className="mt-5 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={overview.blockedUsers}>
              <CartesianGrid strokeDasharray="3 3" stroke="#18253d" />
              <XAxis dataKey="email" stroke="#64748b" tickLine={false} axisLine={false} />
              <YAxis stroke="#64748b" tickLine={false} axisLine={false} />
              <ReTooltip contentStyle={chartTooltipStyle} />
              <Bar dataKey="blockedRequests" fill="#f97316" radius={[12, 12, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-950/55 p-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Traffic Timeline</h2>
        <p className="mt-1 text-xs text-slate-500">Hourly request volume for your protected endpoints.</p>
        <div className="mt-5 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={overview.traffic}>
              <defs>
                <linearGradient id="analyticsTrafficFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#18253d" />
              <XAxis dataKey="hour" stroke="#64748b" tickLine={false} axisLine={false} />
              <YAxis stroke="#64748b" tickLine={false} axisLine={false} />
              <ReTooltip contentStyle={chartTooltipStyle} />
              <Area type="monotone" dataKey="requests" stroke="#06b6d4" strokeWidth={3} fill="url(#analyticsTrafficFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  </>
);

const PlaygroundStandalonePage = ({ refresh }) => {
  const [tester, setTester] = useState({ endpoint: '/api/v1/task', method: 'POST', body: '{}' });
  const [testerResponse, setTesterResponse] = useState(null);
  const [testerLoading, setTesterLoading] = useState(false);

  const sendRequest = async (event) => {
    event.preventDefault();
    setTesterLoading(true);

    try {
      const response = await api.request({
        url: tester.endpoint,
        method: tester.method,
        data: tester.method === 'GET' ? undefined : JSON.parse(tester.body || '{}'),
      });
      setTesterResponse({ ok: true, status: response.status, data: response.data });
    } catch (requestError) {
      setTesterResponse({
        ok: false,
        status: requestError.response?.status ?? 500,
        data: requestError.response?.data ?? { error: requestError.message },
      });
    } finally {
      setTesterLoading(false);
      await refresh();
    }
  };

  return (
    <section className="mt-5 grid gap-4 xl:grid-cols-[0.95fr_1.05fr]">
      <div className="rounded-2xl border border-slate-800 bg-slate-950/55 p-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">API Playground</h2>
        <p className="mt-1 text-xs text-slate-500">Send authenticated requests and see live responses.</p>
        <form className="mt-5 space-y-4" onSubmit={sendRequest}>
          <div className="grid gap-3 md:grid-cols-[1fr_140px]">
            <input className="rounded-2xl border border-slate-800 bg-[#0b1426] px-4 py-3 text-sm text-slate-100 outline-none placeholder:text-slate-500" value={tester.endpoint} onChange={(event) => setTester({ ...tester, endpoint: event.target.value })} />
            <select className="rounded-2xl border border-slate-800 bg-[#0b1426] px-4 py-3 text-sm text-slate-100 outline-none" value={tester.method} onChange={(event) => setTester({ ...tester, method: event.target.value })}>
              <option>POST</option>
              <option>GET</option>
            </select>
          </div>
          <textarea rows="9" className="w-full rounded-2xl border border-slate-800 bg-[#0b1426] px-4 py-3 font-mono text-sm text-slate-100 outline-none placeholder:text-slate-500" value={tester.body} onChange={(event) => setTester({ ...tester, body: event.target.value })} />
          <button disabled={testerLoading} className="rounded-full bg-gradient-to-r from-violet-500 to-cyan-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/30 transition hover:opacity-90 disabled:opacity-60">
            {testerLoading ? 'Sending...' : 'Send Request'}
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-950/55 p-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Response Inspector</h2>
        <p className="mt-1 text-xs text-slate-500">Rate limit exceeded messages appear here when a request gets queued.</p>
        <pre className="mt-5 min-h-[340px] overflow-auto rounded-2xl border border-slate-800 bg-[#050b17] p-4 text-sm text-slate-100">{testerResponse ? JSON.stringify(testerResponse, null, 2) : 'No request sent yet.'}</pre>
      </div>
    </section>
  );
};

const ApiKeysStandalonePage = ({ user }) => (
  <section className="mt-5 grid gap-4 xl:grid-cols-[1.05fr_0.95fr]">
    <div className="rounded-2xl border border-slate-800 bg-slate-950/55 p-4">
      <div className="mb-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">API Keys</h2>
        <p className="mt-1 text-xs text-slate-500">Use these keys for server-to-server integrations and protected clients.</p>
      </div>
      <div className="rounded-2xl border border-slate-800 bg-[#0b1426] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-white">{demoApiKey.name}</p>
            <p className="mt-1 font-mono text-xs text-cyan-300">{demoApiKey.value}</p>
          </div>
          <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">Active</span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-950 px-3 py-3 text-sm text-slate-400">Scope: {demoApiKey.scope}</div>
          <div className="rounded-xl bg-slate-950 px-3 py-3 text-sm text-slate-400">Created: {demoApiKey.createdAt}</div>
        </div>
      </div>
    </div>

    <div className="rounded-2xl border border-slate-800 bg-slate-950/55 p-4">
      <div className="mb-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Access Profile</h2>
        <p className="mt-1 text-xs text-slate-500">The current signed-in user and recommended integration notes.</p>
      </div>
      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0b1426] p-4">
          <p className="text-sm font-semibold text-white">{user.name}</p>
          <p className="mt-1 text-sm text-slate-400">{user.email}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0b1426] p-4 text-sm leading-7 text-slate-400">
          Store production keys in environment variables, rotate them regularly, and avoid exposing them in browser-based clients.
        </div>
      </div>
    </div>
  </section>
);

const SettingsStandalonePage = ({ user }) => (
  <section className="mt-5 grid gap-4 xl:grid-cols-[1fr_1fr]">
    <div className="rounded-2xl border border-slate-800 bg-slate-950/55 p-4">
      <div className="mb-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Profile Settings</h2>
        <p className="mt-1 text-xs text-slate-500">Your signed-in account information for this protected workspace.</p>
      </div>
      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0b1426] p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Full Name</p>
          <p className="mt-2 text-sm font-semibold text-white">{user.name}</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0b1426] p-4">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Email</p>
          <p className="mt-2 text-sm font-semibold text-white">{user.email}</p>
        </div>
      </div>
    </div>

    <div className="rounded-2xl border border-slate-800 bg-slate-950/55 p-4">
      <div className="mb-4">
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-400">Project Modes</h2>
        <p className="mt-1 text-xs text-slate-500">Quick reminders for how this project behaves in local and production-style setups.</p>
      </div>
      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-800 bg-[#0b1426] p-4 text-sm leading-7 text-slate-400">
          Memory mode is enabled for easy local development. Switch to Redis and MongoDB when you want the full infrastructure-backed flow.
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#0b1426] p-4 text-sm leading-7 text-slate-400">
          Environment-driven config, health endpoints, metrics, retries, and protected routes are already in place for future expansion.
        </div>
      </div>
    </div>
  </section>
);

const ProtectedApp = ({ user, onLogout, page }) => {
  const navigate = useNavigate();
  const handleAuthFailure = () => {
    clearSession();
    navigate('/login', { replace: true });
  };
  const { overview, loading, refresh, error } = useOverviewData(handleAuthFailure);

  if (loading || !overview) {
    if (!loading && error) {
      return (
        <div className={productShellClass}>
          <div className="mx-auto max-w-3xl px-4 py-16">
            <div className="rounded-[2rem] border border-slate-800 bg-[#08111f]/88 p-8 text-slate-200 shadow-2xl shadow-black/25">
              <h1 className="text-2xl font-semibold text-white">Unable to load dashboard</h1>
              <p className="mt-3 text-sm leading-7 text-slate-400">
                Your session may have expired, or the protected dashboard request failed. Please log in again and retry.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleAuthFailure}
                  className="rounded-2xl bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
                >
                  Go to Login
                </button>
                <button
                  type="button"
                  onClick={() => refresh().catch(() => null)}
                  className="rounded-2xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:bg-slate-900"
                >
                  Retry
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className={productShellClass}>
        <div className="mx-auto max-w-7xl px-4 py-8 text-slate-300">Loading dashboard...</div>
      </div>
    );
  }

  if (page === 'dashboard') {
    return (
      <AppLayout user={user} onLogout={onLogout} title="Dashboard">
        <DashboardHomePage overview={overview} />
      </AppLayout>
    );
  }

  if (page === 'playground') {
    return (
      <AppLayout user={user} onLogout={onLogout} title="API Playground" subtitle="Test protected endpoints, inspect responses, and trigger rate-limit behavior live.">
        <PlaygroundStandalonePage refresh={refresh} />
      </AppLayout>
    );
  }

  if (page === 'analytics') {
    return (
      <AppLayout user={user} onLogout={onLogout} title="Analytics" subtitle="Explore requests per hour, blocked users, token usage, and broader traffic trends.">
        <AnalyticsStandalonePage overview={overview} />
      </AppLayout>
    );
  }

  if (page === 'requests') {
    return (
      <AppLayout user={user} onLogout={onLogout} title="Requests" subtitle="Review recent API activity, request outcomes, and the most active endpoints.">
        <RequestsStandalonePage overview={overview} />
      </AppLayout>
    );
  }

  if (page === 'keys') {
    return (
      <AppLayout user={user} onLogout={onLogout} title="API Keys" subtitle="Manage client credentials and integration access details for your protected APIs.">
        <ApiKeysStandalonePage user={user} />
      </AppLayout>
    );
  }

  return (
    <AppLayout user={user} onLogout={onLogout} title="Settings" subtitle="Review account details and project configuration notes for this workspace.">
      <SettingsStandalonePage user={user} />
    </AppLayout>
  );
};

const ProtectedRoute = ({ user, children }) => (user ? children : <Navigate to="/login" replace />);

export default function App() {
  const [user, setUser] = useState(getStoredUser);
  const location = useLocation();
  const navigate = useNavigate();

  const logout = () => {
    clearSession();
    setUser(null);
    navigate('/login');
  };

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<LandingPage />} />
        <Route
          path="/signup"
          element={
            <AuthPage
              title="Signup"
              footer="Create an account to unlock the dashboard and protected API routes."
              mode="signup"
              onAuth={setUser}
            />
          }
        />
        <Route
          path="/login"
          element={
            <AuthPage
              title="Login"
              footer="Authenticate with JWT and continue into the dashboard."
              mode="login"
              onAuth={setUser}
            />
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute user={user}>
              <ProtectedApp user={user} onLogout={logout} page="dashboard" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/playground"
          element={
            <ProtectedRoute user={user}>
              <ProtectedApp user={user} onLogout={logout} page="playground" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/analytics"
          element={
            <ProtectedRoute user={user}>
              <ProtectedApp user={user} onLogout={logout} page="analytics" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/requests"
          element={
            <ProtectedRoute user={user}>
              <ProtectedApp user={user} onLogout={logout} page="requests" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/api-keys"
          element={
            <ProtectedRoute user={user}>
              <ProtectedApp user={user} onLogout={logout} page="keys" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute user={user}>
              <ProtectedApp user={user} onLogout={logout} page="settings" />
            </ProtectedRoute>
          }
        />
      </Routes>
    </AnimatePresence>
  );
}

