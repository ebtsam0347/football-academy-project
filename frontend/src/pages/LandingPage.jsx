import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { enrollmentAPI, programsAPI, mediaUrl } from '../services/api';

const NAV_LINKS = ['Home', 'About', 'Programs', 'Coaches', 'Contact'];

export default function LandingPage() {
  const navigate = useNavigate();
  const [coaches, setCoaches]   = useState([]);
  const [programs, setPrograms] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    enrollmentAPI.publicCoaches().then(r => setCoaches(r.data)).catch(() => {});
    programsAPI.public().then(r => { const d = r.data; setPrograms(Array.isArray(d) ? d : d.results ?? []); }).catch(() => {});
  }, []);

  const scrollTo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    setMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#07090f] text-white overflow-x-hidden">
      {/* ── NAV ──────────────────────────────────────────────── */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-[#07090f]/80 backdrop-blur-xl border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-white/20 flex-shrink-0">
              <img src="/logo.jpg" alt="SFA" className="w-full h-full object-cover" />
            </div>
            <span className="font-bold text-lg tracking-tight">Sialkot Football Academy</span>
          </div>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map(l => (
              <button key={l} onClick={() => scrollTo(l.toLowerCase())}
                className="px-4 py-2 rounded-lg text-sm font-medium text-white/70 hover:text-white hover:bg-white/8 transition-all">
                {l}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button onClick={() => navigate('/track')}
              className="hidden md:block px-4 py-2 rounded-lg text-sm font-medium text-white/70 hover:text-white border border-white/10 hover:border-white/20 transition-all">
              Track Application
            </button>
            <button onClick={() => navigate('/enroll')}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 transition-all shadow-lg shadow-amber-500/25 text-black">
              Enroll Now
            </button>
            <button onClick={() => setMenuOpen(!menuOpen)}
              className="md:hidden w-9 h-9 rounded-lg flex items-center justify-center border border-white/10">
              <div className="space-y-1.5">
                <span className="block w-5 h-0.5 bg-white/70"></span>
                <span className="block w-5 h-0.5 bg-white/70"></span>
                <span className="block w-5 h-0.5 bg-white/70"></span>
              </div>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="md:hidden px-6 pb-4 flex flex-col gap-1 border-t border-white/5">
            {NAV_LINKS.map(l => (
              <button key={l} onClick={() => scrollTo(l.toLowerCase())}
                className="py-2.5 text-left text-sm font-medium text-white/70 hover:text-white">
                {l}
              </button>
            ))}
            <button onClick={() => navigate('/track')} className="py-2.5 text-left text-sm font-medium text-amber-400">
              Track Application
            </button>
          </div>
        )}
      </nav>

      {/* ── HERO ─────────────────────────────────────────────── */}
      <section id="home" className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
        {/* Background blobs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-[600px] h-[600px] bg-amber-500/10 rounded-full blur-[120px]" />
          <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-yellow-400/8 rounded-full blur-[100px]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-amber-600/5 rounded-full blur-[150px]" />
          {/* Grid overlay */}
          <div className="absolute inset-0 opacity-[0.03]"
            style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)', backgroundSize: '60px 60px' }} />
        </div>

        <div className="relative max-w-5xl mx-auto px-6 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400 text-sm font-medium mb-8">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
            Now accepting enrollments for 2025 season
          </div>

          <h1 className="text-5xl md:text-7xl font-black tracking-tight leading-none mb-6">
            Rise Like an{' '}
            <span className="bg-gradient-to-r from-amber-400 to-yellow-300 bg-clip-text text-transparent">
              Eagle
            </span>
          </h1>

          <p className="text-lg md:text-xl text-white/60 max-w-2xl mx-auto mb-10 leading-relaxed">
            Sialkot's premier football academy. Elite coaching, world-class facilities, and a proven pathway from grassroots to professional football.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button onClick={() => navigate('/enroll')}
              className="w-full sm:w-auto px-8 py-4 rounded-xl font-bold text-base text-black bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 shadow-xl shadow-amber-500/30 transition-all hover:scale-105">
              Start Enrollment →
            </button>
            <button onClick={() => scrollTo('programs')}
              className="w-full sm:w-auto px-8 py-4 rounded-xl font-semibold text-base border border-white/10 hover:border-white/20 hover:bg-white/5 transition-all">
              View Programs
            </button>
          </div>

          {/* Stats strip */}
          <div className="mt-20 grid grid-cols-3 gap-8 border-t border-white/5 pt-8">
            {[['200+', 'Athletes Trained'], ['10+', 'Expert Coaches'], ['5+', 'Years Excellence']].map(([n, l]) => (
              <div key={l} className="text-center">
                <div className="text-3xl md:text-4xl font-black bg-gradient-to-r from-amber-400 to-yellow-300 bg-clip-text text-transparent">{n}</div>
                <div className="text-sm text-white/40 mt-1">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ABOUT ────────────────────────────────────────────── */}
      <section id="about" className="py-24 px-6">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-16 items-center">
          <div>
            <div className="text-amber-400 text-sm font-semibold uppercase tracking-widest mb-4">About Us</div>
            <h2 className="text-4xl font-black mb-6 leading-tight">
              Developing Football's<br />Next Generation
            </h2>
            <p className="text-white/60 leading-relaxed mb-6">
              Born in the heart of Sialkot — Pakistan's sporting capital — our academy is building the next generation of football talent. We combine technical excellence with character development, preparing athletes not just for the game but for life.
            </p>
            <p className="text-white/60 leading-relaxed mb-8">
              Our licensed coaches follow internationally recognized curricula, ensuring every player receives world-class instruction regardless of their starting level.
            </p>
            <div className="flex flex-wrap gap-3">
              {['UEFA Licensed Coaches', 'Age 6–18', 'All Skill Levels', 'Monthly Assessments'].map(tag => (
                <span key={tag} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-white/70">{tag}</span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {[
              { icon: '⚽', title: 'Technical Skills', desc: 'Ball control, passing, shooting — mastered through repetition.' },
              { icon: '🧠', title: 'Tactical Intelligence', desc: 'Game reading and decision-making at every level.' },
              { icon: '💪', title: 'Physical Conditioning', desc: 'Age-appropriate fitness programs for peak performance.' },
              { icon: '🏆', title: 'Competitive Play', desc: 'Regular matches and tournaments for real experience.' },
            ].map(({ icon, title, desc }) => (
              <div key={title} className="p-5 rounded-2xl bg-white/3 border border-white/8 hover:bg-white/5 transition-all">
                <div className="text-2xl mb-3">{icon}</div>
                <div className="font-bold mb-2">{title}</div>
                <div className="text-sm text-white/50">{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PROGRAMS ─────────────────────────────────────────── */}
      <section id="programs" className="py-24 px-6 bg-white/[0.02]">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <div className="text-amber-400 text-sm font-semibold uppercase tracking-widest mb-4">Programs</div>
            <h2 className="text-4xl font-black">Training Programs</h2>
            <p className="text-white/50 mt-3 max-w-xl mx-auto">Professional coaching programs tailored to every age group and skill level</p>
          </div>

          {programs.length === 0 ? (
            /* Fallback static cards if no programs in DB yet */
            <div className="grid md:grid-cols-3 gap-6">
              {[
                { name: 'Junior Academy', age: 'Ages 6–10', price: 'Rs. 3,500/mo', icon: '🌱', features: ['Basic ball skills', 'Fun-first approach', '3 sessions/week', 'Parental updates'] },
                { name: 'Youth Elite', age: 'Ages 11–15', price: 'Rs. 5,500/mo', icon: '⭐', features: ['Tactical training', 'Position-specific coaching', '4 sessions/week', 'Monthly assessments'], featured: true },
                { name: 'Advanced Squad', age: 'Ages 16–18', price: 'Rs. 7,500/mo', icon: '🚀', features: ['Pro-level training', 'Competitive matches', '5 sessions/week', 'Scholarship pathways'] },
              ].map(({ name, age, price, icon, features, featured }) => (
                <div key={name} className={`relative p-6 rounded-2xl border transition-all ${featured ? 'bg-gradient-to-b from-amber-500/15 to-yellow-600/5 border-amber-500/30' : 'bg-white/3 border-white/8 hover:bg-white/5'}`}>
                  {featured && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-amber-500 text-black text-xs font-bold">Most Popular</div>}
                  <div className="text-3xl mb-4">{icon}</div>
                  <div className="font-black text-xl mb-1">{name}</div>
                  <div className="text-white/50 text-sm mb-2">{age}</div>
                  <div className="text-amber-400 font-bold text-lg mb-5">{price}</div>
                  <ul className="space-y-2 mb-6">
                    {features.map(f => (
                      <li key={f} className="flex items-center gap-2 text-sm text-white/70">
                        <span className="text-amber-400">✓</span> {f}
                      </li>
                    ))}
                  </ul>
                  <button onClick={() => navigate('/enroll')}
                    className={`w-full py-3 rounded-xl font-semibold text-sm transition-all ${featured ? 'bg-amber-500 hover:bg-amber-400 text-black' : 'border border-white/15 hover:bg-white/8'}`}>
                    Enroll Now
                  </button>
                </div>
              ))}
            </div>
          ) : (
            /* Dynamic programs from database */
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {programs.map((p, idx) => {
                const isFeatured = p.badge === 'popular';
                const isLimited  = p.available_seats <= Math.ceil(p.total_seats * 0.2);
                return (
                  <div key={p.id} className={`relative rounded-2xl border overflow-hidden transition-all hover:scale-[1.02] ${isFeatured ? 'border-amber-500/30 shadow-lg shadow-amber-500/10' : 'border-white/8'}`}>
                    {p.badge && (
                      <div className="absolute top-3 right-3 z-10 px-2.5 py-0.5 rounded-full text-xs font-bold bg-yellow-500 text-black">
                        {p.badge === 'popular' ? '🔥 Popular' : p.badge === 'new' ? '✨ New' : p.badge === 'limited' ? '⚡ Limited' : p.badge === 'free' ? '🎁 Free Trial' : p.badge}
                      </div>
                    )}
                    {/* Banner */}
                    {p.image ? (
                      <img src={mediaUrl(p.image)} alt={p.title} className="w-full h-36 object-cover" />
                    ) : (
                      <div className={`w-full h-36 flex items-center justify-center text-5xl ${isFeatured ? 'bg-gradient-to-br from-amber-900/60 to-yellow-900/60' : 'bg-gradient-to-br from-slate-900/60 to-primary-900/40'}`}>
                        {idx % 3 === 0 ? '🌱' : idx % 3 === 1 ? '⭐' : '🚀'}
                      </div>
                    )}
                    <div className={`p-5 ${isFeatured ? 'bg-gradient-to-b from-amber-500/10 to-transparent' : 'bg-white/[0.03]'}`}>
                      <div className="font-black text-lg mb-1">{p.title}</div>
                      <div className="text-white/50 text-sm mb-3 line-clamp-2">{p.description}</div>

                      <div className="grid grid-cols-2 gap-2 text-xs text-white/50 mb-4">
                        <div className="flex items-center gap-1">👤 {p.age_group}</div>
                        {p.timing && <div className="flex items-center gap-1">🕐 {p.timing}</div>}
                        {p.training_days?.length > 0 && (
                          <div className="flex items-center gap-1 col-span-2">
                            📅 {p.training_days.map(d => d.slice(0,3)).join(', ')}
                          </div>
                        )}
                        <div className={`flex items-center gap-1 ${isLimited ? 'text-orange-400' : ''}`}>
                          🪑 {p.available_seats} seats left{isLimited ? ' ⚠' : ''}
                        </div>
                        {p.registration_deadline && (
                          <div className="flex items-center gap-1 text-red-400/80">
                            ⏰ Deadline: {new Date(p.registration_deadline).toLocaleDateString('en-PK', { month: 'short', day: 'numeric' })}
                          </div>
                        )}
                      </div>

                      {/* Coaches */}
                      {p.coaches_detail?.length > 0 && (
                        <div className="flex items-center gap-1.5 mb-4">
                          {p.coaches_detail.slice(0, 3).map(c => (
                            c.photo
                              ? <img key={c.id} src={mediaUrl(c.photo)} alt={c.full_name} title={c.full_name}
                                  className="w-7 h-7 rounded-full object-cover ring-1 ring-amber-500/30" />
                              : <div key={c.id} title={c.full_name}
                                  className="w-7 h-7 rounded-full bg-amber-500/20 flex items-center justify-center text-xs font-bold text-amber-400">
                                  {c.full_name.charAt(0)}
                                </div>
                          ))}
                          <span className="text-xs text-white/40 ml-1">
                            {p.coaches_detail.slice(0, 3).map(c => c.full_name).join(', ')}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs text-white/40">Monthly Fee</div>
                          <div className="text-amber-400 font-black text-lg">Rs. {Number(p.monthly_fee).toLocaleString()}</div>
                        </div>
                        <button onClick={() => navigate(`/enroll?program=${p.id}`)}
                          className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all ${isFeatured ? 'bg-amber-500 hover:bg-amber-400 text-black shadow-lg shadow-amber-500/30' : 'border border-white/15 hover:bg-white/8'}`}>
                          Enroll Now
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ── COACHES ──────────────────────────────────────────── */}
      <section id="coaches" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <div className="text-amber-400 text-sm font-semibold uppercase tracking-widest mb-4">Our Team</div>
            <h2 className="text-4xl font-black">Expert Coaches</h2>
          </div>

          {coaches.length > 0 ? (
            <div className="grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {coaches.map(c => (
                <div key={c.id} className="p-5 rounded-2xl bg-white/3 border border-white/8 hover:bg-white/6 transition-all text-center">
                  {c.photo ? (
                    <img src={mediaUrl(c.photo)} alt={c.full_name}
                      className="w-20 h-20 rounded-full object-cover mx-auto mb-4 ring-2 ring-amber-500/30" />
                  ) : (
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-400/30 to-yellow-600/30 flex items-center justify-center mx-auto mb-4 text-2xl font-black text-amber-400">
                      {c.full_name.charAt(0)}
                    </div>
                  )}
                  <div className="font-bold">{c.full_name}</div>
                  <div className="text-sm text-amber-400 mt-1">{c.specialisation || 'Coach'}</div>
                  {c.experience && <div className="text-xs text-white/40 mt-1">{c.experience} yrs exp</div>}
                </div>
              ))}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-5">
              {['Head Coach', 'Goalkeeper Coach', 'Fitness Coach'].map(role => (
                <div key={role} className="p-5 rounded-2xl bg-white/3 border border-white/8 text-center">
                  <div className="w-20 h-20 rounded-full bg-white/5 mx-auto mb-4"></div>
                  <div className="font-bold">{role}</div>
                  <div className="text-sm text-amber-400 mt-1">UEFA Licensed</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────── */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="relative p-12 rounded-3xl bg-gradient-to-br from-amber-500/15 to-yellow-600/10 border border-amber-500/20 overflow-hidden">
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-amber-400/10 rounded-full blur-[60px]" />
            </div>
            <div className="relative">
              <h2 className="text-4xl font-black mb-4">Ready to Start Your Journey?</h2>
              <p className="text-white/60 mb-8 text-lg">Enroll today and take the first step toward becoming a professional footballer.</p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <button onClick={() => navigate('/enroll')}
                  className="px-10 py-4 rounded-xl font-bold text-base bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400 shadow-xl shadow-amber-500/30 transition-all hover:scale-105">
                  Apply Now — It's Free
                </button>
                <button onClick={() => navigate('/track')}
                  className="px-8 py-4 rounded-xl font-semibold text-base border border-white/15 hover:bg-white/8 transition-all">
                  Track My Application
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CONTACT ──────────────────────────────────────────── */}
      <section id="contact" className="py-24 px-6 bg-white/[0.02]">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-16">
          <div>
            <div className="text-amber-400 text-sm font-semibold uppercase tracking-widest mb-4">Contact</div>
            <h2 className="text-4xl font-black mb-6">Get in Touch</h2>
            <p className="text-white/60 mb-8">Have questions about our programs? We're here to help you choose the right path for your young athlete.</p>
            <div className="space-y-4">
              {[
                ['📍', 'Location', 'Sports Complex, Sialkot, Punjab, Pakistan'],
                ['📞', 'Phone', '+92 52 0000000'],
                ['📧', 'Email', 'info@sialkotfa.pk'],
                ['🕐', 'Hours', 'Mon–Sat: 7am – 8pm'],
              ].map(([icon, label, value]) => (
                <div key={label} className="flex items-start gap-4">
                  <span className="text-xl mt-0.5">{icon}</span>
                  <div>
                    <div className="text-xs text-white/40 uppercase tracking-wider">{label}</div>
                    <div className="text-white/80 mt-0.5">{value}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={e => e.preventDefault()} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <input placeholder="Your Name" className="col-span-2 sm:col-span-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-amber-500/50 transition-all" />
              <input placeholder="Email" type="email" className="col-span-2 sm:col-span-1 px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-amber-500/50 transition-all" />
            </div>
            <input placeholder="Subject" className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-amber-500/50 transition-all" />
            <textarea rows={4} placeholder="Your message..." className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-white/30 focus:outline-none focus:border-amber-500/50 transition-all resize-none" />
            <button type="submit" className="w-full py-3.5 rounded-xl font-bold text-black bg-gradient-to-r from-amber-400 to-yellow-400 hover:from-amber-300 hover:to-yellow-300 transition-all">
              Send Message
            </button>
          </form>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────── */}
      <footer className="py-8 px-6 border-t border-white/5">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-full overflow-hidden border border-white/15">
              <img src="/logo.jpg" alt="SFA" className="w-full h-full object-cover" />
            </div>
            <span className="font-semibold text-white/70">Sialkot Football Academy</span>
          </div>
          <div className="text-sm text-white/30">© {new Date().getFullYear()} Sialkot Football Academy. All rights reserved.</div>
          <button onClick={() => navigate('/login')} className="text-sm text-white/30 hover:text-white/60 transition-colors">Admin Login</button>
        </div>
      </footer>
    </div>
  );
}
