import type { LegalDoc } from "@/lib/legal-content";

export default function LegalPage({ doc }: { doc: LegalDoc }) {
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-gray-700">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">{doc.title}</h1>
      <p className="text-sm text-gray-500 mb-6">
        {doc.updated}
      </p>
      <p className="text-base leading-7 mb-8">{doc.intro}</p>

      {doc.sections.map((section) => (
        <section key={section.title}>
          <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-3">
            {section.title}
          </h2>
          {section.blocks.map((block, index) => {
            if (block.type === "h") {
              return (
                <h3 key={index} className="text-lg font-semibold text-gray-900 mt-6 mb-2">
                  {block.text}
                </h3>
              );
            }
            if (block.type === "ul") {
              return (
                <ul key={index} className="list-disc pl-6 space-y-2 mb-4 leading-7">
                  {block.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              );
            }
            return (
              <p key={index} className="text-base leading-7 mb-4">
                {block.text}
              </p>
            );
          })}
        </section>
      ))}

      {doc.email && (
        <p className="mt-10 pt-6 border-t border-gray-200 text-base">
          <a
            href={`mailto:${doc.email}`}
            className="text-blue-700 hover:text-blue-800 underline"
          >
            {doc.email}
          </a>
        </p>
      )}
    </article>
  );
}
