/* Project attribution: Designed and developed by https://www.mydesignnexus.in/ - mydesignnexus. Third-party licenses and provenance remain unchanged. */
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  CircleCheck,
  ExternalLink,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  Truck,
  UsersRound,
} from "lucide-react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Lenis from "lenis";
import { Bubble, Brand, Button, Pill } from "@/components/ui/uttara";
import { api, keepToken, POSTER_URL, useRefresh } from "@/lib/api";
import { motion } from "@/motion/tokens";
import "./marketing.css";
import ProductReview from "./ProductReview";

const ParcelScene = lazy(() => import("@/three/SceneGate"));
gsap.registerPlugin(useGSAP, SplitText, ScrollTrigger);

const NAV_ITEMS = [
  ["Product", "#product"],
  ["How it works", "#how-it-works"],
  ["Pricing", "#pricing"],
] as const;

const FAQS = [
  {
    question: "What does “per resolution” mean?",
    answer:
      "A resolution is a conversation Uttara handles end to end, with a defined outcome such as an order status answer, a return request, a COD confirmation, a delivery reschedule, or a knowledge-base answer. Human handoffs and unanswered questions are not counted.",
  },
  {
    question: "Can my team take over?",
    answer:
      "Yes. A team member can take over when a customer asks for a person, a question needs judgement, or a policy does not cover the situation. The conversation stays visible with its order context.",
  },
  {
    question: "Which languages can Uttara answer in?",
    answer:
      "The demo supports English, हिन्दी, and ಕನ್ನಡ. Each workspace can choose its agent languages and keep a human in the loop when the customer needs more help.",
  },
  {
    question: "Is there a payment or subscription here?",
    answer:
      "No. This product surface is a demo of metered usage. There is no checkout, payment collection, or payment link in Uttara. During early access, all plans are free to try.",
  },
];

const storyCards = [
  {
    title: "Ask",
    label: "Customer message",
    body: "“Where is my order?”",
    note: "English · Hindi · Kannada",
    icon: MessageCircle,
    tone: "story-ask",
  },
  {
    title: "Answer",
    label: "Order context",
    body: "Order #KK10234 · verification required",
    note: "Shipment status and last scan shown together",
    icon: PackageCheck,
    tone: "story-answer",
  },
  {
    title: "Rescue",
    label: "Delivery exception",
    body: "Failed delivery → reschedule offered",
    note: "The customer chooses a useful next step",
    icon: Truck,
    tone: "story-rescue",
  },
  {
    title: "Resolve",
    label: "Clear outcome",
    body: "Delivered · resolution recorded",
    note: "The reason stays attached to the conversation",
    icon: CircleCheck,
    tone: "story-resolve",
  },
] as const;

function Poster({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`marketing-poster ${compact ? "marketing-poster-compact" : ""}`}
    >
      <img
        src={POSTER_URL}
        alt="Matte phone and kraft parcels with rose tape"
      />
      <span className="marketing-poster-caption">
        <Sparkles size={14} /> Parcels come home
      </span>
    </div>
  );
}

function HeroScene() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const start = () => {
      if (!cancelled) setReady(true);
    };
    const idleWindow = window as Window & {
      requestIdleCallback?: (
        callback: () => void,
        options?: { timeout: number }
      ) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (idleWindow.requestIdleCallback) {
      const idle = idleWindow.requestIdleCallback(start, { timeout: 900 });
      return () => {
        cancelled = true;
        idleWindow.cancelIdleCallback?.(idle);
      };
    }
    const timer = window.setTimeout(start, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div
      className="marketing-scene-wrap"
      aria-label="Procedural phone and parcel scene"
    >
      <Suspense fallback={<Poster />}>
        {ready ? <ParcelScene posterUrl={POSTER_URL} /> : <Poster />}
      </Suspense>
    </div>
  );
}

