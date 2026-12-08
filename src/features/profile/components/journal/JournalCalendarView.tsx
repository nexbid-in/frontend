import { useMemo, type FC } from "react";
import { Spinner, SummaryStatCard } from "@/components/ui";
import { formatCompactINRMetric, formatCurrencyINR } from "@/utils";
import type { JournalCalendarDay, JournalCalendarResponse } from "../../types/journal";
import { MONTH_NAMES, getTodayIstDateStr } from "./journalConstants";

interface JournalCalendarViewProps {
    year: number;
    monthIndex: number;
    selectedDate: string | null;
    calendarData?: JournalCalendarResponse;
    isLoading?: boolean;
    onChangeMonth: (nextYear: number, nextMonthIndex: number) => void;
    onSelectDate: (date: string) => void;
    onResetToCurrentMonth: () => void;
}

interface CalendarGridCell {
    dateStr: string;
    dayNumber: number;
    isCurrentMonth: boolean;
    isWeekend: boolean;
    isFuture: boolean;
    data?: JournalCalendarDay;
}

const WEEKDAY_HEADERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

function getPnLCellClasses(netPnL: number, maxAbsPnL: number): string {
    if (netPnL === 0) {
        return "bg-dash-panel-2/70 border-dash-border";
    }
    const ratio = maxAbsPnL > 0 ? Math.abs(netPnL) / maxAbsPnL : 0.4;
    if (netPnL > 0) {
        if (ratio > 0.65) return "bg-emerald-500/20 border-emerald-500/40";
        if (ratio > 0.3) return "bg-emerald-500/12 border-emerald-500/30";
        return "bg-emerald-500/8 border-emerald-500/25";
    }
    if (ratio > 0.65) return "bg-rose-500/20 border-rose-500/40";
    if (ratio > 0.3) return "bg-rose-500/12 border-rose-500/30";
    return "bg-rose-500/8 border-rose-500/25";
}

/**
 * FYERS-inspired monthly P&L and journal note calendar heatmap.
 */
