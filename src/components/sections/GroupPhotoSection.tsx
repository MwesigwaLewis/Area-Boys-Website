import Image from 'next/image';

export default function GroupPhotoSection() {
  return (
    <section className="section bg-paper-light">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl mx-auto text-center mb-6">
          <p className="hand text-ballpoint text-2xl">the crew, one frame</p>
        </div>

        <div className="max-w-3xl mx-auto">
          <div className="bg-paper-white p-3 pb-8 md:p-4 md:pb-10 border border-ink/15 shadow-[0_16px_36px_-18px_rgba(42,36,25,0.45)] -rotate-[0.3deg]">
            <div className="relative w-full aspect-[4/3] overflow-hidden border border-ink/10">
              <Image
                src="/photos/area-boys-group.jpg"
                alt="The Area Boys members together in matching jerseys, holding their instruments"
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 700px"
                priority
              />
            </div>
            <p className="hand text-ink text-2xl text-center mt-5">
              geared up and ready to play
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
