import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Mic, ShieldAlert } from 'lucide-react';
import { Incident, ResponseTeam } from '../../shared/types';
import { SUPPORTED_LANGUAGES, SEVERITY_CONFIG } from '../../shared/schemas';
import { PulseOrb, OrbMood } from './PulseOrb';
import { GapScene } from './GapScene';

interface LandingHeroProps {
  onOpenVoice: () => void;
  onOpenDashboard: () => void;
  onOpenCyber: () => void;
  onViewIncident: (id: string) => void;
  incidents: Incident[];
  teams: ResponseTeam[];
}

/** One example report, told by the chips around the orb. */
const STAGES: { state: string; mood: OrbMood }[] = [
  { state: 'Listening', mood: 'listening' },
  { state: 'Checking what’s at risk', mood: 'thinking' },
  { state: 'Sending a crew', mood: 'acting' },
  { state: 'Fix verified', mood: 'done' },
];

const PROMISES = [
  `Takes reports in ${SUPPORTED_LANGUAGES.length} Indian languages`,
  'Gives an arrival time only once the route confirms it',
  'Looks for schools and hospitals nearby',
  'Picks the crew and the route around traffic',
  'Spots when separate reports share one cause',
  'Checks the fix before closing the case',
  'Scans suspicious links before you open them',
];

const TIMELINE = [
  ['19:04', 'Calls the ward office. It’s closed', 'Tells BharatPulse, in Tamil'],
  ['19:05', 'Finds a complaint form in English', 'Recognised as a serious water leak'],
  ['19:06', 'Gets a ticket number', 'School 180 m away found, priority raised'],
  ['19:07', 'Nobody is told about the school', 'Water crew assigned with a route'],
  ['19:40', 'The street floods', 'Crew uploads a photo of the repair'],
];

const useReducedMotion = () =>
  useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)[0];