export const JournalCalendarView: FC<JournalCalendarViewProps> = ({
    year,
    monthIndex,
    selectedDate,
    calendarData,
    isLoading = false,
    onChangeMonth,
    onSelectDate,
    onResetToCurrentMonth,
}) => {
    const todayIst = useMemo(() => getTodayIstDateStr(), []);
    const [todayY, todayM] = todayIst.split("-").map(Number);
    const isViewingCurrentMonth = year === todayY && monthIndex === todayM - 1;

    const { dayMap, maxAbsPnL } = useMemo(() => {
        const map = new Map<string, JournalCalendarDay>();
        let maxAbs = 0;
        for (const day of calendarData?.days ?? []) {
            map.set(day.date, day);
            const abs = Math.abs(day.netPnL);
            if (abs > maxAbs) maxAbs = abs;
        }
        return { dayMap: map, maxAbsPnL: maxAbs };
    }, [calendarData?.days]);

    const gridCells = useMemo<CalendarGridCell[]>(() => {
        const firstDay = new Date(year, monthIndex, 1);
        // Convert Sunday=0..Saturday=6 into Monday-first offset (0..6)
        const startOffset = (firstDay.getDay() + 6) % 7;
        const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
        const totalSlots = Math.ceil((startOffset + daysInMonth) / 7) * 7;

        const cells: CalendarGridCell[] = [];
        for (let idx = 0; idx < totalSlots; idx++) {
            const d = new Date(year, monthIndex, 1 - startOffset + idx);
            const cellY = d.getFullYear();
            const cellM = d.getMonth();
            const cellDay = d.getDate();
            const dateStr = `${cellY}-${String(cellM + 1).padStart(2, "0")}-${String(cellDay).padStart(2, "0")}`;
            const dayOfWeek = d.getDay();

            cells.push({
                dateStr,
                dayNumber: cellDay,
                isCurrentMonth: cellY === year && cellM === monthIndex,
                isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
                isFuture: dateStr > todayIst,
                data: dayMap.get(dateStr),
            });
        }
        return cells;
    }, [year, monthIndex, todayIst, dayMap]);

    const handleStepMonth = (delta: number) => {
        const target = new Date(year, monthIndex + delta, 1);
        onChangeMonth(target.getFullYear(), target.getMonth());
    };

    const summary = calendarData?.summary;
    const netPnL = summary?.netPnL ?? 0;
    const grossPnL = summary?.grossPnL ?? 0;
    const totalTrades = summary?.totalTrades ?? 0;
    const greenDays = summary?.greenDays ?? 0;
    const redDays = summary?.redDays ?? 0;
    const totalNotes = summary?.totalNotes ?? 0;

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <SummaryStatCard
                    variant="dash-tile"
                    label="Month Net P&L"
                    value={formatCurrencyINR(netPnL, true)}
                    valueClassName={netPnL >= 0 ? "text-emerald-400" : "text-rose-400"}
                />
                <SummaryStatCard
                    variant="dash-tile"
                    label="Month Gross P&L"
                    value={formatCurrencyINR(grossPnL, true)}
                    valueClassName={grossPnL >= 0 ? "text-emerald-400" : "text-rose-400"}
                />
                <SummaryStatCard
                    variant="dash-tile"
                    label="Executions"
                    value={totalTrades.toLocaleString("en-IN")}
                />
                <SummaryStatCard
                    variant="dash-tile"
                    label="Green / Red Days"
                    value={
                        <span className="inline-flex items-baseline gap-1.5">
                            <span className="text-emerald-400">{greenDays}</span>
                            <span className="text-xs text-dash-text-muted">/</span>
                            <span className="text-rose-400">{redDays}</span>
                        </span>
                    }
                />
                <SummaryStatCard
                    variant="dash-tile"
                    label="Journal Notes"
                    value={totalNotes.toLocaleString("en-IN")}
                    className="col-span-2 sm:col-span-1"
                />
            </div>

            <div className="rounded-lg border border-dash-border bg-dash-panel-2/40 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => handleStepMonth(-1)}
                            className="p-1.5 rounded border border-dash-border bg-dash-panel text-dash-text-muted hover:text-dash-text hover:border-dash-border-hover transition-colors cursor-pointer"
                            title="Previous month"
                            aria-label="Previous month"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        <h3 className="text-sm font-semibold text-dash-text min-w-[140px] text-center">
                            {MONTH_NAMES[monthIndex]} {year}
                        </h3>
                        <button
                            type="button"
                            disabled={isViewingCurrentMonth}
                            onClick={() => handleStepMonth(1)}
                            className="p-1.5 rounded border border-dash-border bg-dash-panel text-dash-text-muted hover:text-dash-text hover:border-dash-border-hover transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            title="Next month"
                            aria-label="Next month"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                            </svg>
                        </button>
                        {!isViewingCurrentMonth && (
                            <button
                                type="button"
                                onClick={onResetToCurrentMonth}
                                className="px-2.5 py-1 text-[11px] font-medium rounded border border-dash-border bg-dash-panel text-dash-text-muted hover:text-primary-green hover:border-primary-green/40 transition-colors cursor-pointer"
                            >
                                Current Month
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-3 text-[11px] text-dash-text-muted">
                        {isLoading && <Spinner size="sm" className="text-primary-green" />}
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500/25 border border-emerald-500/40" />
                            Profit
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500/25 border border-rose-500/40" />
                            Loss
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-indigo-400" />
                            Has Notes
                        </span>
                    </div>
                </div>

                <div className="grid grid-cols-7 gap-1.5">
                    {WEEKDAY_HEADERS.map((label) => (
                        <div
                            key={label}
                            className="text-center text-[10px] font-semibold uppercase tracking-wider text-dash-text-muted py-1"
                        >
                            {label}
                        </div>
                    ))}

                    {gridCells.map((cell) => {
                        const tradesCount = cell.data?.tradesCount ?? 0;
                        const notesCount = cell.data?.notesCount ?? 0;
                        const dayNetPnL = cell.data?.netPnL ?? 0;
                        const hasActivity = tradesCount > 0 || notesCount > 0;
                        const isToday = cell.dateStr === todayIst;
                        const isSelected = cell.dateStr === selectedDate;

                        const cellSurfaceClass = !cell.isCurrentMonth
                            ? "bg-dash-panel/25 border-dash-border/40 opacity-45"
                            : tradesCount > 0
                            ? getPnLCellClasses(dayNetPnL, maxAbsPnL)
                            : "bg-dash-panel border-dash-border/80 hover:border-dash-border-hover";

                        return (
                            <button
                                key={cell.dateStr}
                                type="button"
                                disabled={cell.isFuture}
                                onClick={() => onSelectDate(cell.dateStr)}
                                className={`min-h-[78px] sm:min-h-[88px] rounded-md border p-2 flex flex-col justify-between text-left transition-all ${cellSurfaceClass} ${
                                    isSelected ? "ring-2 ring-primary-green border-primary-green" : ""
                                } ${
                                    cell.isFuture
                                        ? "opacity-35 cursor-not-allowed"
                                        : "cursor-pointer hover:brightness-110"
                                }`}
                            >
                                <div className="flex items-center justify-between gap-1 w-full">
                                    <span
                                        className={`text-[11px] font-mono font-semibold ${
                                            isToday
                                                ? "px-1.5 py-0.2 rounded bg-primary-green text-white"
                                                : cell.isWeekend
                                                ? "text-dash-text-muted"
                                                : "text-dash-text"
                                        }`}
                                    >
                                        {cell.dayNumber}
                                    </span>

                                    {notesCount > 0 && (
                                        <span
                                            className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[9px] font-semibold"
                                            title={`${notesCount} journal note${notesCount > 1 ? "s" : ""}`}
                                        >
                                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                                            {notesCount}
                                        </span>
                                    )}
                                </div>

                                {hasActivity ? (
                                    <div className="space-y-0.5 mt-1">
                                        {tradesCount > 0 && (
                                            <div
                                                className={`text-xs font-mono font-bold truncate ${
                                                    dayNetPnL > 0
                                                        ? "text-emerald-400"
                                                        : dayNetPnL < 0
                                                        ? "text-rose-400"
                                                        : "text-dash-text"
                                                }`}
                                            >
                                                {dayNetPnL >= 0 ? "+" : ""}
                                                ₹{formatCompactINRMetric(dayNetPnL)}
                                            </div>
                                        )}
                                        <div className="text-[10px] text-dash-text-muted">
                                            {tradesCount > 0
                                                ? `${tradesCount} trade${tradesCount > 1 ? "s" : ""}`
                                                : `${notesCount} note${notesCount > 1 ? "s" : ""}`}
                                        </div>
                                    </div>
                                ) : (
                                    <span className="text-[10px] text-dash-text-muted/40">
                                        {cell.isCurrentMonth && !cell.isFuture ? "—" : ""}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};
