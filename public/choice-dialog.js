function escapeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}
export function askChoice({ title, message, choices }) {
    return new Promise((resolve) => {
        const dialog = document.createElement("dialog");
        dialog.className = "choice-dialog";
        dialog.innerHTML = `
      <form method="dialog">
        <h3>${escapeText(title)}</h3>
        <p>${escapeText(message)}</p>
        <div class="choice-dialog-actions">
          ${choices
            .map((choice) => `<button type="submit" value="${escapeText(choice.value)}" class="${choice.tone === "danger" ? "btn-danger" : choice.tone === "ghost" ? "ghost-btn" : ""}">${escapeText(choice.label)}</button>`)
            .join("")}
          <button type="submit" value="" class="ghost-btn">Cancel</button>
        </div>
      </form>`;
        document.body.append(dialog);
        dialog.addEventListener("close", () => {
            const value = dialog.returnValue || null;
            dialog.remove();
            resolve(value);
        });
        dialog.showModal();
    });
}
export function askHouseBalanceDecision(error, houseNumber) {
    const balance = error?.payload?.balance ?? {};
    const fmt = (value) => `KSh ${Math.round(Number(value) || 0).toLocaleString("en-US")}`;
    const parts = [
        balance.rentKsh ? `rent ${fmt(balance.rentKsh)}` : "",
        balance.utilitiesKsh ? `water ${fmt(balance.utilitiesKsh)}` : "",
        balance.chargesKsh ? `charges ${fmt(balance.chargesKsh)}` : ""
    ].filter(Boolean);
    return askChoice({
        title: `House ${houseNumber} still owes ${fmt(balance.totalKsh)}`,
        message: `${parts.length ? `${parts.join(" · ")}. ` : ""}Keep it for the new tenant, or write it off and start fresh?`,
        choices: [
            { value: "keep", label: "Keep for the new tenant" },
            { value: "write_off", label: "Write it off", tone: "danger" }
        ]
    });
}
