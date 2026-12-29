import React, { useState } from "react";
import axios from "axios";
import ReportViewer from "./ReportViewer";
const API_URL = import.meta.env.VITE_API_URL;
const API = `${API_URL}`;

const EXAMPLES = [
    "Analyze Infosys stock and provide its financial performance, technical indicators, and recent news.",
    "Give me a full research report on RELIANCE including risks.",
    "Analyze TCS stock with fundamental analysis and recent news."
];

const ReportGenerator = ({ token }) => {
    const [request, setRequest] = useState(EXAMPLES[1]);
    const [ticker, setTicker] = useState("");
    const [market, setMarket] = useState("NSE");
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [downloading, setDownloading] = useState("");
    const [error, setError] = useState("");
    const [isHovered, setIsHovered] = useState(false);

    const authHeaders = { Authorization: `Bearer ${token}` };

    const generate = async () => {
        if (request.trim().length < 3) {
            setError("Please describe the report you want.");
            return;
        }

        try {
            setLoading(true);
            setError("");
            setData(null);

            const body = { request: request.trim(), market: market };

            if (ticker.trim()) {
                body.ticker = ticker.trim();
            }

            const response = await axios.post(`${API}/report/generate`, body, {
                headers: authHeaders,
                timeout: 240000
            });

            setData(response.data);
        } catch (err) {
            console.error("Report Error:", err);
            setError(
                err.response?.data?.detail ||
                "Unable to generate the research report."
            );
        } finally {
            setLoading(false);
        }
    };

    const readBlobError = async (err) => {
        try {
            const text = await err.response.data.text();
            return JSON.parse(text).detail;
        } catch {
            return null;
        }
    };

    const download = async (format) => {
        if (!data?.report) return;

        try {
            setDownloading(format);
            setError("");

            const response = await axios.post(
                `${API}/report/export/${format}`,
                { report: data.report },
                { headers: authHeaders, responseType: "blob" }
            );

            const extension = format === "pdf" ? "pdf" : "md";
            const stem = data.report.meta.file_stem || "research_report";
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");

            link.href = url;
            link.download = `${stem}.${extension}`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error("Export Error:", err);
            const detail = await readBlobError(err);
            setError(detail || `Unable to download the ${format} file.`);
        } finally {
            setDownloading("");
        }
    };

    const formatStatus = (status) =>
        status === "partial"
            ? { label: "Partial report", style: styles.sevMedium }
            : status === "complete"
                ? { label: "Complete report", style: styles.sevLow }
                : { label: status, style: styles.sevHigh };

    const report = data?.report;

    return (
        <div style={styles.container}>
            <div style={styles.header}>
                <h2 style={styles.heading}>Research Report</h2>
                <p style={styles.subtitle}>
                    Runs all agents through the supervisor and combines their
                    findings into one report. Every item is tagged as fact,
                    calculated metric or AI interpretation. Each report is
                    saved to your report history on the Dashboard.
                </p>
            </div>

            {/* INPUT */}
            <div style={styles.card}>
                <label style={styles.controlLabel}>Report request</label>
                <textarea
                    value={request}
                    onChange={(e) => setRequest(e.target.value)}
                    rows={3}
                    style={styles.textarea}
                />

                <div style={styles.exampleRow}>
                    {EXAMPLES.map((example) => (
                        <button
                            key={example}
                            onClick={() => setRequest(example)}
                            style={styles.exampleButton}
                        >
                            {example.length > 52 ? `${example.slice(0, 52)}...` : example}
                        </button>
                    ))}
                </div>

                <div style={styles.controlBar}>
                    <div style={styles.inputGroup}>
                        <label style={styles.controlLabel}>Ticker (optional)</label>
                        <input
                            type="text"
                            value={ticker}
                            onChange={(e) => setTicker(e.target.value.toUpperCase())}
                            placeholder="e.g. INFY"
                            style={styles.input}
                        />
                    </div>

                    <div style={styles.inputGroup}>
                        <label style={styles.controlLabel}>Exchange</label>
                        <select
                            value={market}
                            onChange={(e) => setMarket(e.target.value)}
                            style={styles.input}
                        >
                            <option value="NSE">NSE</option>
                            <option value="BSE">BSE</option>
                            <option value="NYSE">NYSE</option>
                            <option value="NASDAQ">NASDAQ</option>
                        </select>
                    </div>

                    <button
                        onClick={generate}
                        disabled={loading}
                        onMouseEnter={() => setIsHovered(true)}
                        onMouseLeave={() => setIsHovered(false)}
                        style={{
                            ...styles.button,
                            ...(loading ? styles.buttonDisabled : {}),
                            ...(isHovered && !loading ? styles.buttonHover : {})
                        }}
                    >
                        {loading ? "Generating..." : "Generate Report"}
                    </button>
                </div>
            </div>

            {loading && (
                <div style={styles.loadingBanner}>
                    The supervisor is running the agents and the report is
                    being assembled. This can take up to a minute...
                </div>
            )}

            {error && <div style={styles.errorBanner}>{error}</div>}

            {data && !report && (
                <div style={styles.errorBanner}>{data.message}</div>
            )}

            {report && (
                <div style={styles.results}>
                    {/* TITLE BAR */}
                    <div style={styles.titleBar}>
                        <div style={{ minWidth: 0 }}>
                            <h2 style={styles.reportTitle}>{report.meta.title}</h2>
                            <div style={styles.asOf}>
                                {report.meta.ticker} ({report.meta.market}) | Generated{" "}
                                {new Date(report.meta.generated_at).toLocaleString("en-IN")}
                            </div>
                        </div>

                        <div style={styles.titleActions}>
                            <span style={{ ...styles.badge, ...formatStatus(data.status).style }}>
                                {formatStatus(data.status).label}
                            </span>
                            <button
                                onClick={() => download("pdf")}
                                disabled={downloading !== ""}
                                style={styles.downloadButton}
                            >
                                {downloading === "pdf" ? "Preparing..." : "Download PDF"}
                            </button>
                            <button
                                onClick={() => download("markdown")}
                                disabled={downloading !== ""}
                                style={{ ...styles.downloadButton, ...styles.downloadAlt }}
                            >
                                {downloading === "markdown" ? "Preparing..." : "Download Markdown"}
                            </button>
                        </div>
                    </div>

                    {data.saved_report_id ? (
                        <div style={styles.savedNote}>
                            Saved to your report history. You can reopen it later
                            from the Dashboard.
                        </div>
                    ) : (
                        <div style={styles.unsavedNote}>
                            This report could not be saved to your history, so
                            download it now if you want to keep it.
                        </div>
                    )}

                    <ReportViewer report={report} />
                </div>
            )}
        </div>
    );
};

