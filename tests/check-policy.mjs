import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
const root = process.env.POLICY_ROOT;
const read = (dir, file) =>
  readFileSync(
    root
      ? root + "/usr/share/polkit-1/" + dir + "/" + file
      : "packaging/" + file,
    "utf8",
  );
let rule;
runInNewContext(read("rules.d", "49-tuf-rgb.rules"), {
  polkit: {
    addRule: (fn) => {
      rule = fn;
    },
    Result: { YES: "yes" },
  },
});
const temporary = "io.github.azcpcf.tufrgb.temporary";
function decide({
  id = temporary,
  program = "/usr/libexec/tuf-lighting",
  user = "root",
  active = true,
  local = true,
  member = true,
} = {}) {
  return rule(
    { id, lookup: (key) => ({ program, user })[key] },
    { active, local, isInGroup: (g) => member && g === "tuf-rgb-lighting" },
  );
}
test("only active, local, opted-in accounts can use the dedicated helper without a prompt", () => {
  assert.equal(decide(), "yes");
  for (const change of [
    { member: false },
    { active: false },
    { local: false },
    { user: "other" },
    { program: "/usr/libexec/tuf-hardware" },
    { id: "io.github.azcpcf.tufrgb.write" },
    { id: "org.freedesktop.policykit.exec" },
  ]) {
    assert.equal(decide(change), undefined);
  }
});
test("both XML actions default to administrator authentication and deny nonlocal or inactive sessions", () => {
  const policy = read("actions", "io.github.azcpcf.tufrgb.policy");
  const actions = policy.match(/<action id=[\s\S]*?<\/action>/g);
  assert.equal(actions.length, 2);
  for (const action of actions) {
    assert.ok(action.includes("<allow_active>auth_admin</allow_active>"));
    assert.ok(action.includes("<allow_inactive>no</allow_inactive>"));
    assert.ok(action.includes("<allow_any>no</allow_any>"));
    const binary = action.includes(temporary) ? "tuf-lighting" : "tuf-hardware";
    assert.ok(action.includes(">/usr/libexec/" + binary + "</annotate>"));
  }
});
