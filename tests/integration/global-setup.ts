// Placeholder contract for Gate 5. Responsibilities (see docs/TESTING.md section 4):
//   1. Refuse to run unless DATABASE_URL points at a database whose name ends in "_test".
//   2. Run `payload migrate:fresh` (or equivalent) against the test database.
//   3. Return a teardown function.
// Intentionally throws until implemented so that integration tests can never silently "pass".
export default function setup(): never {
  throw new Error('Integration test global setup is not implemented yet (planned for Gate 5).')
}
