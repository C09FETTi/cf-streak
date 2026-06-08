console.log("CF Streak loaded");

function getHandle() {
    const profileLinks = document.querySelectorAll(
        "a[href^='/profile/']"
    );

    for (const link of profileLinks) {
        const handle = link.textContent.trim();

        if (handle.length > 0) {
            return handle;
        }
    }

    return null;
}

function dateString(timestamp) {
    return new Date(timestamp * 1000)
        .toISOString()
        .split("T")[0];
}

function formatDisplayDate(timestamp) {
    const date = new Date(timestamp * 1000);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = String(date.getFullYear()).slice(-2);
    return `${day}/${month}/${year}`;
}

function calculateStreak(days) {
    const today = new Date();
    const todayStr = today.toISOString().split("T")[0];

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split("T")[0];

    if (days.has(todayStr)) {
        let streak = 0;
        const current = new Date(today);

        while (true) {
            const day = current.toISOString().split("T")[0];

            if (!days.has(day)) {
                break;
            }

            streak++;
            current.setDate(current.getDate() - 1);
        }

        return {
            streak,
            status: "active"
        };
    }

    if (days.has(yesterdayStr)) {
        let streak = 0;
        const current = new Date(yesterday);

        while (true) {
            const day = current.toISOString().split("T")[0];

            if (!days.has(day)) {
                break;
            }

            streak++;
            current.setDate(current.getDate() - 1);
        }

        return {
            streak,
            status: "pending"
        };
    }

    return {
        streak: 0,
        status: "broken"
    };
}