const styles = {
    container: {
        padding: "32px 24px",
        maxWidth: "1280px",
        margin: "0 auto",
        color: "#0f172a",
        backgroundColor: "#f8fafc",
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        width: "100%",
        boxSizing: "border-box",
        minHeight: "100vh"
    },
    header: { marginBottom: "24px" },
    heading: { fontSize: "26px", fontWeight: "700", margin: "0 0 6px 0", letterSpacing: "-0.02em" },
    subtitle: { color: "#64748b", fontSize: "15px", margin: 0, lineHeight: "1.5" },
    card: {
        padding: "22px 24px",
        borderRadius: "14px",
        backgroundColor: "#ffffff",
        border: "1px solid #e2e8f0",
        boxShadow: "0 1px 3px rgba(15, 23, 42, 0.04)",
        marginBottom: "14px"
    },
    controlLabel: { display: "block", fontSize: "13px", fontWeight: "600", color: "#64748b", marginBottom: "6px" },
    textarea: {
        width: "100%",
        boxSizing: "border-box",
        padding: "12px 14px",
        borderRadius: "8px",
        border: "1px solid #cbd5e1",
        fontSize: "14px",
        fontFamily: "inherit",
        color: "#0f172a",
        backgroundColor: "#f8fafc",
        resize: "vertical"
    },
    exampleRow: { display: "flex", flexWrap: "wrap", gap: "8px", margin: "10px 0 16px 0" },
    exampleButton: {
        padding: "6px 12px",
        borderRadius: "999px",
        border: "1px solid #cbd5e1",
        backgroundColor: "#ffffff",
        color: "#475569",
        fontSize: "12px",
        cursor: "pointer",
        textAlign: "left"
    },
    controlBar: { display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: "16px" },
    inputGroup: { display: "flex", flexDirection: "column" },
    input: {
        padding: "10px 14px",
        borderRadius: "8px",
        border: "1px solid #cbd5e1",
        fontSize: "14px",
        color: "#0f172a",
        backgroundColor: "#f8fafc"
    },
    button: {
        padding: "11px 24px",
        borderRadius: "8px",
        border: "none",
        background: "#2563eb",
        color: "#ffffff",
        fontSize: "14px",
        fontWeight: "600",
        cursor: "pointer"
    },
    buttonHover: { background: "#1d4ed8" },
    buttonDisabled: { background: "#94a3b8", cursor: "not-allowed" },
    loadingBanner: {
        marginBottom: "14px",
        padding: "12px 16px",
        borderRadius: "10px",
        backgroundColor: "#eff6ff",
        border: "1px solid #bfdbfe",
        color: "#1d4ed8",
        fontSize: "14px"
    },
    errorBanner: {
        marginBottom: "14px",
        padding: "12px 16px",
        borderRadius: "10px",
        backgroundColor: "#fef2f2",
        border: "1px solid #fecaca",
        color: "#dc2626",
        fontSize: "14px"
    },
    results: { marginTop: "6px" },
    titleBar: {
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "14px",
        padding: "20px 24px",
        borderRadius: "14px",
        backgroundColor: "#ffffff",
        border: "1px solid #e2e8f0",
        marginBottom: "10px"
    },
    reportTitle: { fontSize: "22px", fontWeight: "700", margin: "0 0 4px 0", overflowWrap: "anywhere" },
    asOf: { fontSize: "12px", color: "#64748b", lineHeight: "1.5" },
    titleActions: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" },
    downloadButton: {
        padding: "9px 18px",
        borderRadius: "8px",
        border: "none",
        backgroundColor: "#2563eb",
        color: "#ffffff",
        fontSize: "13px",
        fontWeight: "600",
        cursor: "pointer"
    },
    downloadAlt: { backgroundColor: "#ffffff", color: "#2563eb", border: "1px solid #2563eb" },
    savedNote: {
        marginBottom: "14px",
        padding: "10px 16px",
        borderRadius: "10px",
        backgroundColor: "#f0fdf4",
        border: "1px solid #bbf7d0",
        color: "#15803d",
        fontSize: "13px"
    },
    unsavedNote: {
        marginBottom: "14px",
        padding: "10px 16px",
        borderRadius: "10px",
        backgroundColor: "#fffbeb",
        border: "1px solid #fde68a",
        color: "#92400e",
        fontSize: "13px"
    },
    badge: { padding: "3px 10px", borderRadius: "999px", fontSize: "12px", fontWeight: "700", whiteSpace: "nowrap" },
    sevHigh: { backgroundColor: "#fee2e2", color: "#dc2626" },
    sevMedium: { backgroundColor: "#fef3c7", color: "#b45309" },
    sevLow: { backgroundColor: "#dcfce7", color: "#15803d" }
};

export default ReportGenerator;