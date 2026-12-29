/* =========================================
   SHARE AS IMAGE
   Draws a clean specification card on a canvas (in the phone itself, no
   server, no library) and hands the PNG to the share sheet.
   Loaded only on the Asset Details page, after the page is ready.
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
    window.shareAssetImage = async function (equipment) {

        const canvas = await buildCanvas(equipment);
        const blob = await toBlob(canvas);

        if (!blob) {
            throw new Error("Could not create the image.");
        }

        const tag =
            String(equipment.tag_number || "asset")
                .replace(/[^A-Za-z0-9_-]+/g, "_");

        const file = new File([blob], `${tag}.png`, { type: "image/png" });

        const text =
            `${equipment.tag_number || ""} - ${equipment.equipment_name || ""}\n${window.location.href}`;

        if (
            navigator.canShare &&
            navigator.canShare({ files: [file] })
        ) {

            try {

                await navigator.share({
                    files: [file],
                    title: String(equipment.tag_number || "Asset"),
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

    };

    window.__buildAssetShareCanvas = buildCanvas;   // used for testing

})();
