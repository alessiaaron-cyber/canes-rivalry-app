# Migration history

The active directory mirrors the 12 recorded remote versions at the v2.0.19 review.
It assumes existing application objects. It cannot initialize a blank database.
Do not replay this history against a running project or use it as a backup.

- Nine May and October files preserve the recorded SQL in timestamp order.
- Two September files retain the repository comments and formatting.
- Carryover now uses its recorded version 20261218145551. Only its filename changed.
- The two earlier scripts in historical-sql have no corresponding recorded versions.
  Keep them for reference. Their effects include prerequisites for later scripts.
  Their absence from the ledger does not mean they should run again.

## Recovery precautions

Start with a verified private backup and test in isolation with outbound jobs disabled.
Historical grants differ from current permissions. A legacy helper is absent today,
and replaying the original grant sequence in a fixture gave authenticated users
execute privileges on three trigger functions that current production denies.
Verify effective permissions, policies, missing prerequisites and extension setup
before considering an isolated restore complete. Keep backups out of Git.

Compare the target's migration history independently before future deployments.
Do not repair the remote ledger based on filename differences alone.
