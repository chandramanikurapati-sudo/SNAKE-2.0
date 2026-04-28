import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, Music } from 'lucide-react';

const GRID_SIZE = 22;
const CELL_SIZE = 20; // in pixels
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }]; // Provide a tiny tail
const INITIAL_DIRECTION = { x: 0, y: -1 };
const INITIAL_SPEED = 150;

const TRACKS = [
  { id: 1, title: 'AI Genesis (Algorithmic Demo 1)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'Neon Nightride (Algorithmic Demo 2)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3' },
  { id: 3, title: 'Synthwave Matrix (Algorithmic Demo 3)', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-16.mp3' }
];

export default function App() {
  // Game State
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isGameActive, setIsGameActive] = useState(false);

  // Music Player State
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTrackIdx, setCurrentTrackIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  // References to handle keyboard input safely inside intervals
  const directionRef = useRef(direction);
  // Keep track of the last processed direction to prevent double-tap self-collisions
  const lastProcessedDirectionRef = useRef(direction);
  
  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  const generateFood = useCallback((currentSnake: {x: number, y: number}[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      // Prevent food from spawning on snake
      // eslint-disable-next-line no-loop-func
      if (!currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    lastProcessedDirectionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    setFood(generateFood(INITIAL_SNAKE));
    setIsGameActive(true);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent scrolling when playing
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        // Only prevent default if game is active, to allow normal scrolling otherwise
        if (isGameActive && !gameOver) {
          e.preventDefault();
        }
      }
      
      if (!isGameActive || gameOver) return;

      const currentDir = lastProcessedDirectionRef.current;
      
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (currentDir.y === 0) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (currentDir.y === 0) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (currentDir.x === 0) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (currentDir.x === 0) setDirection({ x: 1, y: 0 });
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGameActive, gameOver]);

  useEffect(() => {
    if (!isGameActive || gameOver) return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        const head = prevSnake[0];
        const newDir = directionRef.current;
        lastProcessedDirectionRef.current = newDir; // lock this direction for next keypress validation
        
        const newHead = {
          x: head.x + newDir.x,
          y: head.y + newDir.y
        };

        // Check Wall Collision
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          return prevSnake;
        }

        // Check Self Collision
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Check Food Collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood(newSnake));
          // Don't pop tail if food eaten (snake grows)
        } else {
          newSnake.pop(); // Remove tail if no food eaten
        }

        return newSnake;
      });
    };

    const speed = Math.max(60, INITIAL_SPEED - (Math.floor(score / 50) * 10)); // Gets faster, min 60ms
    const interval = setInterval(moveSnake, speed);
    return () => clearInterval(interval);
  }, [isGameActive, gameOver, food, score, generateFood]);

  // Audio Control Effects
  useEffect(() => {
    if (isPlaying) {
      audioRef.current?.play().catch(e => {
        console.log('Audio autoplay blocked', e);
        setIsPlaying(false); // Reset UI if playback fails
      });
    } else {
      audioRef.current?.pause();
    }
  }, [isPlaying, currentTrackIdx]);
  
  useEffect(() => {
      if (audioRef.current) {
          audioRef.current.muted = isMuted;
      }
  }, [isMuted]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  const toggleMute = () => setIsMuted(!isMuted);
  
  const handleTrackEnded = () => {
    skipForward();
  };

  const skipForward = () => {
    setCurrentTrackIdx((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  
  const skipBackward = () => {
    setCurrentTrackIdx((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  return (
    <div className="h-screen w-full bg-[#050505] text-white flex flex-col font-sans overflow-hidden border-8 border-[#1a1a1a]">
      {/* Header */}
      <header className="flex justify-between items-center px-4 md:px-8 py-4 sm:py-6 bg-[#0a0a0a] border-b border-cyan-500/30 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 sm:w-8 sm:h-8 bg-cyan-500 rounded-sm shadow-[0_0_15px_rgba(6,182,212,0.6)]"></div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tighter italic">
            SYNTH_SNAKE <span className="text-cyan-500">v2.0</span>
          </h1>
        </div>
        <div className="flex gap-4 md:gap-8">
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-widest text-gray-500 font-bold">Current Score</p>
            <p className="text-2xl sm:text-3xl font-mono text-pink-500 leading-none shadow-[0_0_15px_rgba(236,72,153,0.2)]">{score.toString().padStart(5, '0')}</p>
          </div>
        </div>
      </header>

      {/* Main Area */}
      <main className="flex-1 flex flex-col md:flex-row p-4 md:p-8 gap-4 md:gap-8 overflow-hidden">
        {/* Left Column - Playlist */}
        <div className="w-full md:w-64 flex flex-col gap-4 md:gap-6 shrink-0 md:overflow-y-auto">
          <div className="bg-[#0f0f0f] border border-white/5 p-4 rounded-xl">
            <h3 className="text-xs font-bold text-cyan-500 uppercase tracking-widest mb-4">Playlist</h3>
            <div className="space-y-3">
              {TRACKS.map((track, idx) => {
                const isActive = idx === currentTrackIdx;
                return (
                  <div 
                    key={track.id}
                    className={`flex items-center gap-3 p-2 rounded transition-colors ${isActive ? 'bg-cyan-500/10 border-l-2 border-cyan-500' : 'hover:bg-white/5'}`}
                  >
                    <div className={`w-8 h-8 md:w-10 md:h-10 rounded flex items-center justify-center text-xs md:text-sm ${isActive ? 'bg-gray-800 text-cyan-500' : 'bg-gray-900 text-gray-600'}`}>
                      {isActive && isPlaying ? '▶' : 'II'}
                    </div>
                    <div className="overflow-hidden">
                      <p className={`text-xs md:text-sm font-bold truncate ${isActive ? 'text-white' : 'text-gray-300'}`}>{track.title}</p>
                      <p className={`text-[10px] ${isActive ? 'text-gray-400' : 'text-gray-500'}`}>Track {idx + 1}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="mt-auto hidden md:block p-4 bg-pink-500/5 border border-pink-500/20 rounded-xl">
            <p className="text-[10px] uppercase text-pink-500 font-bold mb-1">Controls</p>
            <p className="text-xs text-gray-400 leading-relaxed">
              Use <span className="text-white font-mono">[WASD]</span> to navigate the matrix. Eat the nodes to increase signal strength.
            </p>
          </div>
        </div>

        {/* Center Game */}
        <div className="flex-1 flex flex-col items-center justify-center">
          <div className="relative p-1 bg-gradient-to-br from-cyan-500 to-pink-500 rounded-sm shadow-[0_0_40px_rgba(6,182,212,0.2)]">
            <div 
              className="bg-[#0a0a0a] relative overflow-hidden"
              style={{
                width: `${GRID_SIZE * CELL_SIZE}px`, 
                height: `${GRID_SIZE * CELL_SIZE}px`,
              }}
            >
              <div 
                className="absolute inset-0 opacity-10" 
                style={{
                  backgroundImage: 'radial-gradient(circle, #222 1px, transparent 1px)',
                  backgroundSize: `${CELL_SIZE}px ${CELL_SIZE}px`
                }}
              ></div>

              {/* Render Snake */}
              {snake.map((segment, i) => {
                const isHead = i === 0;
                return (
                  <div
                    key={i}
                    className={`absolute flex items-center justify-center ${isHead ? 'bg-white z-10' : 'bg-cyan-400'}`}
                    style={{
                      left: `${segment.x * CELL_SIZE}px`,
                      top: `${segment.y * CELL_SIZE}px`,
                      width: `${CELL_SIZE}px`,
                      height: `${CELL_SIZE}px`,
                    }}
                  >
                     <div className={`w-[calc(100%-2px)] h-[calc(100%-2px)] border border-cyan-300 ${isHead ? 'bg-white shadow-[0_0_10px_#22d3ee]' : 'bg-cyan-400'}`}></div>
                  </div>
                );
              })}

              {/* Render Food */}
              <div
                className="absolute bg-pink-500 animate-pulse shadow-[0_0_15px_#ec4899] z-10"
                style={{
                  left: `${food.x * CELL_SIZE}px`,
                  top: `${food.y * CELL_SIZE}px`,
                  width: `${CELL_SIZE - 2}px`,
                  height: `${CELL_SIZE - 2}px`,
                  margin: '1px',
                }}
              />

              {/* Overlays */}
              {(!isGameActive || gameOver) && (
                <div className="absolute inset-0 bg-[#0a0a0a]/80 backdrop-blur-sm flex flex-col items-center justify-center z-20 transition-all p-4">
                  <h2 className="text-3xl sm:text-4xl font-black text-pink-500 text-center uppercase tracking-tighter italic">
                    {gameOver ? "SYSTEM FAILURE" : "INITIALIZE"}
                  </h2>
                  {gameOver && (
                    <p className="text-cyan-400 font-mono mt-2 mb-6 text-lg tracking-wider text-center">
                      Final Score: {score}
                    </p>
                  )}
                  <button
                    onClick={resetGame}
                    className="mt-6 px-6 py-3 bg-cyan-500/10 border border-cyan-500 text-cyan-400 font-bold uppercase tracking-widest hover:bg-cyan-500 hover:text-white transition-all shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:shadow-[0_0_25px_rgba(6,182,212,0.6)] rounded-sm"
                  >
                    {gameOver ? "Reboot System" : "Insert Coin"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column - Player */}
        <div className="w-full md:w-64 bg-[#0a0a0a] md:border-l md:border-white/5 p-4 md:p-6 flex flex-col gap-4 md:gap-6 shrink-0">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-bold text-pink-500 uppercase tracking-widest">Now Playing</h3>
              <button onClick={toggleMute} className="text-gray-500 hover:text-pink-500 transition-colors">
                {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
            </div>
            
            <div className="aspect-square hidden sm:flex bg-gradient-to-tr from-cyan-900 to-pink-900 rounded-lg items-center justify-center border border-white/10 relative overflow-hidden shadow-[0_0_20px_rgba(236,72,153,0.15)]">
               {/* Visualizer overlay internally */}
               <div className="absolute bottom-4 left-0 right-0 flex items-end justify-center gap-1 h-8 opacity-50">
                {[...Array(8)].map((_, i) => (
                  <div 
                    key={i} 
                    className={`w-1.5 bg-cyan-400 rounded-t ${isPlaying ? 'animate-[bounce_1s_ease-in-out_infinite_alternate]' : ''}`}
                    style={{
                      height: isPlaying ? '100%' : '10%',
                      animationDelay: `${i * 0.1}s`
                    }}
                  />
                ))}
               </div>
               
              <div className="w-24 h-24 border-4 border-white/20 rounded-full flex items-center justify-center flex-col relative z-10 bg-black/20 backdrop-blur-sm">
                 <div className="w-12 h-1 bg-cyan-400 mb-1 shadow-[0_0_5px_#22d3ee]"></div>
                 <div className="w-16 h-1 bg-pink-500 mb-1 shadow-[0_0_5px_#ec4899]"></div>
                 <div className="w-10 h-1 bg-cyan-400 shadow-[0_0_5px_#22d3ee]"></div>
                 {/* Decorative inner Music Icon if needed, but not included strictly in design, skipping */}
              </div>
            </div>

            <div className="text-center w-full overflow-hidden">
              <h4 className="text-base md:text-lg font-bold truncate">{TRACKS[currentTrackIdx].title}</h4>
              <p className="text-xs md:text-sm text-gray-500 mt-1">Track {currentTrackIdx + 1} • Electronic</p>
            </div>
            
            {/* Fake progress bar */}
            <div className="w-full h-1 bg-gray-800 rounded-full overflow-hidden mt-2">
              <div className={`w-[65%] h-full bg-cyan-500 shadow-[0_0_8px_#06b6d4] ${isPlaying ? 'animate-pulse' : ''}`}></div>
            </div>
            <div className="flex justify-between text-[10px] text-gray-500 font-mono mt-1">
              <span>00:00</span>
              <span>LIVE</span>
            </div>

            <div className="flex justify-center items-center gap-6 mt-2 md:mt-4">
              <button onClick={skipBackward} className="text-gray-400 hover:text-white transition-colors">
                 <SkipBack size={24} />
              </button>
              <button 
                onClick={togglePlay}
                className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-white text-black flex items-center justify-center font-bold shadow-[0_0_15px_rgba(255,255,255,0.3)] hover:scale-105 transition-transform"
              >
                {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" className="ml-1" />}
              </button>
              <button onClick={skipForward} className="text-gray-400 hover:text-white transition-colors">
                <SkipForward size={24} />
              </button>
            </div>
          </div>
        </div>

        {/* Hidden Audio Element */}
        <audio 
          ref={audioRef} 
          src={TRACKS[currentTrackIdx].url} 
          onEnded={handleTrackEnded}
          crossOrigin="anonymous" 
        />
      </main>
    </div>
  );
}
