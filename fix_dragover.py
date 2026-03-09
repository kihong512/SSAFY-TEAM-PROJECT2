path = r'frontend\src\pages\ProfilePage.css'
with open(path, 'r', encoding='utf-8') as f:
    content = f.read()

addition = """
/* ── Account Card Section ── */
.account-card-section {
    padding: 0;
}

.account-card-wrapper {
    position: relative;
    width: 100%;
    border-radius: 20px;
    overflow: hidden;
    cursor: pointer;
    box-shadow: 0 8px 28px rgba(42, 140, 87, 0.28);
    transition: transform 0.2s, box-shadow 0.2s;
    aspect-ratio: 1.586 / 1;
}

.account-card-wrapper:hover {
    transform: translateY(-3px) scale(1.01);
    box-shadow: 0 14px 36px rgba(42, 140, 87, 0.38);
}

.account-card-bg {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
}

.account-card-overlay {
    position: absolute;
    inset: 0;
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
}

.account-card-top-row {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
}

.account-bank-name {
    font-size: 0.9rem;
    font-weight: 700;
    color: rgba(255,255,255,0.92);
    letter-spacing: 0.02em;
}

.auto-transfer-btn {
    display: flex;
    align-items: center;
    gap: 5px;
    background: rgba(255,255,255,0.18);
    backdrop-filter: blur(6px);
    border: 1px solid rgba(255,255,255,0.3);
    border-radius: 20px;
    padding: 5px 10px;
    color: white;
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s;
}

.auto-transfer-btn:hover {
    background: rgba(255,255,255,0.3);
}

.account-card-bottom {
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.account-balance-label {
    font-size: 0.72rem;
    color: rgba(255,255,255,0.65);
    font-weight: 500;
}

.account-balance {
    font-size: 1.5rem;
    font-weight: 800;
    color: white;
    letter-spacing: -0.5px;
}

.account-number {
    font-size: 0.78rem;
    color: rgba(255,255,255,0.7);
    font-weight: 500;
    letter-spacing: 0.05em;
    margin-top: 2px;
}

.account-card-hint {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 8px;
    font-size: 0.75rem;
    color: var(--color-text-muted);
    padding-left: 2px;
}
"""

with open(path, 'w', encoding='utf-8') as f:
    f.write(content + addition)

print("Done!")
