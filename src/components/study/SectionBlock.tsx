import { useReadingStyle } from "@/hooks/useReadingStyle";
import { HighlightableText } from "@/components/study/HighlightableText";
import type { ContentSection } from "@/data/types";

const TITLES: Partial<Record<ContentSection["type"], string>> = {
  conclusion: "Conclusion", illustration: "Illustration", readDirective: "Read", principle: "Principle",
};

export function SectionBlock({ section, studyId, sectionIndex }: { section: ContentSection; studyId: number; sectionIndex: number }) {
  const readingStyle = useReadingStyle();
  const title = section.title || TITLES[section.type];
  const text = (
    <HighlightableText text={section.text} studyId={studyId} context={{ type: "section", sectionIndex }} className="text-secondary" style={readingStyle} />
  );
  if (section.type === "introduction") return <div className="note-block">{text}</div>;

  return (
    <section className={section.type === "quote" ? "note-block" : "card card-surface"}>
      {title && <h2 className="section-label">{title}</h2>}
      {text}
      {section.attribution && <p className="mt-3 text-[13px] text-muted">{section.attribution}</p>}
      {!!section.items?.length && (
        <ol className="mt-4 list-decimal space-y-2 pl-6 text-secondary marker:text-gold-500" style={readingStyle}>
          {section.items.map((item, i) => <li key={i}>{item}</li>)}
        </ol>
      )}
    </section>
  );
}
