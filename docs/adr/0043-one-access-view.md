# One view of the running user's access

Which permission sets a user holds was worked out three times (object and field permissions, record visibility, `FeatureManagement.checkPermission`), and they disagreed: a custom permission of a group assigned with `--assign-psg` was not found.

- **One view.** Callers ask `accessView(ctx)` (`access-view.ts`): object and field permissions, record visibility, custom permissions and Apex class access (docs/adr/0051). They keep only their error text and check order. The mode a call runs in (`access-mode.ts`) is not a question about the user and stays apart.
- **One expansion.** `held-sets.ts` alone turns assignments into held sets. Each set is held by a route with the muting sets of its group, and a set held several ways gives what any route leaves it (docs/adr/0034).
- **Behind the view**, permissions (docs/adr/0034, 0036, 0038), record visibility (docs/adr/0035) and custom permissions stay separate modules.
- **Lifetime.** A view reads the assignments once, when first asked, and lives for one operation, so an assignment made mid-run counts at the next question and a save of many records does not scan the rows per record.
- **Muting** (case tests/Tst_MutedAccess). A muting set takes away custom permissions and View All and Modify All records as it does other permissions. The org lists what it mutes in rows of its own (`SetupEntityAccess` and `ObjectPermissions` parented by the muting set), and the group's own permission set holds the members' grants less those, so that set assigned directly is muted with no rule of its own. The project makes the muting set's `SetupEntityAccess` rows the same way.

## Consequences

The project does not give a source group's own permission set the object and field permissions of its members, which the org's has: they reach a user through the group's expansion.
