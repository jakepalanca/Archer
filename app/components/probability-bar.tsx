"use client";

import React from "react";

type Props = { chancesFor: number; chancesAgainst: number };

export default function ProbabilityBar(props: Props) {
    // Defensive: coerce to numbers
    let forPct = Number(props.chancesFor) || 0;
    let againstPct = Number(props.chancesAgainst) || 0;

    // If both are zero, show a 50/50 neutral bar
    if (forPct === 0 && againstPct === 0) {
        forPct = 50;
        againstPct = 50;
    }

    // Normalize so the two values sum to 100 (keeps relative proportions)
    const total = forPct + againstPct;
    if (total !== 100 && total > 0) {
        // round the 'for' percent, compute against as remainder to guarantee 100
        const normalizedFor = Math.round((forPct / total) * 100);
        forPct = Math.min(100, Math.max(0, normalizedFor));
        againstPct = 100 - forPct;
    }

    // clamp just in case
    forPct = Math.min(100, Math.max(0, forPct));
    againstPct = Math.min(100, Math.max(0, againstPct));

    return (
        <div className="flex flex-col w-full">
            <h4 className="mb-2">Current Spread:</h4>

            {/* container with rounded background and overflow hidden so inner bars show rounded ends */}
            <div className="w-full bg-gray-200 rounded-full overflow-hidden h-4">
                <div
                    className="bg-green-500 h-full float-left"
                    style={{ width: `${forPct}%`, transition: "width 300ms ease" }}
                    aria-label={`Chances for ${forPct}%`}
                    role="presentation"
                />
                <div
                    className="bg-red-600 h-full float-left"
                    style={{ width: `${againstPct}%`, transition: "width 300ms ease" }}
                    aria-label={`Chances against ${againstPct}%`}
                    role="presentation"
                />
            </div>

            <div className="flex justify-between text-sm mt-2">
                <span className="text-green-700 font-semibold">{forPct}% For</span>
                <span className="text-red-700 font-semibold">{againstPct}% Against</span>
            </div>
        </div>
    );
}
