import { Fragment, type FC } from "react";

interface MessageBodyRendererProps {
    body: string;
    mentionedSymbols?: string[];
    onSymbolClick: (symbol: string) => void;
}

const TOKEN_REGEX = /([$#][A-Za-z][A-Za-z0-9._-]{0,19}|@[A-Za-z][A-Za-z0-9._-]*(?:\s[A-Za-z][A-Za-z0-9._-]*)?)/g;

export const MessageBodyRenderer: FC<MessageBodyRendererProps> = ({
    body,
    mentionedSymbols = [],
    onSymbolClick,
}) => {
    const normalizedMentionSet = new Set(
        mentionedSymbols.map((s) => s.toUpperCase())
    );
    const inlineRenderedSymbols = new Set<string>();

    const renderRichText = () => {
        if (!body) return null;

        const parts: Array<{ text: string; kind: "text" | "symbol" | "mention" }> = [];
        let lastIndex = 0;
        const regex = new RegExp(TOKEN_REGEX.source, "g");
        let match: RegExpExecArray | null = regex.exec(body);

        while (match !== null) {
            const index = match.index;
            const prevChar = index > 0 ? body[index - 1] : " ";
            const token = match[0];

            if (index === 0 || /\s|\(|\[|{|,|;|"/.test(prevChar)) {
                if (index > lastIndex) {
                    parts.push({ text: body.slice(lastIndex, index), kind: "text" });
                }

                if (token.startsWith("$") || token.startsWith("#")) {
                    parts.push({ text: token, kind: "symbol" });
                    inlineRenderedSymbols.add(token.slice(1).toUpperCase());
                } else {
                    parts.push({ text: token, kind: "mention" });
                }

                lastIndex = index + token.length;
            }
            match = regex.exec(body);
        }

        if (lastIndex < body.length) {
            parts.push({ text: body.slice(lastIndex), kind: "text" });
        }

        return parts.map((part, idx) => {
            if (part.kind === "symbol") {
                const sym = part.text.slice(1).toUpperCase();
                return (
                    <button
                        key={idx}
                        type="button"
                        onClick={() => onSymbolClick(sym)}
                        title={`Open ${sym} chart & order view`}
                        className="inline-flex items-center px-1.5 py-0.2 mx-0.5 rounded bg-primary-green/14 text-primary-green hover:bg-primary-green/25 border border-primary-green/30 font-semibold text-[12px] transition-colors cursor-pointer align-baseline"
                    >
                        {part.text}
                    </button>
                );
            }

            if (part.kind === "mention") {
                return (
                    <span
                        key={idx}
                        className="inline-block px-1 py-0.2 rounded bg-dash-accent/15 text-dash-accent font-medium"
                    >
                        {part.text}
                    </span>
                );
            }

            return <Fragment key={idx}>{part.text}</Fragment>;
        });
    };

    const extraSymbols = Array.from(normalizedMentionSet).filter(
        (sym) => !inlineRenderedSymbols.has(sym)
    );

    return (
        <div className="space-y-1.5">
            {body && (
                <p className="text-[13px] leading-relaxed text-dash-text whitespace-pre-wrap break-words">
                    {renderRichText()}
                </p>
            )}

            {extraSymbols.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {extraSymbols.map((sym) => (
                        <button
                            key={sym}
                            type="button"
                            onClick={() => onSymbolClick(sym)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-green/12 text-primary-green hover:bg-primary-green/20 border border-primary-green/30 text-[11px] font-semibold transition-colors cursor-pointer"
                        >
                            <span>${sym}</span>
                            <svg
                                className="w-3 h-3"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                                strokeWidth="2"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25"
                                />
                            </svg>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};
