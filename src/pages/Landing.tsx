import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { ShieldCheck, Zap, BarChart3, Globe, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../hooks/useAuth';

export function Landing() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const handleStartAudit = () => {
    if (user) {
      navigate('/dashboard');
    } else {
      navigate('/signup');
    }
  };

  return (
    <div className="min-h-screen bg-white selection:bg-emerald-100 selection:text-emerald-900">
      <Navbar />
      
      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 text-sm font-medium mb-6">
                <ShieldCheck size={16} />
                <span>Trusted by 500+ EU Exporters</span>
              </div>
              <h1 className="text-5xl sm:text-6xl font-extrabold text-gray-900 leading-[1.1] mb-6 tracking-tight">
                Automate Your <span className="text-emerald-600">CBAM Compliance</span> with AI.
              </h1>
              <p className="text-xl text-gray-600 mb-8 leading-relaxed max-w-xl">
                The world's first AI-powered carbon auditing platform designed specifically for exporters to the EU. Audit bills, calculate emissions, and generate certificates in minutes.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <button onClick={handleStartAudit} className="bg-emerald-600 text-white px-8 py-4 rounded-2xl hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-200 font-bold text-lg flex items-center justify-center gap-2 group cursor-pointer">
                  Start Free Audit
                  <ArrowRight className="group-hover:translate-x-1 transition-transform" />
                </button>
                <a href="https://youtube.com" target="_blank" rel="noopener noreferrer" className="bg-white text-gray-700 border border-gray-200 px-8 py-4 rounded-2xl hover:bg-gray-50 transition-all font-bold text-lg flex items-center justify-center cursor-pointer">
                  Watch Demo
                </a>
              </div>
              <div className="mt-10 flex items-center gap-6 text-sm text-gray-500 font-medium">
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-500" /> No Credit Card
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-500" /> EU Compliant
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-500" /> 99.9% Accuracy
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              className="relative"
            >
              <div className="absolute -inset-4 bg-emerald-500/10 blur-3xl rounded-full"></div>
              <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
                <img 
                  src="https://picsum.photos/seed/dashboard/1200/900" 
                  alt="Dashboard Preview" 
                  className="w-full h-auto"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-white/20 to-transparent pointer-events-none"></div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-24 bg-gray-50/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4 tracking-tight">Built for Enterprise Scale</h2>
            <p className="text-lg text-gray-600">Everything you need to manage carbon reporting for global trade in one unified platform.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { icon: Zap, title: "Instant AI Audits", desc: "Upload utility bills, logistics invoices, or factory logs. Our AI extracts emissions data in seconds." },
              { icon: BarChart3, title: "Real-time Analytics", desc: "Track your carbon footprint across multiple factories and product lines with interactive dashboards." },
              { icon: Globe, title: "EU CBAM Ready", desc: "Automatically generate reports formatted for the EU Carbon Border Adjustment Mechanism." }
            ].map((feature, i) => (
              <motion.div
                key={i}
                whileHover={{ y: -5 }}
                className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm hover:shadow-xl hover:shadow-emerald-500/5 transition-all"
              >
                <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 mb-6">
                  <feature.icon size={28} />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">{feature.title}</h3>
                <p className="text-gray-600 leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
