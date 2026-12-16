import "./investigation-modal.style.css"

function getProp(properties = [], propName) {
    return properties.find((p) => p.name === propName)?.value;
}

export function InvestigationModal({ item, onClose }) {
    if (!item) return null;

    const description = getProp(item.properties, "description");
    const clue = getProp(item.properties, "clue");

    return (
        <div className="investigation-modal-backdrop" role="dialog" aria-modal="true">
            <div className="investigation-modal">
                <div className="investigation-modal__header">
                    <h2 className="investigation-modal__title">{item.name}</h2>
                </div>

                <div className="investigation-modal__body">
                    <p className="investigation-modal__text">
                        {description || "Você observa este objeto com atenção."}
                    </p>
                    {clue && (
                        <p className="investigation-modal__clue">
                            <strong>Pista:</strong> {clue}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}