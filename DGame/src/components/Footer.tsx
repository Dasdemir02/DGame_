import { Gamepad2, Github, Twitter, Youtube, Instagram } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-gaming-dark border-t border-gaming-border py-20 px-6 md:px-12">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-16 max-w-[1600px] mx-auto">
        <div className="col-span-1 md:col-span-2">
          <div className="flex items-center gap-2 mb-6">
            <div className="w-10 h-10 bg-gaming-primary rounded-xl flex items-center justify-center">
              <Gamepad2 className="text-white w-6 h-6" />
            </div>
            <span className="font-display text-2xl font-black tracking-tighter text-gaming-primary neon-text">DGAME.</span>
          </div>
          <p className="text-slate-500 max-w-sm mb-8 leading-relaxed font-light">
            Bringing the next generation of web gaming to your browser. High performance, zero latency, infinite fun. Founded 2026.
          </p>
          <div className="flex gap-4">
            <button className="w-10 h-10 rounded-xl bg-slate-800/50 border border-slate-700 flex items-center justify-center hover:bg-gaming-primary hover:text-white transition-all text-slate-400">
              <Twitter className="w-5 h-5" />
            </button>
            <button className="w-10 h-10 rounded-xl bg-slate-800/50 border border-slate-700 flex items-center justify-center hover:bg-gaming-primary hover:text-white transition-all text-slate-400">
              <Youtube className="w-5 h-5" />
            </button>
            <button className="w-10 h-10 rounded-xl bg-slate-800/50 border border-slate-700 flex items-center justify-center hover:bg-gaming-primary hover:text-white transition-all text-slate-400">
              <Instagram className="w-5 h-5" />
            </button>
            <button className="w-10 h-10 rounded-xl bg-slate-800/50 border border-slate-700 flex items-center justify-center hover:bg-gaming-primary hover:text-white transition-all text-slate-400">
              <Github className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div>
          <h4 className="font-display font-bold text-sm tracking-widest uppercase mb-6 text-slate-200">Platform</h4>
          <ul className="space-y-4 text-sm text-slate-500 font-light">
            <li><a href="#" className="hover:text-gaming-primary transition-colors">Games Library</a></li>
            <li><a href="#" className="hover:text-gaming-primary transition-colors">Tournaments</a></li>
            <li><a href="#" className="hover:text-gaming-primary transition-colors">Digital Store</a></li>
            <li><a href="#" className="hover:text-gaming-primary transition-colors">Partner Program</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display font-bold text-sm tracking-widest uppercase mb-6 text-slate-200">Support</h4>
          <ul className="space-y-4 text-sm text-slate-500 font-light">
            <li><a href="#" className="hover:text-gaming-primary transition-colors">Help Center</a></li>
            <li><a href="#" className="hover:text-gaming-primary transition-colors">API Docs</a></li>
            <li><a href="#" className="hover:text-gaming-primary transition-colors">Community Guidelines</a></li>
            <li><a href="#" className="hover:text-gaming-primary transition-colors">Contact Us</a></li>
          </ul>
        </div>
      </div>

      <div className="pt-8 border-t border-gaming-border flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] font-bold tracking-widest uppercase text-slate-600">
        <span>&copy; 2026 DGAME PLATFORM. ALL RIGHTS RESERVED.</span>
        <div className="flex gap-8">
          <a href="#" className="hover:text-slate-300 transition-colors">Privacy Policy</a>
          <a href="#" className="hover:text-slate-300 transition-colors">Terms of Service</a>
          <a href="#" className="hover:text-slate-300 transition-colors">Cookie Policy</a>
        </div>
      </div>
    </footer>
  );
}
