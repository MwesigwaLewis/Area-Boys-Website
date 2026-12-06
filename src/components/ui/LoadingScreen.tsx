import Image from 'next/image';

export function LoadingIndicator({
  message,
  large = false,
}: {
  message: string;
  large?: boolean;
}) {
  return (
    <div className="text-center" role="status" aria-live="polite">
      <Image
        src="/logo.png"
        alt=""
        aria-hidden="true"
        width={320}
        height={175}
        sizes={large ? '(max-width: 640px) 85vw, 320px' : '160px'}
        priority
        className={`mx-auto mb-4 h-auto object-contain motion-safe:animate-pulse ${
          large ? 'w-64 max-w-[85vw] sm:w-80' : 'w-40'
        }`}
      />
      <p className="text-ink/50 font-display uppercase text-xs tracking-widest">{message}</p>
    </div>
  );
}

export function LoadingScreen({ message }: { message: string }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-paper">
      <LoadingIndicator message={message} large />
    </div>
  );
}