const Hero: React.FC<Pick<LandingHeroProps, 'onOpenVoice' | 'onOpenDashboard'>> = ({
  onOpenVoice,
  onOpenDashboard,
}) => {
  const reduced = useReducedMotion();
  const [stage, setStage] = useState(reduced ? STAGES.length - 1 : 0);

  useEffect(() => {
    if (reduced) return;
    const t = setTimeout(() => setStage((s) => (s + 1) % STAGES.length), stage === STAGES.length - 1 ? 4200 : 2300);
    return () => clearTimeout(t);
  }, [stage, reduced]);

  const chip = (i: number) => `bp-chip c${i} ${stage >= i ? 'on' : ''}`;

  return (
    <section className="bp-hero">
      <div className="bp-wrap bp-hero-grid">
        <div>
          <h1 className="bp-h1">A citizen speaks. The&nbsp;city responds.</h1>
          <p className="bp-lead">
            BharatPulse listens to civic reports by voice, works out what’s at risk, sends the right crew and checks the
            fix before the case is closed.
          </p>
          <div className="bp-ctas">
            <button type="button" className="bp-btn bp-btn-cta" onClick={onOpenVoice}>
              <Mic className="w-4 h-4" />
              Report a problem
            </button>
            <button type="button" className="bp-btn bp-btn-glass" onClick={onOpenDashboard}>
              Open command center
            </button>
          </div>
        </div>

        <div className="bp-stage">
          <svg className="bp-rings" viewBox="0 0 400 400" aria-hidden="true">
            <circle cx="200" cy="200" r="192" className="dash" />
            <circle cx="200" cy="200" r="166" />
            <circle cx="200" cy="200" r="140" className="ticks" pathLength="360" />
          </svg>
          <button type="button" className="bp-stage-orb" onClick={onOpenVoice} aria-label="Talk to BharatPulse">
            <PulseOrb mood={STAGES[stage].mood} level={stage === 0 ? 0.5 : 0.1} className="w-full" />
          </button>

          <div className={chip(0)}>
            <span className="bp-label">Citizen, in Tamil</span>
            <span lang="ta">“பள்ளி அருகே குழாய் உடைந்துள்ளது”</span>
          </div>
          <div className={chip(1)}>
            <span className="bp-label">At risk</span>
            School, 180 m away
          </div>
          <div className={chip(2)}>
            <span className="bp-label">Crew</span>
            Rapid Water Unit 01, 8 min
          </div>
          <div className={`${chip(3)} ok`}>
            <Check className="w-3.5 h-3.5" />
            Repair photo checked
          </div>

          <div className="bp-state">
            <span className="bp-wave">
              <i /><i /><i /><i /><i />
            </span>
            {STAGES[stage].state}
          </div>
          <p className="bp-stage-note">An example report. Tap the orb to make a real one.</p>
        </div>
      </div>

      <div className="bp-marquee">
        <div className="bp-marquee-track">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1}>
              {PROMISES.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
};

const Steps: React.FC = () => {
  const railRef = useRef<HTMLDivElement>(null);
  const cards = [
    {
      title: 'Listen',
      text: 'Speak, type or add a photo, in the language you think in.',
      art: (
        <div className="bp-art-langs">
          {SUPPORTED_LANGUAGES.map((lang) => (
            <span key={lang.code} lang={lang.code}>{lang.native}</span>
          ))}
        </div>
      ),
    },
    {
      title: 'Understand',
      text: 'Sorts the problem, how serious it is and who should handle it.',
      art: (
        <dl className="bp-art-rows">
          {[['Problem', 'Water leak'], ['Severity', 'High'], ['Nearby', 'School'], ['Goes to', 'BWSSB']].map(([k, v]) => (
            <div key={k}>
              <Check className="w-3.5 h-3.5" />
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      ),
    },
    {
      title: 'Predict',
      text: 'Four leaks on one street may be one broken main. Linked reports are treated as one risk.',
      art: (
        <svg viewBox="0 0 300 200" className="bp-art-cluster" role="img" aria-label="Four nearby reports linked to one shared cause">
          <circle cx="150" cy="100" r="74" className="halo" />
          {[[96, 62], [210, 72], [112, 146], [196, 142]].map(([x, y]) => (
            <g key={`${x}-${y}`}>
              <line x1="150" y1="100" x2={x} y2={y} />
              <circle cx={x} cy={y} r="6" />
            </g>
          ))}
          <circle cx="150" cy="100" r="11" className="core" />
          <circle cx="40" cy="42" r="4" className="far" />
          <circle cx="268" cy="168" r="4" className="far" />
        </svg>
      ),
    },
    {
      title: 'Act',
      text: 'Finds a free crew with the right skills, plans the route and writes the work order.',
      art: (
        <div className="bp-art-order">
          <span className="bp-label">Work order</span>
          <strong>Rapid Water Unit 01</strong>
          <span>Pipeline repair, valve isolation</span>
          <span className="eta">Arrives in 8 min</span>
        </div>
      ),
    },
    {
      title: 'Verify',
      text: 'Asks the crew for a photo and a checklist, then reviews them before sign-off.',
      art: (
        <ul className="bp-art-checks">
          {['Leak stopped', 'Road clear', 'Photo from the site'].map((c) => (
            <li key={c}><Check className="w-3.5 h-3.5" />{c}</li>
          ))}
        </ul>
      ),
    },
  ];

  const scroll = (dir: number) => {
    const rail = railRef.current;
    const card = rail?.firstElementChild as HTMLElement | null;
    if (rail && card) rail.scrollBy({ left: dir * (card.offsetWidth + 18), behavior: 'smooth' });
  };

  return (
    <section className="bp-section">
      <div className="bp-wrap bp-sec-head">
        <h2 className="bp-h2">Five steps, one report.</h2>
        <div className="flex gap-2">
          <button type="button" className="bp-round" aria-label="Previous step" onClick={() => scroll(-1)}>
            <ArrowRight className="w-4 h-4 rotate-180" />
          </button>
          <button type="button" className="bp-round" aria-label="Next step" onClick={() => scroll(1)}>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="bp-rail" ref={railRef} tabIndex={0} role="region" aria-label="How a report is handled">
        {cards.map((card, i) => (
          <article key={card.title} className="bp-card">
            <div className="bp-pane">{card.art}</div>
            <h3>
              <span className="bp-label">{i + 1}</span>
              {card.title}
            </h3>
            <p>{card.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
};

const Queue: React.FC<Pick<LandingHeroProps, 'incidents' | 'teams' | 'onViewIncident' | 'onOpenDashboard'>> = ({
  incidents,
  teams,
  onViewIncident,
  onOpenDashboard,
}) => {
  const open = incidents.filter((i) => i.status !== 'RESOLVED');
  if (!incidents.length) return null;
  const free = teams.filter((t) => t.availability === 'AVAILABLE').length;
  const stats = [
    [open.length, 'open reports'],
    [incidents.length - open.length, 'verified and closed'],
    [free, `of ${teams.length} crews free`],
  ];

  return (
    <section className="bp-section bp-wrap bp-queue">
      <div>
        <h2 className="bp-h2">In Bengaluru’s queue right now.</h2>
        <dl className="bp-stats">
          {stats.map(([n, label]) => (
            <div key={label}>
              <dd>{n}</dd>
              <dt>{label}</dt>
            </div>
          ))}
        </dl>
        <button type="button" className="bp-btn bp-btn-glass" onClick={onOpenDashboard}>
          See all on the map
        </button>
      </div>
      <ul className="bp-queue-list">
        {open.slice(0, 5).map((inc) => (
          <li key={inc.id}>
            <button type="button" onClick={() => onViewIncident(inc.id)}>
              <i style={{ background: SEVERITY_CONFIG[inc.severity].color }} />
              <span className="what">
                {/* Reported links stay private, as they do in the command center */}
                {inc.type === 'CYBERSECURITY' ? 'Suspicious link report' : inc.description}
                <small>{inc.address}</small>
              </span>
              <span className="bp-label">{inc.status.replace(/_/g, ' ')}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};

export const LandingHero: React.FC<LandingHeroProps> = (props) => {
  const { onOpenVoice, onOpenDashboard, onOpenCyber } = props;

  return (
    <div className="bp-landing">
      <Hero onOpenVoice={onOpenVoice} onOpenDashboard={onOpenDashboard} />
      <GapScene />

      <section className="bp-band">
        <div className="bp-wrap">
          <h2 className="bp-h2">Same burst pipe, two evenings.</h2>
          <table className="bp-versus">
            <thead>
              <tr>
                <th scope="col"><span className="sr-only">Time</span></th>
                <th scope="col">The usual way</th>
                <th scope="col" className="with">With BharatPulse</th>
              </tr>
            </thead>
            <tbody>
              {TIMELINE.map(([time, without, withBp]) => (
                <tr key={time}>
                  <th scope="row">{time}</th>
                  <td>{without}</td>
                  <td className="with">{withBp}</td>
                </tr>
              ))}
              <tr className="result">
                <th scope="row">Result</th>
                <td><strong>Still leaking</strong>A ticket in a queue until morning.</td>
                <td className="with"><strong>Fixed and verified</strong>Closed with evidence and a full audit trail.</td>
              </tr>
            </tbody>
          </table>
          <p className="bp-label bp-versus-note">Illustrative scenario</p>
        </div>
      </section>

      <Steps />
      <Queue {...props} />

      <section className="bp-wrap">
        <div className="bp-safe">
          <div>
            <h2 className="bp-h2">It can only do what the city allows.</h2>
            <ul className="bp-rules">
              {[
                ['Works through 12 approved tools', 'The AI never touches the database directly.'],
                ['Never claims what it hasn’t done', 'It reports an action only after the tool confirms it.'],
                ['Shows its work', 'Every action is written to an audit trail.'],
                ['Hands over to people', 'A dispatcher can escalate any case.'],
              ].map(([title, text]) => (
                <li key={title}>
                  <Check className="w-4 h-4" />
                  <div>{title}<small>{text}</small></div>
                </li>
              ))}
            </ul>
          </div>
          <div className="bp-sms">
            <p className="bubble">
              <span className="bp-label">SMS from an unknown number</span>
              “Your power will be cut tonight. Install this app to pay.”
            </p>
            <div className="verdict">
              <span className="flag"><ShieldAlert className="w-4 h-4" />High risk</span>
              <p>Electricity boards don’t send app files by SMS. Don’t install it. If you already have, call 1930.</p>
            </div>
            <button type="button" className="bp-btn bp-btn-cta" onClick={onOpenCyber}>
              Check a link
            </button>
          </div>
        </div>
      </section>

      <section className="bp-final bp-wrap">
        <PulseOrb className="w-24" />
        <h2 className="bp-h1">See something broken? Say&nbsp;so.</h2>
        <div className="bp-ctas">
          <button type="button" className="bp-btn bp-btn-cta" onClick={onOpenVoice}>
            <Mic className="w-4 h-4" />
            Report a problem
          </button>
        </div>
      </section>

      <footer className="bp-foot bp-wrap">
        <span>BharatPulse AI, Bengaluru</span>
        <span>In immediate danger, call <a href="tel:112">112</a>. For online fraud, call <a href="tel:1930">1930</a>.</span>
      </footer>
    </div>
  );
};