function LaneCards() {
  return (
    <div className="lane-board" aria-label="Read-only sample live board">
      <div className="lane-board-head">
        <div>
          <span className="eyebrow">Sample workflow</span>
          <h3>Live board</h3>
        </div>
        <span className="read-only">
          <ShieldCheck size={14} /> Read-only
        </span>
      </div>
      <div className="lane-columns" tabIndex={0} aria-label="Example conversation lanes">
        <article className="lane-column lane-column-ai">
          <div className="lane-column-head">
            <span>AI handling</span>
          </div>
          <div className="lane-card">
            <div className="lane-card-meta">
              <Pill status="ai_handling">Uttara</Pill>
              <span className="mono">#KK10234</span>
            </div>
            <Bubble
              author="customer"
              body="Where is my order?"
              time="Just now"
            />
            <Bubble
              author="ai"
              body="I found it. Your parcel is with the courier and the latest scan is Bengaluru. Order facts are shared only after order-number and PIN-code verification."
              time="Just now"
              language="en"
            />
            <div className="lane-card-foot">
              <PackageCheck size={14} /> Order facts attached
            </div>
          </div>
        </article>
        <article className="lane-column lane-column-waiting">
          <div className="lane-column-head">
            <span>Waiting on customer</span>
          </div>
          <div className="lane-card lane-card-muted">
            <div className="lane-card-meta">
              <Pill status="waiting_customer">Awaiting reply</Pill>
              <span className="mono">#KK10211</span>
            </div>
            <p>Delivery reschedule offered after an unsuccessful attempt.</p>
            <div className="lane-card-foot">
              <Truck size={14} /> Next action is clear
            </div>
          </div>
        </article>
        <article className="lane-column lane-column-human">
          <div className="lane-column-head">
            <span>Needs human</span>
          </div>
          <div className="lane-card lane-card-muted">
            <div className="lane-card-meta">
              <Pill status="needs_human">Team handoff</Pill>
              <span className="mono">#KK10198</span>
            </div>
            <p>Refund request held for a team member with full context.</p>
            <div className="lane-card-foot">
              <UsersRound size={14} /> Human judgement stays close
            </div>
          </div>
        </article>
        <article className="lane-column lane-column-resolved">
          <div className="lane-column-head">
            <span>Resolved</span>
          </div>
          <div className="lane-card lane-card-muted">
            <div className="lane-card-meta">
              <Pill status="resolved">Resolved</Pill>
              <span className="mono">#KK10174</span>
            </div>
            <p>Order status answered and resolution reason recorded.</p>
            <div className="lane-card-foot">
              <CircleCheck size={14} /> Accounted for
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}

function Story() {
  return (
    <section
      className="marketing-section story-section"
      id="how-it-works"
      aria-labelledby="story-heading"
    >
      <div className="marketing-container story-layout">
        <div className="story-intro">
          <span className="eyebrow">One conversation, end to end</span>
          <h2 id="story-heading">
            From the first question to a clear next step.
          </h2>
          <p>
            Uttara keeps the customer’s message, order facts, delivery
            exception, and outcome in one readable thread.
          </p>
          <a className="story-link" href="#product">
            See the product proof <ArrowRight size={16} />
          </a>
        </div>
        <div className="story-cards" data-story-cards>
          {storyCards.map(({ title, label, body, note, icon: Icon, tone }) => (
            <article
              className={`story-card ${tone}`}
              data-story-card
              key={title}
            >
              <div className="story-card-top">
                <span className="story-card-label">{label}</span>
                <Icon size={20} aria-hidden="true" />
              </div>
              <h3>{title}</h3>
              <p className="story-card-body">{body}</p>
              <p className="story-card-note">{note}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProductProof() {
  return (
    <section
      className="marketing-section proof-section"
      id="product"
      aria-labelledby="proof-heading"
    >
      <div className="marketing-container">
        <div className="section-heading">
          <span className="eyebrow">Product proof</span>
          <h2 id="proof-heading">
            A live board that shows what moved, what waits, and why.
          </h2>
          <p>
            These are read-only sample conversations, shaped from the same lane
            and message components used in the workspace.
          </p>
        </div>
        <LaneCards />
        <div className="proof-support">
          <div>
            <span className="eyebrow">Useful from the first message</span>
            <strong>Order #KK10234</strong>
            <p>
              Verification uses an order number and a six-digit PIN code ·
              policy source: sample Kaapi Kudla demo data
            </p>
          </div>
          <div className="language-list" aria-label="Supported demo languages">
            <span>English</span>
            <span>हिन्दी</span>
            <span>ಕನ್ನಡ</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function ResolutionSection() {
  return (
    <section
      className="marketing-section resolution-section"
      aria-labelledby="resolution-heading"
    >
      <div className="marketing-container resolution-grid">
        <div>
          <span className="eyebrow">Pay per resolution</span>
          <h2 id="resolution-heading">
            The unit is simple: ₹6 for a conversation Uttara actually resolves.
          </h2>
          <p className="resolution-lede">
            A resolution is not a vague automation score. It is a conversation
            with a defined outcome, handled end to end, that does not reopen
            within 24 hours or is confirmed by the customer.
          </p>
        </div>
        <div className="definition-card">
          <div className="definition-row">
            <CircleCheck size={18} />
            <div>
              <strong>Counts</strong>
              <p>
                Order status, return request, COD decision, delivery reschedule,
                cart recovery, or a knowledge-base answer.
              </p>
            </div>
          </div>
          <div className="definition-row">
            <MessageCircle size={18} />
            <div>
              <strong>Does not count</strong>
              <p>
                Any human message, a “Needs human” handoff, or an unanswered
                question.
              </p>
            </div>
          </div>
          <div className="definition-row">
            <ShieldCheck size={18} />
            <div>
              <strong>Always visible</strong>
              <p>
                The reason is stored beside the conversation, and your team can
                dispute a resolution.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  const plans = [
    {
      name: "Starter",
      description: "For a small team proving the first workflows.",
      items: [
        "Order status and FAQ answers",
        "English, हिन्दी, ಕನ್ನಡ",
        "Read-only resolution reasons",
      ],
    },
    {
      name: "Growth",
      description: "For a growing inbox with repeat delivery work.",
      items: [
        "Everything in Starter",
        "Returns, COD, and NDR rescue",
        "Human handoff with context",
      ],
    },
    {
      name: "Scale",
      description: "For teams organising every support lane.",
      items: [
        "Everything in Growth",
        "Cart recovery and automations",
        "Workspace roles and usage view",
      ],
    },
  ];
  return (
    <section
      className="marketing-section pricing-section"
      id="pricing"
      aria-labelledby="pricing-heading"
    >
      <div className="marketing-container">
        <div className="section-heading section-heading-split">
          <div>
            <span className="eyebrow">Plans</span>
            <h2 id="pricing-heading">Start with the work your team repeats.</h2>
          </div>
          <p>
            All plans are free during early access. There is no payment flow on
            this demo page.
          </p>
        </div>
        <div className="plan-grid">
          {plans.map(plan => (
            <article className="plan-card" key={plan.name}>
              <div>
                <h3>{plan.name}</h3>
                <p>{plan.description}</p>
              </div>
              <ul>
                {plan.items.map(item => (
                  <li key={item}>
                    <CircleCheck size={16} />
                    {item}
                  </li>
                ))}
              </ul>
              <Link className="plan-link" to="/signup">
                Start free <ArrowRight size={16} />
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function FAQ() {
  const [open, setOpen] = useState<string | null>(FAQS[0].question);
  return (
    <section
      className="marketing-section faq-section"
      aria-labelledby="faq-heading"
    >
      <div className="marketing-container faq-grid">
        <div>
          <span className="eyebrow">Questions, answered</span>
          <h2 id="faq-heading">A little more detail before you start.</h2>
          <p>
            Keep the decision plain. If you need to see the workspace, use the
            live demo with the sample owner account.
          </p>
        </div>
        <div className="faq-list">
          {FAQS.map(faq => {
            const isOpen = open === faq.question;
            const panelId = `faq-${faq.question.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
            return (
              <div
                className={`faq-item ${isOpen ? "is-open" : ""}`}
                key={faq.question}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpen(isOpen ? null : faq.question)}
                >
                  <span>{faq.question}</span>
                  <ChevronDown size={18} />
                </button>
                <div id={panelId} role="region" hidden={!isOpen}>
                  <p>{faq.answer}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function LegalPage({ legal }: { legal: string }) {
  const isNotFound = legal === "404";
  const title =
    legal === "privacy"
      ? "Privacy, in plain language"
      : legal === "terms"
        ? "Terms for this demo"
        : "That page is not here";
  return (
    <main className="legal-page">
      <div className="marketing-container">
        <Link to="/" aria-label="Uttara home">
          <Brand />
        </Link>
        <div className="legal-card">
          <span className="eyebrow">{isNotFound ? "Not found" : "Uttara"}</span>
          <h1>{title}</h1>
          {isNotFound ? (
            <>
              <p>
                The link may have moved. Head back to the landing page or open
                the workspace if you already have a session.
              </p>
              <div className="legal-actions">
                <Link className="marketing-btn marketing-btn-primary" to="/">
                  Back to home
                </Link>
                <Link
                  className="marketing-btn marketing-btn-secondary"
                  to="/app"
                >
                  Open workspace <ArrowRight size={16} />
                </Link>
              </div>
            </>
          ) : legal === "privacy" ? (
            <>
              <p>
                This demo stores the minimum information needed to sign in and
                show a workspace: your email, name, organisation, and the sample
                activity created inside it. Hosting analytics are enabled to understand site usage. Do not enter real customer data into the shared demo.
              </p>
              <p>
                Use the account and workspace controls to sign out or request
                removal of demo data. For a production deployment, the workspace
                owner would publish the final retention and processor details
                here.
              </p>
            </>
          ) : (
            <>
              <p>
                Uttara is shown here as a product demo. The sample workspace,
                conversations, order numbers, policy source, and pricing display
                are for evaluation and do not represent a live store, courier,
                or payment contract.
              </p>
              <p>
                During early access, plans are free to try. No payment is
                collected through this site, and a human team remains
                responsible for decisions that need judgement.
              </p>
            </>
          )}
          <div className="legal-backlinks">
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/">Home</Link>
          </div>
        </div>
      </div>
    </main>
  );
}

function Footer() {
  return (
    <footer className="marketing-footer">
      <div className="marketing-container">
        <div className="footer-main">
          <Link to="/" aria-label="Uttara home">
            <Brand small />
          </Link>
          <p>Every answer, accounted for.</p>
          <div className="footer-links">
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/chat/kaapi-kudla">
              Try support <ExternalLink size={14} />
            </Link>
          </div>
        </div>
        <div className="footer-note">
          A warm, practical demo for D2C support teams.
        </div>
      </div>
    </footer>
  );
}

export default function Marketing({ legal }: { legal?: string }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const refresh = useRefresh();
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState("");

  useGSAP(
    () => {
      const reduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      const media = gsap.matchMedia();
      const headline = rootRef.current?.querySelector(
        "[data-marketing-headline]"
      ) as HTMLElement | null;
      let split: SplitText | undefined;
      if (headline && !reduced) {
        split = new SplitText(headline, {
          type: "lines",
          linesClass: "marketing-line",
        });
        gsap.fromTo(
          split.lines,
          { yPercent: 105, autoAlpha: 0 },
          {
            yPercent: 0,
            autoAlpha: 1,
            duration: motion.dur.hero,
            ease: motion.ease.emphasis,
            stagger: motion.stagger,
          }
        );
      }
      gsap.fromTo(
        "[data-marketing-reveal]",
        { y: motion.distance, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: motion.dur.lg,
          ease: motion.ease.enter,
          stagger: motion.stagger,
          delay: reduced ? 0 : motion.dur.sm,
          clearProps: "all",
        }
      );
      media.add("(prefers-reduced-motion: no-preference)", () => {
        ScrollTrigger.create({
          trigger: "[data-story-cards]",
          start: "top 78%",
          once: true,
          onEnter: () =>
            gsap.fromTo(
              "[data-story-card]",
              { y: motion.distance, autoAlpha: 0 },
              {
                y: 0,
                autoAlpha: 1,
                duration: motion.dur.md,
                stagger: motion.stagger,
                ease: motion.ease.enter,
              }
            ),
        });
        if (window.innerWidth > 780) {
          gsap
            .timeline({
              scrollTrigger: {
                trigger: ".story-section",
                start: "top top",
                end: "+=180%",
                scrub: 0.8,
                pin: ".story-intro",
                anticipatePin: 1,
              },
            })
            .to(".story-intro h2", { y: -motion.distance, ease: "none" });
        }
      });
      let lenis: Lenis | undefined;
      if (!reduced) {
        lenis = new Lenis({ lerp: 0.08, smoothWheel: true, anchors: true });
        const onTick = (time: number) => lenis?.raf(time * 1000);
        lenis.on("scroll", ScrollTrigger.update);
        gsap.ticker.add(onTick);
        return () => {
          gsap.ticker.remove(onTick);
          lenis?.destroy();
          split?.revert();
          media.revert();
        };
      }
      return () => {
        split?.revert();
        media.revert();
      };
    },
    { scope: rootRef }
  );

  const handleDemo = async () => {
    setDemoError("");
    setDemoLoading(true);
    try {
      const result = await api<{ token?: string }>("/auth/login", "POST", {
        email: "owner@kaapikudla.demo",
        password: "Demo@12345",
      });
      keepToken(result.token);
      await refresh();
      navigate("/app");
    } catch (error) {
      setDemoError(
        error instanceof Error
          ? error.message
          : "The demo is unavailable right now. Please try again."
      );
    } finally {
      setDemoLoading(false);
    }
  };

  if (legal) return <LegalPage legal={legal} />;

  return (
    <div className="marketing-shell" ref={rootRef}>
      <header className="marketing-header">
        <div className="marketing-container marketing-header-inner">
          <Link to="/" aria-label="Uttara home">
            <Brand />
          </Link>
          <nav aria-label="Primary navigation">
            {NAV_ITEMS.map(([label, href]) => (
              <a href={href} key={href}>
                {label}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <Link className="header-login" to="/login">
              Log in
            </Link>
            <Link
              className="marketing-btn marketing-btn-primary marketing-btn-small"
              to="/signup"
            >
              Start free
            </Link>
          </div>
        </div>
      </header>
      <main>
        <section className="marketing-hero" aria-labelledby="hero-heading">
          <div className="marketing-container hero-grid">
            <div className="hero-copy">
              <span className="eyebrow" data-marketing-reveal>
                Support that knows the order
              </span>
              <h1 id="hero-heading" data-marketing-headline>
                Answers every 'where is my order' in seconds
              </h1>
              <p data-marketing-reveal>
                Uttara connects the customer’s question to the order, courier,
                and policy context your team already needs — then keeps the
                outcome visible.
              </p>
              <div className="hero-actions" data-marketing-reveal>
                <Link
                  className="marketing-btn marketing-btn-primary"
                  to="/signup"
                >
                  Start free <ArrowRight size={17} />
                </Link>
                <Button
                  variant="secondary"
                  onClick={handleDemo}
                  loading={demoLoading}
                >
                  Try the live demo <ArrowRight size={17} />
                </Button>
              </div>
              {demoError && (
                <p className="demo-error" role="alert">
                  {demoError}
                </p>
              )}
              <div className="hero-note" data-marketing-reveal>
                <span className="hero-note-dot" /> Free during early access · no
                payment flow
              </div>
            </div>
            <HeroScene />
          </div>
        </section>
        <ProductReview />
        <Story />
        <ProductProof />
        <ResolutionSection />
        <Pricing />
        <FAQ />
        <section className="marketing-final-cta">
          <div className="marketing-container final-cta-inner">
            <div>
              <span className="eyebrow">Ready when your inbox is</span>
              <h2>Make the next answer easier to find.</h2>
            </div>
            <Link className="marketing-btn marketing-btn-primary" to="/signup">
              Start free <ArrowRight size={17} />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
