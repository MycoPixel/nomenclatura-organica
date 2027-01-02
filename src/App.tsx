import { useEffect, useState } from 'react';
import { Achievements } from './components/Achievements';
import { Backup } from './components/Backup';
import { Game } from './components/Game';
import { Guide } from './components/Guide';
import { Home } from './components/Home';
import { Results } from './components/Results';
import { Statistics } from './components/Statistics';
import { Toasts } from './components/Toasts';
import { useGame } from './hooks/useGame';
import { useProgress } from './hooks/useProgress';
import { useTheme } from './hooks/useTheme';
import {
  ACHIEVEMENTS,
  DEFAULT_CONFIG,
  buildSnapshot,
  challengeLink,
  lsGet,
  lsSet,
  makeSeed,
  mergeData,
  parseChallenge,
  parseSnapshot,
  sanitizeConfig
} from './lib';
import type { Config, LocalData } from './lib';

type View = 'home' | 'guide' | 'ach' | 'backup' | 'stats';

const loadConfig = (): Config => sanitizeConfig(lsGet('no:cfg', DEFAULT_CONFIG));

export default function App() {
  const [cfg, setCfgState] = useState<Config>(loadConfig);
  const [view, setView] = useState<View>('home');
  const progress = useProgress();
  const game = useGame({ onAnswer: progress.onAnswer, onFinish: progress.onFinish });
  const { theme, setTheme } = useTheme();
  const { run } = game;

  const setCfg = (next: Config) => {
    setCfgState(next);
    lsSet('no:cfg', next);
  };
  const go = (v: View) => {
    if (v === 'guide') progress.markGuide();
    setView(v);
    window.scrollTo({ top: 0 });
  };

  // Un enlace con ?reto=… abre directamente el desafío del curso
  useEffect(() => {
    const ch = parseChallenge(window.location.search);
    if (ch) game.start(ch.cfg, false, ch.seed);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const localData = (): LocalData => ({ ...game.data(), ...progress.data() });
  const exportJson = (pretty: boolean) => {
    progress.markExport();
    return JSON.stringify(buildSnapshot(localData()), null, pretty ? 2 : undefined);
  };
  const importText = (text: string) => {
    const parsed = parseSnapshot(text);
    if (!parsed.ok) return parsed;
    const { data, report } = mergeData(localData(), parsed.snap);
    game.replaceData({ best: data.best, errs: data.errs });
    progress.replaceAll({ stats: data.stats, ach: data.ach, achOn: data.achOn });
    return { ok: true as const, report };
  };
  const resetProgress = () => {
    game.resetAll();
    progress.resetAll();
  };

  const done = ACHIEVEMENTS.filter(a => progress.unlocked[a.id]).length;
  const back = () => go('home');
  return (
    <div className="app">
      {!run && view === 'guide' && <Guide onBack={back} />}
      {!run && view === 'ach' && (
        <Achievements enabled={progress.enabled} onToggle={progress.setEnabled} unlocked={progress.unlocked} stats={progress.stats} onBack={back} />
      )}
      {!run && view === 'backup' && <Backup onExport={exportJson} onImport={importText} onReset={resetProgress} onBack={back} />}
      {!run && view === 'stats' && <Statistics stats={progress.stats} onBack={back} />}
      {!run && view === 'home' && (
        <Home
          cfg={cfg}
          onCfg={setCfg}
          best={game.best}
          errCount={game.errs.length}
          achLabel={progress.enabled ? `${done}/${ACHIEVEMENTS.length}` : ''}
          theme={theme}
          onTheme={setTheme}
          onStart={() => { game.start(cfg, false); }}
          onReview={() => { game.start(cfg, true); }}
          onNav={go}
          getShareText={() => challengeLink(`${window.location.origin}${window.location.pathname}`, cfg, makeSeed())}
        />
      )}
      {run && run.done && <Results run={run} onAgain={game.again} onMenu={game.quit} />}
      {run && !run.done && (
        <Game run={run} onSubmit={game.submit} onNext={game.next} onHint={game.hint} onTick={game.tick} onQuit={game.quit} />
      )}
      <Toasts toasts={progress.toasts} onDismiss={progress.dismissToast} />
    </div>
  );
}
