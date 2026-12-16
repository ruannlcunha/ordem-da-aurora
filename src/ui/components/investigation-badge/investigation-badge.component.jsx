import "./investigation-badge.style.css"

export function InvestigationBadge({ interactable }) {
    if (!interactable) return null;

    return (
        <div className="investigation-badge" role="status" aria-live="polite">
            <span className="investigation-badge__dot" />
            <span className="investigation-badge__name">{interactable.name}</span>
        </div>
    );
}