async function fetchStats(handle) {
    const response = await fetch(
        `https://codeforces.com/api/user.status?handle=${handle}`
    );

    const data = await response.json();

    if (data.status !== "OK") {
        throw new Error("Failed to fetch submissions");
    }

    const solvedDays = new Set();

    let totalAccepted = 0;
    let lastSolved = null;

    for (const submission of data.result) {
        if (submission.verdict !== "OK") continue;

        totalAccepted++;

        solvedDays.add(
            dateString(submission.creationTimeSeconds)
        );

        if (
            !lastSolved ||
            submission.creationTimeSeconds >
                lastSolved.time
        ) {
            lastSolved = {
                time: submission.creationTimeSeconds,
                problem:
                    submission.problem?.name ??
                    "Unknown Problem"
            };
        }
    }

    const streakInfo = calculateStreak(solvedDays);

    const sortedDays = Array.from(solvedDays).sort();

    let longestStreak = 0;
    let currentRun = 0;
    let previous = null;

    for (const day of sortedDays) {
        const currentDate = new Date(day);

        if (previous === null) {
            currentRun = 1;
        } else {
            const diff =
                (currentDate - previous) /
                (1000 * 60 * 60 * 24);

            if (diff === 1) {
                currentRun++;
            } else {
                currentRun = 1;
            }
        }

        longestStreak = Math.max(
            longestStreak,
            currentRun
        );

        previous = currentDate;
    }

    return {
        ...streakInfo,
        longestStreak,
        totalAccepted,
        uniqueDays: solvedDays.size,
        lastSolved
    };
}
function createHoverCard(stats) {
    const card = document.createElement("div");
    card.id = "cf-streak-hover-card";

    card.style.position = "absolute";
    card.style.top = "34px";
    card.style.right = "0";
    card.style.width = "290px";
    card.style.maxWidth = "90vw";
    card.style.background = "#ffffff";
    card.style.border = "1px solid #e5e7eb";
    card.style.borderRadius = "16px";
    card.style.padding = "12px";
    card.style.boxShadow = "0 14px 26px rgba(15, 23, 42, 0.12)";
    card.style.zIndex = "999999";
    card.style.display = "none";
    card.style.fontFamily = "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    card.style.color = "#111827";

    const statusText =
        stats.status === "active"
            ? "🔥 Active"
            : stats.status === "pending"
            ? "⏳ Pending"
            : "❌ Broken";

    const lastSolvedDate =
        stats.lastSolved
            ? formatDisplayDate(stats.lastSolved.time)
            : "Never";

    card.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
            <div style="font-size:14px;font-weight:800;color:#111827;">${stats.streak} Day Streak</div>
            <div style="font-size:11px;font-weight:700;color:#6b7280;">${statusText}</div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:8px;margin-bottom:10px;">
            <div style="background:#f8fafc;border-radius:14px;padding:10px;">
                <div style="font-size:10px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.08em;">Longest</div>
                <div style="font-size:18px;font-weight:700;color:#111827;margin-top:6px;">${stats.longestStreak}</div>
            </div>
            <div style="background:#f8fafc;border-radius:14px;padding:10px;">
                <div style="font-size:10px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.08em;">Accepted</div>
                <div style="font-size:18px;font-weight:700;color:#111827;margin-top:6px;">${stats.totalAccepted}</div>
            </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(2, minmax(0, 1fr));gap:8px;margin-bottom:10px;">
            <div style="background:#f8fafc;border-radius:14px;padding:10px;">
                <div style="font-size:10px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.08em;">Active</div>
                <div style="font-size:18px;font-weight:700;color:#111827;margin-top:6px;">${stats.uniqueDays}</div>
            </div>
            <div style="background:#f8fafc;border-radius:14px;padding:10px;">
                <div style="font-size:10px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.08em;">Last Solved</div>
                <div style="font-size:18px;font-weight:700;color:#111827;margin-top:6px;">${lastSolvedDate}</div>
            </div>
        </div>

        <div style="font-size:10px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:6px;">Last Problem</div>
        <div style="font-size:13px;font-weight:600;line-height:1.3;word-break:break-word;color:#111827;">${stats.lastSolved ? stats.lastSolved.problem : "N/A"}</div>
    `;

    return card;
}

function injectHoverBadge(stats) {
    const profileLinks = document.querySelectorAll(
        "a[href^='/profile/']"
    );

    if (profileLinks.length === 0) {
        return;
    }

    const profileLink = profileLinks[0];

    if (document.getElementById("cf-streak-badge")) {
        return;
    }

    const badge = document.createElement("span");
    badge.id = "cf-streak-badge";

    let emoji = "🔥";
    let bgColor = "#ff6600";

    if (stats.status === "pending") {
        emoji = "⏳";
        bgColor = "#d4a017";
    }

    if (stats.status === "broken") {
        emoji = "❌";
        bgColor = "#c0392b";
    }

    badge.textContent = `${emoji} ${stats.streak}`;
    badge.style.marginLeft = "10px";
    badge.style.padding = "4px 10px";
    badge.style.borderRadius = "14px";
    badge.style.fontSize = "12px";
    badge.style.fontWeight = "700";
    badge.style.backgroundColor = bgColor;
    badge.style.color = "white";
    badge.style.cursor = "pointer";
    badge.style.display = "inline-flex";
    badge.style.alignItems = "center";

    profileLink.style.position = "relative";
    profileLink.appendChild(badge);

    const card = createHoverCard(stats);
    profileLink.appendChild(card);

    const hideCard = () => {
        setTimeout(() => {
            if (!badge.matches(":hover") && !card.matches(":hover")) {
                card.style.display = "none";
            }
        }, 80);
    };

    badge.addEventListener("mouseenter", () => {
        card.style.display = "block";
    });

    badge.addEventListener("mouseleave", hideCard);
    card.addEventListener("mouseenter", () => {
        card.style.display = "block";
    });
    card.addEventListener("mouseleave", hideCard);
}

(async () => {
    try {
        const handle = getHandle();

        console.log(
            "Detected Handle:",
            handle
        );

        if (!handle) {
            console.log(
                "No handle found."
            );
            return;
        }

        const stats =
            await fetchStats(handle);

        console.log(stats);

        injectHoverBadge(stats);
    } catch (err) {
        console.error(
            "CF Streak Error:",
            err
        );
    }
})();