import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { App as NativeApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { feedback } from './platform/feedback';
import { readMatch, writeMatch, readRecords, recordResult, makeMatchId } from './platform/storage';
import { TouchBoard, useCompactLayout } from './components/TouchBoard';
import { RecordsModal } from './components/RecordsModal';
import { AnimatePresence } from 'framer-motion';
import type {
  AIDifficulty,
  AnimationSpeed,
  BoardCell,
  CustomPalette,
  GameMode,
  GamePhase,
  GameRules,
  GameState,
  HistoryEntry,
  MoveOutcome,
  PlayerId,
  ScreenDirection,
  ThemeId,
} from './game/types';
import {
  cloneState,
  createInitialState,
  DEFAULT_RULES,
  getPitDisplayLabel,
  getPlayerPits,
  previewMove,
  simulateMove,
} from './game/rules';
import { chooseAIMove } from './game/ai';
import type { AIWorkerRequest, AIWorkerResponse } from './game/aiWorker';
import { THEMES } from './themes/themes';
import { soundEngine } from './audio/soundEngine';
import { BoardScene3D, type ProjectedCellCoord } from './scene/BoardScene3D';
import { TitleOverlay } from './components/TitleOverlay';
import { TopScoreHUD } from './components/TopScoreHUD';
import { BoardOverlays, type DramaBanner } from './components/BoardOverlays';
import { StudioControls } from './components/StudioControls';
import { PaletteDrawer } from './components/PaletteDrawer';
import { HistoryDrawer } from './components/HistoryDrawer';
import { RulesModal } from './components/RulesModal';
import { GameOverModal } from './components/GameModals';

const PREFS_STORAGE_KEY = 'o_an_quan_3d_prefs_v1';

function formatTimestamp(date = new Date()): string {
  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

function makeInitialHistoryEntry(state: GameState): HistoryEntry {
  return {
    id: `init-${Date.now()}`,
    turnNumber: 0,
    timestamp: formatTimestamp(),
    player: null,
    pitLabel: '',
    directionLabel: '',
    resultText: `Mỗi ô 5 Dân · 2 ô Quan (${state.rules.mandarinValue}đ/Quan)`,
    isMandarinCapture: false,
    comboCount: 0,
    isRefillEvent: false,
    snapshot: cloneState(state),
  };
}

function loadSavedPrefs(): {
  themeId?: ThemeId;
  palette?: CustomPalette;
  animSpeed?: AnimationSpeed;
  previewEnabled?: boolean;
  mode?: GameMode;
  difficulty?: AIDifficulty;
  muted?: boolean;
  volume?: number;
} {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export default function App() {
  const saved = useMemo(() => loadSavedPrefs(), []);
  const autoStart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  // Core game & match configuration
  const [phase, setPhase] = useState<GamePhase>(autoStart ? 'playing' : 'title');
  const [mode, setMode] = useState<GameMode>(saved.mode ?? 'ai');
  const [difficulty, setDifficulty] = useState<AIDifficulty>(saved.difficulty ?? 'medium');
  const [rules, setRules] = useState<GameRules>(DEFAULT_RULES);

  // Visual & audio preferences
  const [themeId, setThemeId] = useState<ThemeId>(saved.themeId ?? 'heritage-wood');
  const [palette, setPalette] = useState<CustomPalette>(
    saved.palette ?? THEMES[saved.themeId ?? 'heritage-wood'].defaultPalette,
  );
  const [animSpeed, setAnimSpeed] = useState<AnimationSpeed>(saved.animSpeed ?? 'normal');
  const [previewEnabled, setPreviewEnabled] = useState<boolean>(saved.previewEnabled ?? true);
  const [muted, setMuted] = useState<boolean>(saved.muted ?? false);
  const [volume, setVolume] = useState<number>(saved.volume ?? 0.65);

  // Game state & time-travel history
  const [gameState, setGameState] = useState<GameState>(() => createInitialState(DEFAULT_RULES));
  const [displayBoard, setDisplayBoard] = useState<BoardCell[]>(() => gameState.board);
  const [history, setHistory] = useState<HistoryEntry[]>(() => [makeInitialHistoryEntry(gameState)]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);

  // Interactive UI state
  const [selectedPit, setSelectedPit] = useState<number | null>(null);
  const [hoveredPit, setHoveredPit] = useState<number | null>(null);
  const [hoverDirection, setHoverDirection] = useState<ScreenDirection | null>(null);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [isAIThinking, setIsAIThinking] = useState<boolean>(false);
  const [projectedCoords, setProjectedCoords] = useState<ProjectedCellCoord[]>([]);
  const [banner, setBanner] = useState<DramaBanner | null>(null);
  const [soundOpen, setSoundOpen] = useState<boolean>(false);
  const [confirmNew, setConfirmNew] = useState(false);
  const [activeDrawer, setActiveDrawer] = useState<'none' | 'history' | 'palette'>('none');
  const [showRulesModal, setShowRulesModal] = useState<boolean>(false);
  const [showRecords, setShowRecords] = useState(false);
  const [savedMatch, setSavedMatch] = useState(readMatch);
  const [records, setRecords] = useState(readRecords);
  const [forceTouchBoard, setForceTouchBoard] = useState(false);
  const smallLayout = useCompactLayout();
  const [boardView, setBoardView] = useState<'2d' | '3d' | null>(null);
  const compact = forceTouchBoard || (boardView ? boardView === '2d' : smallLayout);
  const matchIdRef = useRef(makeMatchId());

  // Refs for isolated Three.js canvas lifecycle & async cancellation
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<BoardScene3D | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const aiReqIdRef = useRef<number>(0);
  const animTokenRef = useRef<number>(0);
  const bannerTimeoutRef = useRef<number | null>(null);
  const bannerIdRef = useRef<number>(1);

  // Mirror refs so Three.js event callbacks never stale-close
  const stateRef = useRef({
    phase,
    mode,
    gameState,
    isAnimating,
    isAIThinking,
    selectedPit,
  });
  stateRef.current = { phase, mode, gameState, isAnimating, isAIThinking, selectedPit };

  // Sync body dataset.state for game shell & automated verification
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  // Persist user preferences to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({ themeId, palette, animSpeed, previewEnabled, mode, difficulty, muted, volume }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [themeId, palette, animSpeed, previewEnabled, mode, difficulty, muted, volume]);

  useEffect(() => {
    soundEngine.setMuted(muted);
    soundEngine.setVolume(volume);
  }, [muted, volume]);

  // Persist complete turns so interrupted animations never corrupt a match.
  useEffect(() => {
    if (phase === 'title') return;
    const match = { id: matchIdRef.current, state: gameState, history, historyIndex, mode, difficulty, rules };
    if (writeMatch(match)) setSavedMatch(match);
    if (gameState.isGameOver) setRecords(recordResult(match));
  }, [phase, gameState, history, historyIndex, mode, difficulty, rules]);

  const showDramaBanner = useCallback(
    (title: string, subtitle: string, tone: DramaBanner['tone'], durationMs = 2000) => {
      if (bannerTimeoutRef.current) {
        window.clearTimeout(bannerTimeoutRef.current);
      }
      const id = bannerIdRef.current++;
      setBanner({ id, title, subtitle, tone });
      bannerTimeoutRef.current = window.setTimeout(() => {
        setBanner((curr) => (curr?.id === id ? null : curr));
      }, durationMs);
    },
    [],
  );

  const cancelRunningAnimations = useCallback(() => {
    animTokenRef.current += 1;
    aiReqIdRef.current += 1;
    setIsAnimating(false);
    setIsAIThinking(false);
    sceneRef.current?.clearTransientEffects();
  }, []);

  // Live hover preview calculation
  const activePreview = useMemo(() => {
    if (!previewEnabled || selectedPit === null || !hoverDirection || isAnimating || isAIThinking) {
      return null;
    }
    return previewMove(gameState, { pitIndex: selectedPit, direction: hoverDirection });
  }, [previewEnabled, selectedPit, hoverDirection, isAnimating, isAIThinking, gameState]);

  // Helper to select a pit if legal for current human player
  const handleSelectPit = useCallback((pitIndex: number) => {
    const s = stateRef.current;
    if (s.phase !== 'playing' || s.isAnimating || s.isAIThinking) return;
    if (s.mode === 'ai' && s.gameState.currentPlayer === 2) return;

    const validPits = getPlayerPits(s.gameState.currentPlayer);
    if (!validPits.includes(pitIndex)) return;
    if (s.gameState.board[pitIndex].stones <= 0) return;

    soundEngine.playSelect();
    void feedback('select');
    setSelectedPit((prev) => (prev === pitIndex ? null : pitIndex));
    setHoverDirection(null);
  }, []);

  // Mount Three.js BoardScene3D ONCE in isolated div
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container || compact) return;

    let scene: BoardScene3D;
    try {
      scene = new BoardScene3D(container, {
      onPitHover: (pitIdx) => {
        setHoveredPit(pitIdx);
      },
      onPitClick: (pitIdx) => {
        handleSelectPit(pitIdx);
      },
      onProjectionUpdate: (coords) => {
        setProjectedCoords(coords);
      },
      });
    } catch {
      setForceTouchBoard(true);
      return;
    }
    sceneRef.current = scene;

    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
  }, [handleSelectPit, compact]);

  // Sync Three.js scene with theme, palette, phase, camera, speed, and board state
  useEffect(() => {
    sceneRef.current?.applyTheme(themeId, palette);
  }, [themeId, compact]);

  useEffect(() => {
    sceneRef.current?.applyPalette(palette);
  }, [palette, compact]);

  useEffect(() => {
    sceneRef.current?.setGamePhase(phase);
  }, [phase, compact]);

  useEffect(() => {
    sceneRef.current?.setAnimationSpeed(animSpeed);
  }, [animSpeed, compact]);

  useEffect(() => {
    sceneRef.current?.setBoardState(
      displayBoard,
      {
        1: {
          stones: gameState.players[1].capturedStones,
          mandarins: gameState.players[1].capturedMandarins,
        },
        2: {
          stones: gameState.players[2].capturedStones,
          mandarins: gameState.players[2].capturedMandarins,
        },
      },
      gameState.currentPlayer,
    );
  }, [displayBoard, gameState.players, gameState.currentPlayer, compact]);

  useEffect(() => {
    sceneRef.current?.setInteractiveState(selectedPit, hoveredPit, activePreview);
  }, [selectedPit, hoveredPit, activePreview, compact]);

  // Execute a move and animate its granular step-by-step timeline in 3D + Audio + Framer Motion
  const executeMove = useCallback(
    (pitIndex: number, direction: ScreenDirection, sourceState?: GameState) => {
      const baseState = sourceState ?? stateRef.current.gameState;
      if (baseState.isGameOver) return;

      let outcome: MoveOutcome;
      try {
        outcome = simulateMove(baseState, { pitIndex, direction });
      } catch {
        return;
      }

      const token = ++animTokenRef.current;
      setSelectedPit(null);
      setHoverDirection(null);
      setIsAnimating(true);

      const speedFactor = animSpeed === 'slow' ? 1.55 : animSpeed === 'fast' ? 0.45 : 1.0;
      const wait = (ms: number) =>
        new Promise<void>((resolve) => {
          window.setTimeout(resolve, ms);
        });

      const runTimeline = async () => {
        let dropCounter = 0;

        for (const step of outcome.steps) {
          if (animTokenRef.current !== token) return;

          if (step.type === 'pickup') {
            soundEngine.playPickup();
            void feedback('select');
            setDisplayBoard(step.boardAfter);
            await wait(Math.round(160 * speedFactor));
          } else if (step.type === 'drop') {
            const fromIdx = step.fromIndex ?? step.pitIndex;
            const toIdx = step.toIndex ?? step.pitIndex;
            const currDrop = dropCounter++;
            sceneRef.current?.animateStoneArc(fromIdx, toIdx, step.player, () => {
              if (animTokenRef.current === token) {
                soundEngine.playStoneDrop(currDrop);
                setDisplayBoard(step.boardAfter);
              }
            });
            await wait(Math.round(230 * speedFactor));
            if (animTokenRef.current !== token) return;
            setDisplayBoard(step.boardAfter);
          } else if (step.type === 'capture') {
            void feedback('capture');
            const isQuan = Boolean(step.capturedMandarin);
            const combo = step.comboCount ?? 1;
            const pts = step.pointsGained ?? 0;

            sceneRef.current?.triggerCaptureEffect(
              step.pitIndex,
              step.player,
              step.stonesCount,
              isQuan,
              combo,
            );
            setDisplayBoard(step.boardAfter);

            if (isQuan) {
              soundEngine.playCaptureMandarin();
              showDramaBanner(
                `ĂN QUAN! (+${pts} ĐIỂM)`,
                combo >= 2
                  ? `Đòn chí mạng · Ăn liên hoàn x${combo}!`
                  : `Bên ${step.player} hốt trọn ${getPitDisplayLabel(step.pitIndex)}!`,
                'mandarin',
                2300,
              );
              await wait(Math.round(780 * speedFactor));
            } else {
              soundEngine.playCaptureDan(step.stonesCount, combo);
              if (combo === 2) {
                showDramaBanner(
                  `ĂN KÉP x2! (+${pts} ĐIỂM)`,
                  `Bên ${step.player} ăn liên tiếp 2 ô!`,
                  'combo',
                  1700,
                );
              } else if (combo >= 3) {
                showDramaBanner(
                  `ĂN LIÊN HOÀN x${combo}! (+${pts} ĐIỂM)`,
                  `Chuỗi hốt quân ngoạn mục của Bên ${step.player}!`,
                  'combo',
                  2000,
                );
              }
              await wait(Math.round(420 * speedFactor));
            }
          } else if (step.type === 'mandarin-blocked') {
            soundEngine.playRefillWarning();
            showDramaBanner(
              'QUAN NON CHƯA ĐƯỢC ĂN',
              'Luật mở rộng: Chưa đủ lượt hoặc ô Quan chưa có thêm Dân',
              'info',
              1700,
            );
            await wait(Math.round(450 * speedFactor));
          } else if (step.type === 'refill') {
            soundEngine.playRefillWarning();
            setDisplayBoard(step.boardAfter);
            const borrowed = step.borrowedCount ?? 0;
            showDramaBanner(
              borrowed > 0 ? 'VAY QUÂN ĐỐI THỦ!' : 'HẾT DÂN! RẢI LẠI 5 QUÂN',
              borrowed > 0
                ? `Bên ${step.player} không đủ quân — đã vay ${borrowed} quân (trừ nợ cuối ván)`
                : `Bên ${step.player} lấy 5 quân trong khay rải lại lên 5 ô`,
              'warning',
              2200,
            );
            await wait(Math.round(680 * speedFactor));
          } else if (step.type === 'endgame-collect') {
            setDisplayBoard(step.boardAfter);
            await wait(Math.round(320 * speedFactor));
          }
        }

        if (animTokenRef.current !== token) return;

        // Commit final turn snapshot to state & history
        const committedState = cloneState(outcome.nextState);
        const newEntry: HistoryEntry = {
          id: `turn-${committedState.turnCount}-${Date.now()}`,
          turnNumber: committedState.turnCount,
          timestamp: formatTimestamp(),
          player: outcome.player,
          pitLabel: getPitDisplayLabel(pitIndex),
          directionLabel: direction === 'left' ? 'Trái ◄' : 'Phải ►',
          resultText: outcome.summaryText,
          isMandarinCapture: outcome.capturedMandarinIndices.length > 0,
          comboCount: outcome.maxCombo,
          isRefillEvent: Boolean(outcome.nextPlayerRefill),
          snapshot: committedState,
        };

        setGameState(committedState);
        setDisplayBoard(committedState.board);
        setHistory((prev) => {
          const sliced = prev.slice(0, historyIndex + 1);
          return [...sliced, newEntry];
        });
        setHistoryIndex((idx) => idx + 1);
        setIsAnimating(false);

        if (committedState.isGameOver) {
          soundEngine.playVictoryFanfare();
          void feedback('finish');
          window.setTimeout(() => {
            if (animTokenRef.current === token) {
              setPhase('gameover');
            }
          }, 550);
        }
      };

      runTimeline();
    },
    [animSpeed, historyIndex, showDramaBanner],
  );

  // Web Worker setup for non-blocking AI Minimax turns
  useEffect(() => {
    try {
      const worker = new Worker(new URL('./game/aiWorker.ts', import.meta.url), {
        type: 'module',
      });
      workerRef.current = worker;
      return () => {
        worker.terminate();
        workerRef.current = null;
      };
    } catch {
      workerRef.current = null;
      return undefined;
    }
  }, []);

  // Trigger AI turn automatically when it's Player 2's turn in AI mode
  useEffect(() => {
    if (
      phase !== 'playing' ||
      mode !== 'ai' ||
      gameState.currentPlayer !== 2 ||
      gameState.isGameOver ||
      isAnimating
    ) {
      return;
    }

    const reqId = ++aiReqIdRef.current;
    setIsAIThinking(true);

    const thinkTimer = window.setTimeout(() => {
      const worker = workerRef.current;
      if (worker) {
        const handleMsg = (e: MessageEvent<AIWorkerResponse>) => {
          if (e.data.requestId !== reqId) return;
          worker.removeEventListener('message', handleMsg);
          if (aiReqIdRef.current !== reqId) return;
          setIsAIThinking(false);
          if (e.data.move) {
            executeMove(e.data.move.pitIndex, e.data.move.direction, gameState);
          }
        };
        worker.addEventListener('message', handleMsg);
        const payload: AIWorkerRequest = {
          requestId: reqId,
          state: gameState,
          difficulty,
        };
        worker.postMessage(payload);
      } else {
        // Fallback synchronous execution if Worker unavailable
        const move = chooseAIMove(gameState, difficulty);
        if (aiReqIdRef.current !== reqId) return;
        setIsAIThinking(false);
        if (move) {
          executeMove(move.pitIndex, move.direction, gameState);
        }
      }
    }, 420);

    return () => {
      window.clearTimeout(thinkTimer);
    };
  }, [phase, mode, gameState, isAnimating, difficulty, executeMove]);

  // Match lifecycle actions
  const startNewGame = useCallback(() => {
    matchIdRef.current = makeMatchId();
    cancelRunningAnimations();
    const fresh = createInitialState(rules);
    setGameState(fresh);
    setDisplayBoard(fresh.board);
    setHistory([makeInitialHistoryEntry(fresh)]);
    setHistoryIndex(0);
    setSelectedPit(null);
    setHoverDirection(null);
    setBanner(null);
    setActiveDrawer('none');
    setPhase('playing');
    document.body.dataset.state = 'playing';
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    soundEngine.playSelect();
  }, [rules, cancelRunningAnimations]);

  const togglePause = useCallback(() => {
    const current = stateRef.current;
    if (current.phase === 'playing') {
      cancelRunningAnimations();
      setDisplayBoard(current.gameState.board);
      setSelectedPit(null);
      setHoverDirection(null);
      setPhase('paused');
    } else if (current.phase === 'paused') {
      setPhase('playing');
    }
    setSoundOpen(false);
    setConfirmNew(false);
  }, [cancelRunningAnimations]);

  const goHome = useCallback(() => {
    cancelRunningAnimations();
    setDisplayBoard(stateRef.current.gameState.board);
    setSelectedPit(null);
    setHoverDirection(null);
    setActiveDrawer('none');
    setSoundOpen(false);
    setConfirmNew(false);
    setPhase('title');
  }, [cancelRunningAnimations]);

  const resumeMatch = useCallback(() => {
    const match = readMatch();
    if (!match) return;
    cancelRunningAnimations();
    matchIdRef.current = match.id;
    const state = cloneState(match.state);
    setGameState(state);
    setDisplayBoard(state.board);
    setHistory(match.history);
    setHistoryIndex(match.historyIndex);
    setMode(match.mode);
    setDifficulty(match.difficulty);
    setRules(match.rules);
    setSelectedPit(null);
    setHoverDirection(null);
    setPhase(state.isGameOver ? 'gameover' : 'playing');
  }, [cancelRunningAnimations]);

  // Time-travel snapshot navigation (Undo / Undo 2 / Redo / Jump to any turn)
  const jumpToHistoryIndex = useCallback(
    (targetIdx: number) => {
      if (targetIdx < 0 || targetIdx >= history.length) return;
      cancelRunningAnimations();
      const entry = history[targetIdx];
      const restored = cloneState(entry.snapshot);
      setGameState(restored);
      setDisplayBoard(restored.board);
      setHistoryIndex(targetIdx);
      setSelectedPit(null);
      setHoverDirection(null);
      setBanner(null);
      if (phase === 'gameover' && !restored.isGameOver) {
        setPhase('playing');
      }
      soundEngine.playSelect();
    },
    [history, cancelRunningAnimations, phase],
  );

  const handleThemeChange = useCallback((id: ThemeId) => {
    setThemeId(id);
    setPalette(THEMES[id].defaultPalette);
    soundEngine.playSelect();
  }, []);

  const handleToggleMute = useCallback(() => {
    if (volume === 0) {
      setVolume(0.65);
      setMuted(false);
      soundEngine.setMuted(false);
      return;
    }
    setMuted(prev => {
      soundEngine.setMuted(!prev);
      return !prev;
    });
  }, [volume]);

  const handleVolumeChange = useCallback((v: number) => {
    setVolume(v);
    if (v > 0 && muted) {
      setMuted(false);
      soundEngine.setMuted(false);
    }
    soundEngine.setVolume(v);
  }, [muted]);

  const backRef = useRef({ phase, selectedPit, activeDrawer, showRulesModal, showRecords, soundOpen, confirmNew });
  backRef.current = { phase, selectedPit, activeDrawer, showRulesModal, showRecords, soundOpen, confirmNew };
  useEffect(() => {
    const pauseInBackground = () => {
      if (backRef.current.phase !== 'playing') return;
      cancelRunningAnimations();
      setDisplayBoard(stateRef.current.gameState.board);
      setSelectedPit(null);
      setHoverDirection(null);
      setPhase('paused');
    };
    const onVisibility = () => { if (document.hidden) pauseInBackground(); };
    document.addEventListener('visibilitychange', onVisibility);
    const listeners = Capacitor.isNativePlatform() ? [
      NativeApp.addListener('appStateChange', ({ isActive }) => { if (!isActive) pauseInBackground(); }),
      NativeApp.addListener('backButton', () => {
        const s = backRef.current;
        if (s.showRulesModal) setShowRulesModal(false);
        else if (s.showRecords) setShowRecords(false);
        else if (s.confirmNew) setConfirmNew(false);
        else if (s.soundOpen) setSoundOpen(false);
        else if (s.activeDrawer !== 'none') setActiveDrawer('none');
        else if (s.selectedPit !== null) { setSelectedPit(null); setHoverDirection(null); }
        else if (s.phase === 'playing' || s.phase === 'paused') togglePause();
        else if (s.phase === 'gameover') setPhase('title');
        else void NativeApp.exitApp();
      }),
    ] : [];
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      listeners.forEach(listener => { void listener.then(handle => handle.remove()); });
    };
  }, [cancelRunningAnimations, togglePause]);

  // Global keyboard shortcuts (Title Enter/Space, Esc/P Pause, H Dock, M Mute, 1-5 pit, ArrowLeft/Right sow)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) && e.key !== 'Escape') return;

      if (showRecords) { if (e.key === 'Escape') setShowRecords(false); return; }
      if (phase === 'title') {
        if ((e.key === 'Enter' || e.key === ' ') && !showRulesModal) {
          e.preventDefault();
          startNewGame();
        }
        return;
      }

      if (showRulesModal) {
        if (e.key === 'Escape') {
          setShowRulesModal(false);
        }
        return;
      }

      if (e.key === 'Escape' && (confirmNew || soundOpen)) {
        setConfirmNew(false);
        setSoundOpen(false);
        return;
      }
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        e.preventDefault();
        if (selectedPit !== null && e.key === 'Escape') {
          setSelectedPit(null);
          return;
        }
        if (activeDrawer !== 'none' && e.key === 'Escape') {
          setActiveDrawer('none');
          return;
        }
        togglePause();
        return;
      }

      if (phase !== 'playing') return;

      if (e.key.toLowerCase() === 'h') {
        setSoundOpen(false);
        setActiveDrawer('history');
      } else if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
      } else if (e.key >= '1' && e.key <= '5') {
        const num = Number(e.key);
        const pitIdx = gameState.currentPlayer === 1 ? num : 12 - num;
        handleSelectPit(pitIdx);
      } else if (selectedPit !== null && (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        executeMove(selectedPit, 'left');
      } else if (selectedPit !== null && (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        executeMove(selectedPit, 'right');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    phase,
    showRulesModal,
    showRecords,
    soundOpen,
    confirmNew,
    togglePause,
    selectedPit,
    activeDrawer,
    gameState.currentPlayer,
    startNewGame,
    handleToggleMute,
    handleSelectPit,
    executeMove,
  ]);

  return (
    <div
      className={'relative w-full h-full overflow-hidden' + (compact ? ' app-compact' : '') + (smallLayout ? ' app-small' : '')}
      style={{ backgroundColor: THEMES[themeId].bgColor }}
    >
      {/* Dedicated Isolated WebGL Canvas Mount (never re-mounts on HUD state changes) */}
      <div
        ref={canvasMountRef}
        data-testid="three-canvas-container"
        className="absolute inset-0 w-full h-full"
      />

      {/* Title Screen Overlay */}
      {phase === 'title' && (
        <TitleOverlay
          themeId={themeId}
          mode={mode}
          difficulty={difficulty}
          rules={rules}
          onModeChange={setMode}
          onDifficultyChange={setDifficulty}
          onRulesChange={setRules}
          onThemeChange={handleThemeChange}
          onStart={startNewGame}
          onResume={savedMatch && !savedMatch.state.isGameOver ? resumeMatch : undefined}
          onRecords={() => setShowRecords(true)}
          onOpenRules={() => setShowRulesModal(true)}
        />
      )}

      {/* Active Playing HUD */}
      {phase !== 'title' && phase !== 'gameover' && activeDrawer !== 'palette' && !showRulesModal && <StudioControls
        themeId={themeId} paused={phase === 'paused'} hasProgress={gameState.turnCount > 0 || isAnimating}
        historyOpen={activeDrawer === 'history'} view={compact ? '2d' : '3d'} canUse3d={!forceTouchBoard} viewBusy={isAnimating || isAIThinking} soundOpen={soundOpen} confirmNew={confirmNew}
        muted={muted} volume={volume} animSpeed={animSpeed} previewEnabled={previewEnabled}
        onTheme={id => { setActiveDrawer('none'); handleThemeChange(id); }}
        onPause={() => { setActiveDrawer('none'); togglePause(); }} onHome={goHome} onNew={startNewGame}
        onSoundOpen={open => { if (open) setActiveDrawer('none'); setSoundOpen(open); }}
        onConfirmNew={open => { if (open) setActiveDrawer('none'); setConfirmNew(open); }} onMute={handleToggleMute}
        onVolume={handleVolumeChange}
        onView={() => { setActiveDrawer('none'); setBoardView(compact ? '3d' : '2d'); }}
        onSpeed={speed => { setActiveDrawer('none'); setAnimSpeed(speed); }}
        onPreview={() => { setActiveDrawer('none'); setPreviewEnabled(p => !p); }}
        onDrawer={kind => setActiveDrawer(prev => prev === kind ? 'none' : kind)}
        onRules={() => { setActiveDrawer('none'); setShowRulesModal(true); }}
      />}
      {phase !== 'title' && compact && (
        <TouchBoard board={displayBoard} gameState={gameState} mode={mode} themeId={themeId}
          palette={palette} selectedPit={selectedPit} isAnimating={isAnimating}
          isAIThinking={isAIThinking} paused={phase === 'paused'} previewEnabled={previewEnabled}
          onSelectPit={handleSelectPit} onMove={executeMove}
          onCancel={() => { setSelectedPit(null); setHoverDirection(null); }} />
      )}
      {phase !== 'title' && (
        <>
          {!compact && <><TopScoreHUD gameState={gameState} mode={mode} themeId={themeId}
            palette={palette} isAnimating={isAnimating} isAIThinking={isAIThinking} paused={phase === 'paused'} />

          <BoardOverlays
            board={displayBoard}
            coords={projectedCoords}
            currentPlayer={gameState.currentPlayer}
            mode={mode}
            themeId={themeId}
            palette={palette}
            mandarinValue={gameState.rules.mandarinValue}
            isAnimating={isAnimating || phase === 'paused'}
            isAIThinking={isAIThinking}
            selectedPit={selectedPit}
            previewEnabled={previewEnabled}
            activePreview={activePreview}
            banner={banner}
            onSelectPit={handleSelectPit}
            onHoverDirection={setHoverDirection}
            onExecuteMove={(pit, dir) => executeMove(pit, dir)}
            onCancelSelection={() => {
              setSelectedPit(null);
              setHoverDirection(null);
            }}
          />

          </>}
          <AnimatePresence>
            {activeDrawer === 'palette' && (
              <PaletteDrawer
                themeId={themeId}
                palette={palette}
                onChange={setPalette}
                onResetThemeDefault={() => setPalette(THEMES[themeId].defaultPalette)}
                onClose={() => setActiveDrawer('none')}
              />
            )}

            {activeDrawer === 'history' && (
              <HistoryDrawer
                themeId={themeId}
                palette={palette}
                history={history}
                currentIndex={historyIndex}
                onJumpTo={jumpToHistoryIndex}
                onUndoOne={() => jumpToHistoryIndex(historyIndex - 1)}
                onUndoTwo={() => jumpToHistoryIndex(Math.max(0, historyIndex - 2))}
                onRedoOne={() => jumpToHistoryIndex(historyIndex + 1)}
                onClose={() => setActiveDrawer('none')}
              />
            )}
          </AnimatePresence>
        </>
      )}

      {showRecords && <RecordsModal records={records} themeId={themeId} onClose={() => setShowRecords(false)} />}

      {/* Status Modals (Rules, Pause, Game Over) */}
      <AnimatePresence>
        {showRulesModal && (
          <RulesModal
            themeId={themeId}
            mandarinValue={rules.mandarinValue}
            onClose={() => setShowRulesModal(false)}
          />
        )}

        {phase === 'gameover' && (
          <GameOverModal
            gameState={gameState}
            mode={mode}
            themeId={themeId}
            palette={palette}
            onPlayAgain={startNewGame}
            onBackToTitle={() => {
              cancelRunningAnimations();
              setActiveDrawer('none');
              setPhase('title');
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
