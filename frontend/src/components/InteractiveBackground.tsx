import { useEffect, useRef } from 'react';

export function InteractiveBackground() {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frameId = 0;
    let latestX = window.innerWidth * 0.5;
    let latestY = window.innerHeight * 0.3;

    const updatePosition = () => {
      frameId = 0;
      if (containerRef.current) {
        containerRef.current.style.setProperty('--mouse-x', `${latestX}px`);
        containerRef.current.style.setProperty('--mouse-y', `${latestY}px`);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      latestX = e.clientX;
      latestY = e.clientY;
      if (!frameId) {
        frameId = window.requestAnimationFrame(updatePosition);
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (frameId) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden"
    >
      {/* Subtle architectural micro-dot grid */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.06) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Illuminated dots near cursor */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.2) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
          maskImage:
            'radial-gradient(280px circle at var(--mouse-x, 50%) var(--mouse-y, 30%), black, transparent 80%)',
          WebkitMaskImage:
            'radial-gradient(280px circle at var(--mouse-x, 50%) var(--mouse-y, 30%), black, transparent 80%)',
        }}
      />

      {/* Slow-drifting ambient color orbs */}
      <div
        className="animate-float-slow absolute -top-32 -left-24 h-[460px] w-[460px] rounded-full blur-[120px]"
        style={{ backgroundColor: 'rgba(255, 90, 54, 0.08)' }}
      />
      <div
        className="animate-float-slow-reverse absolute -bottom-32 -right-24 h-[440px] w-[440px] rounded-full blur-[120px]"
        style={{ backgroundColor: 'rgba(56, 189, 248, 0.06)' }}
      />

      {/* Soft 500px cursor-following light aura */}
      <div
        className="absolute inset-0 transition-opacity duration-300"
        style={{
          background:
            'radial-gradient(500px circle at var(--mouse-x, 50%) var(--mouse-y, 30%), rgba(255, 90, 54, 0.07), transparent 70%)',
        }}
      />
    </div>
  );
}
