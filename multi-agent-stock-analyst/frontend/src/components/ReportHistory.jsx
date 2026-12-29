import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import ReportViewer from "./ReportViewer";
import "./ReportHistory.css";
const API_URL = import.meta.env.VITE_API_URL;
const API = `${API_URL}`;

/*
  "Previous research reports" section for the Dashboard.

  Props:
    token      - the user's access token
    onGenerate - optional; called when the user clicks "Generate a report"
                 (use it to switch to the Report tab)
*/

const formatDate = (iso) => {
    if (!iso) return "Date unavailable";

    const date = new Date(iso);

    if (Number.isNaN(date.getTime())) return "Date unavailable";

    return date.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
};

const fileName = (report, format) => {
    const ticker = String(report.ticker || "report").replace(/[^A-Za-z0-9_-]/g, "_");
    const stamp = report.created_at
        ? report.created_at.slice(0, 10).replace(/-/g, "")
        : "saved";

    return `${ticker}_research_report_${stamp}.${format === "pdf" ? "pdf" : "md"}`;
};

function ReportHistory({ token, onGenerate }) {
    const [reports, setReports] = useState(null);
    const [error, setError] = useState("");
    const [query, setQuery] = useState("");
    const [viewing, setViewing] = useState(null);
    const [openingId, setOpeningId] = useState(null);
    const [downloading, setDownloading] = useState("");
    const [confirmId, setConfirmId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);

    const headers = useMemo(
        () => ({ Authorization: `Bearer ${token}` }),
        [token]
    );

    const load = useCallback(async () => {
        try {
            setError("");

            const response = await axios.get(`${API}/reports`, { headers });

            setReports(response.data.reports || []);
        } catch (err) {
            console.error("Report history error:", err);
            setError(
                err.response?.data?.detail ||
                "Unable to load your previous reports."
            );
            setReports((current) => current || []);
        }
    }, [headers]);

    useEffect(() => {
        load();
    }, [load]);

    // Close the viewer with the Escape key and stop the page scrolling behind it
    useEffect(() => {
        if (!viewing) return undefined;

        const onKey = (event) => {
            if (event.key === "Escape") setViewing(null);
        };

        const previous = document.body.style.overflow;

        document.body.style.overflow = "hidden";
        window.addEventListener("keydown", onKey);

        return () => {
            document.body.style.overflow = previous;
            window.removeEventListener("keydown", onKey);
        };
    }, [viewing]);

    const openReport = async (id) => {
        try {
            setOpeningId(id);
            setError("");

            const response = await axios.get(`${API}/reports/${id}`, { headers });

            setViewing(response.data);
        } catch (err) {
            setError(
                err.response?.data?.detail || "Unable to open this report."
            );
        } finally {
            setOpeningId(null);
        }
    };

    const download = async (summary, format) => {
        const key = `${summary.id}-${format}`;

        try {
            setDownloading(key);
            setError("");

            const response = await axios.get(
                `${API}/reports/${summary.id}/export/${format}`,
                { headers, responseType: "blob" }
            );

            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");

            link.href = url;
            link.download = fileName(summary, format);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            let detail = null;

            try {
                detail = JSON.parse(await err.response.data.text()).detail;
            } catch {
                detail = null;
            }

            setError(detail || `Unable to download the ${format} file.`);
        } finally {
            setDownloading("");
        }
    };

    const remove = async (id) => {
        try {
            setDeletingId(id);
            setError("");

            await axios.delete(`${API}/reports/${id}`, { headers });

            setReports((current) => current.filter((item) => item.id !== id));
            setConfirmId(null);
        } catch (err) {
            setError(
                err.response?.data?.detail || "Unable to delete this report."
            );
        } finally {
            setDeletingId(null);
        }
    };

    const visible = useMemo(() => {
        if (!reports) return [];

        const needle = query.trim().toLowerCase();

        if (!needle) return reports;

        return reports.filter((item) =>
            [item.title, item.ticker, item.company, item.request]
                .filter(Boolean)
                .some((text) => text.toLowerCase().includes(needle))
        );
    }, [reports, query]);

    return (
        <div className="rh">
            <div className="rh-head">
                <div>
                    <h2>Previous Research Reports</h2>
                    <p>
                        Reports you generated earlier. Open one to read it again,
                        or download it as PDF or Markdown.
                    </p>
                </div>

                <button className="rh-btn" onClick={load}>Refresh</button>
            </div>

            {error && <div className="rh-error" role="alert">{error}</div>}

            {reports === null && (
                <div className="rh-skeletons" aria-label="Loading reports">
                    <span /><span /><span />
                </div>
            )}

            {reports && reports.length === 0 && !error && (
                <div className="rh-empty">
                    <strong>No saved reports yet</strong>
                    <p>
                        Every report you generate on the Report tab is saved here
                        automatically.
                    </p>
                    {onGenerate && (
                        <button className="rh-btn rh-btn-primary" onClick={onGenerate}>
                            Generate a report
                        </button>
                    )}
                </div>
            )}

            {reports && reports.length > 4 && (
                <input
                    className="rh-search"
                    type="search"
                    placeholder="Search by company, ticker or request..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Search saved reports"
                />
            )}

            {reports && reports.length > 0 && visible.length === 0 && (
                <div className="rh-empty">
                    <p>No reports match "{query}".</p>
                </div>
            )}

            <ul className="rh-list">
                {visible.map((item) => (
                    <li key={item.id} className="rh-item">
                        <div className="rh-main">
                            <div className="rh-title-row">
                                <h3>{item.company || item.title}</h3>
                                <span
                                    className={`rh-status ${item.status === "complete" ? "is-complete" : "is-partial"
                                        }`}
                                >
                                    {item.status === "complete" ? "Complete" : "Partial"}
                                </span>
                            </div>

                            <p className="rh-meta">
                                {item.ticker} · {item.market} · {formatDate(item.created_at)}
                                {" · "}
                                {item.completed_count} analys
                                {item.completed_count === 1 ? "is" : "es"} completed
                                {item.unavailable_count > 0 &&
                                    `, ${item.unavailable_count} unavailable`}
                            </p>

                            {item.request && (
                                <p className="rh-request">{item.request}</p>
                            )}
                        </div>

                        <div className="rh-actions">
                            <button
                                className="rh-btn rh-btn-primary"
                                onClick={() => openReport(item.id)}
                                disabled={openingId === item.id}
                            >
                                {openingId === item.id ? "Opening..." : "View"}
                            </button>

                            <button
                                className="rh-btn"
                                onClick={() => download(item, "pdf")}
                                disabled={downloading !== ""}
                            >
                                {downloading === `${item.id}-pdf` ? "..." : "PDF"}
                            </button>

                            <button
                                className="rh-btn"
                                onClick={() => download(item, "markdown")}
                                disabled={downloading !== ""}
                            >
                                {downloading === `${item.id}-markdown` ? "..." : "Markdown"}
                            </button>

                            {confirmId === item.id ? (
                                <span className="rh-confirm">
                                    <button
                                        className="rh-btn rh-btn-danger"
                                        onClick={() => remove(item.id)}
                                        disabled={deletingId === item.id}
                                    >
                                        {deletingId === item.id ? "Deleting..." : "Confirm"}
                                    </button>
                                    <button className="rh-btn" onClick={() => setConfirmId(null)}>
                                        Cancel
                                    </button>
                                </span>
                            ) : (
                                <button
                                    className="rh-btn rh-btn-quiet"
                                    onClick={() => setConfirmId(item.id)}
                                >
                                    Delete
                                </button>
                            )}
                        </div>
                    </li>
                ))}
            </ul>

            {/* ===== saved report viewer ===== */}
            {viewing && (
                <div
                    className="rh-overlay"
                    role="presentation"
                    onClick={() => setViewing(null)}
                >
                    <div
                        className="rh-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-label={viewing.title}
                        onClick={(event) => event.stopPropagation()}
                    >
                        <header className="rh-modal-head">
                            <div className="rh-modal-title">
                                <h3>{viewing.title}</h3>
                                <p>
                                    {viewing.ticker} · {viewing.market} · saved{" "}
                                    {formatDate(viewing.created_at)}
                                </p>
                            </div>

                            <div className="rh-modal-actions">
                                <button
                                    className="rh-btn rh-btn-primary"
                                    onClick={() => download(viewing, "pdf")}
                                    disabled={downloading !== ""}
                                >
                                    PDF
                                </button>
                                <button
                                    className="rh-btn"
                                    onClick={() => download(viewing, "markdown")}
                                    disabled={downloading !== ""}
                                >
                                    Markdown
                                </button>
                                <button
                                    className="rh-btn"
                                    onClick={() => setViewing(null)}
                                    aria-label="Close report"
                                >
                                    Close
                                </button>
                            </div>
                        </header>

                        <div className="rh-modal-body">
                            <ReportViewer report={viewing.report} />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ReportHistory;