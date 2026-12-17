"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Component, useEffect, useEffectEvent, useMemo, useState, type ReactNode } from "react";

import { Button, Headline, IconButton, Logo, Notice, PetalLoader, assets } from "@/brand";
import { ChatPanel } from "@/chat/ChatPanel";
import { useChat } from "@/chat/useChat";
import { errorMessage, isSampleSchool, studentStore, type Seated } from "@/data";
import { findGame, gradesText, isFor, pickNextGame } from "@/games/catalog";
import type { Game } from "@/games/types";
import { getSkill, gradeName, SKILLS } from "@/lib/training/skills";
import { GRADES, type Grade, type Room, type SkillId, type Student } from "@/lib/training/types";
import { GameList } from "@/school/GameList";
import { GameScreen } from "@/school/GameScreen";
import { ProgressDialog } from "@/school/ProgressDialog";
import { SeatDialog } from "@/school/SeatDialog";
import { splitIntoRooms } from "@/school/scene/layout";
import { useClassmates } from "@/school/useClassmates";
import { useReducedMotion, useSchoolView } from "@/school/useSceneSupport";

const Opening = () => (
  <div className="flex h-full items-center justify-center">
    <PetalLoader space="cogni" label="Opening the school" />
  </div>
);

const SchoolScene = dynamic(() => import("@/school/scene/SchoolScene"), { ssr: false, loading: Opening });

/** Moves to the list if the 3D scene cannot start. */
class SceneGuard extends Component<{ onFail: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn("[school] The 3D scene failed, so the list is shown", error);
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const PANEL = "rounded-md bg-card p-5 shadow-float";
const CHOICE =
  "min-h-11 rounded-md border border-line bg-card px-4 py-3 text-left text-ink shadow-card hover:border-violet-600 hover:bg-pill-ground focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-violet-300";

/** `wantedId` is a game chosen in the catalogue. It opens once the student is seated. */
export function SchoolScreen({ wantedId = null }: { wantedId?: string | null }) {
  const router = useRouter();
  const { view, choose, fallBackToList } = useSchoolView();
  const reducedMotion = useReducedMotion();

  /** False until we know whether this browser already has a seat. */
  const [ready, setReady] = useState(false);
  const [room, setRoom] = useState<Room | null>(null);
  const [student, setStudent] = useState<Student | null>(null);
  /** True when the student signed in, rather than choosing a name with the class code. */
  const [login, setLogin] = useState(false);
  const [roomIndex, setRoomIndex] = useState(0);
  /** The way in that is open: one grade's door, or a plain sign-in that finds the class by itself. */
  const [askingGrade, setAskingGrade] = useState<Grade | "any" | null>(null);
  const [skill, setSkill] = useState<SkillId | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [facingClass, setFacingClass] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wanted, setWanted] = useState(() => findGame(wantedId));
  /** A game from the catalogue that is for other grades. */
  const [notForMe, setNotForMe] = useState<Game | null>(null);

  const seat = (next: Student) => {
    setStudent(next);
    if (!wanted) return;
    if (isFor(wanted, next.grade)) setGame(wanted);
    else setNotForMe(wanted);
    setWanted(null);
    // A reload or the back button should not open it again.
    router.replace("/school");
  };
  const onResume = useEffectEvent((found: Seated) => {
    setRoom(found.room);
    setLogin(found.login);
    seat(found.student);
  });

