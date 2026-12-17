"use client";

import { useState, type ReactNode } from "react";

import {
  ActivityCard,
  ArticleCard,
  BarList,
  BenefitCard,
  BenefitsPanel,
  BreathLoader,
  Button,
  Choice,
  ClinicalPanel,
  Dialog,
  DoneMark,
  DotsLoader,
  EmailField,
  EmptyState,
  FeatureCard,
  Field,
  Footer,
  HeadsetLoader,
  Headline,
  Icon,
  IconButton,
  LaunchScreen,
  LineChart,
  Logo,
  Meter,
  Notice,
  PetalCover,
  PetalLoader,
  ProductPanel,
  ProgressBar,
  ProgressRing,
  ProgressTable,
  QuestionPanel,
  Reveal,
  SessionLoader,
  Skeleton,
  SkillTag,
  SpaceCard,
  StatPanel,
  StatusPill,
  StepCard,
  Tabs,
  TeamCard,
  Toast,
  TrustPill,
  WorldsLoader,
  assets,
  tokens,
} from "@/brand";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-8">
      <h2 className="heading-md">{title}</h2>
      {children}
    </section>
  );
}

const Row = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap items-center gap-6">{children}</div>
);

const SPACES = ["cogni", "calm", "cbt", "behavioural", "physio"] as const;
const ICONS = ["arrow", "menu", "close", "play", "check", "chevron", "phone", "mail", "search", "person", "clock", "headset"] as const;

