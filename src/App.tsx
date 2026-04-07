import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Plus, 
  Minus, 
  Users, 
  Activity, 
  BarChart3, 
  X, 
  Undo2, 
  Trash2, 
  Download, 
  FileText,
  UserPlus,
  CheckCircle2,
  XCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---
interface Player {
  id: number;
  name: string;
  num: number;
  pos: string;
  active: boolean;
  pos_count: number;
  neg_count: number;
}

interface LogEntry {
  id: number;
  playerId: number;
  playerName: string;
  playerNum: number;
  type: 'pos' | 'neg';
  action: string;
  timestamp: number;
}

const POSITIONS = ['Punta', 'Central', 'Opuesto', 'Colocador', 'Líbero'];

export default function App() {
  // --- State ---
  const [players, setPlayers] = useState<Player[]>(() => {
    const saved = localStorage.getItem('vb_players');
    return saved ? JSON.parse(saved) : [
      { id: 1, name: 'García', num: 4, pos: 'Punta', active: true, pos_count: 0, neg_count: 0 },
      { id: 2, name: 'López', num: 7, pos: 'Central', active: true, pos_count: 0, neg_count: 0 },
      { id: 3, name: 'Martínez', num: 11, pos: 'Colocador', active: true, pos_count: 0, neg_count: 0 },
      { id: 4, name: 'Rodríguez', num: 14, pos: 'Opuesto', active: true, pos_count: 0, neg_count: 0 },
      { id: 5, name: 'Sánchez', num: 3, pos: 'Punta', active: true, pos_count: 0, neg_count: 0 },
      { id: 6, name: 'Torres', num: 1, pos: 'Líbero', active: true, pos_count: 0, neg_count: 0 },
    ];
  });

  const [posActions, setPosActions] = useState<string[]>(() => {
    const saved = localStorage.getItem('vb_pos_actions');
    return saved ? JSON.parse(saved) : ['Ace', 'Ataque Punto', 'Bloqueo', 'Buena Recepción'];
  });

  const [negActions, setNegActions] = useState<string[]>(() => {
    const saved = localStorage.getItem('vb_neg_actions');
    return saved ? JSON.parse(saved) : ['Error Saque', 'Error Ataque', 'Error Red', 'Falta'];
  });

  const [log, setLog] = useState<LogEntry[]>(() => {
    const saved = localStorage.getItem('vb_log');
    return saved ? JSON.parse(saved) : [];
  });

  const [timerSeconds, setTimerSeconds] = useState(() => {
    const saved = localStorage.getItem('vb_timer');
    return saved ? parseInt(saved) : 0;
  });

  const [timerRunning, setTimerRunning] = useState(false);
  const [isStarted, setIsStarted] = useState(false);
  const [currentTab, setCurrentTab] = useState('juego');
  const [selectedPlayerId, setSelectedPlayerId] = useState<number | null>(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [customLogo, setCustomLogo] = useState<string | null>(() => localStorage.getItem('vb_custom_logo'));
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const DEFAULT_LOGO = "https://i.ibb.co/v4m0n0p/cedro-logo.png";
  const logoUrl = customLogo || DEFAULT_LOGO;

  useEffect(() => {
    if (customLogo) localStorage.setItem('vb_custom_logo', customLogo);
    else localStorage.removeItem('vb_custom_logo');
  }, [customLogo]);

  useEffect(() => {
    const lastSession = localStorage.getItem('vb_last_session');
    const now = Date.now();
    const FIVE_HOURS = 5 * 60 * 60 * 1000;

    if (lastSession) {
      const lastTime = parseInt(lastSession);
      if (now - lastTime > FIVE_HOURS) {
        // Reset stats but keep roster and actions
        setPlayers(prev => prev.map(p => ({ ...p, pos_count: 0, neg_count: 0 })));
        setLog([]);
        setTimerSeconds(0);
        localStorage.setItem('vb_timer', '0');
        localStorage.setItem('vb_log', '[]');
      }
    }
    localStorage.setItem('vb_last_session', now.toString());
  }, []);

  useEffect(() => {
    localStorage.setItem('vb_players', JSON.stringify(players));
  }, [players]);

  useEffect(() => {
    localStorage.setItem('vb_pos_actions', JSON.stringify(posActions));
  }, [posActions]);

  useEffect(() => {
    localStorage.setItem('vb_neg_actions', JSON.stringify(negActions));
  }, [negActions]);

  useEffect(() => {
    localStorage.setItem('vb_log', JSON.stringify(log));
  }, [log]);

  useEffect(() => {
    localStorage.setItem('vb_timer', timerSeconds.toString());
  }, [timerSeconds]);

  useEffect(() => {
    if (timerRunning) {
      timerRef.current = setInterval(() => {
        setTimerSeconds(s => s + 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timerRunning]);

  // --- Helpers ---
  const showToastMessage = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 2000);
  };

  const formatTime = (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const s = (totalSeconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const getEfficiency = (pos: number, neg: number) => {
    const total = pos + neg;
    return total > 0 ? Math.round((pos / total) * 100) : -1;
  };

  // --- Actions ---
  const toggleTimer = () => setTimerRunning(!timerRunning);
  const resetTimer = () => {
    setTimerRunning(false);
    setTimerSeconds(0);
  };

  const handleRegisterAction = (playerId: number, type: 'pos' | 'neg', actionName: string) => {
    const player = players.find(p => p.id === playerId);
    if (!player) return;

    setPlayers(prev => prev.map(p => {
      if (p.id === playerId) {
        return {
          ...p,
          pos_count: type === 'pos' ? p.pos_count + 1 : p.pos_count,
          neg_count: type === 'neg' ? p.neg_count + 1 : p.neg_count,
        };
      }
      return p;
    }));

    const newEntry: LogEntry = {
      id: Date.now(),
      playerId,
      playerName: player.name,
      playerNum: player.num,
      type,
      action: actionName,
      timestamp: Date.now(),
    };

    setLog(prev => [...prev, newEntry]);
    showToastMessage(`${type === 'pos' ? '✓' : '✗'} ${actionName}`, type === 'pos' ? 'success' : 'error');
  };

  const undoLastAction = () => {
    if (log.length === 0) {
      showToastMessage('No hay acciones para deshacer', 'info');
      return;
    }

    const lastEntry = log[log.length - 1];
    setPlayers(prev => prev.map(p => {
      if (p.id === lastEntry.playerId) {
        return {
          ...p,
          pos_count: lastEntry.type === 'pos' ? Math.max(0, p.pos_count - 1) : p.pos_count,
          neg_count: lastEntry.type === 'neg' ? Math.max(0, p.neg_count - 1) : p.neg_count,
        };
      }
      return p;
    }));

    setLog(prev => prev.slice(0, -1));
    showToastMessage(`↩ Deshecho: ${lastEntry.action}`, 'info');
  };

  const handleStart = () => {
    setIsStarted(true);
  };

  const handleResetAll = () => {
    setPlayers(prev => prev.map(p => ({ ...p, pos_count: 0, neg_count: 0 })));
    setLog([]);
    resetTimer();
    setSelectedPlayerId(null);
    setShowResetModal(false);
    showToastMessage('Estadísticas reiniciadas', 'success');
  };

  const addPlayer = () => {
    const newId = players.length > 0 ? Math.max(...players.map(p => p.id)) + 1 : 1;
    setPlayers(prev => [...prev, {
      id: newId,
      name: 'Nuevo Jugador',
      num: 0,
      pos: 'Punta',
      active: false,
      pos_count: 0,
      neg_count: 0
    }]);
  };

  const updatePlayer = (id: number, field: keyof Player, value: any) => {
    setPlayers(prev => prev.map(p => p.id === id ? { ...p, [field]: value } : p));
  };

  const deletePlayer = (id: number) => {
    setPlayers(prev => prev.filter(p => p.id !== id));
    if (selectedPlayerId === id) setSelectedPlayerId(null);
  };

  const addActionType = (type: 'pos' | 'neg') => {
    if (type === 'pos') setPosActions(prev => [...prev, 'Nueva Acción']);
    else setNegActions(prev => [...prev, 'Nueva Acción']);
  };

  const updateActionType = (type: 'pos' | 'neg', index: number, value: string) => {
    if (type === 'pos') {
      const next = [...posActions];
      next[index] = value;
      setPosActions(next);
    } else {
      const next = [...negActions];
      next[index] = value;
      setNegActions(next);
    }
  };

  const deleteActionType = (type: 'pos' | 'neg', index: number) => {
    if (type === 'pos') setPosActions(prev => prev.filter((_, i) => i !== index));
    else setNegActions(prev => prev.filter((_, i) => i !== index));
  };

  const exportCSV = () => {
    const headers = ['#', 'Jugador', 'Posición', 'Aciertos (+)', 'Errores (-)', '% Eficiencia', 'En Cancha'];
    const rows = players.map(p => {
      const eff = getEfficiency(p.pos_count, p.neg_count);
      return [
        p.num,
        p.name,
        p.pos,
        p.pos_count,
        p.neg_count,
        eff < 0 ? '—' : `${eff}%`,
        p.active ? 'Sí' : 'No'
      ];
    });

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `voley_stats_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToastMessage('CSV exportado', 'success');
  };

  const exportTXT = () => {
    const now = new Date().toLocaleString();
    const posTotal = players.reduce((a, p) => a + p.pos_count, 0);
    const negTotal = players.reduce((a, p) => a + p.neg_count, 0);
    const timeStr = formatTime(timerSeconds);

    let txt = `VOLEY STATS PRO - RESUMEN DEL PARTIDO\n`;
    txt += `==========================================\n`;
    txt += `Fecha: ${now}\n`;
    txt += `Duración: ${timeStr}\n`;
    txt += `Aciertos totales: ${posTotal} | Errores totales: ${negTotal}\n\n`;
    txt += `ESTADÍSTICAS POR JUGADOR\n`;
    txt += `------------------------------------------\n`;
    
    players.forEach(p => {
      const eff = getEfficiency(p.pos_count, p.neg_count);
      txt += `#${p.num.toString().padStart(2, '0')} ${p.name.padEnd(15)} [${p.pos.padEnd(10)}] [${p.active ? 'Cancha' : 'Banca'}]\n`;
      txt += `   Aciertos: ${p.pos_count} | Errores: ${p.neg_count} | Eficiencia: ${eff < 0 ? '—' : eff + '%'}\n\n`;
    });

    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `voley_stats_resumen_${new Date().toISOString().split('T')[0]}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToastMessage('Resumen TXT exportado', 'success');
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) {
        showToastMessage('Imagen demasiado grande (máx 1MB)', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setCustomLogo(base64String);
        showToastMessage('Logo actualizado', 'success');
      };
      reader.readAsDataURL(file);
    }
  };

  const resetLogo = () => {
    setCustomLogo(null);
    showToastMessage('Logo restablecido', 'info');
  };

  // --- Render ---
  const totalPos = players.reduce((a, p) => a + p.pos_count, 0);
  const totalNeg = players.reduce((a, p) => a + p.neg_count, 0);

  return (
    <div className="min-h-screen bg-[#1a1c23] text-[#f0f4ff] font-sans flex flex-col">
      <AnimatePresence mode="wait">
        {!isStarted ? (
          <motion.div
            key="splash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed inset-0 z-[200] bg-[#1a1c23] flex flex-col items-center justify-center p-8 text-center"
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0, rotate: -10 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ 
                type: 'spring', 
                stiffness: 260, 
                damping: 20,
                delay: 0.1 
              }}
              className="relative w-80 h-80 mb-12"
            >
              <div className="absolute inset-0 bg-yellow-400/40 rounded-full blur-[120px] animate-pulse" />
              <div className="relative w-full h-full bg-gradient-to-br from-white/10 to-transparent backdrop-blur-md rounded-full p-6 border border-white/20 shadow-[0_0_80px_rgba(250,204,21,0.3)] flex items-center justify-center">
                <img 
                  src={logoUrl} 
                  alt="Club Cedro Logo" 
                  className="w-full h-full object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.6)]"
                  referrerPolicy="no-referrer"
                />
              </div>
            </motion.div>

            <motion.h1
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="font-['Barlow_Condensed'] text-5xl font-black tracking-tighter mb-2 text-yellow-400"
            >
              BIENVENIDO <span className="text-green-500">CLUB CEDRO</span>
            </motion.h1>
            
            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-gray-400 text-sm mb-12 max-w-xs font-bold uppercase tracking-widest"
            >
              VoleyStats Pro • Edición Club Cedro
            </motion.p>

            <motion.button
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.6 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleStart}
              className="bg-green-600 hover:bg-green-500 text-white px-12 py-4 rounded-2xl font-black text-xl tracking-widest uppercase shadow-[0_0_30px_rgba(34,197,94,0.4)] transition-all border-b-4 border-green-800 active:border-b-0 active:translate-y-1"
            >
              INICIAR VOLEY
            </motion.button>
          </motion.div>
        ) : (
          <>
            {/* Header */}
            <header className="flex items-center justify-between p-4 pb-2 bg-[#1a1c23] border-b border-gray-800/50">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="absolute inset-0 bg-yellow-400/20 rounded-full blur-md" />
                  <img 
                    src={logoUrl} 
                    alt="Cedro Logo" 
                    className="relative w-12 h-12 object-contain rounded-full border-2 border-yellow-400 shadow-lg bg-[#1a1c23]"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <div className="flex flex-col">
                  <div className="font-['Barlow_Condensed'] text-2xl font-black tracking-widest uppercase leading-none text-yellow-400">
                    VOLEY<span className="text-white">STATS</span>
                  </div>
                  <div className="text-[10px] font-bold tracking-[0.3em] text-gray-500 uppercase mt-1">CLUB CEDRO PRO</div>
                </div>
              </div>
              <div className="bg-gray-800/50 px-3 py-1 rounded-full border border-gray-700">
                <div className="text-[10px] font-black tracking-widest text-yellow-400 uppercase">TEMPORADA 2026</div>
              </div>
            </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 space-y-4 pb-24 bg-[#1a1c23]">
        <AnimatePresence mode="wait">
          {currentTab === 'juego' && (
            <motion.div
              key="juego"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              {/* Timer Card */}
              <div className="bg-gray-800 border-2 border-gray-700 rounded-2xl p-6 text-center relative overflow-hidden shadow-xl">
                <div className="absolute -top-8 -right-8 w-24 h-24 bg-yellow-400/5 rounded-full blur-xl" />
                <div className="text-[10px] font-bold tracking-[0.2em] text-yellow-400 uppercase mb-2">Tiempo de Partido</div>
                <div className={`font-['Barlow_Condensed'] text-7xl font-black tracking-widest transition-colors duration-300 ${timerRunning ? 'text-yellow-400' : 'text-white'}`}>
                  {formatTime(timerSeconds)}
                </div>
                <div className="flex justify-center gap-3 mt-4">
                  <button 
                    onClick={toggleTimer}
                    className={`flex items-center gap-2 px-6 py-2 rounded-lg font-bold transition-all active:scale-95 shadow-lg ${timerRunning ? 'bg-red-600 hover:bg-red-500' : 'bg-green-600 hover:bg-green-500'} text-white`}
                  >
                    {timerRunning ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
                    {timerRunning ? 'Pausar' : 'Iniciar'}
                  </button>
                  <button 
                    onClick={resetTimer}
                    className="flex items-center gap-2 bg-gray-700 hover:bg-gray-600 text-white px-4 py-2 rounded-lg font-bold transition-all active:scale-95"
                  >
                    <RotateCcw size={18} />
                    Reiniciar
                  </button>
                </div>
              </div>

              {/* Score Bar */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-green-500/10 border-2 border-green-500/30 rounded-2xl p-4 text-center">
                  <div className="text-[10px] font-bold tracking-widest text-green-500 uppercase mb-1">Aciertos</div>
                  <div className="font-['Barlow_Condensed'] text-5xl font-black text-green-500 leading-none">{totalPos}</div>
                </div>
                <div className="bg-red-500/10 border-2 border-red-500/30 rounded-2xl p-4 text-center">
                  <div className="text-[10px] font-bold tracking-widest text-red-500 uppercase mb-1">Errores</div>
                  <div className="font-['Barlow_Condensed'] text-5xl font-black text-red-500 leading-none">{totalNeg}</div>
                </div>
              </div>

              {/* Players Grid */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-[10px] font-bold tracking-widest text-gray-500 uppercase">
                  Seleccionar Jugador <div className="flex-1 h-px bg-gray-800" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {players.map(p => (
                    <button
                      key={p.id}
                      onClick={() => setSelectedPlayerId(p.id)}
                      className={`relative flex flex-col items-start p-4 rounded-xl border-2 transition-all active:scale-95 text-left overflow-hidden min-h-[90px] shadow-md ${
                        !p.active ? 'opacity-30 pointer-events-none' : 'bg-gray-800 border-gray-700 hover:border-yellow-400'
                      }`}
                    >
                      <div className="font-['Barlow_Condensed'] text-4xl font-black leading-none text-yellow-400">
                        #{p.num}
                      </div>
                      <div className="font-bold text-sm truncate w-full text-white">{p.name}</div>
                      <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{p.pos}</div>
                      <div className="absolute top-2 right-2 flex flex-col items-end gap-0.5">
                        <span className="text-[10px] font-black text-green-500">+{p.pos_count}</span>
                        <span className="text-[10px] font-black text-red-500">−{p.neg_count}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Actions Overlay (Full screen for efficiency) */}
              <AnimatePresence>
                {selectedPlayerId && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="fixed inset-0 z-[150] bg-[#1a1c23] p-6 flex flex-col space-y-6 overflow-y-auto"
                  >
                    <div className="flex items-center justify-between border-b-2 border-gray-800 pb-4">
                      <div className="flex items-center gap-4">
                        <div className="w-16 h-16 bg-yellow-400 text-gray-900 rounded-2xl flex items-center justify-center font-['Barlow_Condensed'] text-4xl font-black">
                          #{players.find(p => p.id === selectedPlayerId)?.num}
                        </div>
                        <div>
                          <div className="font-['Barlow_Condensed'] text-3xl font-black text-white uppercase tracking-tighter">
                            {players.find(p => p.id === selectedPlayerId)?.name}
                          </div>
                          <div className="text-xs font-bold text-yellow-400 uppercase tracking-widest">
                            {players.find(p => p.id === selectedPlayerId)?.pos}
                          </div>
                        </div>
                      </div>
                      <button 
                        onClick={() => setSelectedPlayerId(null)} 
                        className="w-12 h-12 bg-gray-800 hover:bg-gray-700 rounded-xl flex items-center justify-center text-white transition-colors shadow-lg"
                      >
                        <X size={28} />
                      </button>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-xs font-black text-green-500 uppercase tracking-[0.2em] mb-2">
                          Acciones Positivas <div className="flex-1 h-px bg-green-500/20" />
                        </div>
                        <div className="grid grid-cols-1 gap-2">
                          {posActions.map((action, i) => (
                            <button
                              key={`pos-${i}`}
                              onClick={() => handleRegisterAction(selectedPlayerId, 'pos', action)}
                              className="w-full bg-green-600 hover:bg-green-500 text-white p-4 rounded-xl font-black text-sm active:scale-95 transition-all shadow-md uppercase tracking-wider"
                            >
                              {action}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-xs font-black text-red-500 uppercase tracking-[0.2em] mb-2">
                          Acciones Negativas <div className="flex-1 h-px bg-red-500/20" />
                        </div>
                        <div className="grid grid-cols-1 gap-2">
                          {negActions.map((action, i) => (
                            <button
                              key={`neg-${i}`}
                              onClick={() => handleRegisterAction(selectedPlayerId, 'neg', action)}
                              className="w-full bg-red-600 hover:bg-red-500 text-white p-4 rounded-xl font-black text-sm active:scale-95 transition-all shadow-md uppercase tracking-wider"
                            >
                              {action}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4 pt-6 mt-auto">
                      <button 
                        onClick={undoLastAction}
                        className="flex-1 flex items-center justify-center gap-3 bg-gray-700 hover:bg-gray-600 text-white py-5 rounded-2xl font-black text-lg transition-all active:scale-95 shadow-xl uppercase tracking-widest"
                      >
                        <Undo2 size={24} />
                        Deshacer
                      </button>
                      <button 
                        onClick={() => setSelectedPlayerId(null)}
                        className="flex-1 flex items-center justify-center gap-3 bg-yellow-400 hover:bg-yellow-300 text-gray-900 py-5 rounded-2xl font-black text-lg transition-all active:scale-95 shadow-xl uppercase tracking-widest"
                      >
                        <X size={24} />
                        Cerrar
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Log Section */}
              {log.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[10px] font-bold tracking-widest text-slate-500 uppercase">
                    Últimas acciones <div className="flex-1 h-px bg-slate-800" />
                  </div>
                  <div className="space-y-1">
                    {[...log].reverse().slice(0, 5).map(entry => (
                      <div key={entry.id} className="flex items-center justify-between p-2 bg-slate-900/50 border border-slate-800 rounded-lg text-xs">
                        <span className={`font-bold ${entry.type === 'pos' ? 'text-green-500' : 'text-red-500'}`}>
                          {entry.action}
                        </span>
                        <span className="text-slate-500 font-medium">#{entry.playerNum} {entry.playerName}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {currentTab === 'resumen' && (
            <motion.div
              key="resumen"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <h2 className="font-['Barlow_Condensed'] text-2xl font-bold uppercase text-yellow-400">Resumen de Jugadores</h2>
              
              {/* Top Performers */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {players.some(p => p.pos_count > 0) && (
                  <div className="bg-gradient-to-br from-green-500/20 to-transparent border border-green-500/30 rounded-2xl p-4 flex items-center gap-4">
                    <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center text-white shadow-lg">
                      <Activity size={24} />
                    </div>
                    <div>
                      <div className="text-[10px] font-black text-green-500 uppercase tracking-widest">Máximo Anotador</div>
                      <div className="font-['Barlow_Condensed'] text-xl font-black text-white">
                        {players.reduce((prev, current) => (prev.pos_count > current.pos_count) ? prev : current).name}
                      </div>
                    </div>
                  </div>
                )}
                {players.some(p => getEfficiency(p.pos_count, p.neg_count) > 0) && (
                  <div className="bg-gradient-to-br from-yellow-400/20 to-transparent border border-yellow-400/30 rounded-2xl p-4 flex items-center gap-4">
                    <div className="w-12 h-12 bg-yellow-400 rounded-full flex items-center justify-center text-gray-900 shadow-lg">
                      <CheckCircle2 size={24} />
                    </div>
                    <div>
                      <div className="text-[10px] font-black text-yellow-400 uppercase tracking-widest">Más Eficiente</div>
                      <div className="font-['Barlow_Condensed'] text-xl font-black text-white">
                        {players.reduce((prev, current) => (getEfficiency(prev.pos_count, prev.neg_count) > getEfficiency(current.pos_count, current.neg_count)) ? prev : current).name}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Player Summary List */}
              <div className="space-y-3">
                {players.sort((a, b) => b.pos_count - a.pos_count).map(p => {
                  const eff = getEfficiency(p.pos_count, p.neg_count);
                  const balance = p.pos_count - p.neg_count;
                  return (
                    <div key={`sum-${p.id}`} className="bg-gray-800/50 border border-gray-700 rounded-xl p-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gray-700 rounded-lg flex items-center justify-center font-['Barlow_Condensed'] font-black text-yellow-400 border border-gray-600">
                          #{p.num}
                        </div>
                        <div>
                          <div className="font-bold text-sm text-white">{p.name}</div>
                          <div className="text-[10px] font-bold text-gray-500 uppercase">{p.pos}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <div className="text-[10px] font-bold text-gray-500 uppercase">Balance</div>
                          <div className={`font-black text-sm ${balance > 0 ? 'text-green-500' : balance < 0 ? 'text-red-500' : 'text-gray-400'}`}>
                            {balance > 0 ? `+${balance}` : balance}
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="text-[10px] font-bold text-gray-500 uppercase">Eficiencia</div>
                          <div className={`font-black text-sm ${eff >= 70 ? 'text-green-500' : eff >= 40 ? 'text-yellow-400' : 'text-red-500'}`}>
                            {eff < 0 ? '—' : `${eff}%`}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {currentTab === 'plantel' && (
            <motion.div
              key="plantel"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-4"
            >
              <h2 className="font-['Barlow_Condensed'] text-2xl font-bold uppercase text-yellow-400">Gestión del Plantel</h2>
              <div className="space-y-3">
                {players.map(p => (
                  <div key={p.id} className="bg-gray-800 border border-gray-700 rounded-2xl p-4 space-y-3 shadow-lg">
                    <div className="grid grid-cols-[60px_1fr] gap-2">
                      <input 
                        type="number" 
                        value={p.num} 
                        onChange={(e) => updatePlayer(p.id, 'num', parseInt(e.target.value) || 0)}
                        className="bg-gray-700 border border-gray-600 rounded-lg p-2 text-center font-black text-lg text-yellow-400 focus:border-yellow-500 outline-none"
                        placeholder="#"
                      />
                      <input 
                        type="text" 
                        value={p.name} 
                        onChange={(e) => updatePlayer(p.id, 'name', e.target.value)}
                        className="bg-gray-700 border border-gray-600 rounded-lg p-2 font-bold focus:border-yellow-500 outline-none text-white"
                        placeholder="Nombre"
                      />
                    </div>
                    <select 
                      value={p.pos} 
                      onChange={(e) => updatePlayer(p.id, 'pos', e.target.value)}
                      className="w-full bg-gray-700 border border-gray-600 rounded-lg p-2 font-bold text-sm focus:border-yellow-500 outline-none appearance-none text-white"
                    >
                      {POSITIONS.map(pos => <option key={pos} value={pos}>{pos}</option>)}
                    </select>
                    <div className="flex items-center justify-between">
                      <button 
                        onClick={() => updatePlayer(p.id, 'active', !p.active)}
                        className="flex items-center gap-2 group"
                      >
                        <div className={`w-10 h-5 rounded-full relative transition-colors ${p.active ? 'bg-green-500' : 'bg-gray-600'}`}>
                          <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-transform ${p.active ? 'left-6' : 'left-1'}`} />
                        </div>
                        <span className={`text-[10px] font-bold uppercase tracking-widest ${p.active ? 'text-green-500' : 'text-gray-500'}`}>
                          {p.active ? 'En cancha' : 'Banca'}
                        </span>
                      </button>
                      <button 
                        onClick={() => deletePlayer(p.id)}
                        className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <button 
                onClick={addPlayer}
                className="w-full flex items-center justify-center gap-2 bg-yellow-400 hover:bg-yellow-300 text-gray-900 p-4 rounded-2xl font-black transition-all active:scale-95 shadow-xl uppercase tracking-widest"
              >
                <UserPlus size={20} />
                Agregar Jugador
              </button>
            </motion.div>
          )}

          {currentTab === 'ajustes' && (
            <motion.div
              key="ajustes"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <h2 className="font-['Barlow_Condensed'] text-2xl font-bold uppercase text-yellow-400">Ajustes de Aplicación</h2>
              
              {/* Logo Configuration */}
              <div className="space-y-4 bg-gray-800/50 border border-gray-700 rounded-2xl p-6">
                <div className="flex items-center gap-2 text-[10px] font-bold tracking-widest text-yellow-400 uppercase">
                  Personalización de Logo <div className="flex-1 h-px bg-yellow-400/20" />
                </div>
                <div className="flex flex-col items-center gap-4">
                  <div className="w-32 h-32 bg-gray-900 rounded-full border-2 border-yellow-400/30 p-2 flex items-center justify-center overflow-hidden">
                    <img src={logoUrl} alt="Preview" className="w-full h-full object-contain" />
                  </div>
                  <div className="flex gap-2 w-full">
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleLogoUpload} 
                      accept="image/*" 
                      className="hidden" 
                    />
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      className="flex-1 bg-yellow-400 hover:bg-yellow-300 text-gray-900 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all"
                    >
                      Cambiar Logo
                    </button>
                    {customLogo && (
                      <button 
                        onClick={resetLogo}
                        className="bg-red-500/10 border border-red-500/30 text-red-500 px-4 py-3 rounded-xl font-bold text-xs uppercase tracking-widest"
                      >
                        Restablecer
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-gray-500 text-center">
                    Sube una imagen (PNG/JPG) para reemplazar el logo de inicio y el encabezado.
                  </p>
                </div>
              </div>

              {/* Actions Configuration */}
              <div className="space-y-6">
                <div className="flex items-center gap-2 text-[10px] font-bold tracking-widest text-yellow-400 uppercase">
                  Configurar Acciones <div className="flex-1 h-px bg-yellow-400/20" />
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-[10px] font-bold tracking-widest text-green-500 uppercase">
                    Acciones Positivas <div className="flex-1 h-px bg-green-500/20" />
                  </div>
                  {posActions.map((action, i) => (
                    <div key={`pos-cfg-${i}`} className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-green-500 shrink-0" />
                      <input 
                        type="text" 
                        value={action} 
                        onChange={(e) => updateActionType('pos', i, e.target.value)}
                        className="flex-1 bg-gray-800 border border-gray-700 rounded-lg p-2 text-sm font-medium focus:border-green-500 outline-none text-white"
                      />
                      <button onClick={() => deleteActionType('pos', i)} className="p-2 text-gray-500 hover:text-red-500">
                        <X size={18} />
                      </button>
                    </div>
                  ))}
                  <button 
                    onClick={() => addActionType('pos')}
                    className="flex items-center gap-2 text-[10px] font-bold text-green-500 hover:bg-green-500/10 p-2 rounded-lg transition-colors"
                  >
                    <Plus size={14} /> AGREGAR POSITIVA
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-[10px] font-bold tracking-widest text-red-500 uppercase">
                    Acciones Negativas <div className="flex-1 h-px bg-red-500/20" />
                  </div>
                  {negActions.map((action, i) => (
                    <div key={`neg-cfg-${i}`} className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                      <input 
                        type="text" 
                        value={action} 
                        onChange={(e) => updateActionType('neg', i, e.target.value)}
                        className="flex-1 bg-gray-800 border border-gray-700 rounded-lg p-2 text-sm font-medium focus:border-red-500 outline-none text-white"
                      />
                      <button onClick={() => deleteActionType('neg', i)} className="p-2 text-gray-500 hover:text-red-500">
                        <X size={18} />
                      </button>
                    </div>
                  ))}
                  <button 
                    onClick={() => addActionType('neg')}
                    className="flex items-center gap-2 text-[10px] font-bold text-red-500 hover:bg-red-500/10 p-2 rounded-lg transition-colors"
                  >
                    <Plus size={14} /> AGREGAR NEGATIVA
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {currentTab === 'stats' && (
            <motion.div
              key="stats"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <h2 className="font-['Barlow_Condensed'] text-2xl font-bold uppercase text-yellow-400">Estadísticas del Partido</h2>
              
              <div className="overflow-x-auto -mx-4 px-4">
                <table className="w-full text-left border-collapse min-w-[400px]">
                  <thead>
                    <tr className="border-b border-gray-800">
                      <th className="py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest">#</th>
                      <th className="py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest">Jugador</th>
                      <th className="py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest">Pos</th>
                      <th className="py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest text-center">+</th>
                      <th className="py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest text-center">−</th>
                      <th className="py-3 text-[10px] font-bold text-gray-500 uppercase tracking-widest text-right">% Ef</th>
                    </tr>
                  </thead>
                  <tbody>
                    {players.map(p => {
                      const eff = getEfficiency(p.pos_count, p.neg_count);
                      const effColor = eff < 0 ? 'text-gray-500' : eff >= 70 ? 'text-green-500' : eff >= 40 ? 'text-yellow-400' : 'text-red-500';
                      const barColor = eff < 0 ? 'bg-gray-800' : eff >= 70 ? 'bg-green-500' : eff >= 40 ? 'bg-yellow-400' : 'bg-red-500';
                      
                      return (
                        <tr key={p.id} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                          <td className="py-4 font-['Barlow_Condensed'] font-black text-yellow-400 text-lg">#{p.num}</td>
                          <td className="py-4 font-bold text-sm text-white">{p.name}</td>
                          <td className="py-4 text-[10px] font-bold text-gray-500 uppercase">{p.pos}</td>
                          <td className="py-4 text-center font-bold text-green-500">{p.pos_count}</td>
                          <td className="py-4 text-center font-bold text-red-500">{p.neg_count}</td>
                          <td className="py-4 text-right">
                            <div className={`font-black text-sm ${effColor}`}>
                              {eff < 0 ? '—' : `${eff}%`}
                            </div>
                            {eff >= 0 && (
                              <div className="w-16 h-1 bg-gray-800 rounded-full mt-1 ml-auto overflow-hidden">
                                <div className={`h-full ${barColor}`} style={{ width: `${eff}%` }} />
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap gap-2">
                <button 
                  onClick={exportCSV}
                  className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-500 text-white px-4 py-3 rounded-xl font-bold text-sm transition-all active:scale-95 shadow-lg"
                >
                  <Download size={16} /> CSV
                </button>
                <button 
                  onClick={exportTXT}
                  className="flex-1 flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white px-4 py-3 rounded-xl font-bold text-sm transition-all active:scale-95 shadow-lg"
                >
                  <FileText size={16} /> TXT
                </button>
                <button 
                  onClick={() => setShowResetModal(true)}
                  className="w-full flex items-center justify-center gap-2 bg-red-500/10 border border-red-500/30 text-red-500 px-4 py-3 rounded-xl font-bold text-sm transition-all active:scale-95 mt-2"
                >
                  <RotateCcw size={16} /> Reiniciar Estadísticas
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-[#1a1c23] border-t-2 border-gray-800 flex items-stretch h-20 px-2 pb-2 shadow-[0_-10px_20px_rgba(0,0,0,0.3)] z-[100]">
        {[
          { id: 'juego', label: 'Juego', icon: Activity },
          { id: 'resumen', label: 'Resumen', icon: FileText },
          { id: 'stats', label: 'Tabla', icon: BarChart3 },
          { id: 'plantel', label: 'Plantel', icon: Users },
          { id: 'ajustes', label: 'Ajustes', icon: Plus },
        ].map(item => (
          <button
            key={item.id}
            onClick={() => setCurrentTab(item.id)}
            className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors relative ${
              currentTab === item.id ? 'text-yellow-400' : 'text-gray-500'
            }`}
          >
            {currentTab === item.id && (
              <motion.div 
                layoutId="nav-indicator"
                className="absolute top-0 left-1/4 right-1/4 h-1 bg-yellow-400 rounded-b-full shadow-[0_0_10px_rgba(250,204,21,0.5)]"
              />
            )}
            <item.icon size={22} />
            <span className="text-[10px] font-bold uppercase tracking-widest">{item.label}</span>
          </button>
        ))}
      </nav>
          </>
        )}
      </AnimatePresence>

      {/* Reset Modal */}
      <AnimatePresence>
        {showResetModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[300] bg-black/80 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-gray-800 border-2 border-gray-700 rounded-3xl p-8 max-w-sm w-full text-center space-y-6 shadow-2xl"
            >
              <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto text-red-500">
                <RotateCcw size={40} />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-black uppercase tracking-tight text-white">¿Reiniciar todo?</h3>
                <p className="text-gray-400 text-sm">Se borrarán todas las estadísticas y el registro de acciones del partido actual.</p>
              </div>
              <div className="flex flex-col gap-3 pt-2">
                <button
                  onClick={handleResetAll}
                  className="w-full bg-red-600 hover:bg-red-500 text-white py-4 rounded-xl font-black uppercase tracking-widest transition-all active:scale-95 shadow-lg"
                >
                  Sí, Reiniciar
                </button>
                <button
                  onClick={() => setShowResetModal(false)}
                  className="w-full bg-gray-700 hover:bg-gray-600 text-white py-4 rounded-xl font-black uppercase tracking-widest transition-all active:scale-95"
                >
                  Cancelar
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[250] pointer-events-none"
          >
            <div className={`px-6 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border-2 ${
              toast.type === 'success' ? 'bg-green-600 border-green-400' : 
              toast.type === 'error' ? 'bg-red-600 border-red-400' : 
              'bg-gray-700 border-gray-500'
            } text-white`}>
              {toast.type === 'success' && <CheckCircle2 size={18} />}
              {toast.type === 'error' && <XCircle size={18} />}
              <span className="font-black text-sm uppercase tracking-wider">{toast.message}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
