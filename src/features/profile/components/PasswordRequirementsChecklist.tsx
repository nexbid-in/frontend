interface PasswordRequirementsChecklistProps {
    password: string;
}

const PASSWORD_RULES = [
    {
        label: "8 to 20 characters",
        test: (value: string) => value.length >= 8 && value.length <= 20,
    },
    {
        label: "At least one uppercase letter (A-Z)",
        test: (value: string) => /[A-Z]/.test(value),
    },
    {
        label: "At least one lowercase letter (a-z)",
        test: (value: string) => /[a-z]/.test(value),
    },
    {
        label: "At least one number (0-9)",
        test: (value: string) => /[0-9]/.test(value),
    },
    {
        label: "At least one special character (!@#$...)",
        test: (value: string) => /[^A-Za-z0-9]/.test(value),
    },
] as const;

export function PasswordRequirementsChecklist({ password }: PasswordRequirementsChecklistProps) {
    return (
        <div className="mt-2.5 p-3 rounded-lg bg-dash-panel-2 border border-dash-border/60 space-y-1.5">
            <p className="text-[11px] font-medium text-dash-text-muted">Password must contain:</p>
            <div className="grid grid-cols-1 gap-1 text-[11px]">
                {PASSWORD_RULES.map((rule) => {
                    const valid = rule.test(password);
                    return (
                        <div
                            key={rule.label}
                            className={`flex items-center gap-1.5 transition-colors ${
                                valid ? "text-primary-green" : "text-dash-text-muted"
                            }`}
                        >
                            <svg
                                className="w-3.5 h-3.5 shrink-0"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth="2.5"
                            >
                                {valid ? (
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                ) : (
                                    <circle cx="12" cy="12" r="3" fill="currentColor" />
                                )}
                            </svg>
                            <span>{rule.label}</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
