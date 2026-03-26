import React, { useState, useEffect, useRef, useCallback } from 'react';

const TRACKS = [
  { id: 1, title: 'DATA_STREAM_01.WAV', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'CORRUPTED_SECTOR_AUDIO', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'SYNTH_OVERRIDE.MP3', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };
const GAME_SPEED = 100;

export default function App() {
  // Game State
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const directionRef = useRef(INITIAL_DIRECTION);
  const [food, setFood] = useState({ x: 15, y: 5 });
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isGameRunning, setIsGameRunning] = useState(false);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('snakeHighScore');
    return saved ? parseInt(saved, 10) : 0;
  });

  // Music Player State
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.5);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // --- Music Player Logic ---
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  useEffect(() => {
    if (isPlaying) {
      audioRef.current?.play().catch(e => console.error("AUDIO_STREAM_ERROR", e));
    } else {
      audioRef.current?.pause();
    }
  }, [isPlaying, currentTrackIndex]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  const nextTrack = () => setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
  const prevTrack = () => setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);

  // --- Game Logic ---
  const resetGame = useCallback(() => {
    setSnake(INITIAL_SNAKE);
    directionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    setIsGameRunning(true);
    setFood({
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    });
  }, []);

  const moveSnake = useCallback(() => {
    if (gameOver || !isGameRunning) return;

    setSnake((prevSnake) => {
      const head = prevSnake[0];
      const newHead = { 
        x: head.x + directionRef.current.x, 
        y: head.y + directionRef.current.y 
      };

      // Check collision with walls
      if (
        newHead.x < 0 ||
        newHead.x >= GRID_SIZE ||
        newHead.y < 0 ||
        newHead.y >= GRID_SIZE
      ) {
        setGameOver(true);
        setIsGameRunning(false);
        return prevSnake;
      }

      // Check collision with self
      if (prevSnake.some((segment) => segment.x === newHead.x && segment.y === newHead.y)) {
        setGameOver(true);
        setIsGameRunning(false);
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check food collision
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore((s) => {
          const newScore = s + 1;
          if (newScore > highScore) {
            setHighScore(newScore);
            localStorage.setItem('snakeHighScore', newScore.toString());
          }
          return newScore;
        });
        
        // Generate new food that is not on the snake
        let newFood;
        while (true) {
          newFood = {
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE),
          };
          if (!newSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y)) {
            break;
          }
        }
        setFood(newFood);
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [food, gameOver, isGameRunning, highScore]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
      e.preventDefault();
    }

    if (gameOver) {
      if (e.key === ' ' || e.key === 'Enter') resetGame();
      return;
    }

    const key = e.key.toLowerCase();
    
    if ((key === 'arrowup' || key === 'w') && directionRef.current.y !== 1) {
      directionRef.current = { x: 0, y: -1 };
    } else if ((key === 'arrowdown' || key === 's') && directionRef.current.y !== -1) {
      directionRef.current = { x: 0, y: 1 };
    } else if ((key === 'arrowleft' || key === 'a') && directionRef.current.x !== 1) {
      directionRef.current = { x: -1, y: 0 };
    } else if ((key === 'arrowright' || key === 'd') && directionRef.current.x !== -1) {
      directionRef.current = { x: 1, y: 0 };
    } else if (key === ' ') {
      setIsGameRunning(prev => !prev);
    }
  }, [gameOver, resetGame]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    const interval = setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(interval);
  }, [moveSnake]);

  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 crt-flicker">
      <div className="static-noise"></div>
      <div className="scanline"></div>

      {/* Header */}
      <div className="mb-8 text-center screen-tear">
        <h1 className="text-5xl md:text-7xl font-bold glitch-text" data-text="SYSTEM.SNAKE_PROTOCOL">
          SYSTEM.SNAKE_PROTOCOL
        </h1>
        <p className="text-[var(--color-magenta)] mt-2 text-xl tracking-widest">STATUS: ONLINE // V1.0.9</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-12 items-center lg:items-start w-full max-w-6xl justify-center z-10">
        
        {/* Left Panel: Music Player */}
        <div className="terminal-box p-6 w-full max-w-sm flex flex-col gap-6">
          <div className="border-b-2 border-[var(--color-cyan)] pb-2 mb-2">
            <h2 className="text-2xl font-bold text-[var(--color-white)] glitch-text" data-text="AUDIO_STREAM.SYS">AUDIO_STREAM.SYS</h2>
          </div>
          
          <div className="flex flex-col gap-2 bg-black p-4 border border-[var(--color-magenta)]">
            <div className="text-sm text-[var(--color-cyan)]">&gt;&gt; CURRENT_PROCESS:</div>
            <div className="text-xl font-bold text-[var(--color-magenta)] truncate animate-pulse">
              {TRACKS[currentTrackIndex].title}
            </div>
          </div>

          <audio 
            ref={audioRef} 
            src={TRACKS[currentTrackIndex].url} 
            onEnded={nextTrack}
            loop={false}
          />

          <div className="flex items-center justify-between text-2xl">
            <button onClick={prevTrack} className="hover:text-[var(--color-magenta)] hover:bg-[var(--color-cyan)] px-2 transition-colors">
              [ &lt;&lt; ]
            </button>
            <button onClick={togglePlay} className="text-[var(--color-magenta)] hover:text-[var(--color-cyan)] hover:bg-[var(--color-magenta)] px-4 transition-colors">
              {isPlaying ? '[ PAUSE ]' : '[ PLAY ]'}
            </button>
            <button onClick={nextTrack} className="hover:text-[var(--color-magenta)] hover:bg-[var(--color-cyan)] px-2 transition-colors">
              [ &gt;&gt; ]
            </button>
          </div>
          
          <div className="flex flex-col gap-2 mt-4">
            <div className="flex justify-between text-sm">
              <span>VOL_CONTROL</span>
              <button onClick={() => setIsMuted(!isMuted)} className="hover:text-[var(--color-magenta)]">
                {isMuted ? '[ MUTED ]' : '[ ACTIVE ]'}
              </button>
            </div>
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={isMuted ? 0 : volume} 
              onChange={(e) => {
                setVolume(parseFloat(e.target.value));
                setIsMuted(false);
              }}
              className="w-full h-2 bg-black border border-[var(--color-cyan)] appearance-none cursor-pointer accent-[var(--color-magenta)]"
            />
          </div>
        </div>

        {/* Center Panel: Game */}
        <div className="flex flex-col items-center gap-4">
          <div className="flex w-full justify-between items-center px-2 font-bold text-2xl text-[var(--color-cyan)]">
            <span>DATA: {score.toString().padStart(4, '0')}</span>
            <span className="text-[var(--color-magenta)]">MAX: {highScore.toString().padStart(4, '0')}</span>
          </div>

          <div 
            className="terminal-box relative"
            style={{ 
              width: `${GRID_SIZE * 20}px`, 
              height: `${GRID_SIZE * 20}px`,
              display: 'grid',
              gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
              gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`
            }}
          >
            {/* Render Snake */}
            {snake.map((segment, i) => {
              const isHead = i === 0;
              return (
                <div 
                  key={i} 
                  className={`${isHead ? 'bg-[var(--color-white)]' : 'bg-[var(--color-cyan)]'}`}
                  style={{ gridColumnStart: segment.x + 1, gridRowStart: segment.y + 1 }}
                />
              );
            })}
            
            {/* Render Food */}
            <div 
              className="bg-[var(--color-magenta)] animate-pulse"
              style={{ gridColumnStart: food.x + 1, gridRowStart: food.y + 1 }}
            />

            {/* Overlays */}
            {!isGameRunning && !gameOver && (
              <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center text-center p-6 z-10 border-4 border-[var(--color-cyan)]">
                <h3 className="text-4xl font-bold text-[var(--color-cyan)] mb-4 glitch-text" data-text="AWAITING_INPUT...">AWAITING_INPUT...</h3>
                <p className="text-[var(--color-white)] mb-8 text-xl leading-relaxed">
                  &gt; USE_ARROW_KEYS_OR_WASD<br/>
                  &gt; PRESS_SPACE_TO_EXECUTE
                </p>
                <button 
                  onClick={() => setIsGameRunning(true)}
                  className="px-6 py-2 bg-black border-2 border-[var(--color-magenta)] text-[var(--color-magenta)] text-2xl font-bold hover:bg-[var(--color-magenta)] hover:text-black transition-colors"
                >
                  [ INITIALIZE ]
                </button>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center text-center p-6 z-10 border-4 border-[var(--color-magenta)] screen-tear">
                <h3 className="text-4xl font-bold text-[var(--color-magenta)] mb-2 glitch-text" data-text="FATAL_ERROR">FATAL_ERROR</h3>
                <p className="text-xl text-[var(--color-cyan)] mb-8">COLLISION_DETECTED<br/>DATA_LOST: {score}</p>
                <button 
                  onClick={resetGame}
                  className="px-6 py-2 bg-black border-2 border-[var(--color-cyan)] text-[var(--color-cyan)] text-2xl font-bold hover:bg-[var(--color-cyan)] hover:text-black transition-colors"
                >
                  [ REBOOT_SYSTEM ]
                </button>
              </div>
            )}
          </div>
        </div>
        
      </div>
    </div>
  );
}
