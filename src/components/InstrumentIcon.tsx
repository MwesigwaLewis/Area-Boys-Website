import { AudioLines, Drum, Guitar, MicVocal, Piano } from 'lucide-react';

interface InstrumentIconProps {
  instrument: string;
  className?: string;
}

export function parseInstrumentList(instrument: string) {
  return instrument
    .split(/[,;]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function InstrumentIcon({ instrument, className }: InstrumentIconProps) {
  const normalizedInstrument = instrument.toLowerCase();
  const Icon = /bass|guitar/.test(normalizedInstrument)
    ? Guitar
    : /drum|percussion/.test(normalizedInstrument)
      ? Drum
      : /keyboard|piano/.test(normalizedInstrument)
        ? Piano
        : /vocal|singer|voice|microphone/.test(normalizedInstrument)
          ? MicVocal
          : AudioLines;

  return <Icon aria-hidden="true" className={className} />;
}
