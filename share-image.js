/* =========================================
   SHARE AS IMAGE
   Draws a clean specification card on a canvas (in the phone itself, no
   server, no library) and hands the PNG to the share sheet.
   Loaded only when needed: Asset Details page and the home Safety Tip card.
   ========================================= */

(function () {

    const FONT =
        "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

    const W = 1080;
    const PAD = 52;                    // space around the card
    const CARD_X = PAD;
    const CARD_W = W - PAD * 2;
    const INNER = 44;                  // space inside the card
    const COL_GAP = 44;
    const COL_W = (CARD_W - INNER * 2 - COL_GAP) / 2;
    const FULL_W = CARD_W - INNER * 2;

    const GRID_FIELDS = [
        ["equipment_type", "Equipment Type"],
        ["feeder", "Feeder"],
        ["mcc", "MCC"],
        ["load_center", "Load Center"],
        ["section", "Section"],
        ["area", "Area"],
        ["building", "Building"],
        ["voltage", "Voltage"],
        ["power", "Power"],
        ["hp", "HP"],
        ["current", "Current"],
        ["ampere", "Ampere"],
        ["grease", "Grease"],
        ["frequency", "Frequency"],
        ["rpm", "RPM"],
        ["phase", "Phase"],
        ["last_maintenance", "Last Maintenance"]
    ];

    const FULL_FIELDS = [
        ["exact_location", "Exact Location"],
        ["location_note", "Location Note"],
        ["additional_note", "Additional Note"]
    ];


    /* a value counts only if it really has something in it */
    function hasValue(value) {

        if (value === null || value === undefined) {
            return false;
        }

        const text = String(value).trim();

        return text !== "" && text !== "-" && text !== "—";

    }


    /* text with letter spacing (works in every browser) */
    function spacedText(ctx, text, x, y, spacing, align) {

        if (!spacing) {
            ctx.textAlign = align || "left";
            ctx.fillText(text, x, y);
            return;
        }

        const chars = Array.from(text);
        const widths = chars.map((c) => ctx.measureText(c).width);
        const total =
            widths.reduce((a, b) => a + b, 0) +
            spacing * (chars.length - 1);

        let cursor =
            align === "center" ? x - total / 2 : x;

        ctx.textAlign = "left";

        chars.forEach((c, i) => {
            ctx.fillText(c, cursor, y);
            cursor += widths[i] + spacing;
        });

    }


    function spacedWidth(ctx, text, spacing) {

        const chars = Array.from(text);

        return (
            chars.reduce((a, c) => a + ctx.measureText(c).width, 0) +
            spacing * Math.max(0, chars.length - 1)
        );

    }


    function wrapLines(ctx, text, maxWidth) {

        const words = String(text).trim().split(/\s+/);
        const lines = [];
        let line = "";

        words.forEach((word) => {

            const test = line ? `${line} ${word}` : word;

            if (ctx.measureText(test).width <= maxWidth || !line) {
                line = test;
            } else {
                lines.push(line);
                line = word;
            }

        });

        if (line) {
            lines.push(line);
        }

        return lines;

    }


    function roundRect(ctx, x, y, w, h, r) {

        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();

    }


    function loadLogo() {

        return new Promise((resolve) => {

            const img = new Image();

            img.onload = () => resolve(img);
            img.onerror = () => resolve(null);
            img.src = "./logo.png";

        });

    }


    async function buildCanvas(equipment) {

        try {
            if (document.fonts && document.fonts.ready) {
                await document.fonts.ready;
            }
        } catch (e) { /* ignore */ }

        const logo = await loadLogo();

        const measure = document.createElement("canvas").getContext("2d");

        /* ----- decide what goes on the card ----- */

        const cells = GRID_FIELDS
            .filter(([key]) => hasValue(equipment[key]))
            .map(([key, label]) => ({
                label,
                value: String(equipment[key]).trim()
            }));

        const fulls = FULL_FIELDS
            .filter(([key]) => hasValue(equipment[key]))
            .map(([key, label]) => ({
                label,
                value: String(equipment[key]).trim()
            }));

        const VALUE_FONT = `700 33px ${FONT}`;
        const FULL_FONT = `600 32px ${FONT}`;
        const LINE = 44;
        const LABEL_H = 22;
        const CELL_PAD = 28;

        /* ----- measure rows ----- */

        const rows = [];

        measure.font = VALUE_FONT;

        for (let i = 0; i < cells.length; i += 2) {

            const pair = cells.slice(i, i + 2).map((cell) => ({
                ...cell,
                lines: wrapLines(measure, cell.value, COL_W)
            }));

            const most = Math.max(...pair.map((c) => c.lines.length));

            rows.push({
                type: "grid",
                pair,
                height: CELL_PAD * 2 + LABEL_H + 10 + most * LINE
            });

        }

        measure.font = FULL_FONT;

        fulls.forEach((cell) => {

            const lines = wrapLines(measure, cell.value, FULL_W);

            rows.push({
                type: "full",
                cell: { ...cell, lines },
                height: CELL_PAD * 2 + LABEL_H + 10 + lines.length * LINE
            });

        });

        const status = hasValue(equipment.status)
            ? String(equipment.status).trim().toUpperCase()
            : "";

        /* ----- header height ----- */

        const nameText = String(equipment.equipment_name || "").trim().toUpperCase();

        measure.font = `600 29px ${FONT}`;

        const nameLines = nameText
            ? wrapLines(measure, nameText, FULL_W - 40)
            : [];

        let headH = 64 + 78;                              // top space + tag
        headH += nameLines.length ? 20 + nameLines.length * 40 : 0;
        headH += status ? 26 + 54 : 0;
        headH += 46;                                      // space before divider

        const gridH = rows.reduce((a, r) => a + r.height, 0) + 18;

        const cardH = 6 + headH + 2 + gridH;
        const footH = 96;
        const H = PAD + cardH + 24 + footH;

        /* ----- draw ----- */

        const canvas = document.createElement("canvas");

        canvas.width = W;
        canvas.height = Math.round(H);

        const ctx = canvas.getContext("2d");

        // background + dot grid
        ctx.fillStyle = "#F6F8F7";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "#cbd5e1";

        for (let y = 20; y < canvas.height; y += 40) {
            for (let x = 20; x < W; x += 40) {
                ctx.beginPath();
                ctx.arc(x, y, 1.6, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        // card shadow + body
        const cardY = PAD;

        ctx.save();
        ctx.shadowColor = "rgba(15, 23, 42, 0.10)";
        ctx.shadowBlur = 50;
        ctx.shadowOffsetY = 16;
        ctx.fillStyle = "#ffffff";
        roundRect(ctx, CARD_X, cardY, CARD_W, cardH, 32);
        ctx.fill();
        ctx.restore();

        ctx.save();
        roundRect(ctx, CARD_X, cardY, CARD_W, cardH, 32);
        ctx.clip();

        // green top strip
        ctx.fillStyle = "#0B6E4F";
        ctx.fillRect(CARD_X, cardY, CARD_W, 6);

        // soft logo watermark (bottom right)
        if (logo) {
            ctx.globalAlpha = 0.05;
            ctx.drawImage(
                logo,
                CARD_X + CARD_W - 300,
                cardY + cardH - 300,
                340,
                340 * (logo.height / logo.width)
            );
            ctx.globalAlpha = 1;
        }

        const cx = CARD_X + CARD_W / 2;
        let y = cardY + 6 + 64;

        // tag
        ctx.fillStyle = "#0b1724";
        ctx.font = `800 76px ${FONT}`;
        ctx.textBaseline = "alphabetic";
        spacedText(
            ctx,
            String(equipment.tag_number || "NO TAG").trim(),
            cx, y + 62, 1, "center"
        );
        y += 78;

        // name
        if (nameLines.length) {
            y += 20;
            ctx.fillStyle = "#6b7680";
            ctx.font = `600 29px ${FONT}`;

            nameLines.forEach((line, i) => {
                spacedText(ctx, line, cx, y + 30 + i * 40, 3, "center");
            });

            y += nameLines.length * 40;
        }

        // status pill
        if (status) {
            y += 26;

            ctx.font = `800 24px ${FONT}`;

            const textW = spacedWidth(ctx, status, 2.5);
            const pillW = textW + 28 + 40 + 14;
            const pillX = cx - pillW / 2;

            ctx.fillStyle = "#e7f3ee";
            roundRect(ctx, pillX, y, pillW, 54, 27);
            ctx.fill();

            ctx.fillStyle = "#16a34a";
            ctx.beginPath();
            ctx.arc(pillX + 28, y + 27, 7, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "#0f5b46";
            spacedText(ctx, status, pillX + 28 + 14 + 7, y + 36, 2.5, "left");

            y += 54;
        }

        // divider under header
        y += 46;

        ctx.fillStyle = "#E5E7EB";
        ctx.fillRect(CARD_X + INNER, y, FULL_W, 2);

        y += 2 + 18;

        // rows
        const drawCell = (cell, x, top, width, font) => {

            ctx.fillStyle = "#7b8794";
            ctx.font = `700 22px ${FONT}`;
            spacedText(ctx, cell.label.toUpperCase(), x, top + CELL_PAD + 18, 1.6, "left");

            ctx.fillStyle = "#1f2933";
            ctx.font = font;
            ctx.textAlign = "left";

            cell.lines.forEach((line, i) => {
                ctx.fillText(
                    line,
                    x,
                    top + CELL_PAD + LABEL_H + 10 + 28 + i * LINE
                );
            });

        };

        rows.forEach((row) => {

            const bottom = y + row.height;

            if (row.type === "grid") {

                row.pair.forEach((cell, i) => {
                    const x = CARD_X + INNER + i * (COL_W + COL_GAP);

                    drawCell(cell, x, y, COL_W, VALUE_FONT);

                    ctx.fillStyle = "#eef1f0";
                    ctx.fillRect(x, bottom - 2, COL_W, 2);
                });

            } else {

                const x = CARD_X + INNER;

                drawCell(row.cell, x, y, FULL_W, FULL_FONT);

                ctx.fillStyle = "#eef1f0";
                ctx.fillRect(x, bottom - 2, FULL_W, 2);

            }

            y = bottom;

        });

        ctx.restore();

        // thin card border
        ctx.strokeStyle = "rgba(15, 23, 42, 0.08)";
        ctx.lineWidth = 2;
        roundRect(ctx, CARD_X, cardY, CARD_W, cardH, 32);
        ctx.stroke();

        // footer: logo + brand
        const fy = cardY + cardH + 24;

        if (logo) {
            ctx.drawImage(logo, CARD_X, fy + 14, 48, 48 * (logo.height / logo.width));
        }

        ctx.fillStyle = "#17231f";
        ctx.font = `800 25px ${FONT}`;
        spacedText(ctx, "DALMIA ASSET HUB", CARD_X + (logo ? 62 : 0), fy + 46, 1.5, "left");

        ctx.fillStyle = "#5b6770";
        ctx.font = `500 24px ${FONT}`;
        ctx.textAlign = "right";
        ctx.fillText("Equipment Information System", CARD_X + CARD_W, fy + 46);

        return canvas;

    }


    function toBlob(canvas) {

        return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));

    }


    /* returns "shared", "cancelled" or "downloaded" */
    async function shareCanvas(canvas, fileName, title, text) {

        const blob = await toBlob(canvas);

        if (!blob) {
            throw new Error("Could not create the image.");
        }

        const file = new File([blob], fileName, { type: "image/png" });

        if (
            navigator.canShare &&
            navigator.canShare({ files: [file] })
        ) {

            try {

                await navigator.share({
                    files: [file],
                    title,
                    text
                });

                return "shared";

            } catch (error) {

                if (error && error.name === "AbortError") {
                    return "cancelled";
                }

                // any other problem: fall through to download

            }

        }

        const link = document.createElement("a");

        link.href = URL.createObjectURL(blob);
        link.download = file.name;
        document.body.appendChild(link);
        link.click();
        link.remove();

        setTimeout(() => URL.revokeObjectURL(link.href), 5000);

        return "downloaded";

    }


    window.shareAssetImage = async function (equipment) {

        const canvas = await buildCanvas(equipment);

        const tag =
            String(equipment.tag_number || "asset")
                .replace(/[^A-Za-z0-9_-]+/g, "_");

        const text =
            `${equipment.tag_number || ""} - ${equipment.equipment_name || ""}\n${window.location.href}`;

        return shareCanvas(
            canvas,
            `${tag}.png`,
            String(equipment.tag_number || "Asset"),
            text
        );

    };


    /* ---------- safety tip image ---------- */

    const TIP_SIZE = 36;
    const TIP_LINE = 56;

    const tipFont = (bold) => `${bold ? 800 : 500} ${TIP_SIZE}px ${FONT}`;

    /* tip text -> lines of [{text, bold}] that fit the width */
    function layoutTip(ctx, text, maxWidth) {

        const lines = [];

        String(text).split("\n").forEach((paragraph) => {

            let line = [];
            let width = 0;

            const push = () => {
                lines.push(line);
                line = [];
                width = 0;
            };

            paragraph.split(/\*([^*\n]+)\*/).forEach((part, i) => {

                const bold = i % 2 === 1;

                ctx.font = tipFont(bold);

                part.split(/(\s+)/).forEach((token) => {

                    if (!token) { return; }

                    const space = /^\s+$/.test(token);

                    if (space && !line.length) { return; }

                    let w = ctx.measureText(token).width;

                    if (width + w > maxWidth && line.length) {
                        push();
                        if (space) { return; }
                    }

                    // one very long word: cut it into pieces
                    let word = token;

                    while (!space && ctx.measureText(word).width > maxWidth) {
                        const chars = Array.from(word);
                        let n = chars.length - 1;

                        while (n > 1 && ctx.measureText(chars.slice(0, n).join("")).width > maxWidth) {
                            n -= 1;
                        }

                        line.push({ text: chars.slice(0, n).join(""), bold });
                        push();
                        word = chars.slice(n).join("");
                    }

                    w = ctx.measureText(word).width;
                    line.push({ text: word, bold });
                    width += w;

                });

            });

            lines.push(line);

        });

        return lines;

    }


    async function buildTipCanvas(tip) {

        try {
            if (document.fonts && document.fonts.ready) {
                await document.fonts.ready;
            }
        } catch (e) { /* ignore */ }

        const logo = await loadLogo();
        const measure = document.createElement("canvas").getContext("2d");
        const textWidth = CARD_W - INNER * 2;
        const lines = layoutTip(measure, tip.text, textWidth);
        const centered = String(tip.text).indexOf("\n") === -1;

        const textHeight = lines.reduce(
            (sum, line) => sum + (line.length ? TIP_LINE : TIP_LINE * 0.7),
            0
        );

        const cardH = 150 + textHeight + 120;
        const footH = 96;
        const H = PAD + cardH + 24 + footH;

        const canvas = document.createElement("canvas");

        canvas.width = W;
        canvas.height = Math.round(H);

        const ctx = canvas.getContext("2d");

        ctx.fillStyle = "#F6F8F7";
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.fillStyle = "#fffdf8";
        roundRect(ctx, CARD_X, PAD, CARD_W, cardH, 32);
        ctx.fill();

        ctx.strokeStyle = "#eee5cf";
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = "#a8731a";
        ctx.font = `800 26px ${FONT}`;
        spacedText(ctx, "💧 DAILY KNOWLEDGE", W / 2, PAD + 78, 4, "center");

        let y = PAD + 150;

        ctx.fillStyle = "#2b2f2d";
        ctx.textAlign = "left";

        lines.forEach((line) => {

            if (!line.length) {
                y += TIP_LINE * 0.7;
                return;
            }

            const widths = line.map((piece) => {
                ctx.font = tipFont(piece.bold);
                return ctx.measureText(piece.text).width;
            });

            let x = centered
                ? (W - widths.reduce((a, b) => a + b, 0)) / 2
                : CARD_X + INNER;

            line.forEach((piece, i) => {
                ctx.font = tipFont(piece.bold);
                ctx.fillText(piece.text, x, y + TIP_SIZE);
                x += widths[i];
            });

            y += TIP_LINE;

        });

        if (tip.author) {
            ctx.fillStyle = "#7a7f7c";
            ctx.font = `italic 500 30px ${FONT}`;
            ctx.textAlign = "right";
            ctx.fillText(`~ ${tip.author}`, CARD_X + CARD_W - INNER, PAD + cardH - 48);
        }

        const fy = PAD + cardH + 24;

        if (logo) {
            ctx.drawImage(logo, CARD_X, fy + 14, 48, 48 * (logo.height / logo.width));
        }

        ctx.fillStyle = "#17231f";
        ctx.font = `800 25px ${FONT}`;
        spacedText(ctx, "DALMIA ASSET HUB", CARD_X + (logo ? 62 : 0), fy + 46, 1.5, "left");

        return canvas;

    }


    window.shareTipImage = async function (tip) {

        const canvas = await buildTipCanvas(tip);

        return shareCanvas(
            canvas,
            "daily-knowledge.png",
            "Daily Knowledge",
            `Daily Knowledge - Dalmia Asset Hub\n${window.location.origin}/`
        );

    };

    window.__buildAssetShareCanvas = buildCanvas;   // used for testing
    window.__buildTipShareCanvas = buildTipCanvas;

})();