/** Every UR Health component in one place, for checking a brand sync. All figures are samples. */
export function Gallery() {
  const [dialog, setDialog] = useState(false);
  return (
    <>
      <main className="mx-auto max-w-6xl space-y-24 px-5 py-16 md:px-10">
        <div>
          <Headline as="h1" first="UR Health," second="Ready to Build With" />
          <p className="body-lg mt-4 text-ink-secondary">All names and figures on this page are samples.</p>
        </div>

        <Section title="Colour">
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {Object.entries(tokens).map(([name, value]) => (
              <li key={name} className="overflow-hidden rounded-md bg-card shadow-card">
                <span aria-hidden className="block h-14 border-b border-line" style={{ background: `var(--${name})` }} />
                <span className="label block px-3 pt-2">{name}</span>
                <span className="label block truncate px-3 pb-3 text-ink-muted">{value}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Actions">
          <Row>
            <Button>Start Your Journey</Button>
            <Button variant="charcoal" icon="arrow">
              Read the Article
            </Button>
            <Button variant="hero" size="lg" icon="arrow">
              Start Your Journey
            </Button>
            <Button variant="white">Watch Video</Button>
            <Button loading loadingLabel="Saving">
              Save Changes
            </Button>
            <IconButton icon="close" label="Close" />
          </Row>
          <Row>
            {ICONS.map((name) => (
              <Icon key={name} name={name} label={name} />
            ))}
          </Row>
          <Row>
            <Logo src={assets.logo} />
            <TrustPill>Trusted By Experts</TrustPill>
            <SkillTag>Working memory</SkillTag>
            <StatusPill status="on-track" />
            <StatusPill status="needs-attention" />
            <StatusPill status="at-risk" />
            <StatusPill status="information" />
          </Row>
          <Tabs label="Example tabs" items={["Week", "Month", "Term"]} />
        </Section>

        <Section title="Loading">
          <Row>
            <DotsLoader />
            {SPACES.map((space) => (
              <PetalLoader key={space} space={space} />
            ))}
          </Row>
          <Row>
            <WorldsLoader />
            <BreathLoader />
            <HeadsetLoader hint="Check the headset is on" />
            <DoneMark space="cogni" />
          </Row>
          <div className="grid items-start gap-6 md:grid-cols-2">
            <SessionLoader
              space="cogni"
              steps={[
                { label: "Headset connected", state: "done" },
                { label: "Loading the scene", state: "active" },
                { label: "Calibrating", state: "waiting" },
              ]}
              value={45}
            />
            <div className="space-y-6">
              <ProgressBar label="Loading your progress" value={62} detail="About 10 seconds left" />
              <ProgressRing label="Sessions this week" value={4} max={5} display="4 of 5" caption="sessions" />
              <Skeleton preset="text" />
              <Skeleton preset="stats" />
            </div>
          </div>
          <div className="relative h-80 overflow-hidden rounded-lg">
            <LaunchScreen image={assets["scene-world"]} logo={assets.logo} height={320} />
          </div>
        </Section>

        <Section title="Feedback">
          <Notice title="Information">Reports update every Monday.</Notice>
          <Notice status="needs-attention">The headset battery is low.</Notice>
          <Toast>Report sent</Toast>
          <div>
            <Button variant="charcoal" onClick={() => setDialog(true)}>
              Open a Dialog
            </Button>
            <Dialog
              open={dialog}
              title="Send This Report?"
              onClose={() => setDialog(false)}
              actions={<Button onClick={() => setDialog(false)}>Send Report</Button>}
            >
              Parents receive it by email.
            </Dialog>
          </div>
          <EmptyState space="cogni" title="Reports Will Show Here" text="Finish one session to see the first." />
        </Section>

        <Section title="Cards">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {SPACES.map((space, index) => (
              <Reveal key={space} index={index}>
                <SpaceCard space={space} image={assets[`space-${space}`]} href="#" />
              </Reveal>
            ))}
          </div>
          <StatPanel
            stats={[
              { icon: assets["stat-happy-kids"], value: "00", label: "Happy Kids" },
              { icon: assets["stat-schools"], value: "00", label: "Schools" },
              { icon: assets["stat-therapy-centers"], value: "00", label: "Therapy Centres" },
              { icon: assets["stat-experiences"], value: "00", label: "VR Experiences" },
            ]}
          />
          <div className="grid items-start gap-6 md:grid-cols-3">
            <ArticleCard space="calm" title="Five Minutes of Calm" text="A short routine for before class." href="#" />
            <StepCard number={1} title="Choose a Space" text="Pick the world that fits today." image={assets["step-choose"]} />
            <ActivityCard title="Robot Walk" text="Run a program in your head." tags={["Spatial", "Planning"]}>
              <Icon name="play" size={40} />
            </ActivityCard>
            <BenefitCard title="Stronger focus" text="Practice that fits in a break." />
            <FeatureCard title="Progress tracking" text="Every session is recorded." icon={assets["icon3d-programs"]} />
            <TeamCard name="Sample Name" role="Psychologist" />
          </div>
          <PetalCover space="physio">Physio Space</PetalCover>
        </Section>

        <Section title="Panels">
          <ClinicalPanel title="Built With Clinicians" text="Evidence sits beside every adventure.">
            <FeatureCard title="Calm index" text="Follow change over time." icon={assets["icon3d-calm-index"]} />
            <FeatureCard title="Programs" text="Plan a term of sessions." icon={assets["icon3d-education"]} />
          </ClinicalPanel>
          <BenefitsPanel
            title="Why Schools Choose It"
            items={[
              { icon: assets["icon-monitor-white"], label: "Progress you can see" },
              { icon: assets["icon-support-white"], label: "Support for teachers" },
              { icon: assets["icon-community-white"], label: "A shared classroom" },
              { icon: assets["icon-report-white"], label: "Clear reports" },
            ]}
          />
          <ProductPanel
            title="Parent App"
            text="Progress at home"
            image={assets["panel-parent-app"]}
            features={[{ icon: assets["icon-track-white"], label: "Weekly progress" }]}
          />
        </Section>

        <Section title="Forms">
          <QuestionPanel title={"Have\nQuestions?"} onSubmit={(event) => event.preventDefault()}>
            <Field label="Name" />
            <Field label="Email" type="email" error="Add the ending, like .com" />
            <Field label="Role" as="select" options={["Parent", "Teacher", "Clinician"]} />
            <Choice label="Send me updates" />
            <Button type="submit">Send My Question</Button>
          </QuestionPanel>
          <EmailField ground />
        </Section>

        <Section title="Data">
          <Meter label="Focus" value={72} />
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <LineChart
              title="Focus and Memory"
              measure="Score from 0 to 100"
              labels={[1, 2, 3, 4]}
              series={[
                { name: "Focus", values: [42, 51, 58, 66] },
                { name: "Memory", values: [38, 40, 49, 55] },
              ]}
              note="Sample data"
            />
            <BarList title="Skills" measure="Score from 0 to 100" items={[{ label: "Logic", value: 64 }, { label: "Verbal", value: 48 }]} note="Sample data" />
          </div>
          <ProgressTable
            rows={[
              { name: "Sample A", score: 72, change: 6, status: "on-track" },
              { name: "Sample B", score: 48, change: -3, status: "needs-attention" },
            ]}
            note="Sample data"
          />
        </Section>
      </main>
      <Footer image={assets["scene-twilight"]} links={[{ label: "School", href: "/school" }, { label: "Staff Room", href: "/staff" }]} />
    </>
  );
}
