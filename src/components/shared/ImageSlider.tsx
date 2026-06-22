import { useState, useEffect, useCallback, useRef } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, Maximize2, X } from 'lucide-react';

interface ImageSliderProps {
  images: string[];
  autoPlayInterval?: number;
}

const ImageSlider = ({ images, autoPlayInterval = 4000 }: ImageSliderProps) => {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<number | null>(null);

  const next = useCallback(() => setCurrent(p => (p + 1) % images.length), [images.length]);
  const prev = useCallback(() => setCurrent(p => (p - 1 + images.length) % images.length), [images.length]);

  useEffect(() => {
    if (paused || lightbox !== null) return;
    const t = setInterval(next, autoPlayInterval);
    return () => clearInterval(t);
  }, [next, autoPlayInterval, paused, lightbox]);

  useEffect(() => {
    const el = thumbsRef.current;
    if (!el) return;
    const thumb = el.children[current] as HTMLElement | undefined;
    if (!thumb) return;
    // Scroll only the thumbnail strip horizontally — never scroll the page
    const stripLeft = el.scrollLeft;
    const stripWidth = el.offsetWidth;
    const thumbLeft = (thumb as HTMLElement).offsetLeft;
    const thumbWidth = (thumb as HTMLElement).offsetWidth;
    const targetScroll = thumbLeft - stripWidth / 2 + thumbWidth / 2;
    el.scrollTo({ left: targetScroll, behavior: 'smooth' });
  }, [current]);

  const onTouchStart = (e: React.TouchEvent) => { touchStart.current = e.touches[0].clientX; };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStart.current === null) return;
    const delta = touchStart.current - e.changedTouches[0].clientX;
    if (Math.abs(delta) > 40) delta > 0 ? next() : prev();
    touchStart.current = null;
  };

  const onLightboxKey = useCallback((e: KeyboardEvent) => {
    if (lightbox === null) return;
    if (e.key === 'ArrowRight') setCurrent(p => (p + 1) % images.length);
    if (e.key === 'ArrowLeft') setCurrent(p => (p - 1 + images.length) % images.length);
    if (e.key === 'Escape') setLightbox(null);
  }, [lightbox, images.length]);

  useEffect(() => {
    window.addEventListener('keydown', onLightboxKey);
    return () => window.removeEventListener('keydown', onLightboxKey);
  }, [onLightboxKey]);

  return (
    <>
      {/* Main slider */}
      <div
        className="relative w-full rounded-2xl overflow-hidden shadow-xl border border-border bg-black group select-none"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {/* Main image */}
        <div className="relative w-full h-56 sm:h-80 md:h-[26rem] lg:h-[32rem] overflow-hidden">
          {images.map((src, idx) => (
            <img
              key={idx}
              src={src}
              alt={`Campus view ${idx + 1}`}
              loading={idx <= 2 ? 'eager' : 'lazy'}
              className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
                idx === current
                  ? 'opacity-100 z-10'
                  : 'opacity-0 z-0'
              }`}
            />
          ))}
          {/* Gradient overlay */}
          <div className="absolute inset-0 z-20 pointer-events-none bg-gradient-to-t from-black/60 via-transparent to-black/10" />

          {/* Top bar */}
          <div className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4 pt-4">
            <span className="bg-black/50 backdrop-blur-sm text-white text-[10px] font-mono tracking-widest px-3 py-1 rounded-full border border-white/10">
              {current + 1} <span className="text-white/40">/</span> {images.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPaused(p => !p)}
                className="bg-black/50 backdrop-blur-sm text-white p-1.5 rounded-full border border-white/10 hover:bg-white/20 transition-all"
              >
                {paused ? <Play size={13} /> : <Pause size={13} />}
              </button>
              <button
                onClick={() => setLightbox(current)}
                className="bg-black/50 backdrop-blur-sm text-white p-1.5 rounded-full border border-white/10 hover:bg-white/20 transition-all opacity-0 group-hover:opacity-100"
              >
                <Maximize2 size={13} />
              </button>
            </div>
          </div>

          {/* Progress bar */}
          <div className="absolute bottom-0 left-0 right-0 z-30 h-0.5 bg-white/10">
            <div
              key={`${current}-${paused}`}
              className={`h-full bg-white/70 rounded-full ${!paused ? 'transition-none' : ''}`}
              style={{
                animation: !paused ? `progress ${autoPlayInterval}ms linear` : 'none',
                width: paused ? `${((current + 1) / images.length) * 100}%` : undefined,
              }}
            />
          </div>

          {/* Nav arrows */}
          <button
            onClick={prev}
            className="absolute left-3 top-1/2 -translate-y-1/2 z-30 bg-white/10 hover:bg-white/30 backdrop-blur-md text-white p-2 sm:p-2.5 rounded-full transition-all opacity-0 group-hover:opacity-100 border border-white/20 shadow-lg"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={next}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-30 bg-white/10 hover:bg-white/30 backdrop-blur-md text-white p-2 sm:p-2.5 rounded-full transition-all opacity-0 group-hover:opacity-100 border border-white/20 shadow-lg"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        {/* Thumbnail strip */}
        <div className="bg-black/90 px-3 py-2.5">
          <div
            ref={thumbsRef}
            className="flex gap-2 overflow-x-auto scroll-smooth pb-0.5"
            style={{ scrollbarWidth: 'none' }}
          >
            {images.map((src, idx) => (
              <button
                key={idx}
                onClick={() => { setCurrent(idx); setPaused(true); }}
                className={`flex-shrink-0 rounded-lg overflow-hidden transition-all duration-300 border-2 ${
                  idx === current
                    ? 'border-white scale-105 opacity-100 shadow-[0_0_12px_rgba(255,255,255,0.3)]'
                    : 'border-transparent opacity-50 hover:opacity-80 hover:border-white/40'
                }`}
                style={{ width: 64, height: 44 }}
              >
                <img
                  src={src}
                  alt={`Thumb ${idx + 1}`}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Lightbox */}
      {lightbox !== null && (
        <div
          className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-md flex flex-col items-center justify-center"
          onClick={() => setLightbox(null)}
        >
          <button
            onClick={() => setLightbox(null)}
            className="absolute top-5 right-5 text-white bg-white/10 hover:bg-white/20 p-2 rounded-full border border-white/20 transition-all"
          >
            <X size={20} />
          </button>
          <div
            className="relative w-full max-w-5xl px-4 flex items-center justify-center"
            onClick={e => e.stopPropagation()}
          >
            <img
              src={images[current]}
              alt={`Campus view ${current + 1}`}
              className="max-h-[80vh] w-auto max-w-full rounded-xl shadow-2xl object-contain"
            />
          </div>
          <div className="flex items-center gap-4 mt-5">
            <button
              onClick={e => { e.stopPropagation(); setCurrent(p => (p - 1 + images.length) % images.length); }}
              className="bg-white/10 hover:bg-white/25 text-white p-2.5 rounded-full border border-white/20 transition-all"
            >
              <ChevronLeft size={22} />
            </button>
            <span className="text-white/60 text-sm font-mono">{current + 1} / {images.length}</span>
            <button
              onClick={e => { e.stopPropagation(); setCurrent(p => (p + 1) % images.length); }}
              className="bg-white/10 hover:bg-white/25 text-white p-2.5 rounded-full border border-white/20 transition-all"
            >
              <ChevronRight size={22} />
            </button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes progress {
          from { width: 0% }
          to { width: 100% }
        }
      `}</style>
    </>
  );
};

export default ImageSlider;
