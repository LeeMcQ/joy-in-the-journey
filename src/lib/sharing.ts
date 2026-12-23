const APP_URL = "leemcq.github.io/joy-in-the-journey";
const APP_NAME = "SDA Bible Study Companion";

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max).trimEnd()}…` : text);

/** WhatsApp formatting: *bold*, _italic_. Blank lines between blocks. */
const message = (...blocks: (string | false | undefined)[]) => [...blocks.filter(Boolean), APP_URL].join("\n\n");

export const formatApp = () =>
  message(`*${APP_NAME}*`, "28 Adventist Bible studies with an offline Bible, a journal and highlights. Free.");

export const formatStudy = (number: number, title: string) => message(`*Study ${number}: ${title}*`, APP_NAME);

export const formatStudyCompletion = (number: number, title: string, reflection?: string) =>
  message(`I completed *Study ${number}: ${title}*`, reflection && `_"${clip(reflection, 150)}"_`, APP_NAME);

export const formatVerse = (v: { reference: string; text: string; translation: string }) =>
  message(`*${v.reference}* (${v.translation})`, `_"${v.text}"_`);

export const formatReflection = (r: { question: string; answer: string; studyTitle: string }) =>
  message(`*${r.studyTitle}*`, clip(r.question, 100), `_"${clip(r.answer, 200)}"_`);

export const formatStudyAnswers = (title: string, answers: { question: string; answer: string }[]) =>
  message(`*${title}*`, ...answers.map((a) => `Q: ${a.question}\nA: ${a.answer}`));

export const formatGroupInvite = (g: { name: string; code: string }) =>
  message(`Join my study group: *${g.name}*`, `Group code: *${g.code}*`, "We're working through all 28 studies together.");

/** Open the share sheet, falling back to WhatsApp, then to the clipboard. */
export async function shareOrCopy(text: string, toast: (msg: string) => void): Promise<void> {
  try {
    if (navigator.share) await navigator.share({ text });
    else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  } catch (err) {
    if ((err as Error).name === "AbortError") return; // closed the share sheet
    await navigator.clipboard.writeText(text).then(
      () => toast("Copied. Paste it into WhatsApp."),
      () => toast("Could not share."),
    );
  }
}
