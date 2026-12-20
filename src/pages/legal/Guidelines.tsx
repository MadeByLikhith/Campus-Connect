import React from 'react';
import { Link } from 'react-router-dom';
import { HeartHandshake, ArrowLeft, ShieldAlert, CheckCircle2 } from 'lucide-react';

export const Guidelines: React.FC = () => {
  const rules = [
    {
      title: 'No Harassment or Bullying',
      desc: 'Campus Connect is a safe educational space. Any discriminatory, intimidating, or abusive conduct toward fellow students or organizers is strictly forbidden.',
    },
    {
      title: 'No Spam or Unsolicited Commercial Messaging',
      desc: 'Do not use campus directories or connection requests to broadcast unsolicited marketing, crypto schemes, or repetitive promotions.',
    },
    {
      title: 'No Fake or Misleading Events',
      desc: 'All posted hackathons, workshops, and competitions must be authentic. Organizers posting fictitious prize pools or deceitful locations will be permanently blacklisted.',
    },
    {
      title: 'No Impersonation',
      desc: 'Always represent yourself accurately with your real college enrollment and academic status. Do not forge credentials or present fabricated college IDs.',
    },
    {
      title: 'Respect Other Students and Campus Property',
      desc: 'Treat your peers, project collaborators, event hosts, and participating campus venues with professionalism and dignity.',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto py-12 px-4 sm:px-6 space-y-8 select-none">
      <div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-black hover:text-[#4F78FF]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
      </div>

      <div className="bg-white border-3 border-black rounded-3xl p-6 sm:p-10 shadow-retro-xl space-y-6">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-[#F4ECFF] border-2 border-black rounded-2xl">
            <HeartHandshake className="w-6 h-6 text-[#A855F7]" />
          </div>
          <div>
            <h1 className="text-3xl font-black uppercase text-black font-display">
              COMMUNITY GUIDELINES
            </h1>
            <p className="text-xs font-bold text-gray-500">Keeping our cross-campus network productive, collaborative, and safe.</p>
          </div>
        </div>

        <div className="space-y-4 pt-2">
          {rules.map((rule, idx) => (
            <div key={idx} className="p-5 bg-gray-50 border-2 border-black rounded-2xl flex items-start gap-4">
              <div className="w-8 h-8 rounded-xl bg-[#22C55E] text-white flex items-center justify-center font-black text-sm flex-shrink-0 border border-black shadow-retro-sm">
                0{idx + 1}
              </div>
              <div>
                <h3 className="text-base font-black text-black uppercase mb-1">
                  {rule.title}
                </h3>
                <p className="text-xs font-medium text-gray-600 leading-relaxed">
                  {rule.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
