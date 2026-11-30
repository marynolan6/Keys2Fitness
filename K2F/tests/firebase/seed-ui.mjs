// Fixtures for the loopback emulators only. No Firebase credentials are required.
const auth = "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts";
const users = "http://127.0.0.1:18080/v1/projects/demo-k2f-ui/databases/(default)/documents/users";

for (const role of ["client", "coach"]) {
  const email = `${role}@journey.test`;
  const body = JSON.stringify({ email, password: "Journey1234", returnSecureToken: true });
  const request = { method: "POST", headers: { "Content-Type": "application/json" }, body };
  let response = await fetch(`${auth}:signUp?key=demo-key`, request);
  let result = await response.json();
  if (result.error?.message === "EMAIL_EXISTS") {
    response = await fetch(`${auth}:signInWithPassword?key=demo-key`, request);
    result = await response.json();
  }
  if (!response.ok || !result.localId) throw new Error(`Could not seed ${email}: ${result.error?.message ?? response.status}`);
  const profile = await fetch(`${users}/${result.localId}`, { method: "PATCH",
    headers: { Authorization: "Bearer owner", "Content-Type": "application/json" },
    body: JSON.stringify({ fields: { role: { stringValue: role }, email: { stringValue: email } } }) });
  if (!profile.ok) throw new Error(`Could not seed the local ${role} profile: ${profile.status}`);
  console.log(`Ready: ${email}`);
}