  useEffect(() => {
    let live = true;
    studentStore
      .resume()
      .then((found) => {
        if (live && found) onResume(found);
      })
      .catch((caught) => live && setError(errorMessage(caught)))
      .finally(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, []);

  const rooms = useMemo(() => splitIntoRooms(room?.students ?? []), [room]);
  const ownRoom = rooms.findIndex((students) => students.some((entry) => entry.id === student?.id));
  const students = rooms[student ? Math.max(0, ownRoom) : Math.min(roomIndex, rooms.length - 1)];
  const onlineIds = useClassmates(room?.id ?? null, student?.id ?? null);
  const chat = useChat("student", student?.id ?? null);
  const nextGame = useMemo(() => (student ? pickNextGame(student.sessions, student.grade) : null), [student]);
  const roomName = room ? gradeName(room.grade, room.section) : "";

  const board = student
    ? {
        title: `Hello, ${student.name}!`,
        lines: [nextGame ? `Next up: ${nextGame.title}` : "Games are on their way", "or choose a coach"],
      }
    : { title: roomName, lines: ["Choose your name to sit down"] };

  const sitDown = async (id: string) => {
    if (!room) return;
    setError(null);
    try {
      seat(await studentStore.takeSeat(room, id));
      setFacingClass(false);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  const standUp = async () => {
    setError(null);
    try {
      await studentStore.leaveSeat();
      setStudent(null);
      setSkill(null);
      setFacingClass(false);
      chat.show(null);
      // Someone else on this device has to sign in again, so go back outside.
      if (login) setRoom(null);
      setLogin(false);
    } catch (caught) {
      setError(errorMessage(caught));
    }
  };

  const goToStaffRoom = () => router.push("/staff");
  const paused = game !== null;
  const openSkill = skill && student ? getSkill(skill) : null;
  const showChat = chat.member !== null && chat.openRoomId !== null;
  const openCoach = (next: SkillId) => {
    chat.show(null);
    setSkill(next);
  };
  const openChat = () => {
    setSkill(null);
    chat.show(chat.member?.rooms[0].id ?? null);
  };

  if (view === null || !ready) {
    return (
      <main className="h-dvh" style={{ background: "var(--gradient-wash)" }}>
        <Opening />
      </main>
    );
  }

  const notices = error ? (
    <Notice status="needs-attention" title="That did not work" onClose={() => setError(null)}>
      {error}
    </Notice>
  ) : notForMe ? (
    <Notice status="information" title={`${notForMe.title} is for ${gradesText(notForMe)}`} onClose={() => setNotForMe(null)}>
      Choose one of the games for your own grade.
    </Notice>
  ) : wanted && !student ? (
    <Notice status="information" title={`Take your seat to play ${wanted.title}`} onClose={() => setWanted(null)}>
      It is for {gradesText(wanted)}.
    </Notice>
  ) : null;

  const roomPicker =
    rooms.length > 1 && !student ? (
      <div className="mt-3 flex flex-wrap gap-2">
        {rooms.map((_, index) => (
          <button
            key={index}
            type="button"
            aria-pressed={index === roomIndex}
            onClick={() => setRoomIndex(index)}
            className={`min-h-11 rounded-pill px-4 text-sm font-semibold ${
              index === roomIndex ? "bg-violet-600 text-on-violet" : "bg-tag text-tag-ink"
            }`}
          >
            Room {index + 1}
          </button>
        ))}
      </div>
    ) : null;

  const signInButton = isSampleSchool ? null : <Button onClick={() => setAskingGrade("any")}>Sign In</Button>;

  const chatButton = chat.member ? (
    <Button variant="charcoal" onClick={openChat}>
      {chat.unreadTotal > 0 ? `Chat (${chat.unreadTotal} New)` : "Chat"}
    </Button>
  ) : null;

  return (
    <main
      className={`relative ${view === "scene" ? "h-dvh overflow-hidden" : "min-h-dvh"}`}
      style={{ background: "var(--gradient-wash)" }}
    >
      <div inert={paused} className={view === "scene" ? "absolute inset-0" : ""}>
        {view === "scene" ? (
          <SceneGuard onFail={fallBackToList}>
            <SchoolScene
              classroom={
                room && {
                  title: roomName,
                  students,
                  meId: student?.id ?? null,
                  onlineIds,
                  board,
                  selectedSkill: openSkill?.id ?? null,
                  showNames: !student || facingClass,
                  onSelectStudent: (id) => void sitDown(id),
                  onSelectSkill: openCoach,
                  speech: chat.speech,
                }
              }
              facingClass={!student || facingClass}
              panelOpen={openSkill !== null || showChat}
              paused={paused}
              reducedMotion={reducedMotion}
              onSelectGrade={setAskingGrade}
              onStaffRoom={goToStaffRoom}
            />
          </SceneGuard>
        ) : null}

        <header
          className={`z-30 flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5 ${
            view === "scene" ? "pointer-events-none absolute inset-x-0 top-0 *:pointer-events-auto" : ""
          }`}
        >
          <Link
            href="/"
            className="rounded-pill bg-card px-5 py-3 shadow-float focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-violet-300"
          >
            <Logo src={assets.logo} height={20} />
          </Link>
          <div className="flex flex-wrap gap-2">
            {isSampleSchool ? (
              <span className="label flex min-h-11 items-center rounded-pill bg-attention-tint px-4 text-attention">
                Sample school
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => choose(view === "scene" ? "list" : "scene")}
              className="min-h-11 rounded-pill bg-card px-5 text-sm font-semibold text-ink shadow-float hover:bg-violet-100 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-violet-300"
            >
              {view === "scene" ? "List View" : "3D View"}
            </button>
          </div>
        </header>

        {view === "scene" ? (
          <>
            <div className="absolute left-4 top-24 z-30 w-80 max-w-[calc(100%-2rem)] space-y-3 sm:left-5">
              {notices}
              {room && !student ? (
                <section className={PANEL}>
                  <h1 className="heading-sm text-ink">{roomName}</h1>
                  <p className="body-sm mt-1 text-ink-secondary">
                    {students.length > 0
                      ? "Choose your name to sit down."
                      : "Nobody is in this class yet. A teacher can add students in the Staff Room."}
                  </p>
                  {roomPicker}
                  <Button variant="charcoal" className="mt-4 mb-1" onClick={() => setRoom(null)}>
                    All Classes
                  </Button>
                </section>
              ) : null}
            </div>
            {!room ? (
              <section className={`absolute bottom-6 left-1/2 z-30 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 text-center ${PANEL}`}>
                <h1 className="heading-sm text-ink">Choose Your Class</h1>
                <p className="body-sm text-ink-secondary">
                  {isSampleSchool ? "You need the class code from your teacher." : "Or sign in, and go straight to your own."}
                </p>
                {signInButton ? <div className="mt-4 flex justify-center pb-1">{signInButton}</div> : null}
              </section>
            ) : null}
            {student && !openSkill && !showChat ? (
              <SeatedActions
                className="absolute inset-x-4 bottom-7 z-30 justify-center"
                nextGame={nextGame}
                onStart={setGame}
                onProgress={() => setShowProgress(true)}
                onStandUp={() => void standUp()}
              >
                <Button variant="charcoal" onClick={() => setFacingClass(!facingClass)}>
                  {facingClass ? "Face the Board" : "See My Class"}
                </Button>
                {chatButton}
              </SeatedActions>
            ) : null}
            {student && openSkill ? (
              <section
                aria-label={`${openSkill.name} games`}
                className={`absolute bottom-4 left-4 right-4 z-30 max-h-[calc(100%-7rem)] overflow-y-auto sm:left-auto sm:w-96 ${PANEL}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="heading-sm text-ink">{openSkill.name}</h2>
                    <p className="body-sm text-ink-muted">with {openSkill.coach}</p>
                  </div>
                  <IconButton icon="close" label="Close" onClick={() => setSkill(null)} />
                </div>
                <p className="body-sm mb-4 mt-1 text-ink-secondary">{openSkill.tagline}</p>
                <GameList skill={openSkill.id} student={student} onPlay={setGame} />
              </section>
            ) : null}
          </>
        ) : (
          <div className="mx-auto max-w-5xl px-5 pb-16 pt-6">
            {notices}
            {!room ? (
              <>
                <Headline as="h1" first="Choose Your Class," second="Then Take Your Seat" />
                {signInButton ? (
                  <div className="mt-6">
                    <p className="body mb-4 text-ink-secondary">Have a username? Sign in, and go straight to your own class.</p>
                    {signInButton}
                  </div>
                ) : null}
                <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {GRADES.map((grade) => (
                    <button key={grade} type="button" className={CHOICE} onClick={() => setAskingGrade(grade)}>
                      <span className="title">{gradeName(grade)}</span>
                    </button>
                  ))}
                  <button type="button" className={CHOICE} onClick={goToStaffRoom}>
                    <span className="title block">Staff Room</span>
                    <span className="body-sm text-ink-muted">Teachers only</span>
                  </button>
                </div>
              </>
            ) : !student ? (
              <>
                <Headline as="h1" first={roomName} second="Choose Your Name" />
                {roomPicker}
                {students.length === 0 ? (
                  <p className="body mt-4 text-ink-secondary">
                    Nobody is in this class yet. A teacher can add students in the Staff Room.
                  </p>
                ) : null}
                <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {students.map((seat) => (
                    <button key={seat.id} type="button" className={CHOICE} onClick={() => void sitDown(seat.id)}>
                      <span className="title">{seat.name}</span>
                    </button>
                  ))}
                </div>
                <Button variant="charcoal" className="mt-8" onClick={() => setRoom(null)}>
                  All Classes
                </Button>
              </>
            ) : (
              <>
                <Headline as="h1" first={`Hello, ${student.name}!`} second="Choose a Game" />
                <SeatedActions
                  className="mt-6"
                  nextGame={nextGame}
                  onStart={setGame}
                  onProgress={() => setShowProgress(true)}
                  onStandUp={() => void standUp()}
                >
                  {chatButton}
                </SeatedActions>
                <div className="mt-12 grid gap-10 md:grid-cols-2">
                  {SKILLS.map((entry) => (
                    <section key={entry.id} aria-label={`${entry.name} games`}>
                      <h2 className="heading-sm text-ink">{entry.name}</h2>
                      <p className="body-sm mb-4 text-ink-muted">{entry.tagline}</p>
                      <GameList skill={entry.id} student={student} onPlay={setGame} />
                    </section>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
        {showChat ? (
          <section
            aria-label="Chat"
            className={`fixed inset-x-4 bottom-4 top-24 z-30 sm:left-auto sm:w-96 ${PANEL}`}
          >
            <ChatPanel chat={chat} onClose={() => chat.show(null)} />
          </section>
        ) : null}
      </div>

      {askingGrade ? (
        <SeatDialog
          grade={askingGrade === "any" ? null : askingGrade}
          onClose={() => setAskingGrade(null)}
          onSeated={(found) => {
            setRoom(found.room);
            setLogin(found.login);
            seat(found.student);
            setFacingClass(false);
            setAskingGrade(null);
          }}
          onOpen={(next) => {
            setRoom(next);
            setRoomIndex(0);
            setAskingGrade(null);
          }}
        />
      ) : null}
      {student && showProgress ? <ProgressDialog student={student} onClose={() => setShowProgress(false)} /> : null}
      {student && game ? (
        <GameScreen key={game.id} game={game} student={student} onSaved={setStudent} onClose={() => setGame(null)} />
      ) : null}
    </main>
  );
}

function SeatedActions({
  className,
  nextGame,
  onStart,
  onProgress,
  onStandUp,
  children,
}: {
  className: string;
  nextGame: Game | null;
  onStart: (game: Game) => void;
  onProgress: () => void;
  onStandUp: () => void;
  children?: ReactNode;
}) {
  return (
    <div className={`flex flex-wrap gap-4 ${className}`}>
      {nextGame ? (
        <Button size="lg" icon="arrow" onClick={() => onStart(nextGame)}>
          Start {nextGame.title}
        </Button>
      ) : null}
      {children}
      <Button variant="charcoal" onClick={onProgress}>
        My Progress
      </Button>
      <Button variant="charcoal" onClick={onStandUp}>
        Leave My Seat
      </Button>
    </div>
  );
}
