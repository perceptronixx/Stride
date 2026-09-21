export default function ReflectionPreview() {
  return (
    <div className="reflection-mockup">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
        <div>
          <span style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--mint)", fontWeight: 700 }}>
            Task Reflection Form
          </span>
          <h4 style={{ margin: "2px 0 0", fontFamily: "Syne, sans-serif", fontSize: 16 }}>
            Completing: &ldquo;Study Binary Search Trees&rdquo;
          </h4>
        </div>
        <span className="pill" style={{ background: "rgba(245, 193, 92, 0.15)", color: "var(--gold)" }}>
          XP Locked Until Reflected
        </span>
      </div>

      <div className="mock-field">
        <label>
          What did you learn?
          <span className="reflection-tag-required">Required</span>
        </label>
        <div className="mock-box">
          Understood self-balancing AVL rotation vs standard BST insertion. Analyzed O(log n) vs worst-case O(n) skew.
        </div>
      </div>

      <div className="mock-field">
        <label>
          What did you accomplish?
          <span className="reflection-tag-required">Required</span>
        </label>
        <div className="mock-box">
          Implemented tree traversals (inorder, preorder) in code and solved 3 algorithmic test cases cleanly.
        </div>
      </div>

      <div className="mock-field">
        <label>
          Problems faced?
          <span className="reflection-tag-optional">Optional</span>
        </label>
        <div className="mock-box" style={{ color: "var(--muted)" }}>
          Had an off-by-one recursion base case when checking null child nodes; resolved with a guard clause.
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14 }}>
        <span style={{ fontSize: 12, color: "var(--muted)" }}>
          Potential Reward: <b style={{ color: "var(--mint)" }}>+55 XP + 20 XP On-Time Bonus</b>
        </span>
        <button
          type="button"
          className="primary"
          style={{ padding: "8px 16px", fontSize: 13, cursor: "default" }}
        >
          Submit Reflection &amp; Claim XP
        </button>
      </div>
    </div>
  );
}
